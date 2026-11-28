// Particles & ambient life: smoke, fountains, birds, dust motes, falling petals, POI markers.
import * as THREE from 'three';
import { uTime } from '../core/engine.js';
import { rng } from '../core/util.js';

function softPointsMaterial({ additive = false, color = '#ffffff' } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uScale: { value: window.innerHeight * 0.5 } },
    vertexShader: /* glsl */ `
      attribute float aSize; attribute float aAlpha; attribute vec3 aColor;
      varying float vAlpha; varying vec3 vColor;
      uniform float uScale;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uScale / max(0.1, -mv.z);
        vAlpha = aAlpha; vColor = aColor;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vAlpha; varying vec3 vColor;
      void main(){
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        float a = smoothstep(0.5, 0.0, d) * vAlpha;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vColor, a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}

class ParticlePool {
  constructor(scene, max, opts) {
    this.max = max;
    this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3);
    this.size = new Float32Array(max);
    this.alpha = new Float32Array(max);
    this.color = new Float32Array(max * 3);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('aColor', new THREE.BufferAttribute(this.color, 3).setUsage(THREE.DynamicDrawUsage));
    this.mat = softPointsMaterial(opts);
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    scene.add(this.points);
    this.p = [];
    for (let i = 0; i < max; i++) this.p.push({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, s1: 1, a: 1, c: new THREE.Color(), g: 0 });
    this.cursor = 0;
  }

  spawn(x, y, z, vx, vy, vz, life, s0, s1, a, color, grav = 0) {
    const p = this.p[this.cursor];
    this.cursor = (this.cursor + 1) % this.max;
    Object.assign(p, { life, max: life, x, y, z, vx, vy, vz, s: s0, s1, a, g: grav });
    p.c.set(color);
  }

  update(dt) {
    for (let i = 0; i < this.max; i++) {
      const p = this.p[i];
      if (p.life <= 0) {
        this.alpha[i] = 0;
        continue;
      }
      p.life -= dt;
      p.vy -= p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const k = 1 - p.life / p.max;
      this.pos[i * 3] = p.x;
      this.pos[i * 3 + 1] = p.y;
      this.pos[i * 3 + 2] = p.z;
      this.size[i] = p.s + (p.s1 - p.s) * k;
      this.alpha[i] = p.a * Math.min(1, k * 6) * (1 - k);
      this.color[i * 3] = p.c.r;
      this.color[i * 3 + 1] = p.c.g;
      this.color[i * 3 + 2] = p.c.b;
    }
    for (const n of ['position', 'aSize', 'aAlpha', 'aColor']) this.geo.attributes[n].needsUpdate = true;
  }
}

function birdGeometry(color) {
  const pos = [
    // body
    0, 0, 0.25, 0.06, 0, -0.2, -0.06, 0, -0.2,
    // wings
    0, 0, 0.1, 0.55, 0.05, -0.05, 0, 0, -0.12,
    0, 0, 0.1, 0, 0, -0.12, -0.55, 0.05, -0.05,
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const c = new THREE.Color(color);
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(9).fill(0).flatMap(() => [c.r, c.g, c.b]), 3));
  return g;
}

export class Effects {
  constructor(world) {
    this.world = world;
    this.scene = world.scene;
    this.r = rng(77);
    this.smoke = new ParticlePool(this.scene, 700, {});
    this.glow = new ParticlePool(this.scene, 500, { additive: true });
    this.emitters = [];
    this.flocks = [];
    this.motes = null;
    this.petals = null;
    this.markers = [];
  }

  /** Continuous emitter (smoke/fire/fountain spray). Returns object whose x,y,z can move. */
  emitter({ x, y, z, rate = 6, size = 1.5, size1, color = '#8a8580', rise = 1, spread = 0.3, life = 4, kind = 'smoke', speed = 3, alpha = 0.35 }) {
    const e = { x, y, z, rate, size, size1: size1 ?? size * 2.5, color, rise, spread, life, kind, acc: 0, speed, alpha };
    this.emitters.push(e);
    return e;
  }

  fire(x, y, z, scale = 1) {
    this.emitter({ x, y, z, rate: 18 * scale, size: 0.6 * scale, size1: 0.1, color: '#ff8a2a', rise: 1.2, spread: 0.12 * scale, life: 0.8, kind: 'fire', alpha: 0.9 });
    this.emitter({ x, y: y + 0.6, z, rate: 5, size: 0.8 * scale, size1: 3 * scale, color: '#6a6560', rise: 1.0, spread: 0.2, life: 5, alpha: 0.25 });
  }

  fountain(x, y, z, h = 2.5) {
    this.emitter({ x, y, z, rate: 50, size: 0.18, size1: 0.12, color: '#d8eef5', rise: h, spread: 0.25, life: 1.3, kind: 'spray', speed: Math.sqrt(2 * 9.8 * h), alpha: 0.65 });
  }

  /** A circling flock. */
  flock({ x = 0, z = 0, y = 25, r = 40, n = 14, color = '#1a1a1a', speed = 0.25, size = 1 }) {
    const geo = birdGeometry(color);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float seed = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.11;
          transformed.y += sin(uTime * 9.0 + seed * 6.0) * abs(transformed.x) * 0.9;`
        );
    };
    mat.customProgramCacheKey = () => 'bird';
    const im = new THREE.InstancedMesh(geo, mat, n);
    im.frustumCulled = false;
    im.castShadow = false;
    this.scene.add(im);
    const birds = [];
    for (let i = 0; i < n; i++) birds.push({ a: this.r() * 6.28, rr: r * (0.6 + this.r() * 0.6), h: y + (this.r() - 0.5) * 8, sp: speed * (0.8 + this.r() * 0.4), ph: this.r() * 10 });
    this.flocks.push({ im, birds, x, z, size });
  }

  /** Floating dust / pollen / fireflies around the camera. */
  motesAround(count = 160, color = '#fff2c8', size = 0.12, additive = true) {
    this.motes = { count, color, size, list: [] };
    for (let i = 0; i < count; i++) this.motes.list.push({ x: (this.r() - 0.5) * 40, y: this.r() * 10, z: (this.r() - 0.5) * 40, ph: this.r() * 10 });
    this.motes.pool = additive ? this.glow : this.smoke;
  }

  /** Falling petals near given trees. */
  petalsAt(points, color = '#d8321f') {
    this.petals = { points, color, acc: 0 };
  }

  /** Floating discovery marker over a point of interest. */
  marker(x, y, z) {
    const grp = new THREE.Group();
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffb340', emissiveIntensity: 2.2, roughness: 0.3, metalness: 0.4 })
    );
    gem.scale.y = 1.5;
    grp.add(gem);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#ffcf6a', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 40), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -1.95;
    grp.add(ring);
    const beamMat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color('#ffcf6a') } },
      vertexShader: 'varying float vY; void main(){ vY = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);}',
      fragmentShader: 'uniform vec3 uColor; varying float vY; void main(){ gl_FragColor = vec4(uColor, (1.0 - vY) * 0.28); }',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 6, 12, 1, true), beamMat);
    beam.position.y = 1;
    grp.add(beam);
    grp.position.set(x, y + 2, z);
    this.scene.add(grp);
    const m = { grp, gem, ring, beam, base: y + 2, found: false };
    this.markers.push(m);
    return m;
  }

  setFound(m) {
    m.found = true;
    m.gem.material.color.set('#bff0d0');
    m.gem.material.emissive.set('#3fbf7f');
    m.gem.material.emissiveIntensity = 1.2;
    m.ring.material.color.set('#7fe0a8');
    m.beam.material.uniforms.uColor.value.set('#7fe0a8');
    m.gem.scale.setScalar(0.7);
    m.gem.scale.y = 1.05;
  }

  update(dt, t, cam) {
    // emitters
    for (const e of this.emitters) {
      e.acc += dt * e.rate;
      while (e.acc >= 1) {
        e.acc -= 1;
        const r = this.r;
        if (e.kind === 'spray') {
          const a = r() * 6.28, sp = e.speed * (0.92 + r() * 0.12);
          this.smoke.spawn(e.x, e.y, e.z, Math.cos(a) * e.spread, sp, Math.sin(a) * e.spread, e.life, e.size, e.size1, e.alpha, e.color, 9.8);
        } else if (e.kind === 'fire') {
          this.glow.spawn(e.x + (r() - 0.5) * e.spread, e.y, e.z + (r() - 0.5) * e.spread, (r() - 0.5) * 0.2, e.rise * (0.6 + r() * 0.6), (r() - 0.5) * 0.2, e.life * (0.6 + r() * 0.6), e.size, e.size1, e.alpha, r() < 0.4 ? '#ffd060' : e.color);
        } else {
          this.smoke.spawn(e.x + (r() - 0.5) * e.spread, e.y, e.z + (r() - 0.5) * e.spread, 0.25 + (r() - 0.5) * 0.3, e.rise * (0.7 + r() * 0.6), (r() - 0.5) * 0.3, e.life * (0.7 + r() * 0.5), e.size, e.size1, e.alpha, e.color);
        }
      }
    }
    // motes
    if (this.motes && cam) {
      const m = this.motes;
      for (const p of m.list) {
        const lx = ((p.x - cam.position.x + 20) % 40 + 40) % 40 - 20;
        const lz = ((p.z - cam.position.z + 20) % 40 + 40) % 40 - 20;
        p.x = cam.position.x + lx;
        p.z = cam.position.z + lz;
      }
      if (!m.acc) m.acc = 0;
      m.acc += dt;
      if (m.acc > 0.1) {
        m.acc = 0;
        for (let k = 0; k < 4; k++) {
          const p = m.list[Math.floor(this.r() * m.list.length)];
          const gy = this.world.terrainAt(p.x, p.z);
          m.pool.spawn(p.x, gy + 0.5 + this.r() * 4, p.z, (this.r() - 0.5) * 0.3, (this.r() - 0.3) * 0.15, (this.r() - 0.5) * 0.3, 5, m.size, m.size, 0.8, m.color);
        }
      }
    }
    if (this.petals) {
      this.petals.acc += dt;
      while (this.petals.acc > 0.12) {
        this.petals.acc -= 0.12;
        const [px, pz, ph] = this.petals.points[Math.floor(this.r() * this.petals.points.length)];
        this.smoke.spawn(px + (this.r() - 0.5) * 6, ph + this.r() * 2, pz + (this.r() - 0.5) * 6, 0.3 + (this.r() - 0.5) * 0.4, -0.7, (this.r() - 0.5) * 0.4, 7, 0.13, 0.13, 1, this.petals.color);
      }
    }
    this.smoke.update(dt);
    this.glow.update(dt);
    // birds
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    for (const f of this.flocks) {
      f.birds.forEach((b, i) => {
        b.a += b.sp * dt * (20 / b.rr);
        const x = f.x + Math.cos(b.a) * b.rr + Math.sin(t * 0.3 + b.ph) * 3;
        const z = f.z + Math.sin(b.a) * b.rr;
        const y = b.h + Math.sin(t * 0.5 + b.ph) * 2;
        e.set(0, -b.a, Math.sin(t + b.ph) * 0.2);
        q.setFromEuler(e);
        m4.compose(p.set(x, y, z), q, s.set(f.size, f.size, f.size));
        f.im.setMatrixAt(i, m4);
      });
      f.im.instanceMatrix.needsUpdate = true;
    }
    // markers
    for (const m of this.markers) {
      m.gem.rotation.y = t * 1.4;
      m.gem.position.y = Math.sin(t * 2 + m.base) * 0.15;
      const s2 = 1 + ((t * 0.8) % 1) * 0.6;
      m.ring.scale.setScalar(s2);
      m.ring.material.opacity = (m.found ? 0.25 : 0.55) * (1 - ((t * 0.8) % 1));
    }
  }

  onResize() {
    this.smoke.mat.uniforms.uScale.value = window.innerHeight * 0.5;
    this.glow.mat.uniforms.uScale.value = window.innerHeight * 0.5;
  }
}
