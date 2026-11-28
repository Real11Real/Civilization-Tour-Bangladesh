// Instanced procedural flora of the Bengal delta: coconut & betel palms,
// mango/banyan/rain trees, shimul, debdaru, bamboo, banana, grass, reeds, lotus.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { colorize, xform } from './Builder.js';
import { getMaterial, getFoliage, getVColor } from './materials.js';
import { rng, fbm } from '../core/util.js';

const C = (h) => new THREE.Color(h);

function tint(geom, fn) {
  // per-vertex colour function (x,y,z) -> Color
  const pos = geom.attributes.position, col = geom.attributes.color;
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    fn(pos.getX(i), pos.getY(i), pos.getZ(i), c);
    col.setXYZ(i, c.r, c.g, c.b);
  }
  return geom;
}

function trunkAlong(points, r0, r1, color, seg = 7, rings = true) {
  const parts = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1];
    const t0 = i / (points.length - 1), t1 = (i + 1) / (points.length - 1);
    const len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r0 + (r1 - r0) * t1, r0 + (r1 - r0) * t0, len * 1.04, seg, 1, true);
    g.translate(0, len / 2, 0);
    const dir = b.clone().sub(a).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    g.applyQuaternion(q);
    g.translate(a.x, a.y, a.z);
    const c = C(color);
    if (rings && i % 2) c.multiplyScalar(0.82);
    parts.push(colorize(g, c));
  }
  return mergeGeometries(parts);
}

function blob(r, x, y, z, color, seed, detail = 1, sy = 0.8) {
  const g = colorize(new THREE.IcosahedronGeometry(r, detail), color);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    const n = 1 + fbm(vx * 1.3 + seed, vz * 1.3 + vy, 3) * 0.35;
    pos.setXYZ(i, vx * n, vy * n * sy, vz * n);
  }
  g.computeVertexNormals();
  g.translate(x, y, z);
  return g;
}

