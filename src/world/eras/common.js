// Shared vernacular builders used by several eras: huts, stalls, pots, wells,
// ghats, fences, haystacks, lamp posts, and crowd helpers.
import * as THREE from 'three';
import { dochalaRoof, frustumRoof } from '../Builder.js';

export const rot = (x, z, ry, lx, lz) => [x + Math.cos(ry) * lx + Math.sin(ry) * lz, z - Math.sin(ry) * lx + Math.cos(ry) * lz];

/** Bengali village hut: mud or woven-bamboo walls, curved do-chala thatch roof. */
export function hut(ctx, x, z, o = {}) {
  const { b, world } = ctx;
  const { ry = 0, w = 5, d = 3.8, h = 2.3, wall = 'mud', roof = 'thatch', color, roofColor, plinth = 0.4, curve = 0.35, door = true, round = false } = o;
  const y = (o.y ?? world.terrainAt(x, z)) - 0.15;
  const P = (lx, lz) => rot(x, z, ry, lx, lz);
  if (round) {
    const r = w / 2;
    b.cyl('mudLight', r + 0.5, r + 0.6, plinth, x, y, z, { seg: 18, color: '#a88a66' });
    b.cyl(wall, r, r, h, x, y + plinth, z, { seg: 18, color });
    b.cone(roof, r + 1.0, r * 1.25, x, y + plinth + h - 0.1, z, { seg: 18, color: roofColor });
    const [dx, dz] = P(0, r - 0.05);
    b.box('woodDark', 0.9, 1.7, 0.12, dx, y + plinth, dz, { ry, solid: false, color: '#3a2a1c' });
    return;
  }
  b.box('mudLight', w + 0.9, plinth, d + 0.9, x, y, z, { ry, color: '#a88a66' });
  const y0 = y + plinth;
  const t = 0.22;
  // front wall with door
  const [fx, fz] = P(0, d / 2);
  if (door) b.archWall(wall, w, h, t, fx, y0, fz, { ry, color, kind: 'flat', openings: [{ c: o.doorX ?? 0, w: 0.95, h: 1.8 }] });
  else b.box(wall, w, h, t, fx, y0, fz, { ry, color });
  const [bx, bz] = P(0, -d / 2);
  b.box(wall, w, h, t, bx, y0, bz, { ry, color });
  const [lx, lz] = P(-w / 2 + t / 2, 0);
  b.box(wall, t, h, d - t, lx, y0, lz, { ry, color });
  const [rx, rz] = P(w / 2 - t / 2, 0);
  b.box(wall, t, h, d - t, rx, y0, rz, { ry, color });
  // floor inside
  b.box('mud', w - 0.3, 0.05, d - 0.3, x, y0 - 0.04, z, { ry, solid: false, color: '#8a6a4a' });
  // roof
  const rh = d * 0.42;
  const roofGeo = roof === 'tin' ? frustumRoof(w + 1.0, d + 1.3, rh, { tw: w * 0.85, td: 0.05, seg: 6 }) : dochalaRoof(w + 1.3, d + 1.6, rh, { curve, seg: 10, thick: 0.18 });
  b.geom(roof, roofGeo, x, y0 + h, z, { ry, color: roofColor });
  // gables
  for (const s of [-1, 1]) {
    const [gx, gz] = P((s * w) / 2 - (s * t) / 2, 0);
    b.extrude(wall, [[-d / 2, 0], [d / 2, 0], [0, rh * 0.92]], t, gx, y0 + h - 0.01, gz, { ry: ry + Math.PI / 2, color });
  }
  // interior collision ceiling (so the roof isn't walkable)
  world.col.addBox(x, z, w, d, ry, y0 + h, y0 + h + rh);
}

