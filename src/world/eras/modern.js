// Modern Dhaka, today: the National Parliament House, metro rail, rickshaws and a megacity at golden hour.
import { fbm, smoothstep } from '../../core/util.js';
import { group, person, roadStrip, lampPost, bench, stall } from './common.js';

const CX = 0, CZ = -60; // parliament centre
const AVE = 70; // Manik Mia Avenue (z)
const METRO = -130; // Rokeya Sarani / metro (x)

function height(x, z) {
  let h = 1.0 + fbm(x * 0.01, z * 0.01, 3) * 0.3;
  const r = Math.hypot(x - CX, z - CZ);
  const lake = smoothstep(46, 52, r) * smoothstep(76, 70, r) * smoothstep(CZ - 18, CZ - 6, z);
  h = h + (-2.4 - h) * lake;
  return h;
}

const SAY = {
  tea: [
    { bn: 'চা খাবেন? দুধ চা, না রং চা? বিকেলে এখানে লোকজনের ভিড় লেগেই থাকে।', en: 'Some tea? Milk tea or red tea? In the afternoon this spot is always crowded.' },
    { bn: 'আমার দোকান থেকে সংসদ ভবনটা সবচেয়ে সুন্দর দেখা যায়, বিশেষ করে সূর্য ডোবার সময়।', en: 'The Parliament looks best from my stall, especially at sunset.' },
  ],
  puller: [
    { bn: 'রিকশার পেছনের ছবি দেখেছেন? সিনেমার তারকা, পাখি, তাজমহল, সব হাতে আঁকা!', en: 'Seen the paintings on the back of the rickshaw? Film stars, birds, the Taj Mahal, all painted by hand!' },
    { bn: 'ঢাকায় লাখ লাখ রিকশা চলে। জ্যাম যতই হোক, রিকশা ঠিকই গলি দিয়ে পৌঁছে যায়।', en: 'Hundreds of thousands of rickshaws run in Dhaka. However bad the jam, a rickshaw always finds a lane.' },
  ],
  student: [
    { bn: 'আগে বাসে যেখানে দুই ঘণ্টা লাগত, এখন মেট্রোতে অনেক কম সময়ে পৌঁছে যাই!', en: 'A trip that took two hours by bus now takes a fraction of the time on the metro!' },
  ],
  worker: [
    { bn: 'আমি পোশাক কারখানায় কাজ করি। আমাদের বানানো জামা সারা দুনিয়ার দোকানে বিক্রি হয়।', en: 'I work in a garment factory. Clothes we make are sold in shops all over the world.' },
  ],
  cricket: [
    { bn: 'আমি বড় হয়ে জাতীয় দলে খেলব! আপনি বল করবেন?', en: 'When I grow up I’ll play for the national team! Want to bowl?' },
  ],
  architect: [
    { bn: 'আমি স্থাপত্যের ছাত্রী। কান আলো আর ছায়া দিয়ে এই ভবন গড়েছেন। বড় বড় গোল আর ত্রিভুজ ফোকর দিয়ে ভেতরে নরম আলো ঢোকে।', en: 'I study architecture. Kahn built this with light and shadow. Huge circles and triangles cut in the walls let soft light inside.' },
  ],
};

