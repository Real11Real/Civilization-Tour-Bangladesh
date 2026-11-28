// Moving vehicles on paths: country boats, sail boats, Mughal bajra, paddle steamer,
// bullock carts, horse carriages, palanquins, cycle-rickshaws, CNGs, buses, cars, metro.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { colorize } from './Builder.js';
import { getVColor } from './materials.js';
import { angleLerp, rng } from '../core/util.js';

const g = (geo, c = '#ffffff') => colorize(geo, c);
const box = (w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0) => {
  const b = g(new THREE.BoxGeometry(w, h, d), c);
  b.rotateX(rx).rotateY(ry).rotateZ(rz);
  return b.translate(x, y, z);
};
const cyl = (rt, rb, h, x, y, z, c, seg = 10, rz = 0, rx = 0) => g(new THREE.CylinderGeometry(rt, rb, h, seg).rotateZ(rz).rotateX(rx).translate(x, y, z), c);

function hull(len, w, h, rise, color, deck = '#6a4a30') {
  const geo = new THREE.BoxGeometry(w, h, len, 4, 2, 18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const u = z / (len / 2);
    x *= 1 - u * u * 0.88;
    if (y < 0) x *= 0.55;
    y += rise * Math.pow(Math.abs(u), 3.2);
    pos.setXYZ(i, x, y + h / 2, z);
  }
  geo.computeVertexNormals();
  const c = g(geo, color);
  const col = c.attributes.color, p2 = c.attributes.position, n = c.attributes.normal;
  const dk = new THREE.Color(deck);
  for (let i = 0; i < p2.count; i++) if (n.getY(i) > 0.7) col.setXYZ(i, dk.r, dk.g, dk.b);
  return c;
}

function spokeWheel(r, color = '#5a3f28', spokes = 10, thick = 0.08) {
  const parts = [g(new THREE.TorusGeometry(r, thick * 0.6, 6, 20).rotateY(Math.PI / 2), color)];
  for (let i = 0; i < spokes; i++) parts.push(box(0.03, r * 2 * 0.95, 0.03, 0, 0, 0, color, (i / spokes) * Math.PI));
  parts.push(cyl(r * 0.15, r * 0.15, thick * 2, 0, 0, 0, color, 8, Math.PI / 2));
  return mergeGeometries(parts);
}

function tyre(r, w = 0.2) {
  return mergeGeometries([cyl(r, r, w, 0, 0, 0, '#1b1b1d', 14, Math.PI / 2), cyl(r * 0.55, r * 0.55, w + 0.02, 0, 0, 0, '#9a9a9a', 10, Math.PI / 2)]);
}

