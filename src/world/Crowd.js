// Instanced, animated low-poly people. Every body part type is one
// InstancedMesh, so a hundred-plus walking, talking, working NPCs cost ~20 draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { colorize } from './Builder.js';
import { getVColor } from './materials.js';
import { uTime } from '../core/engine.js';
import { angleLerp, rng } from '../core/util.js';

const W = '#ffffff', K = '#141010';

function g(geo, color = W) {
  return colorize(geo, color);
}

function capsule(r, len, seg = 6) {
  return new THREE.CapsuleGeometry(r, len, 3, seg);
}

function flagGeometry(design) {
  const geo = colorize(new THREE.PlaneGeometry(0.6, 0.36, 24, 14), W);
  const pos = geo.attributes.position, col = geo.attributes.color;
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    if (design === 'bd') {
      const d = Math.hypot(x - (-0.3 + 0.6 * 0.45), y);
      c.set(d < 0.12 ? '#e0262f' : '#0a6b45');
    } else if (design === 'black') c.set('#1a1a1a');
    else c.set('#f1efe6');
    col.setXYZ(i, c.r, c.g, c.b);
  }
  geo.translate(0.3, 1.25, 0);
  const pole = g(new THREE.CylinderGeometry(0.012, 0.012, 1.55, 5).translate(0, 0.72, 0), '#6b5a44');
  return mergeGeometries([geo, pole]);
}

