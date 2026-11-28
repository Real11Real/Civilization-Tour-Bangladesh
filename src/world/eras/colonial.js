// Colonial Dhaka, c. 1905: Ahsan Manzil, the Buckland Bund, steamers, carriages and palanquins.
import { fbm, smoothstep } from '../../core/util.js';
import { frustumRoof } from '../Builder.js';
import { stall, walkers, group, person, roadStrip, lampPost, bench, rot } from './common.js';

const riverZ = (x) => 130 + 4 * Math.sin(x * 0.012);
const BUND = 88;

function height(x, z) {
  let h = 1.0 + fbm(x * 0.01, z * 0.01, 3) * 0.4;
  const dr = z - riverZ(x);
  h = h + (-3.2 - h) * smoothstep(-36, -24, dr);
  return h;
}

/** Plastered colonial town house with shutters, cornices and a balcony. */
function townhouse(ctx, x, z, o = {}) {
  const { b, world, r } = ctx;
  const { w = 10, d = 9, floors = 2, ry = 0, color = '#e8d090', shop = false } = o;
  const fh = 3.8;
  const y = world.terrainAt(x, z) - 0.1;
  const H = floors * fh;
  b.box('plaster', w, H, d, x, y, z, { ry, color });
  const P = (lx, lz) => rot(x, z, ry, lx, lz);
  const front = d / 2 + 0.06;
  for (let f = 0; f < floors; f++) {
    const n = Math.max(2, Math.floor(w / 2.6));
    for (let i = 0; i < n; i++) {
      const lx = -w / 2 + (i + 0.5) * (w / n);
      const [wx, wz] = P(lx, front);
      if (f === 0 && shop) {
        b.box('woodDark', 1.8, 2.6, 0.12, wx, y + 0.1, wz, { ry, color: '#3a2a20', solid: false });
      } else {
        b.box('woodDark', 1.0, 1.9, 0.12, wx, y + f * fh + 1.0, wz, { ry, color: '#3f6a48', solid: false });
        b.box('paint', 1.35, 0.18, 0.2, wx, y + f * fh + 2.95, wz, { ry, color: '#f6f2e8', solid: false });
      }
    }
    const [cx, cz] = P(0, front);
    b.box('paint', w + 0.3, 0.25, 0.4, cx, y + (f + 1) * fh - 0.25, cz, { ry, color: '#f6f2e8', solid: false });
  }
  if (floors > 1) {
    const [bx, bz] = P(0, d / 2 + 0.7);
    b.box('paint', w * 0.6, 0.18, 1.4, bx, y + fh, bz, { ry, color: '#f0ece0', solid: false });
    const [rx2, rz2] = P(0, d / 2 + 1.38);
    b.box('metal', w * 0.6, 0.9, 0.05, rx2, y + fh + 0.18, rz2, { ry, color: '#2a2e2a', solid: false });
  }
  b.box('paint', w + 0.2, 0.8, d + 0.2, x, y + H, z, { ry, color: '#f6f2e8' });
  if (shop) {
    const [ax, az] = P(0, d / 2 + 1.2);
    b.box('cloth', w * 0.9, 0.06, 2.2, ax, y + 2.9, az, { ry, rx: 0.25, color: ['#b33a2a', '#2f6b4f', '#d9a944', '#3c5a8a'][Math.floor(r() * 4)], solid: false });
  }
}