const MODELS = {
  boat() {
    return { body: mergeGeometries([hull(6.5, 1.5, 0.55, 0.7, '#4a3424'), g(new THREE.CylinderGeometry(0.72, 0.72, 2.2, 10, 1, true, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 0.5, -0.6), '#b8944f')]) };
  },
  sailboat() {
    const sail = g(new THREE.PlaneGeometry(3.2, 3.8, 6, 6), '#e2d2ae');
    const sp = sail.attributes.position;
    for (let i = 0; i < sp.count; i++) sp.setZ(i, Math.sin((sp.getY(i) / 3.8 + 0.5) * Math.PI) * 0.35);
    sail.computeVertexNormals();
    return {
      body: mergeGeometries([
        hull(10, 2.4, 0.8, 1.2, '#3f2c1e'),
        g(new THREE.CylinderGeometry(1.05, 1.05, 3.2, 10, 1, true, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 0.8, -2), '#a8844a'),
        cyl(0.07, 0.09, 6.5, 0, 3.6, 1.2, '#5a4330', 6),
        sail.translate(0, 4.2, 1.35),
        box(3.4, 0.08, 0.08, 0, 6.1, 1.3, '#5a4330'),
      ]),
      doubleSided: true,
    };
  },
  bajra() {
    const parts = [hull(13, 3, 0.9, 1.6, '#5a2a1a', '#7a4a2a')];
    parts.push(box(2.6, 2.0, 5.5, 0, 1.9, -1.5, '#b33a2a'));
    parts.push(box(2.9, 0.15, 6, 0, 2.95, -1.5, '#d9a944'));
    for (let i = 0; i < 5; i++) parts.push(box(0.25, 1.4, 0.05, 1.31, 1.75, -3.6 + i * 1.05, '#d9a944'), box(0.25, 1.4, 0.05, -1.31, 1.75, -3.6 + i * 1.05, '#d9a944'));
    parts.push(g(new THREE.SphereGeometry(1.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 3.0, -1.5), '#d9a944'));
    parts.push(g(new THREE.ConeGeometry(0.3, 1.6, 8).rotateX(-0.6).translate(0, 2.4, 6.4), '#2a6b8a'));
    parts.push(g(new THREE.SphereGeometry(0.32, 8, 6).translate(0, 3.1, 6.8), '#2a6b8a'));
    return { body: mergeGeometries(parts) };
  },
  steamer() {
    const parts = [hull(26, 5.5, 1.6, 1.0, '#1f1f22', '#8a6a4a')];
    parts.push(box(4.6, 2.2, 15, 0, 2.6, -1, '#efe9dc'));
    parts.push(box(5.0, 0.2, 15.8, 0, 3.75, -1, '#6a4a30'));
    parts.push(box(3.6, 1.8, 9, 0, 4.7, -2, '#f4f0e6'));
    parts.push(box(3.9, 0.15, 9.6, 0, 5.65, -2, '#6a4a30'));
    for (let i = 0; i < 12; i++) parts.push(box(0.06, 1.6, 0.06, 2.35, 2.6, -8 + i * 1.3, '#6a4a30'), box(0.06, 1.6, 0.06, -2.35, 2.6, -8 + i * 1.3, '#6a4a30'));
    parts.push(box(4.7, 0.5, 15, 0, 2.2, -1, '#2a3a5a'));
    parts.push(cyl(0.55, 0.6, 5, 0, 7.6, 1, '#1d1d1f'));
    parts.push(cyl(0.62, 0.62, 0.8, 0, 8.6, 1, '#b3202a'));
    // paddle wheel housings
    parts.push(g(new THREE.CylinderGeometry(2.2, 2.2, 1.0, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2).translate(3.1, 1.6, 1), '#efe9dc'));
    parts.push(g(new THREE.CylinderGeometry(2.2, 2.2, 1.0, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2).translate(-3.1, 1.6, 1), '#efe9dc'));
    return { body: mergeGeometries(parts), smoke: [0, 9.2, 1] };
  },
  cart() {
    const parts = [box(1.5, 0.12, 2.6, 0, 1.0, -0.3, '#7a5a3a')];
    parts.push(box(0.08, 0.5, 2.6, 0.72, 1.3, -0.3, '#6a4a30'), box(0.08, 0.5, 2.6, -0.72, 1.3, -0.3, '#6a4a30'));
    parts.push(box(0.1, 0.1, 2.4, 0.25, 0.95, 2.0, '#6a4a30'), box(0.1, 0.1, 2.4, -0.25, 0.95, 2.0, '#6a4a30'));
    parts.push(box(1.8, 0.1, 0.12, 0, 1.25, 3.1, '#6a4a30'));
    parts.push(g(new THREE.CylinderGeometry(0.9, 0.9, 2.4, 10, 1, true, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 1.3, -0.4), '#b8944f'));
    parts.push(box(1.0, 0.4, 0.8, 0, 1.25, -0.6, '#c9a96a'));
    return { body: mergeGeometries(parts), wheel: { geo: spokeWheel(0.62, '#4a3424', 10), list: [[0.85, 0.62, -0.3], [-0.85, 0.62, -0.3]], r: 0.62 }, animals: [['cow', 0.55, 3.4], ['cow', -0.55, 3.4]], rider: [0, 1.15, 2.1, 'sit'] };
  },
  carriage() {
    const parts = [box(1.5, 1.4, 2.2, 0, 1.75, -0.3, '#2a2420'), box(1.55, 0.1, 2.3, 0, 2.5, -0.3, '#111')];
    parts.push(box(1.52, 0.5, 0.8, 0, 1.95, -0.3, '#c9b37a'), box(0.05, 0.55, 1.6, 0.77, 2.0, -0.3, '#6a7a84'), box(0.05, 0.55, 1.6, -0.77, 2.0, -0.3, '#6a7a84'));
    parts.push(box(1.2, 0.1, 0.8, 0, 1.6, 1.25, '#2a2420'));
    parts.push(box(0.08, 0.08, 2.8, 0.4, 1.05, 2.4, '#4a3424'), box(0.08, 0.08, 2.8, -0.4, 1.05, 2.4, '#4a3424'));
    parts.push(box(1.7, 0.08, 0.08, 0, 1.05, 0.95, '#4a3424'));
    return { body: mergeGeometries(parts), wheel: { geo: spokeWheel(0.55, '#2a2420', 12, 0.06), list: [[0.85, 0.55, -1.0], [-0.85, 0.55, -1.0], [0.8, 0.42, 0.75], [-0.8, 0.42, 0.75]], r: 0.5 }, animals: [['horse', 0, 3.4]], rider: [0, 1.75, 1.25, 'sit'] };
  },
  palki() {
    const parts = [box(0.9, 0.9, 1.6, 0, 0.75, 0, '#8a1e1e'), box(0.05, 0.55, 0.9, 0.46, 0.8, 0, '#d9a944'), box(0.05, 0.55, 0.9, -0.46, 0.8, 0, '#d9a944')];
    parts.push(g(new THREE.CylinderGeometry(0.55, 0.55, 1.7, 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 1.2, 0), '#d9a944'));
    parts.push(cyl(0.045, 0.045, 4.2, 0, 1.25, 0, '#6a4a30', 6, 0, Math.PI / 2));
    return { body: mergeGeometries(parts), bearers: [[0, 1.8], [0, -1.8], [0, 1.2], [0, -1.2]] };
  },
  rickshaw() {
    const parts = [];
    // frame
    parts.push(box(0.06, 0.06, 1.8, 0, 0.55, 0.3, '#1b1b1d'));
    parts.push(box(1.1, 0.06, 0.08, 0, 0.38, -0.5, '#1b1b1d'));
    parts.push(box(0.08, 0.7, 0.08, 0, 0.75, 1.2, '#c0c0c0'));
    parts.push(box(0.6, 0.04, 0.04, 0, 1.12, 1.25, '#c0c0c0'));
    parts.push(box(0.22, 0.06, 0.3, 0, 0.95, 0.85, '#b3202a'));
    // passenger seat & panel
    parts.push(box(0.95, 0.18, 0.55, 0, 0.75, -0.45, '#ffffff'));
    parts.push(box(0.98, 0.6, 0.06, 0, 1.05, -0.74, '#ffffff'));
    parts.push(box(0.9, 0.3, 0.04, 0, 0.5, -0.78, '#1d4b8a'));
    parts.push(box(0.5, 0.18, 0.02, 0, 0.5, -0.81, '#e9b12c'));
    // hood
    parts.push(g(new THREE.SphereGeometry(0.62, 12, 8, 0, Math.PI, 0, Math.PI / 2).scale(0.85, 1.05, 0.9).rotateY(Math.PI).translate(0, 1.25, -0.45), '#ffffff'));
    parts.push(box(1.0, 0.04, 0.04, 0, 1.28, -0.05, '#f2f2f2'));
    for (let i = 0; i < 6; i++) parts.push(box(0.06, 0.12, 0.02, -0.4 + i * 0.16, 1.2, 0.05, ['#e9b12c', '#d63a2a', '#2a8a4a'][i % 3]));
    const wheels = [tyre(0.33, 0.06).translate(0, 0.33, 1.2), tyre(0.33, 0.06).translate(0.55, 0.33, -0.5), tyre(0.33, 0.06).translate(-0.55, 0.33, -0.5)];
    parts.push(...wheels);
    return { body: mergeGeometries(parts), puller: [0, 0.6, 0.85, 'pedal'], seats: [[0.18, 0.55, -0.42, 'sit'], [-0.18, 0.55, -0.42, 'sit']], tint: true };
  },
  cng() {
    const parts = [box(1.3, 1.2, 2.2, 0, 0.95, 0, '#2c8a3e'), box(1.32, 0.08, 2.3, 0, 1.6, -0.05, '#1b1b1d')];
    parts.push(box(1.2, 0.55, 0.05, 0, 1.15, 1.1, '#9fc6d8'));
    parts.push(box(0.05, 0.5, 1.5, 0.66, 1.15, -0.2, '#1b1b1d'), box(0.05, 0.5, 1.5, -0.66, 1.15, -0.2, '#1b1b1d'));
    parts.push(box(1.0, 0.12, 0.3, 0, 0.45, 1.1, '#1b1b1d'));
    parts.push(tyre(0.24, 0.14).translate(0, 0.24, 1.0), tyre(0.24, 0.14).translate(0.62, 0.24, -0.6), tyre(0.24, 0.14).translate(-0.62, 0.24, -0.6));
    return { body: mergeGeometries(parts) };
  },
  bus() {
    const parts = [box(2.5, 2.4, 10.5, 0, 1.75, 0, '#ffffff'), box(2.52, 0.9, 10.3, 0, 2.15, 0, '#1f2a33'), box(2.4, 1.0, 0.05, 0, 2.2, 5.26, '#5a7a8a')];
    parts.push(box(2.55, 0.25, 10.6, 0, 0.75, 0, '#222'));
    parts.push(box(2.5, 0.12, 10.5, 0, 2.98, 0, '#d9d9d9'));
    parts.push(box(2.1, 0.3, 0.06, 0, 3.0, 5.25, '#e9b12c'));
    [3.5, -3.5].forEach((z) => parts.push(tyre(0.5, 0.35).translate(1.15, 0.5, z), tyre(0.5, 0.35).translate(-1.15, 0.5, z)));
    return { body: mergeGeometries(parts), tint: true };
  },
  car() {
    const parts = [box(1.8, 0.7, 4.4, 0, 0.6, 0, '#ffffff'), box(1.6, 0.6, 2.2, 0, 1.2, -0.2, '#ffffff'), box(1.62, 0.45, 2.1, 0, 1.22, -0.2, '#1f2a33')];
    [1.4, -1.4].forEach((z) => parts.push(tyre(0.33, 0.24).translate(0.85, 0.33, z), tyre(0.33, 0.24).translate(-0.85, 0.33, z)));
    parts.push(box(1.6, 0.12, 0.05, 0, 0.75, 2.21, '#f4f0d0'));
    return { body: mergeGeometries(parts), tint: true };
  },
  train() {
    const cars = [];
    for (let i = 0; i < 6; i++) {
      const z = -i * 20;
      cars.push(box(3.0, 3.3, 19.4, 0, 2.0, z, '#f2f2f0'));
      cars.push(box(3.02, 0.9, 19.0, 0, 2.6, z, '#26313a'));
      cars.push(box(3.04, 0.22, 19.4, 0, 1.75, z, '#0a6b45'));
      cars.push(box(3.04, 0.1, 19.4, 0, 1.55, z, '#c0262f'));
      cars.push(box(2.6, 0.3, 19, 0, 0.3, z, '#3a3a3a'));
      if (i === 0) cars.push(box(2.8, 1.6, 0.4, 0, 2.6, 9.7, '#26313a'));
    }
    return { body: mergeGeometries(cars) };
  },
};