// ---------------------------------------------------------------- generators
const KINDS = {
  palm(seed) {
    const r = rng(seed);
    const h = 7 + r() * 5;
    const lean = 0.8 + r() * 2.2;
    const pts = [];
    for (let i = 0; i <= 9; i++) {
      const t = i / 9;
      pts.push(new THREE.Vector3(lean * t * t, h * t, lean * 0.3 * t * t));
    }
    const trunk = trunkAlong(pts, 0.17, 0.12, '#7d6a55');
    const top = pts[pts.length - 1];
    const leaves = [];
    const fronds = 11 + Math.floor(r() * 4);
    for (let f = 0; f < fronds; f++) {
      const ang = (f / fronds) * Math.PI * 2 + r() * 0.3;
      const len = 3.4 + r() * 1.2;
      const up = 0.35 + r() * 0.5;
      const pos = [];
      const seg = 9;
      for (let i = 0; i < seg; i++) {
        const t0 = i / seg, t1 = (i + 1) / seg;
        const p = (t) => [Math.cos(ang) * len * t, up * t * 2.2 - 2.8 * t * t * (0.6 + 0.4 * up), Math.sin(ang) * len * t];
        const a = p(t0), b = p(t1);
        const w = 0.9 * Math.sin(Math.PI * Math.min(1, t1 * 1.05)) + 0.15;
        const sx = -Math.sin(ang) * w, sz = Math.cos(ang) * w;
        const droop = -0.35 * w;
        // left & right leaflets as thin triangles
        pos.push(...a, ...b, b[0] + sx, b[1] + droop, b[2] + sz);
        pos.push(...a, b[0] - sx, b[1] + droop, b[2] - sz, ...b);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      const col = C('#4f7a2b').lerp(C('#7a9a35'), r());
      leaves.push(colorize(g, col).translate(top.x, top.y, top.z));
    }
    for (let k = 0; k < 4; k++) {
      const a = r() * Math.PI * 2;
      leaves.push(colorize(new THREE.SphereGeometry(0.16, 6, 5), '#6d7a2a').translate(top.x + Math.cos(a) * 0.25, top.y - 0.35, top.z + Math.sin(a) * 0.25));
    }
    return { trunk, leaves: mergeGeometries(leaves), radius: 0.3, trunkMat: 'bark' };
  },
  betel(seed) {
    const r = rng(seed);
    const h = 11 + r() * 4;
    const pts = [];
    for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector3(0.2 * Math.sin(i * 0.4 + seed), (h * i) / 8, 0));
    const trunk = trunkAlong(pts, 0.11, 0.08, '#8e8a7a', 6);
    const top = pts[pts.length - 1];
    const leaves = [];
    for (let f = 0; f < 8; f++) {
      const ang = (f / 8) * Math.PI * 2;
      const pos = [];
      const len = 2.2;
      for (let i = 0; i < 7; i++) {
        const t0 = i / 7, t1 = (i + 1) / 7;
        const p = (t) => [Math.cos(ang) * len * t, 0.9 * t - 1.6 * t * t, Math.sin(ang) * len * t];
        const a = p(t0), b = p(t1);
        const w = 0.5 * Math.sin(Math.PI * t1) + 0.1;
        const sx = -Math.sin(ang) * w, sz = Math.cos(ang) * w;
        pos.push(...a, ...b, b[0] + sx, b[1] - 0.25 * w, b[2] + sz, ...a, b[0] - sx, b[1] - 0.25 * w, b[2] - sz, ...b);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      leaves.push(colorize(g, C('#4c7a2e').lerp(C('#6e9440'), r())).translate(top.x, top.y, top.z));
    }
    return { trunk, leaves: mergeGeometries(leaves), radius: 0.2, trunkMat: 'bark' };
  },
  broadleaf(seed, opts = {}) {
    const r = rng(seed);
    const h = (opts.h || 5) + r() * 2.5;
    const spread = opts.spread || 3.4;
    const green = opts.green || ['#3f6b2a', '#56813a', '#2f5a24'];
    const parts = [];
    const trunkPts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.1, h * 0.4, 0.05), new THREE.Vector3(-0.1, h * 0.75, 0)];
    const trunk = [trunkAlong(trunkPts, opts.trunkR || 0.32, (opts.trunkR || 0.32) * 0.6, opts.bark || '#5a4636', 8, false)];
    for (let b = 0; b < 3; b++) {
      const a = r() * Math.PI * 2;
      trunk.push(trunkAlong([new THREE.Vector3(0, h * 0.55, 0), new THREE.Vector3(Math.cos(a) * spread * 0.55, h * 0.88, Math.sin(a) * spread * 0.55)], 0.14, 0.06, opts.bark || '#5a4636', 6, false));
    }
    const blobs = opts.blobs || 7;
    for (let i = 0; i < blobs; i++) {
      const a = (i / blobs) * Math.PI * 2 + r();
      const d = i === 0 ? 0 : spread * (0.35 + r() * 0.5);
      const col = C(green[Math.floor(r() * green.length)]);
      const g = blob(spread * (0.48 + r() * 0.25), Math.cos(a) * d, h + (r() - 0.3) * 1.4 - (d / spread) * 0.6, Math.sin(a) * d, col, seed + i, 1, opts.flat || 0.75);
      tint(g, (x, y, z, c) => {
        c.copy(col).multiplyScalar(0.65 + Math.max(0, (y - (h - spread * 0.4)) / (spread * 1.2)) * 0.55);
        if (opts.flowers && fbm(x * 2 + seed, z * 2 + y, 2) > 0.05) c.set(opts.flowers[Math.floor((x * 7 + z * 3 + 99) % opts.flowers.length)] || opts.flowers[0]);
      });
      parts.push(g);
    }
    if (opts.roots) {
      for (let k = 0; k < 14; k++) {
        const a = r() * Math.PI * 2, d = spread * (0.3 + r() * 0.6);
        const g = colorize(new THREE.CylinderGeometry(0.04, 0.06, h * 0.85, 4), opts.bark || '#5a4636');
        g.translate(Math.cos(a) * d, h * 0.42, Math.sin(a) * d);
        trunk.push(g);
      }
    }
    return { trunk: mergeGeometries(trunk), leaves: mergeGeometries(parts), radius: opts.trunkR ? opts.trunkR + 0.2 : 0.5, trunkMat: 'bark' };
  },
  mango(seed) {
    return KINDS.broadleaf(seed, { h: 4, spread: 3.6, green: ['#2b5222', '#34602a', '#244a1e'], blobs: 8 });
  },
  banyan(seed) {
    return KINDS.broadleaf(seed, { h: 6, spread: 8, green: ['#3b6327', '#47712f', '#2e5421'], blobs: 13, trunkR: 1.0, roots: true, flat: 0.6 });
  },
  raintree(seed) {
    return KINDS.broadleaf(seed, { h: 6.5, spread: 6, green: ['#5b8a3a', '#4f7d33', '#6a9645'], blobs: 10, trunkR: 0.45, flat: 0.5 });
  },
  shimul(seed) {
    return KINDS.broadleaf(seed, { h: 7, spread: 4, green: ['#7a5d3a', '#6b4e30'], blobs: 6, trunkR: 0.4, flat: 0.6, flowers: ['#d8321f', '#e8481e', '#c92a1a'] });
  },
  krishnachura(seed) {
    return KINDS.broadleaf(seed, { h: 5.5, spread: 5.5, green: ['#4d7a2c', '#5a8a33'], blobs: 9, trunkR: 0.35, flat: 0.5, flowers: ['#e2401c', '#f05a22', '#d93413'] });
  },
  debdaru(seed) {
    const r = rng(seed);
    const h = 13 + r() * 4;
    const trunk = trunkAlong([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, h, 0)], 0.22, 0.08, '#5b4a3a', 6, false);
    const parts = [];
    for (let i = 0; i < 9; i++) {
      const t = i / 9;
      const g = blob(1.5 * (1 - t * 0.75) + 0.3, 0, 2.5 + t * (h - 2), 0, C('#26491f').lerp(C('#3a6428'), r()), seed + i, 1, 1.3);
      parts.push(g);
    }
    return { trunk, leaves: mergeGeometries(parts), radius: 0.3, trunkMat: 'bark' };
  },
  bamboo(seed) {
    const r = rng(seed);
    const culms = [];
    const leaves = [];
    const n = 14 + Math.floor(r() * 8);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = r() * 1.2;
      const h = 8 + r() * 6;
      const lx = Math.cos(a) * (1.5 + r() * 2.5), lz = Math.sin(a) * (1.5 + r() * 2.5);
      const pts = [];
      for (let k = 0; k <= 6; k++) {
        const t = k / 6;
        pts.push(new THREE.Vector3(Math.cos(a) * d + lx * t * t, h * t, Math.sin(a) * d + lz * t * t));
      }
      culms.push(trunkAlong(pts, 0.06, 0.035, r() > 0.5 ? '#8a9a45' : '#a0a850', 5));
      for (let k = 2; k <= 6; k++) {
        const p = pts[k];
        leaves.push(blob(0.6 + r() * 0.5, p.x, p.y, p.z, C('#5f8a30').lerp(C('#7fa23c'), r()), seed + i * 10 + k, 0, 0.45));
      }
    }
    return { trunk: mergeGeometries(culms), leaves: mergeGeometries(leaves), radius: 1.1, trunkMat: 'bark' };
  },
  banana(seed) {
    const r = rng(seed);
    const h = 2.2 + r();
    const trunk = trunkAlong([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, h, 0)], 0.16, 0.12, '#7c8a4a', 7, false);
    const leaves = [];
    for (let f = 0; f < 8; f++) {
      const ang = (f / 8) * Math.PI * 2 + r() * 0.4;
      const len = 1.8 + r() * 0.8;
      const pos = [];
      const seg = 6;
      for (let i = 0; i < seg; i++) {
        const t0 = i / seg, t1 = (i + 1) / seg;
        const p = (t) => [Math.cos(ang) * len * t, 0.9 * t - 1.3 * t * t * t, Math.sin(ang) * len * t];
        const w0 = 0.32 * Math.sin(Math.PI * Math.min(0.98, t0 + 0.08)), w1 = 0.32 * Math.sin(Math.PI * Math.min(0.98, t1 + 0.08));
        const a = p(t0), b = p(t1);
        const s0 = [-Math.sin(ang) * w0, 0, Math.cos(ang) * w0], s1 = [-Math.sin(ang) * w1, 0, Math.cos(ang) * w1];
        const A = [a[0] + s0[0], a[1] - 0.05, a[2] + s0[2]], B = [b[0] + s1[0], b[1] - 0.05, b[2] + s1[2]];
        const A2 = [a[0] - s0[0], a[1] - 0.05, a[2] - s0[2]], B2 = [b[0] - s1[0], b[1] - 0.05, b[2] - s1[2]];
        pos.push(...a, ...b, ...B, ...a, ...B, ...A, ...a, ...A2, ...B2, ...a, ...B2, ...b);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      leaves.push(colorize(g, C('#6ea83a').lerp(C('#8cc04a'), r())).translate(0, h, 0));
    }
    return { trunk, leaves: mergeGeometries(leaves), radius: 0.25, trunkMat: 'bark' };
  },
  golpata(seed) {
    // nipa palm: fronds straight from the ground (Sundarbans edge)
    const r = rng(seed);
    const leaves = [];
    for (let f = 0; f < 9; f++) {
      const ang = (f / 9) * Math.PI * 2 + r() * 0.5;
      const len = 3.5 + r() * 1.5;
      const pos = [];
      for (let i = 0; i < 8; i++) {
        const t0 = i / 8, t1 = (i + 1) / 8;
        const p = (t) => [Math.cos(ang) * len * t * 0.55, len * t * 0.95 - 1.0 * t * t, Math.sin(ang) * len * t * 0.55];
        const a = p(t0), b = p(t1);
        const w = 0.45 * Math.sin(Math.PI * t1) + 0.08;
        const sx = -Math.sin(ang) * w, sz = Math.cos(ang) * w;
        pos.push(...a, ...b, b[0] + sx, b[1] - 0.2, b[2] + sz, ...a, b[0] - sx, b[1] - 0.2, b[2] - sz, ...b);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      leaves.push(colorize(g, C('#557f2c').lerp(C('#6f9a3a'), r())));
    }
    const trunk = colorize(new THREE.CylinderGeometry(0.15, 0.25, 0.4, 6).translate(0, 0.2, 0), '#5d5034');
    return { trunk, leaves: mergeGeometries(leaves), radius: 0.4, trunkMat: 'bark' };
  },
  shrub(seed) {
    const r = rng(seed);
    const parts = [];
    for (let i = 0; i < 3; i++) parts.push(blob(0.5 + r() * 0.4, (r() - 0.5) * 0.8, 0.45, (r() - 0.5) * 0.8, C('#3e6a2a').lerp(C('#5c8a3a'), r()), seed + i, 1, 0.8));
    const trunk = colorize(new THREE.CylinderGeometry(0.05, 0.07, 0.3, 5).translate(0, 0.15, 0), '#4a3a2a');
    return { trunk, leaves: mergeGeometries(parts), radius: 0, trunkMat: 'bark' };
  },
  flowerbed(seed) {
    const r = rng(seed);
    const parts = [];
    const cols = ['#e8b23a', '#d9452f', '#f2f0e8', '#e06aa0', '#f08a24'];
    for (let i = 0; i < 9; i++) {
      const x = (r() - 0.5) * 1.6, z = (r() - 0.5) * 1.6;
      parts.push(blob(0.28, x, 0.25, z, C('#3d6b2a'), seed + i, 0, 0.8));
      parts.push(colorize(new THREE.IcosahedronGeometry(0.11, 0), cols[Math.floor(r() * cols.length)]).translate(x, 0.5, z));
    }
    const trunk = colorize(new THREE.BoxGeometry(0.01, 0.01, 0.01), '#000');
    return { trunk, leaves: mergeGeometries(parts), radius: 0, trunkMat: 'bark' };
  },
  cypress(seed) {
    const r = rng(seed);
    const h = 5 + r() * 2;
    const trunk = trunkAlong([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, h * 0.4, 0)], 0.14, 0.1, '#5a4636', 6, false);
    const g = colorize(new THREE.ConeGeometry(0.9, h, 10, 4), '#2c4f26');
    g.translate(0, h / 2 + 0.4, 0);
    tint(g, (x, y, z, c) => c.set('#24461f').lerp(C('#3f6a2f'), y / (h + 0.4)));
    return { trunk, leaves: g, radius: 0.3, trunkMat: 'bark' };
  },
};