const SAY = {
  babu: [
    { bn: 'কলকাতা থেকে স্টিমারে চেপে এলাম। নতুন প্রদেশের রাজধানী ঢাকা, সরকারি দপ্তরে কত কাজ!', en: 'I came from Calcutta by steamer. Dhaka is the capital of the new province, and the government offices are full of work!' },
    { bn: 'অনেকে বঙ্গভঙ্গের বিরুদ্ধে স্বদেশী আন্দোলন করছে, বিলিতি কাপড় বর্জন করছে।', en: 'Many are protesting the partition with the Swadeshi movement and boycotting British cloth.' },
  ],
  steward: [
    { bn: 'নবাব সাহেবের মঞ্জিলে রোজ মেহমানের ভিড়। ঢাকায় এই প্রাসাদেই প্রথম বিদ্যুতের বাতি জ্বলেছিল।', en: 'The Nawab’s palace is always full of guests. The first electric lights in Dhaka were lit in this very palace.' },
    { bn: '১৮৮৮ সালের টর্নেডোতে প্রাসাদের বড় ক্ষতি হয়। তারপর আবার গড়ে ওপরে এই বড় গম্বুজ বসানো হয়।', en: 'The tornado of 1888 badly damaged the palace. When it was rebuilt, this great dome was added on top.' },
  ],
  officer: [
    { bn: 'লর্ড কার্জনের আদেশে বাংলা ভাগ হয়েছে। ঢাকা এখন পূর্ববঙ্গ ও আসাম প্রদেশের রাজধানী।', en: 'By Lord Curzon’s order Bengal has been partitioned. Dhaka is now capital of Eastern Bengal and Assam.' },
  ],
  porter: [
    { bn: 'পাটের গাঁট নারায়ণগঞ্জ থেকে কলকাতা হয়ে বিলাতের কারখানায় যায়। পাটকে লোকে বলে সোনালি আঁশ।', en: 'Bales of jute go from Narayanganj via Calcutta to factories in Britain. People call jute the golden fibre.' },
  ],
  bearer: [
    { bn: '“পালকি চলে! পালকি চলে! গগন তলে আগুন জ্বলে!” হুম-না, হুম-না, কাঁধে ব্যথা তবু চলি!', en: '“The palanquin goes, the palanquin goes!” Hum-na, hum-na, our shoulders ache but on we go!' },
  ],
  lady: [
    { bn: 'মসলিন তো হারিয়ে গেছে, কিন্তু ঢাকার জামদানি এখনো টিকে আছে।', en: 'Muslin is gone now, but Dhaka’s jamdani still survives.' },
  ],
};