export class Path {
  constructor(points, { closed = true, pingpong = false } = {}) {
    this.pts = points;
    this.closed = closed;
    this.pingpong = pingpong;
    this.cum = [0];
    for (let i = 1; i < points.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    this.open = this.cum[this.cum.length - 1];
    this.total = closed ? this.open + Math.hypot(points[0][0] - points[points.length - 1][0], points[0][1] - points[points.length - 1][1]) : this.open;
  }

  _raw(d) {
    const pts = this.pts, n = pts.length;
    let i = 0;
    while (i < n - 1 && this.cum[i + 1] < d) i++;
    const a = pts[i], b = i + 1 < n ? pts[i + 1] : pts[0];
    const seg = (i + 1 < n ? this.cum[i + 1] : this.total) - this.cum[i] || 1e-6;
    const t = Math.min(1, Math.max(0, (d - this.cum[i]) / seg));
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }

  at(d) {
    let dir = 1;
    if (this.pingpong) {
      const L = this.total;
      const m = ((d % (2 * L)) + 2 * L) % (2 * L);
      if (m > L) {
        d = 2 * L - m;
        dir = -1;
      } else d = m;
    } else d = ((d % this.total) + this.total) % this.total;
    const p = this._raw(d);
    const q = this._raw(this.pingpong ? Math.min(this.total, Math.max(0, d + dir * 1.5)) : (d + 1.5) % this.total);
    let yaw = Math.atan2(q[0] - p[0], q[1] - p[1]);
    if (this.pingpong && dir < 0) yaw = Math.atan2(q[0] - p[0], q[1] - p[1]);
    return { x: p[0], z: p[1], yaw };
  }
}

const _m = new THREE.Matrix4(), _w = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _v = new THREE.Vector3();

export class Vehicles {
  constructor(world) {
    this.world = world;
    this.list = [];
    this.fleets = {};
    this.r = rng((world.def.seed || 5) * 3 + 9);
  }