function buildParts() {
  const P = {};
  // torso (frame: hips)
  {
    const body = g(new THREE.CylinderGeometry(0.175, 0.15, 0.52, 12).scale(1, 1, 0.62).translate(0, 0.26, 0));
    const sh = [0.17, -0.17].map((x) => g(new THREE.SphereGeometry(0.075, 8, 6).translate(x, 0.47, 0)));
    P.torso = { geo: mergeGeometries([body, ...sh]), frame: 'hip' };
  }
  {
    const neck = g(new THREE.CylinderGeometry(0.048, 0.05, 0.12, 8).translate(0, 0.05, 0));
    const head = g(new THREE.SphereGeometry(0.105, 14, 10).scale(1, 1.12, 1).translate(0, 0.205, 0.005));
    const eyes = [0.036, -0.036].map((x) => g(new THREE.SphereGeometry(0.014, 6, 4).translate(x, 0.22, 0.094), K));
    const nose = g(new THREE.ConeGeometry(0.018, 0.045, 5).rotateX(Math.PI / 2).translate(0, 0.195, 0.115));
    P.head = { geo: mergeGeometries([neck, head, ...eyes, nose]), frame: 'head' };
  }
  P.hair = { geo: g(new THREE.SphereGeometry(0.113, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).rotateX(-0.4).translate(0, 0.215, -0.004)), frame: 'head' };
  P.bun = { geo: g(new THREE.SphereGeometry(0.058, 8, 6).translate(0, 0.2, -0.115)), frame: 'head' };
  P.beard = { geo: g(new THREE.SphereGeometry(0.075, 8, 6).scale(1, 1.1, 0.7).translate(0, 0.13, 0.06)), frame: 'head' };
  P.arm = { geo: g(capsule(0.045, 0.46).translate(0, -0.275, 0)), frame: 'arm', twin: true };
  P.hand = { geo: g(new THREE.SphereGeometry(0.048, 8, 6).scale(0.9, 1.1, 0.8).translate(0, -0.6, 0)), frame: 'arm', twin: true };
  P.leg = { geo: g(capsule(0.062, 0.74).translate(0, -0.43, 0)), frame: 'leg', twin: true };
  P.foot = { geo: g(new THREE.BoxGeometry(0.1, 0.06, 0.23).translate(0, -0.895, 0.045)), frame: 'leg', twin: true };
  P.skirt = { geo: g(new THREE.CylinderGeometry(0.165, 0.29, 0.9, 14).scale(1, 1, 0.82).translate(0, -0.45, 0)), frame: 'skirt' };
  P.shorts = { geo: g(new THREE.CylinderGeometry(0.17, 0.2, 0.36, 12).scale(1, 1, 0.75).translate(0, -0.18, 0)), frame: 'skirt' };
  P.coat = { geo: g(new THREE.CylinderGeometry(0.18, 0.24, 0.55, 12).scale(1, 1, 0.72).translate(0, -0.27, 0)), frame: 'skirt' };
  {
    const f = g(new THREE.BoxGeometry(0.11, 0.66, 0.02).rotateZ(0.62).translate(0.0, 0.25, 0.108));
    const b = g(new THREE.BoxGeometry(0.11, 0.66, 0.02).rotateZ(-0.62).translate(0.0, 0.25, -0.108));
    const sh = g(new THREE.BoxGeometry(0.12, 0.03, 0.24).translate(0.15, 0.5, 0));
    P.sash = { geo: mergeGeometries([f, b, sh]), frame: 'hip' };
  }
  P.turban = { geo: mergeGeometries([g(new THREE.SphereGeometry(0.132, 12, 8).scale(1, 0.62, 1.02).translate(0, 0.28, 0)), g(new THREE.TorusGeometry(0.105, 0.035, 6, 14).rotateX(Math.PI / 2).translate(0, 0.25, 0))]), frame: 'head' };
  P.cap = { geo: g(new THREE.CylinderGeometry(0.098, 0.106, 0.075, 12).translate(0, 0.3, 0)), frame: 'head' };
  P.fez = { geo: mergeGeometries([g(new THREE.CylinderGeometry(0.078, 0.098, 0.13, 12).translate(0, 0.33, 0)), g(new THREE.BoxGeometry(0.01, 0.08, 0.01).translate(0.05, 0.36, -0.06), K)]), frame: 'head' };
  P.helmet = { geo: mergeGeometries([g(new THREE.SphereGeometry(0.135, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.9, 1.1).translate(0, 0.25, 0)), g(new THREE.CylinderGeometry(0.21, 0.21, 0.014, 16).scale(1, 1, 1.12).translate(0, 0.25, 0))]), frame: 'head' };
  P.veil = {
    geo: mergeGeometries([
      g(new THREE.SphereGeometry(0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.7).rotateX(-0.75).translate(0, 0.215, -0.01)),
      g(new THREE.BoxGeometry(0.24, 0.32, 0.03).translate(0, 0.08, -0.1)),
    ]),
    frame: 'head',
  };
  P.pot = { geo: mergeGeometries([g(new THREE.SphereGeometry(0.15, 12, 9).scale(1, 0.85, 1).translate(0, 0.47, 0)), g(new THREE.CylinderGeometry(0.06, 0.08, 0.08, 10).translate(0, 0.58, 0)), g(new THREE.TorusGeometry(0.07, 0.015, 5, 10).rotateX(Math.PI / 2).translate(0, 0.63, 0))]), frame: 'head', mat: 'brass' };
  P.basket = { geo: g(new THREE.CylinderGeometry(0.25, 0.18, 0.15, 12, 1).translate(0, 0.4, 0)), frame: 'head' };
  P.umbrella = { geo: mergeGeometries([g(new THREE.CylinderGeometry(0.01, 0.01, 1.0, 4).translate(0, 0.45, 0), '#3a2f25'), g(new THREE.ConeGeometry(0.52, 0.22, 10).translate(0, 0.98, 0))]), frame: 'handUp' };
  P.flag = { geo: flagGeometry('bd'), frame: 'handUp', mat: 'flag' };
  P.banner = { geo: flagGeometry('black'), frame: 'handUp', mat: 'flag' };
  {
    const parts = [];
    const cols = ['#d6261e', '#f4f1e8', '#e9b12c', '#d6261e', '#c41d4a'];
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, rr = i === 0 ? 0 : 0.06 + (i % 3) * 0.02;
      parts.push(g(new THREE.IcosahedronGeometry(0.04, 0).translate(Math.cos(a) * rr, 0.08 + (i % 2) * 0.02, Math.sin(a) * rr), cols[i % cols.length]));
    }
    parts.push(g(new THREE.ConeGeometry(0.06, 0.16, 6).rotateX(Math.PI).translate(0, 0.0, 0), '#3d7a2d'));
    P.flowers = { geo: mergeGeometries(parts), frame: 'handUp', mat: 'plain' };
  }
  P.staff = { geo: g(new THREE.CylinderGeometry(0.018, 0.022, 1.75, 5).translate(0, 0.35, 0)), frame: 'handUp' };
  P.spear = { geo: mergeGeometries([g(new THREE.CylinderGeometry(0.016, 0.02, 2.1, 5).translate(0, 0.55, 0), '#5a4330'), g(new THREE.ConeGeometry(0.035, 0.22, 5).translate(0, 1.7, 0), '#c8ccd0')]), frame: 'handUp', mat: 'plain' };
  P.book = { geo: g(new THREE.BoxGeometry(0.26, 0.05, 0.09).translate(0, 0.32, 0.15)), frame: 'hip' };
  P.bag = { geo: mergeGeometries([g(new THREE.BoxGeometry(0.06, 0.24, 0.22).translate(0.2, -0.02, 0.02)), g(new THREE.BoxGeometry(0.02, 0.62, 0.025).rotateZ(-0.62).translate(0.03, 0.27, 0.105))]), frame: 'hip' };
  return P;
}

