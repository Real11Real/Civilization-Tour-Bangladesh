// Runtime for one explorable era: builds the scene from an era definition and
// runs the first-person tour (NPCs, vehicles, points of interest, audio, HUD).
import * as THREE from 'three';
import gsap from 'gsap';
import { quality } from '../core/quality.js';
import { nextFrame, rng, safeStorage, clamp } from '../core/util.js';
import { audio } from '../core/audio.js';
import { GroundPainter, makeTerrain } from './Terrain.js';
import { makeSky, makeWater, makePool } from './SkyWater.js';
import { Collision } from './Collision.js';
import { Builder } from './Builder.js';
import { Vegetation } from './Vegetation.js';
import { Crowd, graphFromPaths } from './Crowd.js';
import { Herd } from './Herd.js';
import { Vehicles, Path } from './Vehicles.js';
import { Effects } from './Effects.js';
import { Player } from './Player.js';
import { dress, childScale } from './people.js';
import { sharedMaterials } from './materials.js';

const store = safeStorage();

export class World {
  constructor(app, def, era) {
    this.app = app;
    this.def = def;
    this.era = era;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 4000);
    this.bloom = def.env.bloom || { strength: 0.22, radius: 0.5, threshold: 0.9 };
    this.exposure = def.env.exposure ?? 1;
    this.pois = [];
    this.found = new Set(store.get('ctb.found.' + def.id, []));
    this.time = 0;
    this.active = false;
    this.interactTarget = null;
    this.talkingTo = null;
    this.audioTick = 0;
    this.waterNear = 0;
    this.onKey = this.onKey.bind(this);
    this.updaters = [];
  }

  terrainAt(x, z) {
    return this.def.height(x, z);
  }

  groundAt(x, z) {
    return this.def.height(x, z);
  }

  async build(progress = () => {}) {
    const def = this.def, q = quality.get(), env = def.env;
    this.size = def.size;
    this.bound = def.bound ?? def.size / 2 - 14;
    this.waterLevel = def.waterLevel ?? -1000;
    const el = THREE.MathUtils.degToRad(env.sunElev ?? 35), az = THREE.MathUtils.degToRad(env.sunAzim ?? 135);
    env.sunDir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).normalize();

    // atmosphere
    this.sky = makeSky(env);
    this.scene.add(this.sky);
    this.scene.fog = new THREE.Fog(env.fog[0], env.fog[1], env.fog[2]);
    this.scene.background = new THREE.Color(env.horizon);
    const hemi = new THREE.HemisphereLight(env.hemiSky || env.top, env.hemiGround || '#5a4a30', env.hemiIntensity ?? 1.2);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(env.sunColor, env.sunIntensity ?? 3);
    sun.castShadow = q.shadows;
    sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
    const sc = sun.shadow.camera;
    sc.left = sc.bottom = -70;
    sc.right = sc.top = 70;
    sc.near = 1;
    sc.far = 400;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
    this.scene.add(sun, sun.target);
    this.sun = sun;
    progress(0.08);
    await nextFrame();

    // ground
    const painter = new GroundPainter(def.size, q.name === 'low' ? 1024 : 2048, def.seed);
    def.paint(painter, this);
    painter.grain(0.12);
    this.painter = painter;
    this.groundTex = painter.texture();
    this.terrain = makeTerrain(def.size, q.terrainSeg, (x, z) => def.height(x, z), this.groundTex);
    this.scene.add(this.terrain);
    if (def.waterLevel != null) {
      this.water = makeWater(def.size * 6, def.waterLevel, env);
      this.scene.add(this.water);
    }
    progress(0.25);
    await nextFrame();

    // content
    this.col = new Collision(8);
    this.builder = new Builder(this.scene, this.col);
    this.veg = new Vegetation(this);
    this.crowd = new Crowd(this);
    this.herd = new Herd(this);
    this.fx = new Effects(this);
    this.vehicles = new Vehicles(this);
    const r = rng(def.seed * 31 + 7);
    const ctx = {
      world: this, b: this.builder, veg: this.veg, crowd: this.crowd, herd: this.herd, vehicles: this.vehicles, fx: this.fx,
      r, dress, childScale, graphFromPaths, Path, THREE, env, q,
      poi: (p) => this.addPoi(p),
      pool: (w, d, x, y, z, opts) => {
        const m = makePool(w, d, y, env, opts);
        m.position.set(x, y, z);
        this.scene.add(m);
        return m;
      },
      add: (obj) => this.scene.add(obj),
      onUpdate: (fn) => this.updaters.push(fn),
      density: q.crowd,
      grass: q.grass,
    };
    if (def.preload) await def.preload(ctx);
    def.build(ctx);
    progress(0.6);
    await nextFrame();
    this.builder.build({ shadows: q.shadows });
    this.veg.build(this.scene, q);
    this.crowd.finalize(this.scene);
    this.herd.finalize(this.scene);
    this.vehicles.finalize(this.scene);
    progress(0.75);
    await nextFrame();
    this.buildMinimap();
    this.player = new Player(this, this.camera, this.app.engine.canvas);
    this.player.place(def.start.x, def.start.z, def.start.yaw ?? 0);
    // precompile shaders so the first frames don't hitch
    try {
      if (this.app.engine.renderer.compileAsync) await this.app.engine.renderer.compileAsync(this.scene, this.camera);
      else this.app.engine.renderer.compile(this.scene, this.camera);
    } catch {
      /* ignore */
    }
    progress(1);
  }

  addPoi(p) {
    const y = p.y ?? this.terrainAt(p.x, p.z);
    const marker = this.fx.marker(p.x, y, p.z);
    const poi = { ...p, y, marker, idx: this.pois.length };
    if (this.found.has(poi.idx)) this.fx.setFound(marker);
    this.pois.push(poi);
    return poi;
  }

  buildMinimap() {
    const S = 512;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const ctx = c.getContext('2d');
    ctx.drawImage(this.painter.canvas, 0, 0, S, S);
    const size = this.size;
    const toPx = (v) => (v / size + 0.5) * S;
    // water
    if (this.def.waterLevel != null) {
      ctx.fillStyle = 'rgba(70,120,140,0.85)';
      const n = 160, cell = S / n;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const x = (i / n - 0.5) * size, z = (j / n - 0.5) * size;
          if (this.terrainAt(x, z) < this.waterLevel) ctx.fillRect(i * cell, j * cell, cell + 0.6, cell + 0.6);
        }
    }
    // buildings (colliders taller than 1.2 m)
    ctx.fillStyle = 'rgba(70,45,30,0.75)';
    for (const it of this.col.items) {
      if (it.y1 - it.y0 < 1.0 && it.y1 < 1) continue;
      if (it.t === 1) {
        if (it.r > 0.9) {
          ctx.beginPath();
          ctx.arc(toPx(it.cx), toPx(it.cz), (it.r / size) * S, 0, 7);
          ctx.fill();
        }
        continue;
      }
      ctx.save();
      ctx.translate(toPx(it.cx), toPx(it.cz));
      ctx.rotate(-Math.atan2(it.sin, it.cos));
      ctx.fillRect((-it.hw / size) * S, (-it.hd / size) * S, Math.max(1, (it.hw * 2 / size) * S), Math.max(1, (it.hd * 2 / size) * S));
      ctx.restore();
    }
    this.minimap = c;
  }

  enter() {
    this.active = true;
    window.addEventListener('keydown', this.onKey);
    audio.setScene(this.def.audio || {});
    const p = this.player;
    // cinematic descent from the sky to the player's eyes
    const fly = this.def.intro || { x: 70, y: 55, z: 80, look: [0, 5, 0] };
    const from = new THREE.Vector3(fly.x, fly.y, fly.z);
    const look = new THREE.Vector3(...fly.look);
    const cam = this.camera;
    cam.position.copy(from);
    cam.lookAt(look);
    const qFrom = cam.quaternion.clone();
    p.applyCamera(0);
    const to = cam.position.clone();
    const qTo = cam.quaternion.clone();
    cam.position.copy(from);
    cam.quaternion.copy(qFrom);
    const mid = from.clone().lerp(to, 0.5);
    mid.y = Math.max(from.y, to.y) * 0.7 + 8;
    const st = { t: 0 };
    this.intro = true;
    this.introTween = gsap.to(st, {
      t: 1,
      duration: 5.2,
      ease: 'power2.inOut',
      onUpdate: () => {
        const t = st.t;
        const a = from.clone().lerp(mid, t), b = mid.clone().lerp(to, t);
        cam.position.copy(a.lerp(b, t));
        cam.quaternion.copy(qFrom).slerp(qTo, gsap.parseEase('power1.inOut')(t));
      },
      onComplete: () => {
        this.intro = false;
        p.enabled = true;
        this.app.hud.showHint();
      },
    });
  }

  skipIntro() {
    if (this.introTween && this.intro) this.introTween.progress(1);
  }

  onKey(e) {
    if (!this.active || this.app.paused) return;
    if (e.code === 'KeyE' || e.code === 'KeyF' || e.code === 'Enter') {
      e.preventDefault();
      this.interact();
    } else if (e.code === 'KeyM') this.app.hud.toggleBigMap(this);
    else if (e.code === 'KeyH') this.app.hud.toggleHelp();
    else if (e.code === 'Space' && this.intro) this.skipIntro();
  }

  interact() {
    if (this.intro) return this.skipIntro();
    const hud = this.app.hud;
    if (this.talkingTo) {
      const a = this.talkingTo;
      a.line = (a.line + 1) % (a.talk.length + 1);
      if (a.line === a.talk.length) {
        this.endTalk();
        return;
      }
      hud.dialog(a, a.line);
      audio.click();
      return;
    }
    const tgt = this.interactTarget;
    if (!tgt) return;
    if (tgt.kind === 'poi') {
      if (hud.infoOpen === tgt.poi) return hud.closeInfo();
      this.discover(tgt.poi);
      hud.info(tgt.poi, this);
    } else if (tgt.kind === 'npc') {
      const a = tgt.agent;
      a.talking = true;
      a.line = 0;
      this.talkingTo = a;
      hud.dialog(a, 0);
      audio.click();
    }
  }

  endTalk() {
    if (this.talkingTo) this.talkingTo.talking = false;
    this.talkingTo = null;
    this.app.hud.closeDialog();
  }

  discover(poi) {
    if (this.found.has(poi.idx)) return;
    this.found.add(poi.idx);
    store.set('ctb.found.' + this.def.id, [...this.found]);
    this.fx.setFound(poi.marker);
    audio.discover();
    this.app.hud.updateProgress(this);
    if (this.found.size === this.pois.length) this.app.hud.toast('complete', this);
  }

  update(dt, t) {
    this.time += dt;
    const p = this.player;
    if (!this.intro) p.update(dt);
    this.sky.position.copy(this.camera.position);
    // shadow frustum follows the player, snapped to texels to avoid shimmer
    const sd = this.def.env.sunDir;
    const texel = 140 / quality.get().shadowSize;
    const cx = Math.round(this.camera.position.x / texel) * texel, cz = Math.round(this.camera.position.z / texel) * texel;
    this.sun.target.position.set(cx, 0, cz);
    this.sun.position.set(cx + sd.x * 200, sd.y * 200, cz + sd.z * 200);
    this.sun.target.updateMatrixWorld();
    const pl = this.intro ? null : { x: p.x, z: p.z };
    this.crowd.update(dt, pl);
    this.herd.update(dt, pl);
    this.vehicles.update(dt, t, pl);
    this.fx.update(dt, t, this.camera);
    for (const fn of this.updaters) fn(dt, t, this);
    if (!this.intro && this.active) this._interactions();
    // audio mix
    this.audioTick -= dt;
    if (this.audioTick <= 0) {
      this.audioTick = 0.5;
      let wet = 0;
      if (this.def.waterLevel != null) {
        let n = 0;
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          for (const d of [5, 12, 22]) {
            n++;
            if (this.terrainAt(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d) < this.waterLevel) wet += 22 / (d + 6);
          }
        }
        wet = clamp(wet / n, 0, 1);
      }
      this.waterNear = wet;
      audio.params.crowd = this.crowd.density(p.x, p.z);
      audio.update(wet, audio.params.crowd);
    }
    this.app.hud.updateWorld(this);
  }

  _interactions() {
    const p = this.player;
    const [fx, fz] = p.forward;
    let target = null;
    let best = 3.6;
    for (const poi of this.pois) {
      const d = Math.hypot(poi.x - p.x, poi.z - p.z);
      if (d < best && Math.abs(poi.y - p.feet) < 4) {
        best = d;
        target = { kind: 'poi', poi };
      }
    }
    if (!target) {
      const a = this.crowd.nearestTalkable(p.x, p.z, fx, fz);
      if (a) target = { kind: 'npc', agent: a };
    }
    this.interactTarget = target;
    this.app.hud.prompt(target, this);
    if (this.talkingTo && Math.hypot(this.talkingTo.x - p.x, this.talkingTo.z - p.z) > 5) this.endTalk();
    const hud = this.app.hud;
    if (hud.infoOpen && Math.hypot(hud.infoOpen.x - p.x, hud.infoOpen.z - p.z) > 9) hud.closeInfo();
  }

  setEnabled(on) {
    if (this.player) this.player.enabled = on && !this.intro;
    if (!on) this.player?.keys.clear();
  }

  onResize() {
    this.fx?.onResize();
  }

  dispose() {
    this.active = false;
    window.removeEventListener('keydown', this.onKey);
    this.introTween?.kill();
    this.player?.dispose();
    this.endTalk();
    const disposed = new Set();
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (sharedMaterials.has(m) || disposed.has(m)) continue;
          disposed.add(m);
          if (m.map && m.map !== this.groundTex && m.map.isCanvasTexture && !m.map.userData?.shared) m.map.dispose();
          m.dispose();
        }
      }
      if (o.isInstancedMesh) o.dispose?.();
    });
    this.groundTex?.dispose();
  }
}