  /**
   * opts: { path: Path, d, speed, water: bool, y, tint, riders:[agent], puller: agent, bearers:[agents] }
   */
  add(model, opts) {
    if (!this.fleets[model]) this.fleets[model] = { def: MODELS[model](), list: [] };
    const f = this.fleets[model];
    const v = {
      model, path: opts.path, d: opts.d ?? this.r() * opts.path.total, speed: opts.speed ?? 3, baseSpeed: opts.speed ?? 3,
      water: !!opts.water, y: opts.y, tint: opts.tint || '#ffffff', idx: f.list.length, wheelAngle: 0, x: 0, z: 0, yaw: 0,
      riders: opts.riders || [], puller: opts.puller || null, bearers: opts.bearers || [], animals: [], phase: this.r() * 10,
      brake: opts.brake ?? !opts.water, scale: opts.scale ?? 1, smoke: null,
    };
    if (f.def.animals && this.world.herd) {
      for (const [sp, ox, oz] of f.def.animals) {
        const a = this.world.herd.add(sp, 0, 0, { behavior: { type: 'attached' } });
        a.attached = { moving: true };
        v.animals.push({ a, ox, oz });
      }
    }
    if (f.def.smoke && this.world.fx) v.smoke = this.world.fx.emitter({ x: 0, y: 0, z: 0, rate: 9, size: 3.2, color: '#4a4a4a', rise: 1.6, life: 6, spread: 0.4 });
    f.list.push(v);
    this.list.push(v);
    return v;
  }