/** Open-sided thatched shed on bamboo posts (workshops, markets). */
export function shed(ctx, x, z, o = {}) {
  const { b, world } = ctx;
  const { ry = 0, w = 6, d = 4, h = 2.6, roof = 'thatch', roofColor, post = 'wood' } = o;
  const y = o.y ?? world.terrainAt(x, z);
  const P = (lx, lz) => rot(x, z, ry, lx, lz);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]]) {
    const [px, pz] = P((sx * w) / 2, (sz * d) / 2);
    b.cyl(post, 0.07, 0.08, h, px, y, pz, { seg: 6, color: '#8a6a44' });
  }
  b.geom(roof, dochalaRoof(w + 1.2, d + 1.4, d * 0.4, { curve: 0.3, seg: 8, thick: 0.15 }), x, y + h, z, { ry, color: roofColor });
  world.col.addBox(x, z, w, d, ry, y + h, y + h + 2);
}

export function stall(ctx, x, z, o = {}) {
  const { b, world, r } = ctx;
  const { ry = 0, w = 2.6, d = 1.6, cloth = '#c9473d', goods = ['#d98a3a', '#e8c24a', '#9a3a2a', '#5a8a3a'] } = o;
  const y = o.y ?? world.terrainAt(x, z);
  const P = (lx, lz) => rot(x, z, ry, lx, lz);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const [px, pz] = P((sx * w) / 2, (sz * d) / 2);
    b.cyl('wood', 0.04, 0.05, sz < 0 ? 2.4 : 2.1, px, y, pz, { seg: 5, color: '#9a7a54', solid: false });
  }
  b.box('cloth', w + 0.5, 0.05, d + 0.8, x, y + 2.25, z, { ry, rx: 0, color: cloth, solid: false });
  b.box('wood', w, 0.7, d * 0.7, x, y, z, { ry, color: '#8a6a44' });
  for (let i = 0; i < 7; i++) {
    const [gx, gz] = P((r() - 0.5) * (w - 0.4), (r() - 0.5) * (d * 0.5));
    if (r() < 0.5) b.sphere('paint', 0.13 + r() * 0.08, gx, y + 0.8, gz, { color: goods[Math.floor(r() * goods.length)], ws: 8, hs: 6, sy: 0.7 });
    else b.cone('paint', 0.22 + r() * 0.1, 0.25, gx, y + 0.7, gz, { color: goods[Math.floor(r() * goods.length)], seg: 8 });
  }
}

export function pots(ctx, x, z, n = 5, o = {}) {
  const { b, world, r } = ctx;
  const y = o.y ?? world.terrainAt(x, z);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, d = r() * (o.spread ?? 0.9);
    const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    const s = 0.18 + r() * 0.14;
    const c = o.color || (r() < 0.7 ? '#b5653a' : '#8a4a2a');
    b.sphere('mudLight', s, px, y + s * 0.85, pz, { color: c, ws: 10, hs: 8, sy: 0.9 });
    b.cyl('mudLight', s * 0.35, s * 0.45, s * 0.4, px, y + s * 1.55, pz, { seg: 8, color: c, solid: false });
  }
}

export function well(ctx, x, z) {
  const { b, world } = ctx;
  const y = world.terrainAt(x, z);
  b.cyl('brick', 0.95, 1.0, 0.75, x, y, z, { seg: 18 });
  b.cyl('basalt', 0.78, 0.78, 0.02, x, y + 0.7, z, { seg: 16, color: '#1a2a2a', solid: false });
  b.box('wood', 0.1, 1.6, 0.1, x - 0.85, y, z, { color: '#6a4a30', solid: false });
  b.box('wood', 0.1, 1.6, 0.1, x + 0.85, y, z, { color: '#6a4a30', solid: false });
  b.box('wood', 1.9, 0.1, 0.1, x, y + 1.6, z, { color: '#6a4a30', solid: false });
}

export function haystack(ctx, x, z, s = 1) {
  const { b, world } = ctx;
  const y = world.terrainAt(x, z);
  b.cyl('thatch', 0.9 * s, 1.0 * s, 1.4 * s, x, y, z, { seg: 12, color: '#d8b66a' });
  b.cone('thatch', 1.15 * s, 1.6 * s, x, y + 1.3 * s, z, { seg: 12, color: '#d8b66a' });
  b.cyl('wood', 0.04, 0.04, 0.8 * s, x, y + 2.7 * s, z, { seg: 4, color: '#6a4a30', solid: false });
}