let PARTS = null;

const _B = new THREE.Matrix4(), _H = new THREE.Matrix4(), _T = new THREE.Matrix4(), _M = new THREE.Matrix4(), _M2 = new THREE.Matrix4();
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
const _v = new THREE.Vector3();
const ONE = new THREE.Vector3(1, 1, 1);
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

function local(out, x, y, z, rx = 0, ry = 0, rz = 0) {
  _e.set(rx, ry, rz, 'YXZ');
  _q.setFromEuler(_e);
  return out.compose(_p.set(x, y, z), _q, ONE);
}

export function graphFromPaths(paths, snap = 0.8) {
  const nodes = [];
  const adj = [];
  const find = (x, z) => {
    for (let i = 0; i < nodes.length; i++) if (Math.hypot(nodes[i][0] - x, nodes[i][1] - z) < snap) return i;
    nodes.push([x, z]);
    adj.push([]);
    return nodes.length - 1;
  };
  for (const p of paths) {
    let prev = -1;
    for (const [x, z] of p) {
      const i = find(x, z);
      if (prev >= 0 && prev !== i) {
        if (!adj[prev].includes(i)) adj[prev].push(i);
        if (!adj[i].includes(prev)) adj[i].push(prev);
      }
      prev = i;
    }
  }
  return { nodes, adj };
}

export class Crowd {
  constructor(world) {
    this.world = world;
    this.agents = [];
    this.ims = {};
    this.r = rng(world.def.seed * 13 + 5 || 11);
    if (!PARTS) PARTS = buildParts();
  }

  add(spec) {
    const r = this.r;
    const o = spec.outfit;
    const a = {
      x: spec.x, z: spec.z, y: spec.y ?? this.world.groundAt(spec.x, spec.z),
      yaw: spec.yaw ?? r() * Math.PI * 2,
      s: spec.scale ?? 0.94 + r() * 0.12,
      o,
      b: spec.behavior || { type: 'stand' },
      talk: spec.talk || null,
      name: spec.name || null,
      speed: 0,
      phase: r() * 10,
      t: r() * 100,
      wait: 0,
      lane: (r() - 0.5) * 1.4,
      pose: {},
      slots: {},
      seed: r(),
      talking: false,
      attached: null,
      F: {
        hip: new THREE.Matrix4(), head: new THREE.Matrix4(), armL: new THREE.Matrix4(), armR: new THREE.Matrix4(),
        legL: new THREE.Matrix4(), legR: new THREE.Matrix4(), skirt: new THREE.Matrix4(), handUp: new THREE.Matrix4(),
      },
    };
    const b = a.b;
    b.speed = (b.speed ?? 1.15) * (0.88 + r() * 0.24);
    if (b.type === 'loop') {
      this._prepLoop(b);
      a.dist = (b.offset ?? r()) * b.total;
    }
    if (b.type === 'graph') {
      let best = 0, bd = Infinity;
      b.graph.nodes.forEach(([nx, nz], i) => {
        const d = Math.hypot(nx - a.x, nz - a.z);
        if (d < bd) (bd = d), (best = i);
      });
      a.node = best;
      a.prev = -1;
      a.target = best;
    }
    if (b.type === 'wander') a.target = null;
    this.agents.push(a);
    return a;
  }