function grassGeometry(color1 = '#4e7a2c', color2 = '#9bb455', h = 0.45) {
  let g;
  const pos = [];
  for (let b = 0; b < 6; b++) {
    const a = (b / 6) * Math.PI * 2 + b;
    const ox = Math.cos(a) * 0.08, oz = Math.sin(a) * 0.08;
    const tilt = 0.12 + (b % 3) * 0.06;
    const w = 0.035;
    const tx = ox + Math.cos(a) * tilt, tz = oz + Math.sin(a) * tilt;
    pos.push(ox - Math.sin(a) * w, 0, oz + Math.cos(a) * w, ox + Math.sin(a) * w, 0, oz - Math.cos(a) * w, tx, h * (0.7 + (b % 2) * 0.4), tz);
  }
  g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  g = colorize(g, '#ffffff');
  const c1 = C(color1), c2 = C(color2);
  tint(g, (x, y, z, c) => c.copy(c1).lerp(c2, y / h));
  // grass normals point up for soft lighting
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}

function lotusGeometry() {
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const g = colorize(new THREE.CircleGeometry(0.35 + (i % 2) * 0.12, 12, 0.3, Math.PI * 1.85), '#3f7a35');
    g.rotateX(-Math.PI / 2);
    g.translate(Math.cos(i * 1.7) * 0.6, 0.02, Math.sin(i * 1.7) * 0.6);
    parts.push(g);
  }
  const f = colorize(new THREE.ConeGeometry(0.12, 0.22, 6, 1, true), '#f2a0c0');
  f.rotateX(Math.PI);
  f.translate(0.1, 0.2, 0.1);
  parts.push(f);
  return mergeGeometries(parts);
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