export function fence(ctx, pts, o = {}) {
  const { b, world } = ctx;
  const { gap = 0.35, h = 1.2, color = '#a09050' } = o;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.floor(len / gap));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      b.cyl('bark', 0.035, 0.04, h * (0.9 + (k % 3) * 0.06), x, world.terrainAt(x, z), z, { seg: 5, color, solid: false });
    }
    const ry = Math.atan2(-(bz - az), bx - ax);
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    const y = world.terrainAt(mx, mz);
    b.box('bark', len, 0.05, 0.05, mx, y + h * 0.75, mz, { ry, color, solid: false });
    b.box('bark', len, 0.05, 0.05, mx, y + h * 0.35, mz, { ry, color, solid: false });
    world.col.addBox(mx, mz, len, 0.2, ry, y, y + h);
  }
}

/** Steps descending into water (ghat). Ascends along local +z from waterside. */
export function ghat(ctx, x, z, o = {}) {
  const { b } = ctx;
  const { ry = 0, w = 8, steps = 8, rise = 0.28, run = 0.5, mat = 'brick', y = -1.8 } = o;
  b.stairs(mat, w, steps * rise, run, steps, x, y, z, { ry });
  const [px, pz] = rot(x, z, ry, 0, steps * run + 1.5);
  b.box(mat, w, steps * rise, 3, px, y, pz, { ry });
  // side walls
  for (const s of [-1, 1]) {
    const [sx, sz] = rot(x, z, ry, (s * (w + 0.6)) / 2, (steps * run) / 2 + 0.75);
    b.box(mat, 0.6, steps * rise + 0.5, steps * run + 3, sx, y, sz, { ry });
  }
}

export function lampPost(ctx, x, z, o = {}) {
  const { b, world } = ctx;
  const y = world.terrainAt(x, z) + (o.y ?? 0);
  b.cyl('metal', 0.06, 0.1, 3.2, x, y, z, { seg: 8, color: '#2a2e2a' });
  b.box('metal', 0.32, 0.4, 0.32, x, y + 3.2, z, { color: '#2a2e2a', solid: false });
  b.box('paint', 0.26, 0.3, 0.26, x, y + 3.25, z, { color: '#fff0c0', solid: false });
  b.cone('metal', 0.28, 0.25, x, y + 3.6, z, { seg: 4, color: '#2a2e2a', ry: Math.PI / 4 });
}

export function bench(ctx, x, z, ry = 0, yOff = 0) {
  const { b, world } = ctx;
  const y = world.terrainAt(x, z) + yOff;
  b.box('wood', 1.8, 0.08, 0.45, x, y + 0.45, z, { ry, color: '#7a5a3a', solid: false });
  const [ax, az] = rot(x, z, ry, -0.75, 0), [bx, bz] = rot(x, z, ry, 0.75, 0);
  b.box('metal', 0.08, 0.45, 0.4, ax, y, az, { ry, color: '#2a2a2a', solid: false });
  b.box('metal', 0.08, 0.45, 0.4, bx, y, bz, { ry, color: '#2a2a2a', solid: false });
  world.col.addBox(x, z, 1.8, 0.45, ry, y, y + 0.5);
}

/** Spawn n agents of given kinds walking a graph. */
export function walkers(ctx, graph, n, kinds, o = {}) {
  const { crowd, dress, r } = ctx;
  const count = Math.round(n * (o.noScale ? 1 : ctx.density));
  for (let i = 0; i < count; i++) {
    const node = graph.nodes[Math.floor(r() * graph.nodes.length)];
    const kind = kinds[Math.floor(r() * kinds.length)];
    const child = kind === 'child';
    crowd.add({
      x: node[0] + (r() - 0.5) * 2, z: node[1] + (r() - 0.5) * 2,
      outfit: dress(r, kind, o.extra),
      scale: child ? 0.6 + r() * 0.15 : undefined,
      behavior: { type: 'graph', graph, speed: child ? 1.4 : o.speed ?? 1.1, pause: o.pause ?? 0.15 },
      talk: o.talk ? o.talk[i % o.talk.length] : null,
      name: o.name,
    });
  }
}