  finalize(scene) {
    for (const [model, f] of Object.entries(this.fleets)) {
      const mat = getVColor('veh:' + model, { roughness: 0.7, side: f.def.doubleSided ? THREE.DoubleSide : THREE.FrontSide });
      f.im = new THREE.InstancedMesh(f.def.body, mat, f.list.length);
      f.im.castShadow = true;
      f.im.receiveShadow = true;
      f.im.frustumCulled = false;
      const c = new THREE.Color();
      f.list.forEach((v, i) => f.im.setColorAt(i, c.set(v.tint)));
      if (f.im.instanceColor) f.im.instanceColor.needsUpdate = true;
      scene.add(f.im);
      if (f.def.wheel) {
        f.wim = new THREE.InstancedMesh(f.def.wheel.geo, getVColor('wheel', { roughness: 0.8 }), f.list.length * f.def.wheel.list.length);
        f.wim.castShadow = true;
        f.wim.frustumCulled = false;
        scene.add(f.wim);
      }
    }
  }

  update(dt, t, player) {
    for (const v of this.list) {
      const f = this.fleets[v.model];
      // brake for the player
      let target = v.baseSpeed;
      if (v.brake && player) {
        const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
        const dx = player.x - v.x, dz = player.z - v.z;
        const ahead = dx * fx + dz * fz;
        const side = Math.abs(dx * fz - dz * fx);
        if (ahead > 0 && ahead < 7 && side < 2.2) target = 0;
      }
      v.speed += (target - v.speed) * Math.min(1, dt * 2.5);
      v.d += v.speed * dt;
      const p = v.path.at(v.d);
      v.x = p.x;
      v.z = p.z;
      v.yaw = angleLerp(v.yaw, p.yaw, Math.min(1, dt * 4));
      let y = v.y ?? this.world.terrainAt(p.x, p.z);
      let roll = 0, pitch = 0;
      if (v.water) {
        y = this.world.waterLevel + (v.y ?? 0) + Math.sin(t * 1.3 + v.phase) * 0.06;
        roll = Math.sin(t * 0.9 + v.phase) * 0.03;
        pitch = Math.sin(t * 0.7 + v.phase * 2) * 0.015;
      }
      _e.set(pitch, v.yaw, roll, 'YXZ');
      _q.setFromEuler(_e);
      _w.compose(_p.set(p.x, y, p.z), _q, _s.set(v.scale, v.scale, v.scale));
      f.im.setMatrixAt(v.idx, _w);
      if (f.wim) {
        v.wheelAngle += (v.speed * dt) / f.def.wheel.r;
        f.def.wheel.list.forEach(([wx, wy, wz], k) => {
          _e.set(v.wheelAngle, 0, 0);
          _q.setFromEuler(_e);
          _m.compose(_p.set(wx, wy, wz), _q, _s.set(1, 1, 1));
          f.wim.setMatrixAt(v.idx * f.def.wheel.list.length + k, _m.premultiply(_w));
        });
      }
      const moving = v.speed > 0.2;
      const place = (agent, ox, oy, oz, pose) => {
        _v.set(ox, oy, oz).applyMatrix4(_w);
        agent.x = _v.x;
        agent.z = _v.z;
        agent.y = _v.y;
        agent.yaw = v.yaw;
        agent.attached = { pose: pose === 'pedal' && !moving ? 'sit' : pose, moving, speed: v.speed };
      };
      if (v.puller && f.def.puller) place(v.puller, ...f.def.puller);
      if (f.def.rider && v.riders[0]) place(v.riders[0], ...f.def.rider);
      if (f.def.seats) v.riders.forEach((a, i) => f.def.seats[i] && place(a, ...f.def.seats[i]));
      if (f.def.bearers) {
        v.bearers.forEach((a, i) => {
          const [bx, bz] = f.def.bearers[i];
          _v.set(bx + (i % 2 ? 0.25 : -0.25), 0, bz).applyMatrix4(_w);
          a.x = _v.x;
          a.z = _v.z;
          a.y = this.world.terrainAt(a.x, a.z);
          a.yaw = v.yaw;
          a.attached = { pose: moving ? 'walk' : 'idle', moving, speed: v.speed };
        });
      }
      if (v.riders.length && !f.def.seats && !f.def.rider) v.riders.forEach((a, i) => place(a, 0, v.water ? 0.55 : 0.5, (i - (v.riders.length - 1) / 2) * 1.6, a.ridePose || (v.water ? 'row' : 'sit')));
      for (const an of v.animals) {
        _v.set(an.ox, 0, an.oz).applyMatrix4(_w);
        an.a.x = _v.x;
        an.a.z = _v.z;
        an.a.y = this.world.terrainAt(an.a.x, an.a.z);
        an.a.yaw = v.yaw;
        an.a.attached = { moving, speed: v.speed };
      }
      if (v.smoke && f.def.smoke) {
        _v.set(...f.def.smoke).applyMatrix4(_w);
        v.smoke.x = _v.x;
        v.smoke.y = _v.y;
        v.smoke.z = _v.z;
      }
    }
    for (const f of Object.values(this.fleets)) {
      f.im.instanceMatrix.needsUpdate = true;
      if (f.wim) f.wim.instanceMatrix.needsUpdate = true;
    }
  }
}