export default {
  id: 'modern',
  seed: 97,
  size: 420,
  waterLevel: 0,
  start: { x: 14, z: 52, yaw: 0.15 },
  intro: { x: 120, y: 80, z: 110, look: [0, 15, CZ] },
  env: {
    top: '#5a86c0', horizon: '#f2c48a', bottom: '#b89070',
    sunElev: 13, sunAzim: 292, sunColor: '#ffb870', sunIntensity: 3.2,
    hemiSky: '#c0cfe6', hemiGround: '#5a4a3a', hemiIntensity: 1.3,
    fog: ['#e8c49a', 80, 520], exposure: 1.05, clouds: 0.35, cloudColor: '#ffe0c0',
    water: { deep: '#3a5660', shallow: '#7a9a90', flow: [0.005, 0.0] },
    bloom: { strength: 0.3, radius: 0.55, threshold: 0.85 },
  },
  audio: { wind: 0.3, water: 0.5, birds: 0.6, crows: 1.2, crowd: 0.9, traffic: 1 },
  height,
  paint(p, w) {
    p.fill('#6a8a3e');
    p.blotches(['#789848', '#5a7c36', '#86a052'], 240, 4, 18, 0.4);
    p.byHeight(w, (h) => (h < 0.2 ? ['#4e5a44', 0.9] : h < 0.8 ? ['#7a8a60', 0.5] : null));
    p.circle(CX, CZ, 46, '#a4846a', { alpha: 0.9 });
    p.rect(0, AVE, 420, 34, '#55544f');
    p.rect(METRO, 0, 30, 420, '#55544f');
    p.rect(0, -205, 420, 20, '#55544f');
    p.rect(195, 0, 24, 420, '#55544f');
  },
  build(ctx) {
    const { b, veg, crowd, herd, vehicles, fx, r, world, Path, graphFromPaths } = ctx;
    const y0 = 1.0;
    const conc = '#e4dccd';
    // ---- Jatiya Sangsad Bhaban
    b.box('brickPave', 100, 0.3, 100, CX, y0 - 0.25, CZ, { color: '#d89c7c', solid: false });
    b.cyl('concrete', 17, 17, 40, CX, y0, CZ, { seg: 8, color: conc });
    b.cyl('concretePlain', 10, 10, 6, CX, y0 + 40, CZ, { seg: 8, color: '#d8d0c2' });
    // peripheral blocks with signature geometric cut-outs
    const circle = (cx, cy, rr, n = 20) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * rr, cy + Math.sin((i / n) * Math.PI * 2) * rr]);
    const tri = (cx, cy, s) => [[cx - s, cy - s * 0.6], [cx + s, cy - s * 0.6], [cx, cy + s * 0.9]];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const R = 27;
      const x = CX + Math.sin(a) * R, z = CZ + Math.cos(a) * R;
      const ry = a;
      const H = k % 2 ? 30 : 34, W = k % 2 ? 15 : 18;
      const holes = k % 2 ? [circle(0, H * 0.55, W * 0.32)] : [tri(0, H * 0.5, W * 0.3), circle(0, H * 0.18, 2.6)];
      const fx2 = x + Math.sin(a) * 6, fz = z + Math.cos(a) * 6;
      b.extrude('concrete', [[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]], 1.6, fx2, y0, fz, { ry, holes, color: conc });
      b.box('concrete', W - 1, H - 2, 10, x, y0, z, { ry: a, color: '#bdb5a6' });
      for (const s of [-1, 1]) b.box('concrete', 1.6, H, 12, x + Math.cos(a) * s * (W / 2 - 0.8), y0, z - Math.sin(a) * s * (W / 2 - 0.8), { ry: a, color: conc });
      if (k === 4) {
        for (const s of [-1, 1]) for (const t of [-1, 1]) b.cyl('concrete', 3, 3, 26, x + Math.cos(a) * s * 8 + Math.sin(a) * t * 4, y0, z - Math.sin(a) * s * 8 + Math.cos(a) * t * 4, { seg: 16, color: conc });
      }
    }
    // the brick South Plaza terraces down to the water
    for (let i = 0; i < 4; i++) b.box('brickPave', 60 - i * 6, 0.5, 6, CX, y0 - 0.2 - i * 0.5, CZ + 48 + i * 2.4, { color: '#e0a080', solid: false });
    // ---- Manik Mia Avenue with a planted median
    roadStrip(ctx, [[-210, AVE - 7], [210, AVE - 7]], 11, 'asphalt', { color: '#c4c0b8', lift: 0.03 });
    roadStrip(ctx, [[-210, AVE + 7], [210, AVE + 7]], 11, 'asphalt', { color: '#c4c0b8', lift: 0.03 });
    b.box('concretePlain', 420, 0.3, 3, 0, y0 - 0.05, AVE, { color: '#c8c4b8' });
    for (const s of [-1, 1]) b.box('concretePlain', 420, 0.25, 3.5, 0, y0 - 0.05, AVE + s * 14.2, { color: '#d8d4ca', solid: false });
    for (let i = 0; i < 22; i++) {
      veg.add('raintree', -200 + i * 19, AVE, { s: 0.8 });
      lampPost(ctx, -195 + i * 19, AVE + 15.8);
      lampPost(ctx, -195 + i * 19, AVE - 15.8);
    }
    // lane stripes
    for (let i = 0; i < 70; i++) for (const zz of [AVE - 7, AVE + 7]) b.box('paint', 3, 0.02, 0.18, -207 + i * 6, y0 + 0.03, zz, { color: '#f4f0e0', solid: false });
    // ---- Rokeya Sarani & the elevated metro (MRT Line 6)
    roadStrip(ctx, [[METRO, -210], [METRO, 210]], 18, 'asphalt', { color: '#c4c0b8', lift: 0.03 });
    for (let zz = -200; zz <= 200; zz += 28) {
      b.cyl('concretePlain', 1.1, 1.3, 11, METRO, y0, zz, { seg: 12, color: '#cfcac0' });
      b.box('concretePlain', 7, 1.4, 3, METRO, y0 + 10.6, zz, { color: '#cfcac0', solid: false });
    }
    b.box('concretePlain', 9, 1.2, 420, METRO, y0 + 12, 0, { color: '#d8d4ca', solid: false });
    for (const s of [-1, 1]) b.box('concretePlain', 0.3, 1.2, 420, METRO + s * 4.4, y0 + 13.2, 0, { color: '#d8d4ca', solid: false });
    // station
    b.box('concretePlain', 22, 0.8, 110, METRO, y0 + 8, -30, { color: '#d0ccc2' });
    for (let zz = -80; zz <= 20; zz += 10) for (const s of [-1, 1]) b.cyl('concretePlain', 0.35, 0.35, 8, METRO + s * 9, y0, zz, { seg: 8, color: '#cfcac0' });
    b.box('concretePlain', 22, 0.6, 110, METRO, y0 + 12.4, -30, { color: '#d0ccc2', solid: false });
    for (const s of [-1, 1]) b.box('windows', 0.4, 5, 110, METRO + s * 10.8, y0 + 13, -30, { color: '#d8e0e8', solid: false });
    b.geom('metal', (() => { const g = new (ctx.THREE.CylinderGeometry)(13, 13, 112, 20, 1, true, -Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2); g.scale(1, 0.4, 1); return g; })(), METRO, y0 + 19.4, -30, { color: '#c8ccd0' });
    for (const s of [-1, 1]) b.stairs('concretePlain', 3, 8.8, 0.4, 26, METRO + s * 12.4, y0, 10.4, { ry: Math.PI, color: '#cfcac0' });
    // ---- the city: towers & apartment blocks
    const towers = [];
    for (let i = 0; i < 14; i++) towers.push([-180 + (i % 2) * 22, -190 + i * 28]);
    for (let i = 0; i < 14; i++) towers.push([150 + (i % 2) * 26, -190 + i * 28]);
    for (let i = 0; i < 14; i++) towers.push([-100 + i * 20, 112 + (i % 2) * 22]);
    for (let i = 0; i < 6; i++) towers.push([-80 + i * 32, -170 - (i % 2) * 18]);
    towers.forEach(([x, z], i) => {
      const glass = i % 3 === 0;
      const h = glass ? 50 + r() * 55 : 18 + r() * 26;
      const w = glass ? 16 + r() * 6 : 14 + r() * 8, d = glass ? 16 + r() * 6 : 12 + r() * 6;
      const yb = world.terrainAt(x, z) - 0.2;
      b.box(glass ? 'windows' : 'windowsWarm', w, h, d, x, yb, z, { color: glass ? '#c8d8e8' : ['#f0e0c8', '#e8d4c0', '#dce4e8', '#f4e8d8'][i % 4] });
      b.box('concretePlain', w + 0.4, 0.6, d + 0.4, x, yb + h, z, { color: '#d8d4cc' });
      if (!glass) {
        b.cyl('plaster', 1.4, 1.4, 2.2, x - w * 0.25, yb + h + 0.6, z, { seg: 10, color: '#3a5a8a', solid: false });
        if (i % 4 === 1) b.box('paint', w * 0.8, 4, 0.3, x, yb + h + 0.6, z + d / 2 - 1, { color: ['#d63a2a', '#2a8a4a', '#e9b12c', '#2a5aa8'][i % 4], solid: false });
      }
    });
    // ---- lakeside: walkway, benches, lawns, a tea stall, vendors
    const ring = [];
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI * 0.12 + (i / 24) * Math.PI * 0.76;
      ring.push([CX + Math.cos(a) * 80, CZ + Math.sin(a) * 80]);
    }
    roadStrip(ctx, ring, 3.2, 'brickPave', { color: '#e0b8a0' });
    ring.forEach(([x, z], i) => { if (i % 4 === 2) bench(ctx, x, z, Math.atan2(x - CX, z - CZ) + Math.PI); });
    stall(ctx, 30, 48, { ry: Math.PI, cloth: '#2f6b4f', goods: ['#e8dcc0', '#c9a24a', '#8a4a2a'] });
    for (let i = 0; i < 5; i++) b.cyl('paint', 0.18, 0.2, 0.45, 26 + i * 1.6, y0, 51.5, { seg: 8, color: ['#d63a2a', '#2a5aa8', '#e9b12c'][i % 3] });
    stall(ctx, -36, 50, { ry: Math.PI, cloth: '#d9a944', goods: ['#e0a020', '#8a5a2a', '#f4f0e0'] });
    stall(ctx, -60, 52, { ry: Math.PI, cloth: '#c9473d', goods: ['#e04a8a', '#3aa0e0', '#e9d12c'] });
    // ---- vegetation
    const lakeRing = (x, z) => { const rr = Math.hypot(x - CX, z - CZ); return rr > 40 && rr < 84; };
    veg.scatter('raintree', 26, { x: 0, z: -20, w: 240, d: 150 }, { filter: (x, z) => !lakeRing(x, z) && Math.hypot(x - CX, z - CZ) > 50 && Math.abs(x - METRO) > 16 && z < AVE - 18 });
    veg.scatter('palm', 20, { x: 0, z: -20, w: 240, d: 150 }, { filter: (x, z) => !lakeRing(x, z) && Math.hypot(x - CX, z - CZ) > 50 && Math.abs(x - METRO) > 16 && z < AVE - 18 });
    veg.scatter('krishnachura', 10, { x: 0, z: 40, w: 220, d: 30 }, { filter: (x, z) => z < AVE - 18 && Math.abs(x) > 20 });
    veg.scatter('grass', Math.round(2200 * ctx.grass), { x: 0, z: -20, w: 250, d: 170 }, { filter: (x, z) => z < AVE - 17 && Math.abs(x - METRO) > 12 && Math.hypot(x - CX, z - CZ) > 50, clear: 0.4 });
    veg.scatter('reed', 80, { x: CX, z: CZ + 30, w: 160, d: 90 }, { clear: 0, filter: (x, z) => { const h = world.terrainAt(x, z); return h > -0.4 && h < 0.5; } });
    // ---- traffic on the avenue: rickshaws, CNGs, buses, cars
    const laneE = new Path([[-215, AVE + 4.5], [215, AVE + 4.5], [215, AVE + 9.5], [-215, AVE + 9.5]]);
    const laneW = new Path([[215, AVE - 4.5], [-215, AVE - 4.5], [-215, AVE - 9.5], [215, AVE - 9.5]]);
    const rickshawTints = ['#ffffff', '#f4d4d4', '#d8e8f8', '#f8ecc8', '#e0f0d8'];
    const nR = Math.round(14 * ctx.density) + 4;
    for (let i = 0; i < nR; i++) {
      const puller = crowd.add({ x: 0, z: 0, outfit: ctx.dress(r, 'puller'), behavior: { type: 'stand' }, talk: i === 0 ? SAY.puller : null, name: i === 0 ? { bn: 'রিকশাচালক', en: 'Rickshaw puller' } : null });
      const riders = r() < 0.7 ? [crowd.add({ x: 0, z: 0, outfit: ctx.dress(r, r() < 0.5 ? 'modernWoman' : 'modernMan'), behavior: { type: 'stand' } })] : [];
      if (riders.length && r() < 0.4) riders.push(crowd.add({ x: 0, z: 0, outfit: ctx.dress(r, 'modernWoman'), behavior: { type: 'stand' } }));
      vehicles.add('rickshaw', { path: i % 2 ? laneE : laneW, d: r() * 860, speed: 2.4 + r() * 0.8, puller, riders, tint: rickshawTints[i % rickshawTints.length] });
    }
    for (let i = 0; i < 5; i++) vehicles.add('cng', { path: i % 2 ? laneE : laneW, d: r() * 860, speed: 5 + r() * 2 });
    for (let i = 0; i < 4; i++) vehicles.add('bus', { path: i % 2 ? laneE : laneW, d: r() * 860, speed: 4.2, tint: ['#d63a2a', '#2a8a4a', '#e9b12c', '#2a5aa8'][i] });
    for (let i = 0; i < 6; i++) vehicles.add('car', { path: i % 2 ? laneE : laneW, d: r() * 860, speed: 6 + r() * 2, tint: ['#f4f4f4', '#202020', '#c03030', '#8a8a90', '#2a4a8a', '#e8e0d0'][i] });
    const metroLane = new Path([[METRO + 6, -215], [METRO + 6, 215], [METRO + 2, 215], [METRO + 2, -215]]);
    for (let i = 0; i < 4; i++) vehicles.add(i < 2 ? 'cng' : 'car', { path: metroLane, d: i * 200, speed: 5.5, tint: ['#ffffff', '#c03030', '#202020', '#e8e0d0'][i] });
    // metro train
    const trainPath = new Path([[METRO + 2.2, -150], [METRO + 2.2, 150]], { closed: false, pingpong: true });
    vehicles.add('train', { path: trainPath, speed: 11, y: y0 + 13.0, brake: false });
    // ---- people
    const g = graphFromPaths([
      [[-205, AVE + 15.5], [205, AVE + 15.5]], [[-205, AVE - 15.5], [205, AVE - 15.5]],
      ring,
      [[0, AVE - 15.5], [0, 30], [ring[12][0], ring[12][1]]],
      [[METRO + 11, -200], [METRO + 11, 200]], [[METRO - 11, -200], [METRO - 11, 200]],
      [[METRO + 11, AVE - 15.5], [-60, AVE - 15.5]],
    ]);
    const nW = Math.round(50 * ctx.density) + 10;
    for (let i = 0; i < nW; i++) {
      const nd = g.nodes[Math.floor(r() * g.nodes.length)];
      const kind = r() < 0.12 ? 'child' : r() < 0.5 ? 'modernMan' : 'modernWoman';
      crowd.add({
        x: nd[0], z: nd[1], outfit: ctx.dress(r, kind), scale: kind === 'child' ? 0.65 : undefined,
        talk: i === 2 ? SAY.worker : i === 5 ? SAY.student : null,
        name: i === 2 ? { bn: 'পোশাককর্মী', en: 'Garment worker' } : i === 5 ? { bn: 'বিশ্ববিদ্যালয়ের ছাত্র', en: 'University student' } : null,
        behavior: { type: 'graph', graph: g, speed: kind === 'child' ? 1.4 : 1.15, pause: 0.12 },
      });
    }
    // joggers around the lake
    for (let i = 0; i < 4; i++) crowd.add({ x: 0, z: 0, outfit: ctx.dress(r, 'modernMan', { over: { top: ['#d63a2a', '#2a5aa8', '#f4f4f4', '#2a8a4a'][i], carry: null } }), behavior: { type: 'loop', path: [...ring, ...[...ring].reverse()], speed: 2.6, offset: i / 4, spread: 0.3 } });
    // tea stall regulars
    person(ctx, 30, 46.2, 'vendor', { yaw: 0, pose: 'work', talk: SAY.tea, name: { bn: 'চা-ওয়ালা', en: 'Tea seller' } });
    for (let i = 0; i < 4; i++) person(ctx, 26 + i * 1.6, 52, i % 2 ? 'modernMan' : 'modernWoman', { yaw: Math.PI, pose: i % 2 ? 'sit' : 'talk' });
    person(ctx, -36, 48.4, 'vendor', { yaw: 0, pose: 'idle' });
    person(ctx, -60, 50.4, 'vendor', { yaw: 0, pose: 'idle' });
    // cricket on the lawn
    {
      const cx = 52, cz = 18;
      person(ctx, cx, cz, 'child', { yaw: Math.PI, pose: 'play', extra: { over: { carry: 'staff', carryColor: '#d8b880' } }, talk: SAY.cricket, name: { bn: 'খুদে ক্রিকেটার', en: 'Young cricketer' } });
      person(ctx, cx, cz - 14, 'child', { yaw: 0, pose: 'cheer' });
      for (let i = 0; i < 5; i++) person(ctx, cx + Math.cos(i * 1.3) * 12, cz - 7 + Math.sin(i * 1.3) * 10, 'child', { yaw: Math.atan2(-Math.cos(i * 1.3), -Math.sin(i * 1.3)), pose: 'idle' });
      b.box('wood', 0.25, 0.7, 0.05, cx, y0, cz + 0.8, { color: '#e8dcc0', solid: false });
      b.box('wood', 0.25, 0.7, 0.05, cx, y0, cz - 15, { color: '#e8dcc0', solid: false });
    }
    person(ctx, 18, 30, 'modernWoman', { yaw: Math.PI, pose: 'sitGround', extra: { over: { carry: 'book', carryColor: '#f4f0e0' } }, talk: SAY.architect, name: { bn: 'স্থাপত্যের ছাত্রী', en: 'Architecture student' } });
    for (const [x, z] of [[-30, 30], [-55, 22], [70, 40], [-12, 38]]) group(ctx, x, z, 3, ['modernMan', 'modernWoman', 'child'], { radius: 1.1, poses: ['sitGround'] });
    // commuters at the metro stairs
    group(ctx, METRO + 13, 14, 4, ['modernMan', 'modernWoman', 'modernMan', 'modernWoman'], { radius: 1.4, poses: ['idle', 'talk'] });
    for (let i = 0; i < 3; i++) herd.add('dog', -20 + i * 30, 46, { behavior: { type: 'graze', x: -20 + i * 30, z: 46, r: 10 } });
    fx.flock({ x: 0, z: -20, y: 40, r: 70, n: 22, color: '#141414', speed: 0.25 });
    fx.flock({ x: 0, z: CZ + 40, y: 12, r: 50, n: 8, color: '#f4f4f0', speed: 0.3, size: 1.1 });
    fx.motesAround(160, '#ffd8a8', 0.09);
    // ---- discoveries
    ctx.poi({ x: 8, z: 22, title: { bn: 'জাতীয় সংসদ ভবন', en: 'National Parliament House' }, text: {
      bn: 'মার্কিন স্থপতি লুই আই. কানের নকশায় ১৯৬১ সালে নির্মাণ শুরু হয়। মুক্তিযুদ্ধের সময় কাজ থেমে থাকে, শেষ হয় ১৯৮২ সালে। ২০০ একরের বেশি জায়গা নিয়ে এটি বিশ্বের সবচেয়ে বড় আইনসভা কমপ্লেক্সগুলোর একটি। ১৯৮৯ সালে আগা খান স্থাপত্য পুরস্কার পায়।',
      en: 'Construction to a design by the American architect Louis I. Kahn began in 1961, paused during the Liberation War and finished in 1982. Spread over more than 200 acres, it is one of the largest legislative complexes in the world. It won the Aga Khan Award for Architecture in 1989.' } });
    ctx.poi({ x: -64, z: -30, title: { bn: 'আলো, জ্যামিতি আর জল', en: 'Light, geometry & water' }, text: {
      bn: 'দেয়ালের বিশাল বৃত্ত, ত্রিভুজ আর আয়তাকার ফোকর রোদ ও বৃষ্টি আটকে ভেতরে নরম আলো আনে। কংক্রিটের গায়ে সাদা মার্বেলের সরু রেখাগুলো একেক দিনের ঢালাইয়ের সীমা চিহ্নিত করে। চারপাশের লেক পুরো ভবনকে যেন পানির ওপর ভাসিয়ে রাখে।',
      en: 'Huge circles, triangles and rectangles cut in the walls keep out sun and rain while letting soft light in. Thin white marble lines in the concrete mark where each day’s pour ended. The surrounding lake makes the whole building seem to float on water.' } });
    ctx.poi({ x: METRO + 12, z: 4, title: { bn: 'ঢাকা মেট্রোরেল', en: 'Dhaka Metro Rail' }, text: {
      bn: '২০২২ সালের ২৮ ডিসেম্বর দেশের প্রথম মেট্রোরেল, এমআরটি লাইন-৬ এর উত্তরা-আগারগাঁও অংশ চালু হয়। পরে এটি মতিঝিল পর্যন্ত বাড়ানো হয়। উঁচু উড়ালপথের এই ট্রেন যানজটের শহরে যাতায়াতের সময় অনেক কমিয়ে দিয়েছে।',
      en: 'On 28 December 2022 the country’s first metro, the Uttara–Agargaon section of MRT Line 6, opened. It was later extended to Motijheel. Running on an elevated viaduct, it has cut travel times sharply in a city known for its traffic jams.' } });
    ctx.poi({ x: 40, z: AVE - 17, title: { bn: 'রিকশা ও রিকশাচিত্র', en: 'Rickshaws & rickshaw art' }, text: {
      bn: 'ঢাকাকে বলা হয় বিশ্বের রিকশার রাজধানী। রিকশার হুড আর পেছনের পাতে আঁকা উজ্জ্বল ছবি এক জনপ্রিয় লোকশিল্প। ২০২৩ সালে ইউনেস্কো ‘ঢাকার রিকশা ও রিকশাচিত্র’কে মানবতার অধরা সাংস্কৃতিক ঐতিহ্যের তালিকায় যুক্ত করে।',
      en: 'Dhaka is called the rickshaw capital of the world. The bright paintings on rickshaw hoods and back panels are a beloved folk art. In 2023 UNESCO added “Rickshaws and rickshaw painting in Dhaka” to its list of the Intangible Cultural Heritage of Humanity.' } });
    ctx.poi({ x: 36, z: 44, title: { bn: 'মহানগর ঢাকা', en: 'Megacity Dhaka' }, text: {
      bn: 'বৃহত্তর ঢাকায় দুই কোটিরও বেশি মানুষের বাস, পৃথিবীর সবচেয়ে ঘনবসতিপূর্ণ শহরগুলোর একটি। তৈরি পোশাক শিল্পে বাংলাদেশ বিশ্বের অন্যতম শীর্ষ রপ্তানিকারক, আর এই শিল্পে কাজ করেন লাখ লাখ মানুষ, যাঁদের বেশিরভাগই নারী।',
      en: 'More than 20 million people live in greater Dhaka, one of the most densely populated cities on Earth. Bangladesh is one of the world’s top exporters of ready-made garments, an industry employing millions of people, most of them women.' } });
    ctx.poi({ x: -20, z: AVE - 17, title: { bn: 'পদ্মা সেতু', en: 'The Padma Bridge' }, text: {
      bn: '২০২২ সালের ২৫ জুন চালু হয় ৬.১৫ কিলোমিটার দীর্ঘ পদ্মা সেতু। এটি দেশের দক্ষিণ-পশ্চিমাঞ্চলের প্রায় ২১টি জেলাকে সরাসরি রাজধানীর সঙ্গে যুক্ত করেছে। সেতুটি দেশের নিজস্ব অর্থায়নে নির্মিত।',
      en: 'The 6.15 km Padma Bridge opened on 25 June 2022. It links about 21 districts of the south-west directly to the capital, and was built with the country’s own funds.' } });
    ctx.poi({ x: 60, z: 10, title: { bn: 'তরুণ দেশ, ক্রিকেটের দেশ', en: 'A young, cricket-loving nation' }, text: {
      bn: 'প্রায় ১৭ কোটি মানুষের বাংলাদেশে জনসংখ্যার বড় অংশই তরুণ। ২০০০ সালে টেস্ট মর্যাদা পাওয়ার পর থেকে ক্রিকেট এ দেশের সবচেয়ে জনপ্রিয় খেলা। বিকেলের মাঠে মাঠে চলে ছোটদের খেলা।',
      en: 'Bangladesh has about 170 million people, and a large share of them are young. Since gaining Test status in 2000, cricket has been the most popular sport, and every afternoon fields fill with children’s games.' } });
  },
};