/** A small standing/talking group facing a centre. */
export function group(ctx, x, z, n, kinds, o = {}) {
  const { crowd, dress, r } = ctx;
  const list = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.4;
    const rr = o.radius ?? 0.9;
    const px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr;
    const kind = kinds[i % kinds.length];
    list.push(
      crowd.add({
        x: px, z: pz, y: o.y,
        yaw: Math.atan2(x - px, z - pz),
        outfit: dress(r, kind, o.extra),
        scale: kind === 'child' ? 0.62 + r() * 0.12 : undefined,
        behavior: { type: 'stand', pose: o.poses ? o.poses[i % o.poses.length] : i % 2 ? 'talk' : 'idle' },
        talk: o.talk && i === 0 ? o.talk : null,
        name: i === 0 ? o.name : null,
      })
    );
  }
  return list;
}

export function person(ctx, x, z, kind, o = {}) {
  const { crowd, dress, r } = ctx;
  return crowd.add({
    x, z, y: o.y,
    yaw: o.yaw ?? r() * 6.28,
    outfit: dress(r, kind, o.extra),
    scale: o.scale ?? (kind === 'child' ? 0.65 : undefined),
    behavior: o.behavior || { type: 'stand', pose: o.pose || 'idle' },
    talk: o.talk || null,
    name: o.name || null,
  });
}

/** A paved ribbon that follows the terrain (roads, paths, avenues). */
export function roadStrip(ctx, pts, width, mat, { color, lift = 0.04, step = 1.2, y = null } = {}) {
  const { b, world } = ctx;
  const samples = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(len / step));
    for (let k = 0; k < n; k++) samples.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  samples.push(pts[pts.length - 1]);
  const pos = [];
  const hw = width / 2;
  const edge = (i) => {
    const [x, z] = samples[i];
    const p = samples[Math.max(0, i - 1)], q = samples[Math.min(samples.length - 1, i + 1)];
    let dx = q[0] - p[0], dz = q[1] - p[1];
    const l = Math.hypot(dx, dz) || 1;
    dx /= l;
    dz /= l;
    const lx = x - dz * hw, lz = z + dx * hw, rx = x + dz * hw, rz = z - dx * hw;
    const h = (px, pz) => (y ?? world.terrainAt(px, pz)) + lift;
    return [lx, h(lx, lz), lz, rx, h(rx, rz), rz];
  };
  let prev = edge(0);
  for (let i = 1; i < samples.length; i++) {
    const cur = edge(i);
    const [l0x, l0y, l0z, r0x, r0y, r0z] = prev, [l1x, l1y, l1z, r1x, r1y, r1z] = cur;
    pos.push(l0x, l0y, l0z, r0x, r0y, r0z, r1x, r1y, r1z, l0x, l0y, l0z, r1x, r1y, r1z, l1x, l1y, l1z);
    prev = cur;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // make sure faces point up
  const n = g.attributes.normal;
  let flip = 0;
  for (let i = 0; i < n.count; i++) flip += n.getY(i);
  if (flip < 0) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      const x = p.getX(i + 1), yy = p.getY(i + 1), z = p.getZ(i + 1);
      p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
      p.setXYZ(i + 2, x, yy, z);
    }
    g.computeVertexNormals();
  }
  b.push(mat, g, color);
}

export function ring(n, rad, cx = 0, cz = 0, start = 0) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = start + (i / n) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * rad, cz + Math.sin(a) * rad]);
  }
  return pts;
}

export function rectPath(cx, cz, w, d) {
  return [[cx - w / 2, cz - d / 2], [cx + w / 2, cz - d / 2], [cx + w / 2, cz + d / 2], [cx - w / 2, cz + d / 2]];
}

export { THREE };