export class Vegetation {
  constructor(world) {
    this.world = world;
    this.lists = new Map(); // kind:variant -> [{x,y,z,s,ry}]
    this.meshes = [];
    this.r = rng(world.def.seed || 7);
  }

  add(kind, x, z, { s = 1, ry = null, variant = null, y = null, collide = true } = {}) {
    const v = variant ?? Math.floor(this.r() * (kind === 'banyan' ? 1 : 3));
    const key = kind + ':' + v;
    let arr = this.lists.get(key);
    if (!arr) this.lists.set(key, (arr = []));
    const yy = y ?? (kind === 'lotus' ? this.world.waterLevel + 0.03 : this.world.groundAt(x, z));
    arr.push({ x, y: yy, z, s, ry: ry ?? this.r() * Math.PI * 2 });
    if (collide && !['grass', 'reed', 'lotus', 'flowerbed', 'shrub'].includes(kind)) {
      const rad = { palm: 0.3, betel: 0.18, banyan: 1.2, bamboo: 1.2, banana: 0.25, golpata: 0.4 }[kind] ?? 0.45;
      this.world.col.addCircle(x, z, rad * s, yy - 1, yy + 6);
    }
    return this;
  }

  /** Scatter n of a kind in an area or by predicate. */
  scatter(kind, n, area, opts = {}) {
    const { filter, sMin = 0.8, sMax = 1.2, clear = 1.5 } = opts;
    let placed = 0, tries = 0;
    while (placed < n && tries < n * 12) {
      tries++;
      const x = area.x + (this.r() - 0.5) * area.w;
      const z = area.z + (this.r() - 0.5) * area.d;
      if (filter && !filter(x, z)) continue;
      if (this.world.groundAt(x, z) < this.world.waterLevel + 0.15 && kind !== 'reed' && kind !== 'lotus') continue;
      if (clear > 0 && this.world.col.occupied(x, z, clear)) continue;
      this.add(kind, x, z, { s: sMin + this.r() * (sMax - sMin) });
      placed++;
    }
    return this;
  }