  _prepLoop(b) {
    if (b._prepared) return;
    b._prepared = true;
    const pts = b.path;
    b.cum = [0];
    for (let i = 1; i < pts.length; i++) b.cum.push(b.cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    if (b.closed !== false) {
      const l = pts.length - 1;
      b.total = b.cum[l] + Math.hypot(pts[0][0] - pts[l][0], pts[0][1] - pts[l][1]);
    } else b.total = b.cum[b.cum.length - 1];
  }

  _loopPoint(b, d) {
    const pts = b.path;
    const n = pts.length;
    d = ((d % b.total) + b.total) % b.total;
    let i = 0;
    while (i < n - 1 && b.cum[i + 1] < d) i++;
    const a = pts[i], c = i + 1 < n ? pts[i + 1] : pts[0];
    const seg = (i + 1 < n ? b.cum[i + 1] : b.total) - b.cum[i] || 1e-6;
    const t = (d - b.cum[i]) / seg;
    return { x: a[0] + (c[0] - a[0]) * t, z: a[1] + (c[1] - a[1]) * t, dx: c[0] - a[0], dz: c[1] - a[1], i };
  }

  _partsFor(a) {
    const o = a.o;
    const list = ['torso', 'head', 'arm', 'hand', 'foot'];
    if (o.lower === 'skirt') list.push('skirt');
    else if (o.lower === 'coat') list.push('coat', 'leg');
    else if (o.lower === 'shorts') list.push('shorts', 'leg');
    else list.push('leg');
    if (o.head && o.head !== 'bald') list.push(o.head);
    if (o.hair !== false && o.head !== 'veil' && o.head !== 'turban' && o.head !== 'bald' && o.head !== 'helmet') list.push('hair');
    if (o.head === 'cap' || o.head === 'fez') list.push('hair');
    if (o.bun) list.push('bun');
    if (o.beard) list.push('beard');
    if (o.sash) list.push('sash');
    if (o.carry) list.push(o.carry);
    return [...new Set(list)];
  }

  _colorFor(a, part) {
    const o = a.o;
    switch (part) {
      case 'torso': return o.topBare ? o.skin : o.top;
      case 'head': case 'hand': return o.skin;
      case 'arm': return o.armsBare ? o.skin : o.sleeve || o.top;
      case 'leg': return o.legs || o.bottom;
      case 'foot': return o.feet || '#3a2a1e';
      case 'skirt': case 'shorts': case 'coat': return o.bottom;
      case 'hair': case 'bun': return o.hairColor || '#15110e';
      case 'beard': return o.beardColor || o.hairColor || '#1a1512';
      case 'sash': return o.sash;
      case 'turban': case 'cap': case 'fez': case 'helmet': case 'veil': return o.headColor || '#eeeeee';
      default: return o.carryColor || '#ffffff';
    }
  }

  finalize(scene) {
    const usage = {};
    for (const a of this.agents) {
      a.parts = this._partsFor(a);
      for (const p of a.parts) {
        const mult = PARTS[p].twin ? 2 : 1;
        a.slots[p] = [];
        for (let k = 0; k < mult; k++) a.slots[p].push((usage[p] = (usage[p] || 0) + 1) - 1);
      }
    }
    const mats = {
      body: getVColor('people', { roughness: 0.88 }),
      brass: getVColor('brass', { roughness: 0.35, metalness: 0.75 }),
      plain: getVColor('plain', { roughness: 0.7 }),
      flag: makeFlagMaterial(),
    };
    for (const [p, n] of Object.entries(usage)) {
      const def = PARTS[p];
      const im = new THREE.InstancedMesh(def.geo, mats[def.mat || 'body'], n);
      im.castShadow = true;
      im.receiveShadow = true;
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.name = 'crowd:' + p;
      this.ims[p] = im;
      scene.add(im);
    }
    const c = new THREE.Color();
    for (const a of this.agents)
      for (const p of a.parts)
        for (const slot of a.slots[p]) {
          const col = this._colorFor(a, p);
          c.set(col);
          this.ims[p].setColorAt(slot, c);
        }
    for (const im of Object.values(this.ims)) if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }

  // ------------------------------------------------------------ behaviour
  _moveToward(a, tx, tz, dt, speed) {
    const dx = tx - a.x, dz = tz - a.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) return d;
    const step = Math.min(d, speed * dt);
    a.x += (dx / d) * step;
    a.z += (dz / d) * step;
    a.yaw = angleLerp(a.yaw, Math.atan2(dx, dz), Math.min(1, dt * 6));
    return d;
  }

