// Geometry batching builder: every static piece is transformed into world
// space, tinted with vertex colours and merged per material => few draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getMaterial } from './materials.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();

export function colorize(geom, color) {
  const g = geom.index ? geom.toNonIndexed() : geom;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
  const n = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (!g.attributes.normal) g.computeVertexNormals();
  _c.set(color ?? '#ffffff');
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    col[i * 3] = _c.r;
    col[i * 3 + 1] = _c.g;
    col[i * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.morphAttributes = {};
  return g;
}

export function xform(geom, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _e.set(rx, ry, rz, 'YXZ');
  _q.setFromEuler(_e);
  _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
  geom.applyMatrix4(_m);
  return geom;
}

/** Roof from a bottom rectangle to a top rectangle (pyramid / hip / flat-top), optional curved eaves. */
export function frustumRoof(w, d, h, { tw = 0, td = 0, curve = 0, seg = 8 } = {}) {
  const pos = [];
  const bottom = (u, side) => {
    // perimeter param for each side: returns [x,z]
    const hw = w / 2, hd = d / 2;
    if (side === 0) return [-hw + u * w, hd];
    if (side === 1) return [hw, hd - u * d];
    if (side === 2) return [hw - u * w, -hd];
    return [-hw, -hd + u * d];
  };
  const top = (u, side) => {
    const hw = tw / 2, hd = td / 2;
    if (side === 0) return [-hw + u * tw, hd];
    if (side === 1) return [hw, hd - u * td];
    if (side === 2) return [hw - u * tw, -hd];
    return [-hw, -hd + u * td];
  };
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < seg; i++) {
      const u0 = i / seg, u1 = (i + 1) / seg;
      const b0 = bottom(u0, side), b1 = bottom(u1, side);
      const t0 = top(u0, side), t1 = top(u1, side);
      const droop0 = curve * (2 * u0 - 1) ** 2, droop1 = curve * (2 * u1 - 1) ** 2;
      const lift0 = -curve * (1 - (2 * u0 - 1) ** 2) * 0.35, lift1 = -curve * (1 - (2 * u1 - 1) ** 2) * 0.35;
      const yb0 = -droop0 - lift0 * 0, yb1 = -droop1 - lift1 * 0;
      pos.push(b0[0], yb0, b0[1], b1[0], yb1, b1[1], t1[0], h, t1[1]);
      pos.push(b0[0], yb0, b0[1], t1[0], h, t1[1], t0[0], h, t0[1]);
    }
  }
  if (tw > 0 && td > 0) {
    const hw = tw / 2, hd = td / 2;
    pos.push(-hw, h, hd, hw, h, hd, hw, h, -hd, -hw, h, hd, hw, h, -hd, -hw, h, -hd);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Bengali "do-chala": two-slope roof with curved ridge & eaves. Ridge along local x. */
export function dochalaRoof(w, d, h, { curve = 0.35, seg = 10, thick = 0.12 } = {}) {
  const pos = [];
  const hw = w / 2, hd = d / 2;
  for (let i = 0; i < seg; i++) {
    const u0 = i / seg, u1 = (i + 1) / seg;
    const x0 = -hw + u0 * w, x1 = -hw + u1 * w;
    const c0 = curve * (2 * u0 - 1) ** 2, c1 = curve * (2 * u1 - 1) ** 2;
    for (const s of [1, -1]) {
      // ridge (h - c) to eave (-c)
      const a = [x0, h - c0, 0], b = [x1, h - c1, 0], cc = [x1, -c1 * 1.4, s * hd], dd = [x0, -c0 * 1.4, s * hd];
      if (s > 0) pos.push(...a, ...dd, ...cc, ...a, ...cc, ...b);
      else pos.push(...a, ...b, ...cc, ...a, ...cc, ...dd);
      // underside (thickness)
      const a2 = [x0, h - c0 - thick, 0], b2 = [x1, h - c1 - thick, 0], cc2 = [x1, -c1 * 1.4 - thick, s * hd], dd2 = [x0, -c0 * 1.4 - thick, s * hd];
      if (s > 0) pos.push(...a2, ...cc2, ...dd2, ...a2, ...b2, ...cc2);
      else pos.push(...a2, ...cc2, ...b2, ...a2, ...dd2, ...cc2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Height of an arch above its springing line. */
export function archRise(kind, w) {
  if (kind === 'flat') return 0;
  if (kind === 'pointed') return 0.707 * w;
  return w / 2;
}

/** Arch outline points (for spandrels): from left spring to right spring. */
export function archPoints(c, w, spring, kind = 'round', n = 10) {
  const pts = [];
  const r = w / 2;
  if (kind === 'flat') {
    for (let i = 0; i <= n; i++) pts.push([c - r + (i / n) * w, spring]);
    return pts;
  }
  if (kind === 'pointed') {
    const R = 1.5 * r;
    const th = Math.acos((r - R) / R);
    const half = Math.ceil(n / 2);
    for (let i = 0; i <= half; i++) {
      const a = Math.PI - (i / half) * (Math.PI - th);
      pts.push([c - r + R + Math.cos(a) * R, spring + Math.sin(a) * R]);
    }
    for (let i = half - 1; i >= 0; i--) {
      const a = Math.PI - (i / half) * (Math.PI - th);
      pts.push([c + r - R - Math.cos(a) * R, spring + Math.sin(a) * R]);
    }
    return pts;
  }
  for (let i = 0; i <= n; i++) {
    const a = Math.PI - (i / n) * Math.PI;
    pts.push([c + Math.cos(a) * r, spring + Math.sin(a) * r]);
  }
  return pts;
}

export class Builder {
  constructor(scene, col) {
    this.scene = scene;
    this.col = col;
    this.groups = new Map();
    this.meshes = [];
  }

  push(mat, geom, color) {
    const g = colorize(geom, color);
    let arr = this.groups.get(mat);
    if (!arr) this.groups.set(mat, (arr = []));
    arr.push(g);
    return g;
  }

  /** Box with its base at y. */
  box(mat, w, h, d, x, y, z, { ry = 0, rx = 0, rz = 0, color, solid = true } = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(0, h / 2, 0);
    xform(g, x, y, z, ry, rx, rz);
    this.push(mat, g, color);
    if (solid && !rx && !rz) this.col.addBox(x, z, w, d, ry, y, y + h);
    return this;
  }

  cyl(mat, rt, rb, h, x, y, z, { seg = 16, color, solid = true, ry = 0, sx = 1, sz = 1, open = false } = {}) {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
    g.translate(0, h / 2, 0);
    xform(g, x, y, z, ry, 0, 0, sx, 1, sz);
    this.push(mat, g, color);
    if (solid) this.col.addCircle(x, z, Math.max(rt, rb) * Math.max(sx, sz), y, y + h);
    return this;
  }

  sphere(mat, r, x, y, z, { color, ws = 16, hs = 12, sy = 1, sx = 1, sz = 1, thetaLen = Math.PI, ry = 0 } = {}) {
    const g = new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, 0, thetaLen);
    xform(g, x, y, z, ry, 0, 0, sx, sy, sz);
    this.push(mat, g, color);
    return this;
  }

  dome(mat, r, x, y, z, { color, seg = 20, sy = 1, sx = 1, sz = 1, finial = null, finialColor } = {}) {
    const g = new THREE.SphereGeometry(r, seg, Math.max(6, seg / 2), 0, Math.PI * 2, 0, Math.PI / 2);
    xform(g, x, y, z, 0, 0, 0, sx, sy, sz);
    this.push(mat, g, color);
    if (finial) {
      const top = y + r * sy;
      this.cyl(finial, 0.02 * r + 0.03, 0.05 * r + 0.04, r * 0.35, x, top - 0.05, z, { seg: 8, color: finialColor, solid: false });
      this.sphere(finial, 0.08 * r + 0.06, x, top + r * 0.18, z, { color: finialColor, ws: 8, hs: 6 });
      this.cyl(finial, 0.0, 0.05 * r + 0.04, r * 0.3, x, top + r * 0.22, z, { seg: 8, color: finialColor, solid: false });
    }
    return this;
  }

  cone(mat, r, h, x, y, z, { seg = 16, color, ry = 0, solid = false, open = false } = {}) {
    const g = new THREE.ConeGeometry(r, h, seg, 1, open);
    g.translate(0, h / 2, 0);
    xform(g, x, y, z, ry);
    this.push(mat, g, color);
    if (solid) this.col.addCircle(x, z, r, y, y + h);
    return this;
  }

  geom(mat, geometry, x = 0, y = 0, z = 0, { ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1, color } = {}) {
    xform(geometry, x, y, z, ry, rx, rz, sx, sy, sz);
    this.push(mat, geometry, color);
    return this;
  }

  /** Extrude a 2D polygon (local XY, x along wall) with thickness t (local z). */
  extrude(mat, pts, t, x, y, z, { ry = 0, color, holes = [] } = {}) {
    const shape = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
    for (const h of holes) shape.holes.push(new THREE.Path(h.map(([a, b]) => new THREE.Vector2(a, b))));
    const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 8 });
    g.translate(0, 0, -t / 2);
    xform(g, x, y, z, ry);
    this.push(mat, g, color);
    return this;
  }

  /**
   * Wall with arched openings. Local x runs along the wall (length len, centred at x,z),
   * openings: [{c, w, h, sill=0, kind}] where h is the opening apex height.
   */
  archWall(mat, len, h, t, x, y, z, { ry = 0, openings = [], color, solid = true, kind = 'round', trim, trimColor } = {}) {
    const ops = [...openings].sort((a, b) => a.c - b.c);
    let cursor = -len / 2;
    const cos = Math.cos(ry), sin = Math.sin(ry);
    const wx = (lx) => x + cos * lx;
    const wz = (lx) => z - sin * lx;
    const pier = (a, b) => {
      if (b - a < 0.01) return;
      const c = (a + b) / 2;
      this.box(mat, b - a, h, t, wx(c), y, wz(c), { ry, color, solid });
    };
    for (const o of ops) {
      const left = o.c - o.w / 2, right = o.c + o.w / 2;
      pier(cursor, left);
      const k = o.kind || kind;
      const spring = o.h - archRise(k, o.w);
      // spandrel above the opening
      const arch = archPoints(o.c, o.w, spring, k);
      const poly = [[left, h], [left, spring], ...arch.slice(1, -1), [right, spring], [right, h]];
      this.extrude(mat, poly.map(([a, b]) => [a, b]), t, x, y, z, { ry, color });
      if (solid) this.col.addBox(wx(o.c), wz(o.c), o.w, t, ry, y + spring, y + h);
      if (trim) {
        // decorative frame (slightly proud of the wall) around arch
        const fr = arch.map(([a, b]) => [a, b]);
        const outer = archPoints(o.c, o.w + 0.36, spring, k);
        const ring = [...outer, ...fr.reverse()];
        this.extrude(trim, ring, t + 0.08, x, y, z, { ry, color: trimColor });
      }
      if (o.sill) {
        this.box(mat, o.w, o.sill, t, wx(o.c), y, wz(o.c), { ry, color, solid });
      }
      cursor = right;
    }
    pier(cursor, len / 2);
    return this;
  }

  /** Straight staircase ascending along local +z from (x,y,z). */
  stairs(mat, w, rise, run, steps, x, y, z, { ry = 0, color } = {}) {
    const sr = rise / steps;
    const cos = Math.cos(ry), sin = Math.sin(ry);
    for (let i = 0; i < steps; i++) {
      const lz = (i + 0.5) * run;
      this.box(mat, w, sr * (i + 1), run, x + sin * lz, y, z + cos * lz, { ry, color });
    }
    return this;
  }

  /** Rectangular ring of walls (centre cx,cz) with optional gaps per side: gaps = {n:[w], s:[...]} */
  ringWall(mat, cx, cz, w, d, h, t, y = 0, { color, gaps = {} } = {}) {
    const side = (len, x, z, ry, gs) => {
      if (!gs || !gs.length) return this.box(mat, len, h, t, x, y, z, { ry, color });
      const ops = gs.map((g) => ({ c: g.c ?? 0, w: g.w, h: g.h ?? h + 1, kind: 'flat' }));
      return this.archWall(mat, len, h, t, x, y, z, { ry, color, openings: ops, kind: 'flat' });
    };
    side(w + t, cx, cz - d / 2, 0, gaps.n);
    side(w + t, cx, cz + d / 2, 0, gaps.s);
    side(d - t, cx - w / 2, cz, Math.PI / 2, gaps.w);
    side(d - t, cx + w / 2, cz, Math.PI / 2, gaps.e);
    return this;
  }

  build({ shadows = true } = {}) {
    for (const [mat, list] of this.groups) {
      if (!list.length) continue;
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, getMaterial(mat));
      mesh.castShadow = shadows;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.name = 'static:' + mat;
      this.scene.add(mesh);
      this.meshes.push(mesh);
    }
    this.groups.clear();
    return this.meshes;
  }
}