  build(scene, quality) {
    const castShadows = quality.shadows;
    for (const [key, list] of this.lists) {
      const [kind, vs] = key.split(':');
      const variant = +vs;
      let parts;
      if (kind === 'grass' || kind === 'reed' || kind === 'paddy') {
        const geo =
          kind === 'reed' ? grassGeometry('#5a6a2a', '#b0a868', 1.4) : kind === 'paddy' ? grassGeometry('#4f8a2a', '#a8c84e', 0.7) : grassGeometry('#4a7228', variant === 1 ? '#a9b35a' : '#8fae4c', 0.4 + variant * 0.08);
        parts = [{ geo, mat: getFoliage('grass', { wind: kind === 'reed' ? 1.6 : 3 }), shadow: false }];
      } else if (kind === 'lotus') {
        parts = [{ geo: lotusGeometry(), mat: getVColor('lotus', { side: THREE.DoubleSide }), shadow: false }];
      } else {
        const gen = KINDS[kind](1000 + variant * 37 + kind.length * 13);
        parts = [
          { geo: gen.trunk, mat: getMaterial('bark'), shadow: castShadows },
          { geo: gen.leaves, mat: getFoliage('leaf', { wind: kind === 'bamboo' ? 1.2 : kind === 'shrub' || kind === 'flowerbed' ? 0.3 : 0.6 }), shadow: castShadows },
        ];
      }
      for (const p of parts) {
        const im = new THREE.InstancedMesh(p.geo, p.mat, list.length);
        list.forEach((it, i) => {
          _e.set(0, it.ry, 0);
          _q.setFromEuler(_e);
          _m.compose(_p.set(it.x, it.y - 0.05, it.z), _q, _s.set(it.s, it.s, it.s));
          im.setMatrixAt(i, _m);
        });
        im.instanceMatrix.needsUpdate = true;
        im.castShadow = p.shadow;
        im.receiveShadow = true;
        im.computeBoundingSphere();
        im.name = 'veg:' + key;
        scene.add(im);
        this.meshes.push(im);
      }
    }
  }
}

export { xform };