  _blockedByPlayer(a, player) {
    if (!player) return false;
    const dx = player.x - a.x, dz = player.z - a.z;
    const d = Math.hypot(dx, dz);
    if (d > 1.3) return false;
    const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw);
    return (dx * fx + dz * fz) / (d || 1) > 0.2;
  }

  update(dt, player) {
    const t = uTime.value;
    for (const a of this.agents) {
      a.t += dt;
      const b = a.b;
      let moving = false;
      if (a.attached) {
        // positioned by a vehicle/procession controller
        moving = a.attached.moving;
      } else if (a.talking && player) {
        a.yaw = angleLerp(a.yaw, Math.atan2(player.x - a.x, player.z - a.z), Math.min(1, dt * 5));
      } else if (a.wait > 0) {
        a.wait -= dt;
      } else if (b.type === 'loop') {
        if (!this._blockedByPlayer(a, player)) {
          a.dist += b.speed * dt;
          const p = this._loopPoint(b, a.dist);
          const len = Math.hypot(p.dx, p.dz) || 1;
          const lx = (-p.dz / len) * a.lane * (b.spread ?? 1), lz = (p.dx / len) * a.lane * (b.spread ?? 1);
          const nx = p.x + lx, nz = p.z + lz;
          a.yaw = angleLerp(a.yaw, Math.atan2(nx - a.x, nz - a.z), Math.min(1, dt * 5));
          a.x = nx;
          a.z = nz;
          moving = true;
          if (b.stops) {
            for (const s of b.stops) {
              if (p.i === s.i && a.lastStop !== s.i) {
                a.lastStop = s.i;
                a.wait = s.time * (0.7 + a.seed * 0.6);
                a.stopPose = s.pose;
                s.onStop?.(a);
              }
            }
            if (p.i !== a.lastStop && b.stops.every((s) => s.i !== p.i)) a.lastStop = -1;
          }
        }
      } else if (b.type === 'graph') {
        const tn = b.graph.nodes[a.target];
        const pn = b.graph.nodes[a.node];
        const sdx = tn[0] - pn[0], sdz = tn[1] - pn[1];
        const sl = Math.hypot(sdx, sdz) || 1;
        const tx = tn[0] + (-sdz / sl) * a.lane, tz = tn[1] + (sdx / sl) * a.lane;
        if (!this._blockedByPlayer(a, player)) {
          const d = this._moveToward(a, tx, tz, dt, b.speed);
          moving = true;
          if (d < 0.4) {
            const nb = b.graph.adj[a.target];
            const options = nb.filter((n) => n !== a.node);
            const next = options.length ? options[Math.floor(this.r() * options.length)] : nb[0] ?? a.target;
            a.node = a.target;
            a.target = next;
            if (this.r() < (b.pause ?? 0.12)) a.wait = 1.5 + this.r() * 4;
          }
        }
      } else if (b.type === 'wander') {
        if (!a.target) {
          const ang = this.r() * Math.PI * 2, rr = Math.sqrt(this.r()) * b.r;
          a.target = [b.x + Math.cos(ang) * rr, b.z + Math.sin(ang) * rr];
        }
        if (!this._blockedByPlayer(a, player)) {
          const d = this._moveToward(a, a.target[0], a.target[1], dt, b.speed * 0.8);
          moving = true;
          if (d < 0.3) {
            a.target = null;
            a.wait = 1 + this.r() * 5;
          }
        }
      }
      if (!a.attached) {
        const ground = this.world.terrainAt(a.x, a.z);
        const floor = this.world.col.floorAt(a.x, a.z, a.y, 0.6, 0.05);
        const target = Math.max(ground, floor);
        a.y += (target - a.y) * Math.min(1, dt * 12);
      }
      a.moving = moving;
      this._pose(a, moving, dt, t);
    }
    this._writeMatrices();
  }

  _pose(a, moving, dt, t) {
    const p = a.pose;
    const o = a.o;
    p.hip = 0; p.lean = 0; p.sway = 0; p.hp = 0; p.hy = 0; p.bob = 0;
    p.aLx = 0.05; p.aLz = 0.1; p.aRx = 0.05; p.aRz = -0.1;
    p.lLx = 0; p.lLz = 0.02; p.lRx = 0; p.lRz = -0.02; p.sk = 0;
    const kind = a.attached?.pose || (a.wait > 0 && a.stopPose) || (moving ? 'walk' : a.talking ? 'talk' : a.b.pose || 'idle');
    const breath = Math.sin(a.t * 1.6 + a.seed * 6);
    if (kind === 'walk' || kind === 'carry' || kind === 'pull') {
      const sp = a.attached?.speed ?? a.b.speed ?? 1.1;
      a.phase += dt * sp * 4.6 / a.s;
      const k = Math.min(1, sp / 1.2);
      const sn = Math.sin(a.phase);
      const amp = o.lower === 'skirt' ? 0.32 : 0.55;
      p.lLx = -sn * amp * k;
      p.lRx = sn * amp * k;
      p.aLx = sn * 0.45 * k;
      p.aRx = -sn * 0.45 * k;
      p.bob = (1 - Math.abs(Math.cos(a.phase))) * 0.035 * k;
      p.lean = 0.06 * k;
      p.sk = sn * 0.04;
      if (kind === 'pull') { p.aLx = -0.9; p.aRx = -0.9; p.lean = 0.25; }
    } else if (kind === 'talk') {
      p.aRx = -0.7 - 0.35 * (Math.sin(a.t * 3.1) * 0.5 + 0.5);
      p.aRz = -0.25;
      p.aLx = -0.25 + Math.sin(a.t * 2.2) * 0.2;
      p.hy = Math.sin(a.t * 0.7) * 0.25;
      p.hp = Math.sin(a.t * 2.4) * 0.05;
      p.lean = 0.02 * breath;
    } else if (kind === 'idle') {
      p.lean = 0.015 * breath;
      p.hy = Math.sin(a.t * 0.4 + a.seed * 9) * 0.5;
      p.aLz = 0.08 + breath * 0.02;
      p.aRz = -0.08 - breath * 0.02;
    } else if (kind === 'sit' || kind === 'work' || kind === 'read' || kind === 'pedal' || kind === 'ride') {
      p.hip = -0.43;
      p.lLx = -1.5; p.lRx = -1.5;
      p.lLz = 0.12; p.lRz = -0.12;
      if (kind === 'work') {
        p.aLx = -1.0 + Math.sin(a.t * 5 + a.seed) * 0.18;
        p.aRx = -1.0 + Math.sin(a.t * 5 + 1.6 + a.seed) * 0.18;
        p.aLz = -0.15; p.aRz = 0.15;
        p.hp = 0.35;
        p.lean = 0.2;
      } else if (kind === 'read') {
        p.aLx = -0.9; p.aRx = -0.9; p.aLz = -0.3; p.aRz = 0.3; p.hp = 0.4;
      } else if (kind === 'pedal') {
        p.hip = -0.2;
        p.phase = a.phase += dt * 5;
        p.lLx = -1.0 + Math.sin(a.phase) * 0.45;
        p.lRx = -1.0 - Math.sin(a.phase) * 0.45;
        p.aLx = -1.2; p.aRx = -1.2; p.lean = 0.15;
      } else if (kind === 'ride') {
        p.lLz = 0.5; p.lRz = -0.5; p.lLx = -0.5; p.lRx = -0.5; p.hip = -0.1;
      } else {
        p.hy = Math.sin(a.t * 0.5 + a.seed * 7) * 0.4;
        p.aLx = -0.5; p.aRx = -0.5;
      }
    } else if (kind === 'sitGround' || kind === 'meditate') {
      p.hip = -0.8;
      p.lLx = -1.45; p.lRx = -1.45; p.lLz = 1.0; p.lRz = -1.0;
      p.aLx = -0.7; p.aRx = -0.7; p.aLz = -0.35; p.aRz = 0.35;
      if (kind === 'meditate') { p.hp = 0.15; p.lean = 0; }
      else { p.hy = Math.sin(a.t * 0.5 + a.seed * 7) * 0.4; p.aRx = -0.9 + Math.sin(a.t * 2) * 0.2; }
    } else if (kind === 'row') {
      const s = Math.sin(a.t * 1.6 + a.seed * 5);
      p.aLx = -1.6 + s * 0.6; p.aRx = -1.4 + s * 0.6; p.aLz = -0.2; p.aRz = 0.2;
      p.lean = 0.15 + s * 0.12;
      p.lLx = -0.2; p.lRx = 0.25;
    } else if (kind === 'offer' || kind === 'bow') {
      p.lean = 0.45; p.hp = 0.3; p.aLx = -1.0; p.aRx = -1.0; p.aLz = -0.3; p.aRz = 0.3;
    } else if (kind === 'cheer') {
      p.aRx = -2.9 + Math.sin(a.t * 6) * 0.2; p.aRz = -0.2; p.aLx = -0.3;
      p.bob = Math.abs(Math.sin(a.t * 4)) * 0.03;
    } else if (kind === 'play') {
      // bat swing (cricket)
      const s = Math.sin(a.t * 2.2 + a.seed * 8);
      p.aRx = -1.2 + s * 0.9; p.aLx = -1.2 + s * 0.9; p.aLz = -0.4; p.aRz = 0.4; p.lean = 0.2;
    }
    // carried item arm overrides
    if (o.carry === 'pot' || o.carry === 'basket') { p.aRx = -2.75; p.aRz = 0.15; }
    else if (o.carry === 'umbrella' || o.carry === 'staff' || o.carry === 'spear') { p.aRx = Math.min(p.aRx, -0.75); p.aRz = -0.1; }
    else if (o.carry === 'flag' || o.carry === 'banner') { p.aRx = -1.9 + Math.sin(a.t * 3 + a.seed * 4) * 0.15; p.aRz = 0.05; }
    else if (o.carry === 'flowers') { p.aRx = -0.95; p.aRz = 0.3; p.aLx = -0.9; p.aLz = -0.3; }
    else if (o.carry === 'book' && kind !== 'read') { p.aRx = -1.0; p.aRz = 0.35; }
  }

  _writeMatrices() {
    const ims = this.ims;
    for (const a of this.agents) {
      const p = a.pose;
      _e.set(0, a.yaw, 0);
      _q.setFromEuler(_e);
      _B.compose(_p.set(a.x, a.y + p.bob * a.s, a.z), _q, _s.set(a.s, a.s, a.s));
      // hips / torso
      _H.multiplyMatrices(_B, local(_T, 0, 0.92 + p.hip, 0, p.lean, 0, p.sway));
      const frames = a.F;
      frames.hip.copy(_H);
      frames.head.multiplyMatrices(_H, local(_T, 0, 0.5, 0, p.hp - p.lean * 0.6, p.hy, 0));
      frames.armL.multiplyMatrices(_H, local(_T, 0.205, 0.46, 0, p.aLx, 0, p.aLz));
      frames.armR.multiplyMatrices(_H, local(_T, -0.205, 0.46, 0, p.aRx, 0, p.aRz));
      frames.legL.multiplyMatrices(_B, local(_T, 0.085, 0.92 + p.hip, 0, p.lLx, 0, p.lLz));
      frames.legR.multiplyMatrices(_B, local(_T, -0.085, 0.92 + p.hip, 0, p.lRx, 0, p.lRz));
      frames.skirt.multiplyMatrices(_B, local(_T, 0, 0.93 + p.hip, 0, p.sk * 0.5 + (p.hip < -0.3 ? -0.9 : 0), 0, 0));
      // upright frame at right hand
      _v.set(0, -0.6, 0).applyMatrix4(frames.armR);
      _e.set(0, a.yaw, 0);
      _q.setFromEuler(_e);
      frames.handUp.compose(_v, _q, _s.set(a.s, a.s, a.s));
      for (const part of a.parts) {
        const def = PARTS[part];
        const slots = a.slots[part];
        const im = ims[part];
        if (def.twin) {
          const fa = def.frame === 'arm' ? frames.armL : frames.legL;
          const fb = def.frame === 'arm' ? frames.armR : frames.legR;
          im.setMatrixAt(slots[0], fa);
          im.setMatrixAt(slots[1], fb);
        } else {
          let f = frames[def.frame];
          if (part === 'skirt' && p.hip < -0.3) {
            // seated: shorten the skirt into a lap drape
            _M2.copy(f).multiply(_M.makeScale(1, 0.55, 1.25));
            f = _M2;
          }
          im.setMatrixAt(slots[0], f || ZERO);
        }
      }
    }
    for (const im of Object.values(ims)) im.instanceMatrix.needsUpdate = true;
  }

  /** Nearest talkable agent in front of the player. */
  nearestTalkable(px, pz, fx, fz, maxD = 3.2) {
    let best = null, bd = maxD;
    for (const a of this.agents) {
      if (!a.talk) continue;
      const dx = a.x - px, dz = a.z - pz;
      const d = Math.hypot(dx, dz);
      if (d > bd) continue;
      if ((dx * fx + dz * fz) / (d || 1) < 0.55) continue;
      best = a;
      bd = d;
    }
    return best;
  }

  density(px, pz, r = 14) {
    let n = 0;
    for (const a of this.agents) if (Math.abs(a.x - px) < r && Math.abs(a.z - pz) < r) n++;
    return Math.min(1, n / 18);
  }
}

function makeFlagMaterial() {
  const mat = getVColor('flagwave', { side: THREE.DoubleSide, roughness: 0.8 });
  if (!mat.userData.patched) {
    mat.userData.patched = true;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          if (transformed.y > 1.05) {
            float k = clamp(transformed.x / 0.6, 0.0, 1.0);
            float ph = uTime * 6.0 + transformed.x * 9.0;
            #ifdef USE_INSTANCING
              ph += instanceMatrix[3].x * 1.7 + instanceMatrix[3].z;
            #endif
            transformed.z += sin(ph) * 0.06 * k;
            transformed.y += cos(ph * 0.7) * 0.015 * k;
          }`
        );
    };
    mat.customProgramCacheKey = () => 'flagwave';
  }
  return mat;
}