export default {
  id: 'colonial',
  seed: 61,
  size: 400,
  waterLevel: 0,
  start: { x: 24, z: 80, yaw: 0.25 },
  intro: { x: 70, y: 40, z: 150, look: [0, 10, 20] },
  env: {
    top: '#4f86c8', horizon: '#dfe6e8', bottom: '#b8b09a',
    sunElev: 38, sunAzim: 50, sunColor: '#fff0d8', sunIntensity: 3.4,
    hemiSky: '#c8dcf0', hemiGround: '#5a5040', hemiIntensity: 1.3,
    fog: ['#dfe4e2', 80, 460], exposure: 1.0, clouds: 0.55, cloudColor: '#ffffff',
    water: { deep: '#3e5452', shallow: '#7a8a7a', flow: [0.07, 0.0] },
    bloom: { strength: 0.22, radius: 0.5, threshold: 0.9 },
  },
  audio: { wind: 0.4, water: 0.9, birds: 0.8, crows: 1, crowd: 0.7, hooves: 1, steamer: 1 },
  height,
  paint(p, w) {
    p.fill('#7a8a4a');
    p.blotches(['#8a9a56', '#6c7c42', '#9a9a68'], 220, 4, 18, 0.4);
    p.rect(0, 62, 80, 40, '#5f9040', { stroke: '#c8b890', lw: 1 });
    p.path([[0, 46], [0, 84]], 4, '#c8b890');
    p.circle(0, 64, 5, '#c8b890');
    p.byHeight(w, (h) => (h < 0.2 ? ['#5e5038', 0.9] : h < 0.8 ? ['#8a7a58', 0.6] : null));
    p.rect(0, -20, 400, 12, '#6a6458', { alpha: 0.9 });
    p.rect(-60, -60, 8, 80, '#6a6458', { alpha: 0.9 });
    p.rect(60, -60, 8, 80, '#6a6458', { alpha: 0.9 });
  },
  build(ctx) {
    const { b, veg, crowd, herd, vehicles, fx, r, world, Path, graphFromPaths } = ctx;
    const y0 = 1.0;
    const pink = '#f2b4c4', white = '#fbf6f2';
    // ---- Ahsan Manzil
    const AX = 0, AZ = 30, W2 = 32, D2 = 11, F1 = 6, F2 = 5.5;
    const zf = AZ + D2; // south facade line
    b.box('stone', W2 * 2 + 4, 0.6, D2 * 2 + 4, AX, y0 - 0.4, AZ, { color: '#e8e0d4', solid: false });
    // main volume behind the verandas
    b.box('plasterClean', W2 * 2, F1 + F2, D2 * 2 - 4, AX, y0, AZ - 2, { color: pink });
    // ground floor arcade
    const opsG = [], opsU = [];
    const nArch = 13;
    for (let i = 0; i < nArch; i++) {
      const c = -W2 + (i + 0.5) * ((W2 * 2) / nArch);
      if (Math.abs(c) < 6) continue;
      opsG.push({ c, w: 3.0, h: 4.6 });
      opsU.push({ c, w: 3.0, h: 4.4, sill: 1.05 });
    }
    opsG.push({ c: 0, w: 3.4, h: 4.6 });
    opsU.push({ c: 0, w: 3.4, h: 4.4 });
    b.archWall('plasterClean', W2 * 2, F1, 0.7, AX, y0, zf - 0.35, { openings: opsG, color: pink, trim: 'paint', trimColor: white });
    b.box('plasterClean', W2 * 2, 0.45, 4.6, AX, y0 + F1 - 0.45, zf - 2.3, { color: white });
    b.archWall('plasterClean', W2 * 2, F2, 0.7, AX, y0 + F1, zf - 0.35, { openings: opsU, color: pink, trim: 'paint', trimColor: white });
    // floor bands & roof balustrade
    b.box('paint', W2 * 2 + 0.6, 0.35, 0.9, AX, y0 + F1 - 0.2, zf, { color: white, solid: false });
    b.box('paint', W2 * 2 + 0.6, 0.4, D2 * 2 + 0.6, AX, y0 + F1 + F2, AZ, { color: white });
    for (let i = 0; i < 60; i++) {
      const lx = -W2 + (i + 0.5) * ((W2 * 2) / 60);
      b.box('paint', 0.18, 0.9, 0.18, lx, y0 + F1 + F2 + 0.4, zf - 0.2, { color: white, solid: false });
    }
    b.box('paint', W2 * 2, 0.15, 0.3, AX, y0 + F1 + F2 + 1.3, zf - 0.2, { color: white, solid: false });
    // central portico with a grand open staircase to the first floor
    const PZ = zf + 8;
    for (const sx of [-6.2, -2.1, 2.1, 6.2]) b.box('plasterClean', 1.0, F1, 1.0, sx, y0, PZ - 0.6, { color: white });
    b.box('plasterClean', 14, 0.45, 9, AX, y0 + F1 - 0.45, zf + 3.9, { color: white });
    for (const s of [-1, 1]) b.box('paint', 0.3, 1.0, 9, s * 6.9, y0 + F1, zf + 3.9, { color: white });
    b.box('paint', 4.0, 1.0, 0.3, -4.9, y0 + F1, PZ - 0.3, { color: white });
    b.box('paint', 4.0, 1.0, 0.3, 4.9, y0 + F1, PZ - 0.3, { color: white });
    b.stairs('stone', 5.6, F1, 0.6, 22, AX, y0, PZ + 22 * 0.6 - 0.2, { ry: Math.PI, color: '#ece6dc' });
    for (const s of [-1, 1]) b.box('paint', 0.35, 1.0, 13.6, s * 3.0, y0 + F1 / 2 - 0.3, PZ + 6.4, { rx: 0, color: white, solid: false });
    // upper central bay & dome
    b.box('plasterClean', 14, 4, 14, AX, y0 + F1 + F2, AZ, { color: pink });
    b.cyl('plasterClean', 5.6, 5.6, 3, AX, y0 + F1 + F2 + 4, AZ, { seg: 8, color: pink });
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      b.box('paint', 0.4, 3, 0.4, AX + Math.cos(a) * 5.7, y0 + F1 + F2 + 4, AZ + Math.sin(a) * 5.7, { color: white, solid: false });
    }
    b.dome('plasterClean', 5.6, AX, y0 + F1 + F2 + 7, AZ, { seg: 28, sy: 1.3, color: pink });
    b.cyl('gold', 0.15, 0.45, 2.4, AX, y0 + F1 + F2 + 7 + 7.2, AZ, { seg: 8, solid: false });
    b.sphere('gold', 0.45, AX, y0 + F1 + F2 + 7 + 9.4, AZ, { ws: 10, hs: 8 });
    // side wings
    for (const s of [-1, 1]) b.box('plasterClean', 10, F1 + 2, 14, AX + s * (W2 + 5), y0, AZ - 2, { color: pink });
    world.col.addBox(AX, AZ - 2, W2 * 2, D2 * 2 - 4, 0, y0, y0 + 30);
    // lawn: fountain, gate piers, railings
    b.cyl('stone', 3.2, 3.4, 0.6, 0, y0 - 0.1, 64, { seg: 24, color: '#e0d8cc' });
    ctx.pool(5.6, 5.6, 0, y0 + 0.45, 64);
    fx.fountain(0, y0 + 0.5, 64, 2.4);
    for (const s of [-1, 1]) {
      b.box('plasterClean', 1.2, 3, 1.2, s * 4, y0, BUND - 6, { color: white });
      b.sphere('plasterClean', 0.5, s * 4, y0 + 3.4, BUND - 6, { color: white });
    }
    for (let i = 0; i < 30; i++) {
      const x = -38 + i * 2.6;
      if (Math.abs(x) < 4.5) continue;
      b.box('metal', 0.06, 1.6, 0.06, x, y0, BUND - 6, { color: '#2a2e2a', solid: false });
    }
    world.col.addBox(-21.5, BUND - 6, 35, 0.3, 0, y0, y0 + 1.6);
    world.col.addBox(21.5, BUND - 6, 35, 0.3, 0, y0, y0 + 1.6);
    b.box('metal', 76, 0.06, 0.06, 0, y0 + 1.5, BUND - 6, { color: '#2a2e2a', solid: false });
    // ---- Buckland Bund promenade along the river
    b.box('stone', 400, 1.0, 7, 0, y0 - 0.6, BUND, { color: '#d8d0c0' });
    for (let i = 0; i < 60; i++) {
      const x = -195 + i * 6.6;
      if (Math.abs(x - 40) > 4.5) b.box('metal', 0.08, 1.1, 0.08, x, y0 + 0.4, BUND + 3.3, { color: '#2a2e2a', solid: false });
      if (i % 3 === 0) lampPost(ctx, x + 3.3, BUND + 2.6, { y: 0.4 });
      if (i % 5 === 2) bench(ctx, x, BUND + 1.8, Math.PI, 0.4);
    }
    b.box('metal', 234, 0.06, 0.06, -81, y0 + 1.45, BUND + 3.3, { color: '#2a2e2a', solid: false });
    b.box('metal', 154, 0.06, 0.06, 121, y0 + 1.45, BUND + 3.3, { color: '#2a2e2a', solid: false });
    world.col.addBox(-81, BUND + 3.4, 234, 0.3, 0, y0, y0 + 1.5);
    world.col.addBox(121, BUND + 3.4, 154, 0.3, 0, y0, y0 + 1.5);
    // ghat & pontoon jetty
    b.box('stone', 8, 1.0, 8, 40, y0 - 0.6, BUND + 7, { color: '#d0c8b8' });
    b.stairs('stone', 6, 0.8, 0.5, 3, 40, 0.6, 100.5, { ry: Math.PI, color: '#c8c0b0' });
    b.box('wood', 10, 0.5, 25.5, 40, 0.1, 113.25, { color: '#6a4a30' });
    for (let i = 0; i < 6; i++) b.cyl('wood', 0.14, 0.14, 3.2, 34.6 + (i % 2) * 10.8, -2.6, 104 + Math.floor(i / 2) * 9, { seg: 6, color: '#4a3424', solid: false });
    // ---- Northbrook Hall (Lalkuthi)
    {
      const nx = -95, nz = 34;
      const ops = [];
      for (let i = 0; i < 7; i++) ops.push({ c: -14 + (i + 0.5) * 4, w: 2.2, h: 5, kind: 'pointed' });
      b.box('brickRed', 32, 9, 13, nx, y0, nz - 2, { color: '#e07a60' });
      b.archWall('brickRed', 28, 7, 0.8, nx, y0, nz + 5, { openings: ops, color: '#e8907a', trim: 'paint', trimColor: '#f6eee4' });
      b.box('paint', 28, 0.4, 3, nx, y0 + 7, nz + 4, { color: '#f6eee4' });
      for (const s of [-1, 1]) {
        b.cyl('brickRed', 2.3, 2.5, 13, nx + s * 16, y0, nz + 4, { seg: 8, color: '#e07a60' });
        b.dome('plasterClean', 2.2, nx + s * 16, y0 + 13, nz + 4, { seg: 12, sy: 1.5, color: '#f6eee4', finial: 'gold' });
      }
      b.box('brickRed', 6, 4, 6, nx, y0 + 9, nz - 1, { color: '#e07a60' });
      b.dome('plasterClean', 2.6, nx, y0 + 13, nz - 1, { seg: 14, sy: 1.4, color: '#f6eee4', finial: 'gold' });
    }
    // ---- town: streets, houses, shops, telegraph poles
    roadStrip(ctx, [[-198, -20], [198, -20]], 9, 'stone', { color: '#d8d0c4' });
    roadStrip(ctx, [[-60, -20], [-60, -100]], 7, 'stone', { color: '#d8d0c4' });
    roadStrip(ctx, [[60, -20], [60, -100]], 7, 'stone', { color: '#d8d0c4' });
    roadStrip(ctx, [[0, -20], [0, 12]], 6, 'stone', { color: '#d8d0c4' });
    roadStrip(ctx, [[-198, 76], [198, 76]], 7, 'stone', { color: '#d8d0c4' });
    roadStrip(ctx, [[-60, -20], [-60, 76]], 6, 'stone', { color: '#d8d0c4' });
    roadStrip(ctx, [[60, -20], [60, 76]], 6, 'stone', { color: '#d8d0c4' });
    const cols = ['#e8d090', '#e6c6a0', '#cfe0c8', '#d8e4ec', '#f0dcc0', '#e8b8a0', '#f4e8c8'];
    for (let i = 0; i < 14; i++) {
      const x = -180 + i * 26;
      if (Math.abs(x + 60) > 8 && Math.abs(x - 60) > 8 && Math.abs(x) > 6) {
        townhouse(ctx, x, -32, { w: 16, d: 10, floors: 2 + (i % 2), ry: 0, color: cols[i % cols.length], shop: i % 2 === 0 });
        townhouse(ctx, x + 6, -8, { w: 14, d: 9, floors: 2 + ((i + 1) % 2), ry: Math.PI, color: cols[(i + 3) % cols.length], shop: i % 3 === 0 });
      }
    }
    for (let i = 0; i < 4; i++) {
      townhouse(ctx, -72, -45 - i * 16, { w: 12, d: 10, floors: 2, ry: -Math.PI / 2, color: cols[i % cols.length], shop: i % 2 === 0 });
      townhouse(ctx, 72, -45 - i * 16, { w: 12, d: 10, floors: 2 + (i % 2), ry: Math.PI / 2, color: cols[(i + 2) % cols.length], shop: i % 2 === 1 });
    }
    for (let i = 0; i < 26; i++) {
      const x = -190 + i * 15.5;
      const y = world.terrainAt(x, -25);
      b.cyl('wood', 0.1, 0.13, 7, x, y, -25.2, { seg: 6, color: '#4a3a2a' });
      b.box('wood', 1.4, 0.1, 0.1, x, y + 6.5, -25.2, { color: '#4a3a2a', solid: false });
      if (i < 25) for (const o of [-0.6, 0.6]) b.box('metal', 15.5, 0.02, 0.02, x + 7.75 + o * 0, y + 6.6, -25.2 + o * 0.05, { color: '#1a1a1a', solid: false });
    }
    for (let i = 0; i < 12; i++) lampPost(ctx, -170 + i * 30, -14.5);
    for (let i = 0; i < 6; i++) stall(ctx, 82 + i * 7, -14.6, { ry: Math.PI, cloth: ['#b33a2a', '#2f6b4f', '#d9a944'][i % 3] });
    // ---- vegetation
    veg.add('raintree', -30, 60, { variant: 0 });
    veg.add('raintree', 30, 60, { variant: 1 });
    for (const x of [-36, -24, 24, 36]) veg.add('palm', x, 72);
    for (const [x, z] of [[-14, 52], [14, 52], [-14, 72], [14, 72]]) veg.add('flowerbed', x, z, { collide: false });
    veg.scatter('raintree', 10, { x: 0, z: 45, w: 380, d: 50 }, { filter: (x) => Math.abs(x) > 50 && Math.abs(x + 95) > 20 });
    veg.scatter('palm', 20, { x: 0, z: -100, w: 380, d: 140 }, { filter: (x, z) => z < -45 && Math.abs(x - 60) > 6 && Math.abs(x + 60) > 6 });
    veg.scatter('mango', 16, { x: 0, z: -100, w: 380, d: 140 }, { filter: (x, z) => z < -45 && Math.abs(x - 60) > 6 && Math.abs(x + 60) > 6 });
    veg.scatter('grass', Math.round(1200 * ctx.grass), { x: 0, z: 62, w: 78, d: 38 }, { filter: (x) => Math.abs(x) > 3, clear: 0.6 });
    veg.scatter('grass', Math.round(800 * ctx.grass), { x: 0, z: 45, w: 380, d: 50 }, { filter: (x) => Math.abs(x) > 50, clear: 0.6 });
    // ---- people
    const g = graphFromPaths([
      [[-195, -20], [-60, -20], [0, -20], [60, -20], [195, -20]],
      [[-60, -20], [-60, -95]], [[60, -20], [60, -95]],
      [[-60, -20], [-60, 76], [0, 76], [60, 76], [60, -20]],
      [[-195, 76], [-60, 76]], [[60, 76], [195, 76]],
      [[0, -20], [0, 10]],
      [[-180, BUND], [-60, BUND], [0, BUND], [40, BUND], [60, BUND], [180, BUND]],
      [[0, 76], [0, BUND]], [[40, BUND], [40, BUND + 6]],
      [[0, 76], [0, 70], [-8, 62], [0, 56], [8, 62], [0, 70]],
    ]);
    walkers(ctx, g, 34, ['babu', 'villagerWoman', 'nawabi', 'babu', 'porter', 'villagerMan', 'british', 'child'], {});
    person(ctx, -3.8, PZ + 15, 'nawabi', { yaw: 0, talk: SAY.steward, name: { bn: 'নবাববাড়ির খানসামা', en: 'Palace steward' } });
    person(ctx, 3.2, zf + 2, 'nawabi', { y: y0 + F1, yaw: 0, pose: 'idle' });
    person(ctx, -10, BUND + 1.5, 'babu', { yaw: Math.PI, extra: { over: { carry: 'umbrella', carryColor: '#1d1d1f' } }, talk: SAY.babu, name: { bn: 'বাবু', en: 'A clerk from Calcutta' } });
    person(ctx, 66, -14.5, 'british', { yaw: Math.PI, talk: SAY.officer, name: { bn: 'ইংরেজ কর্মকর্তা', en: 'British officer' } });
    person(ctx, 36, BUND + 5, 'porter', { yaw: 0, talk: SAY.porter, name: { bn: 'কুলি', en: 'Porter' } });
    group(ctx, -30, BUND + 1.5, 3, ['villagerWoman', 'villagerWoman', 'child'], { talk: SAY.lady, name: { bn: 'পথচারী', en: 'Passer-by' } });
    group(ctx, 20, 60, 3, ['babu', 'nawabi', 'babu'], {});
    for (let i = 0; i < 6; i++) person(ctx, 82 + i * 7, -13.1, i % 2 ? 'vendor' : 'villagerMan', { yaw: Math.PI, pose: i % 2 ? 'talk' : 'idle' });
    for (let i = 0; i < 5; i++) person(ctx, 36 + (i % 3) * 1.2, BUND + 20 + i * 1.5, 'porter', { y: 0.6, yaw: Math.PI, pose: 'idle' });
    // carriages, palanquins, carts
    const street = new Path([[-190, -18], [190, -18], [190, -22], [-190, -22]]);
    for (let i = 0; i < 3; i++) vehicles.add('carriage', { path: street, d: i * 250, speed: 3.6, riders: [person(ctx, 0, 0, 'villagerMan', {})] });
    const lanes = new Path([[-60, -95], [-60, 76], [60, 76], [60, -95]], { closed: false, pingpong: true });
    vehicles.add('carriage', { path: lanes, speed: 3.2, riders: [person(ctx, 0, 0, 'villagerMan', {})] });
    const palkiPath = new Path([[-170, BUND - 1], [170, BUND - 1]], { closed: false, pingpong: true });
    for (let k = 0; k < 2; k++) {
      const bearers = [0, 1, 2, 3].map((i) => {
        const a = person(ctx, 0, 0, 'porter', { extra: { over: { carry: null } } });
        if (i === 0 && k === 0) { a.talk = SAY.bearer; a.name = { bn: 'পালকি-বাহক', en: 'Palanquin bearer' }; }
        return a;
      });
      vehicles.add('palki', { path: palkiPath, d: k * 160, speed: 1.3, bearers, y: null, brake: true });
    }
    vehicles.add('cart', { path: new Path([[-190, 74], [190, 74]], { closed: false, pingpong: true }), speed: 1.3, riders: [person(ctx, 0, 0, 'villagerMan', {})] });
    // river
    const river = new Path([[-230, 132], [0, 136], [230, 132], [230, 150], [0, 154], [-230, 150]]);
    vehicles.add('steamer', { path: river, d: 60, speed: 3.2, water: true });
    for (let i = 0; i < 4; i++) {
      const m = person(ctx, 0, 0, 'villagerMan', {}); m.ridePose = 'row';
      vehicles.add(i % 2 ? 'sailboat' : 'boat', { path: river, d: 200 + i * 120, speed: 2.4, water: true, riders: [m] });
    }
    herd.add('dog', 10, BUND, { behavior: { type: 'graze', x: 10, z: BUND, r: 20 } });
    herd.add('cow', 120, 40, { behavior: { type: 'graze', x: 120, z: 40, r: 10 } });
    herd.add('cow', 125, 46, { behavior: { type: 'graze', x: 120, z: 40, r: 10 } });
    fx.flock({ x: 0, z: 20, y: 36, r: 60, n: 16, color: '#151515', speed: 0.25 });
    fx.flock({ x: 0, z: 130, y: 14, r: 70, n: 10, color: '#f4f4f0', speed: 0.3, size: 1.1 });
    fx.motesAround(100, '#fff6e0', 0.08);
    // ---- discoveries
    ctx.poi({ x: 8, z: 60, title: { bn: 'আহসান মঞ্জিল', en: 'Ahsan Manzil' }, text: {
      bn: 'ঢাকার নবাব আবদুল গনি ১৮৫৯ থেকে ১৮৭২ সালের মধ্যে এই প্রাসাদ নির্মাণ করেন এবং ছেলে খাজা আহসানুল্লাহর নামে নাম রাখেন। ১৮৮৮ সালের টর্নেডোর পর পুনর্নির্মাণের সময় বড় গম্বুজটি যুক্ত হয়। ১৯৯২ সাল থেকে এটি জাদুঘর।',
      en: 'Nawab Abdul Ghani of Dhaka built this palace between 1859 and 1872 and named it after his son, Khwaja Ahsanullah. The great dome was added during rebuilding after the 1888 tornado. It has been a museum since 1992.' } });
    ctx.poi({ x: 4.5, z: zf + 2.2, y: y0 + F1, title: { bn: 'বঙ্গভঙ্গ, ১৯০৫', en: 'The Partition of Bengal, 1905' }, text: {
      bn: '১৯০৫ সালে লর্ড কার্জন বাংলা ভাগ করে ‘পূর্ববঙ্গ ও আসাম’ প্রদেশ গঠন করেন, রাজধানী হয় ঢাকা। এর বিরুদ্ধে স্বদেশী আন্দোলন গড়ে ওঠে এবং ১৯১১ সালে বঙ্গভঙ্গ রদ হয়। ক্ষতিপূরণ হিসেবে ১৯২১ সালে ঢাকা বিশ্ববিদ্যালয় প্রতিষ্ঠিত হয়।',
      en: 'In 1905 Lord Curzon partitioned Bengal and created the province of Eastern Bengal and Assam, with Dhaka as its capital. The Swadeshi movement rose against it and the partition was annulled in 1911. Partly in compensation, the University of Dhaka was founded in 1921.' } });
    ctx.poi({ x: 46, z: BUND - 1, title: { bn: 'পলাশী থেকে কোম্পানি শাসন', en: 'From Plassey to Company rule' }, text: {
      bn: '১৭৫৭ সালে পলাশীর যুদ্ধে নবাব সিরাজউদ্দৌলার পরাজয়ের পর ইস্ট ইন্ডিয়া কোম্পানি বাংলার কর্তৃত্ব পায়। ১৮৫৮ সালে শাসনভার সরাসরি ব্রিটিশ রাজের হাতে যায়। প্রায় দুশো বছরের এই শাসন ১৯৪৭ সালে শেষ হয়।',
      en: 'After Nawab Siraj-ud-Daulah was defeated at Plassey in 1757, the East India Company took control of Bengal. In 1858 rule passed directly to the British Crown. The roughly two centuries of British rule ended in 1947.' } });
    ctx.poi({ x: -48, z: BUND - 1, title: { bn: 'বাকল্যান্ড বাঁধ', en: 'The Buckland Bund' }, text: {
      bn: '১৮৬৪ সালে ঢাকার কমিশনার সি. টি. বাকল্যান্ড বুড়িগঙ্গার তীরে এই বাঁধ তৈরি করান। এটি হয়ে ওঠে ঢাকাবাসীর প্রিয় বিকেলের ভ্রমণপথ। পাশেই সদরঘাট থেকে স্টিমার যেত নারায়ণগঞ্জ, বরিশাল আর কলকাতায়।',
      en: 'In 1864 Dhaka’s Commissioner C. T. Buckland had this embankment built along the Buriganga. It became the city’s favourite evening promenade. Nearby, steamers left Sadarghat for Narayanganj, Barishal and Calcutta.' } });
    ctx.poi({ x: -95, z: 46, title: { bn: 'নর্থব্রুক হল (লালকুঠি)', en: 'Northbrook Hall (Lalkuthi)' }, text: {
      bn: 'গভর্নর জেনারেল লর্ড নর্থব্রুকের ঢাকা সফর স্মরণে ১৮৮০ সালে এই টাউন হল নির্মিত হয়। লাল রঙের জন্য লোকে একে লালকুঠি বলে। এতে মুঘল ও ইউরোপীয় স্থাপত্যের মিশ্রণ দেখা যায়।',
      en: 'This town hall was built in 1880 to mark Governor-General Lord Northbrook’s visit to Dhaka. Its red colour earned it the name Lalkuthi. It blends Mughal and European styles.' } });
    ctx.poi({ x: 70, z: -14, title: { bn: 'মসলিনের পতন, পাটের উত্থান', en: 'Muslin falls, jute rises' }, text: {
      bn: 'কোম্পানি শাসনে বিলাতের কারখানার সস্তা কাপড়ের চাপে ঢাকার মসলিন শিল্প ধ্বংস হয়ে যায় এবং শহরের জনসংখ্যা কমে যায়। উনিশ শতকের শেষে পূর্ববঙ্গের পাট বিশ্ববাজারের প্রধান পণ্য হয়ে ওঠে, যাকে বলা হতো ‘সোনালি আঁশ’।',
      en: 'Under Company rule, cheap cloth from British mills destroyed Dhaka’s muslin industry and the city’s population fell. By the late 19th century East Bengal’s jute, the “golden fibre”, had become a leading product on world markets.' } });
    ctx.poi({ x: -64, z: -12, title: { bn: 'পালকি আর ঘোড়ার গাড়ি', en: 'Palanquins & horse carriages' }, text: {
      bn: 'উনিশ শতকে ঢাকার রাস্তায় ঘোড়ার গাড়ি জনপ্রিয় হয়, আর ধনীরা চলতেন পালকিতে। রিকশা তখনো আসেনি; ঢাকায় রিকশা আসে ১৯৩০-এর দশকের শেষে।',
      en: 'In the 19th century horse carriages became popular on Dhaka’s streets, and the wealthy travelled by palanquin. There were no rickshaws yet; they reached Dhaka only in the late 1930s.' } });
  },
};
