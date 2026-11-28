// Khalifatabad (Bagerhat), Bengal Sultanate, 15th c.: the Shat Gombuj (Sixty Dome) Mosque.
import * as THREE from 'three';
import { fbm, smoothstep } from '../../core/util.js';
import { frustumRoof } from '../Builder.js';
import { hut, stall, pots, well, walkers, group, person, ghat, roadStrip, shed } from './common.js';

const MX = 16.5, MZ = 24, WT = 2.2, WH = 7.2; // mosque half-extents, wall thickness & height
const IX = MX - WT, IZ = MZ - WT; // interior half-extents
const NB_Z = 11, NB_X = 7;
const BZ = (IZ * 2) / NB_Z, BX = (IX * 2) / NB_X;
const DIGHI = { x: -95, z: 0, hw: 36, hd: 50 };

function height(x, z) {
  let h = 0.8 + fbm(x * 0.012, z * 0.012, 3) * 0.6 + fbm(x * 0.06, z * 0.06, 2) * 0.08;
  // flatten the mosque compound
  const c = Math.max(Math.abs(x) / 40, Math.abs(z) / 45);
  h = h + (0.8 - h) * smoothstep(1.15, 0.95, c);
  // Ghora Dighi
  const d = Math.max(Math.abs(x - DIGHI.x) / DIGHI.hw, Math.abs(z - DIGHI.z) / DIGHI.hd);
  h = h + (-2.6 - h) * smoothstep(1.12, 0.9, d);
  // canal to the south
  const cz = 120 + Math.sin(x * 0.02) * 6;
  h = h + (-2.2 - h) * smoothstep(16, 8, Math.abs(z - cz));
  return h;
}

const SAY = {
  teacher: [
    { bn: 'আগে হাতের লেখা সুন্দর করো, তারপর বড় বড় কিতাব।', en: 'First make your handwriting beautiful, then the big books.' },
    { bn: 'এই মসজিদে নামাজের পাশাপাশি পড়াশোনা আর বিচার-সালিশও হয়।', en: 'Besides prayer, this mosque is used for teaching and settling disputes.' },
  ],
  mason: [
    { bn: 'দেয়াল প্রায় আড়াই মিটার পুরু, তাই ভেতরটা গরমেও ঠান্ডা থাকে।', en: 'The walls are about two and a half metres thick, so it stays cool inside even in summer.' },
    { bn: 'কার্নিশটা বাঁকা করেছি আমাদের গ্রামের চালাঘরের মতো, যাতে বৃষ্টির পানি গড়িয়ে পড়ে।', en: 'We curved the cornice like the roof of a village hut, so the rain runs off.' },
  ],
  fisher: [
    { bn: 'এদিকের মাটির নিচের পানি লোনা। খান জাহান আলী বড় বড় দিঘি কাটিয়েছেন মিঠা পানির জন্য।', en: 'The ground water here is salty. Khan Jahan Ali had great tanks dug for fresh water.' },
    { bn: 'দিঘিতে রুই, কাতলা ধরি। আর কুমির? ওরা ঠাকুর দিঘিতে থাকে!', en: 'I catch rohu and catla in the tank. Crocodiles? They live in the other tank!' },
  ],
  trader: [
    { bn: 'ইবনে বতুতা লিখে গেছেন, খোরাসানের লোকেরা বাংলাকে বলত ‘নিয়ামতে ভরা দোজখ’, এত সস্তা আর এত প্রাচুর্য!', en: 'Ibn Battuta wrote that people from Khorasan called Bengal “a hell full of good things”, so cheap and so plentiful!' },
    { bn: 'চাল, চিনি, সুতি কাপড় যায় দূর দেশে। চীনের জাহাজও আসে বাংলার বন্দরে।', en: 'Rice, sugar and cotton cloth go to far lands. Even Chinese ships call at Bengal’s ports.' },
  ],
  woman: [
    { bn: 'দিঘির মিঠা পানি নিয়ে বাড়ি যাই। রান্না আর খাওয়ার জন্য এটাই ভরসা।', en: 'I carry fresh water home from the tank. We rely on it for cooking and drinking.' },
  ],
};

function slabWithHole(w, d, t, hole) {
  const shape = new THREE.Shape([new THREE.Vector2(-w / 2, -d / 2), new THREE.Vector2(w / 2, -d / 2), new THREE.Vector2(w / 2, d / 2), new THREE.Vector2(-w / 2, d / 2)]);
  if (hole === 'circle') {
    const r = Math.min(w, d) / 2 - 0.12;
    const p = new THREE.Path();
    p.absarc(0, 0, r, 0, Math.PI * 2, true);
    shape.holes.push(p);
  } else if (hole === 'square') {
    const p = new THREE.Path([new THREE.Vector2(-w / 2 + 0.2, -d / 2 + 0.2), new THREE.Vector2(-w / 2 + 0.2, d / 2 - 0.2), new THREE.Vector2(w / 2 - 0.2, d / 2 - 0.2), new THREE.Vector2(w / 2 - 0.2, -d / 2 + 0.2)]);
    shape.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 14 });
  g.rotateX(-Math.PI / 2);
  return g;
}

export default {
  id: 'sultanate',
  seed: 41,
  size: 380,
  waterLevel: 0,
  start: { x: 58, z: 4, yaw: Math.PI / 2 },
  intro: { x: 80, y: 55, z: 70, look: [0, 5, 0] },
  env: {
    top: '#5f93cc', horizon: '#f2dcb4', bottom: '#b8a27a',
    sunElev: 30, sunAzim: 62, sunColor: '#ffdfb0', sunIntensity: 3.3,
    hemiSky: '#bfd6ec', hemiGround: '#6a5636', hemiIntensity: 1.35,
    fog: ['#e8d8b8', 70, 420], exposure: 1.0, clouds: 0.5, cloudColor: '#fffaf0',
    water: { deep: '#33504a', shallow: '#6a8a6a', flow: [0.01, 0.005] },
    bloom: { strength: 0.25, radius: 0.5, threshold: 0.9 },
  },
  audio: { wind: 0.5, water: 0.7, birds: 1.2, koel: 1, crowd: 0.4, crows: 0.4 },
  height,
  paint(p, w) {
    p.fill('#6f8c40');
    p.blotches(['#7c9848', '#5e7c36', '#8a9c52', '#6a7c3c'], 280, 4, 20, 0.4);
    p.rect(0, 0, 66, 78, '#9c8a62', { alpha: 0.7 });
    p.rect(0, 0, 40, 54, '#a89272', { alpha: 0.7 });
    p.blotches(['#a89068', '#8c7a54'], 60, 2, 8, 0.4, { x: 0, z: 0, w: 60, d: 70 });
    p.byHeight(w, (h) => (h < 0.2 ? ['#5e5038', 0.9] : h < 0.6 ? ['#8a7a58', 0.5] : null));
    p.path([[60, -180], [60, 180]], 6, '#9c7a5a');
    p.path([[33, 0], [60, 0]], 4, '#a08060');
    p.path([[-33, 0], [-56, 0]], 3.5, '#a08060');
  },
  build(ctx) {
    const { b, veg, crowd, herd, vehicles, fx, r, world, Path, graphFromPaths } = ctx;
    const y0 = 0.8;
    const brickCol = '#f0c8b0';
    // ---- floor
    b.box('brickPave', IX * 2 + 0.2, 0.12, IZ * 2 + 0.2, 0, y0 - 0.02, 0, { color: '#e8c8b0' });
    b.box('brick', MX * 2 + 3, 0.5, MZ * 2 + 3, 0, y0 - 0.48, 0, { color: '#c89878', solid: false });
    // ---- outer walls with doors
    const zc = (j) => -IZ + (j + 0.5) * BZ;
    const xc = (i) => -IX + (i + 0.5) * BX;
    const eastOps = [], nsOps = [];
    for (let j = 0; j < NB_Z; j++) eastOps.push({ c: -zc(j), w: j === 5 ? 2.5 : 1.8, h: j === 5 ? 4.6 : 3.7, kind: 'pointed' });
    for (let i = 0; i < NB_X; i++) nsOps.push({ c: xc(i), w: 1.6, h: 3.4, kind: 'pointed' });
    b.archWall('brick', MZ * 2, WH, WT, MX - WT / 2, y0, 0, { ry: Math.PI / 2, openings: eastOps, color: brickCol, trim: 'terracotta', trimColor: '#ffd8c0' });
    b.box('brick', WT, WH, MZ * 2, -MX + WT / 2, y0, 0, { color: brickCol });
    b.archWall('brick', MX * 2 - WT * 2, WH, WT, 0, y0, -MZ + WT / 2, { openings: nsOps, color: brickCol, trim: 'terracotta', trimColor: '#ffd8c0' });
    b.archWall('brick', MX * 2 - WT * 2, WH, WT, 0, y0, MZ - WT / 2, { openings: nsOps, color: brickCol, trim: 'terracotta', trimColor: '#ffd8c0' });
    // curved Bengali cornice + terracotta band
    const cornice = (len, cx, cz, ry, nx, nz) => {
      const seg = 22;
      for (let k = 0; k < seg; k++) {
        const u = (k + 0.5) / seg;
        const lift = 0.7 * (1 - (2 * u - 1) ** 2);
        const lx = -len / 2 + u * len;
        const px = cx + Math.cos(ry) * lx, pz = cz - Math.sin(ry) * lx;
        b.box('brick', len / seg + 0.02, 0.5 + lift, WT + 0.3, px, y0 + WH, pz, { ry, color: '#e0a888', solid: false });
      }
      b.box('terracotta', len, 0.6, 0.12, cx + nx * (WT / 2 + 0.05), y0 + WH - 1.0, cz + nz * (WT / 2 + 0.05), { ry, solid: false, color: '#ffd0b0' });
    };
    cornice(MZ * 2 - 4, MX - WT / 2, 0, Math.PI / 2, 1, 0);
    cornice(MZ * 2 - 4, -MX + WT / 2, 0, Math.PI / 2, -1, 0);
    cornice(MX * 2 - 4, 0, -MZ + WT / 2, 0, 0, -1);
    cornice(MX * 2 - 4, 0, MZ - WT / 2, 0, 0, 1);
    // corner towers
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const tx = sx * MX, tz = sz * MZ;
      b.cyl('brick', 2.4, 2.7, WH + 1.6, tx, y0, tz, { seg: 20, color: '#e8b8a0' });
      for (const hy of [2.4, 4.8, 7.2]) b.cyl('brick', 2.75, 2.75, 0.3, tx, y0 + hy, tz, { seg: 20, color: '#d8987a', solid: false });
      b.dome('domeIn', 2.3, tx, y0 + WH + 1.6, tz, { seg: 16, sy: 0.85, color: '#e8b8a0', finial: 'stone', finialColor: '#c0b090' });
    }
    // ---- interior: 60 pillars, arcades, 77 bays (domes + chauchala over the central aisle)
    for (let i = 1; i < NB_X; i++)
      for (let j = 1; j < NB_Z; j++) {
        const x = -IX + i * BX, z = -IZ + j * BZ;
        b.cyl('basalt', 0.3, 0.34, 3.6, x, y0, z, { seg: 10, color: '#8a8580' });
        b.box('stone', 0.9, 0.3, 0.9, x, y0 + 3.4, z, { color: '#9a9080', solid: false });
      }
    const arcH = 2.6, arcY = y0 + 3.6;
    for (let j = 1; j < NB_Z; j++) {
      const ops = [];
      for (let i = 0; i < NB_X; i++) ops.push({ c: xc(i), w: BX - 0.8, h: 1.9 + 0.2 });
      b.archWall('brick', IX * 2, arcH, 0.6, 0, arcY, -IZ + j * BZ, { openings: ops, color: '#f4d8c4', solid: false });
    }
    for (let i = 1; i < NB_X; i++) {
      const ops = [];
      for (let j = 0; j < NB_Z; j++) ops.push({ c: -zc(j), w: BZ - 0.8, h: 2.0 });
      b.archWall('brick', IZ * 2, arcH, 0.6, -IX + i * BX, arcY, 0, { ry: Math.PI / 2, openings: ops, color: '#f4d8c4', solid: false });
    }
    const roofY = arcY + arcH;
    for (let i = 0; i < NB_X; i++)
      for (let j = 0; j < NB_Z; j++) {
        const x = xc(i), z = zc(j);
        const aisle = j === 5;
        b.geom('brick', slabWithHole(BX, BZ, 0.6, aisle ? 'square' : 'circle'), x, roofY, z, { color: '#f0d0b8' });
        if (aisle) b.geom('domeIn', frustumRoof(BX - 0.2, BZ - 0.2, 1.7, { tw: BX * 0.25, td: 0.1, curve: 0.25 }), x, roofY + 0.6, z, { color: '#e8b098' });
        else b.dome('domeIn', Math.min(BX, BZ) / 2 - 0.12, x, roofY + 0.55, z, { seg: 16, sy: 0.8, color: '#e8b098' });
      }
    world.col.addBox(0, 0, MX * 2, MZ * 2, 0, roofY, roofY + 3);
    // mihrabs on the west (qibla) wall
    for (let j = 0; j < NB_Z; j++) {
      const z = zc(j), big = j === 5;
      b.box('stone', 0.3, big ? 3.8 : 3.0, big ? 2.2 : 1.6, -IX + 0.15, y0, z, { color: '#b8a890', solid: false });
      b.box('woodDark', 0.12, big ? 2.8 : 2.2, big ? 1.4 : 1.0, -IX + 0.32, y0 + 0.3, z, { color: '#3a2a20', solid: false });
      b.box('terracotta', 0.1, 0.5, big ? 2.0 : 1.4, -IX + 0.33, y0 + (big ? 3.2 : 2.5), z, { color: '#ffd0b0', solid: false });
    }
    // a minbar beside the central mihrab
    b.stairs('stone', 0.9, 1.6, 0.45, 5, -IX + 3.2, y0, -2.2, { ry: -Math.PI / 2, color: '#b0a088' });
    // ---- compound wall & eastern gateway
    const CW = 33, CD = 39;
    b.archWall('brick', CD * 2, 2.4, 0.8, CW, y0, 0, { ry: Math.PI / 2, color: '#e8b8a0', openings: [{ c: 0, w: 4, h: 3.2 }] });
    b.archWall('brick', CW * 2, 2.4, 0.8, 0, y0, -CD, { color: '#e8b8a0', openings: [{ c: -20, w: 3, h: 3 }] });
    b.box('brick', CW * 2, 2.4, 0.8, 0, y0, CD, { color: '#e8b8a0' });
    b.archWall('brick', 7, 5.4, 4, CW, y0, 0, { ry: Math.PI / 2, color: '#e8b8a0', openings: [{ c: 0, w: 3.2, h: 4, kind: 'pointed' }] });
    b.dome('domeIn', 1.8, CW, y0 + 5.4, 0, { seg: 14, sy: 0.8, color: '#e8b098', finial: 'stone', finialColor: '#c0b090' });
    b.archWall('brick', CD * 2, 2.4, 0.8, -CW, y0, 0, { ry: Math.PI / 2, color: '#e8b8a0', openings: [{ c: 0, w: 3, h: 3 }] });
    roadStrip(ctx, [[MX, 0], [CW + 3, 0], [60, 0]], 3.2, 'brickPave', { color: '#e8c8b0' });
    roadStrip(ctx, [[60, -185], [60, 185]], 5, 'brickPave', { color: '#d8b8a0' });
    // ---- Ghora Dighi ghat & town
    ghat(ctx, DIGHI.x + DIGHI.hw + 0.5, 0, { ry: Math.PI / 2, w: 10, steps: 10, rise: 0.32, run: 0.6, y: -2.4, mat: 'brick' });
    roadStrip(ctx, [[-CW, 0], [DIGHI.x + DIGHI.hw + 9, 0]], 3, 'brickPave', { color: '#e0c0a8' });
    veg.scatter('lotus', 50, { x: DIGHI.x, z: DIGHI.z, w: 60, d: 90 }, { clear: 0, filter: (x, z) => world.terrainAt(x, z) < -0.8 && Math.abs(z) > 10 });
    const town = [[78, -40], [80, -25], [78, 30], [82, 45], [90, -60], [92, 60], [76, 80], [76, -85], [100, 10], [102, -20], [42, -70], [-10, -75], [-30, 70], [10, 72], [42, 68]];
    town.forEach(([x, z], i) => hut(ctx, x, z, { ry: x > 60 ? Math.PI / 2 : z > 0 ? Math.PI : 0, w: 6, d: 4.4, h: 2.8, wall: i % 3 === 0 ? 'brickOld' : 'mud', roof: i % 3 === 0 ? 'tile' : 'thatch', color: i % 3 === 0 ? '#e8b898' : '#ffffff', curve: 0.4 }));
    // market under a banyan by the high road
    veg.add('banyan', 70, -6, { variant: 0 });
    for (let i = 0; i < 5; i++) stall(ctx, 67, 14 + i * 5, { ry: -Math.PI / 2, cloth: ['#2f6b4f', '#d9a944', '#c9473d', '#e8dcc0', '#3c5a8a'][i] });
    pots(ctx, 72, 12, 7);
    well(ctx, 26, -26);
    shed(ctx, 48, 36, { w: 6, d: 4 });
    // ---- vegetation: Bagerhat is a sea of coconut & betel palms
    const compound = (x, z) => Math.abs(x) < CW + 3 && Math.abs(z) < CD + 3;
    const dighi = (x, z) => Math.abs(x - DIGHI.x) < DIGHI.hw + 6 && Math.abs(z - DIGHI.z) < DIGHI.hd + 6;
    const free = (x, z) => !compound(x, z) && !dighi(x, z) && Math.abs(x - 60) > 6;
    veg.scatter('palm', 90, { x: 0, z: 0, w: 370, d: 370 }, { filter: free });
    veg.scatter('betel', 60, { x: 0, z: 0, w: 370, d: 370 }, { filter: free });
    veg.scatter('mango', 26, { x: 0, z: 0, w: 370, d: 370 }, { filter: free });
    veg.scatter('banana', 30, { x: 0, z: 0, w: 370, d: 370 }, { filter: free });
    veg.scatter('golpata', 60, { x: 0, z: 120, w: 370, d: 40 }, { clear: 0.5, filter: (x, z) => { const h = world.terrainAt(x, z); return h > -0.4 && h < 0.7; } });
    veg.scatter('palm', 10, { x: 0, z: 0, w: 64, d: 76 }, { filter: (x, z) => Math.abs(x) > MX + 5 || Math.abs(z) > MZ + 5 });
    veg.scatter('flowerbed', 10, { x: 0, z: 0, w: 64, d: 76 }, { filter: (x, z) => (Math.abs(x) > MX + 5 || Math.abs(z) > MZ + 5) && Math.abs(z) > 3 });
    veg.scatter('grass', Math.round(2200 * ctx.grass), { x: 0, z: 0, w: 370, d: 370 }, { filter: (x, z) => !compound(x, z) || Math.abs(x) > MX + 4 || Math.abs(z) > MZ + 4, clear: 0.4 });
    veg.scatter('reed', 90, { x: DIGHI.x, z: 0, w: 84, d: 112 }, { clear: 0, filter: (x, z) => { const h = world.terrainAt(x, z); return h > -0.5 && h < 0.4; } });
    // ---- people
    const g = graphFromPaths([
      [[60, -180], [60, -60], [60, 0], [60, 60], [60, 180]],
      [[60, 0], [CW + 4, 0], [MX + 3, 0], [MX + 3, -20], [MX + 3, 20]],
      [[-CW + 2, 0], [-CW - 4, 0], [DIGHI.x + DIGHI.hw + 8, 0]],
      [[60, 60], [80, 30]], [[60, -60], [80, -25]],
    ]);
    walkers(ctx, g, 26, ['sultanMan', 'villagerWoman', 'sultanMan', 'villagerMan', 'child'], {});
    // inside: a maktab class and readers
    person(ctx, -8, 12, 'sultanMan', { pose: 'sitGround', yaw: -Math.PI / 2, extra: { over: { beard: true, beardColor: '#e0ddd6', hairColor: '#cfcac2' } }, talk: SAY.teacher, name: { bn: 'শিক্ষক', en: 'Teacher' } });
    for (let i = 0; i < 6; i++) {
      const x = -11.5 - (i % 3) * 1.1, z = 10.5 + Math.floor(i / 3) * 1.6 + (i % 3) * 0.3;
      crowd.add({ x, z, yaw: Math.PI / 2, outfit: ctx.dress(r, 'child', { over: { top: '#f1ede2', head: 'cap', headColor: '#f4f1e8', lower: 'legs', legs: '#f1ede2' } }), scale: 0.65, behavior: { type: 'stand', pose: 'read' } });
    }
    for (let i = 0; i < 4; i++) person(ctx, i * 3.2, -8 + (i % 2) * 5, 'sultanMan', { pose: 'sitGround', yaw: -Math.PI / 2 });
    person(ctx, 10, -MZ - 1.5, 'villagerMan', { yaw: 0, pose: 'work', talk: SAY.mason, name: { bn: 'রাজমিস্ত্রি', en: 'Mason' } });
    person(ctx, DIGHI.x + DIGHI.hw + 3, -6, 'villagerMan', { yaw: -Math.PI / 2, pose: 'sitGround', talk: SAY.fisher, name: { bn: 'জেলে', en: 'Fisherman' } });
    for (let i = 0; i < 4; i++) crowd.add({ x: 0, z: 0, outfit: ctx.dress(r, 'villagerWoman', { over: { carry: 'pot', carryColor: '#c9a24a' } }), talk: i === 0 ? SAY.woman : null, name: i === 0 ? { bn: 'গ্রামের বধূ', en: 'Village woman' } : null, behavior: { type: 'loop', path: [[DIGHI.x + DIGHI.hw + 6, 2], [-CW - 5, 2], [-CW - 5, 45], [-45, 58], [-40, 62], [-CW - 2, 45], [-CW - 2, 4], [DIGHI.x + DIGHI.hw + 6, 4]], speed: 0.9, offset: i / 4, spread: 0.3 } });
    for (let i = 0; i < 5; i++) person(ctx, 69, 14 + i * 5, i % 2 ? 'sultanMan' : 'villagerMan', { yaw: -Math.PI / 2, pose: i % 2 ? 'talk' : 'idle', talk: i === 2 ? SAY.trader : null, name: i === 2 ? { bn: 'সওদাগর', en: 'Merchant' } : null });
    group(ctx, 24, 18, 3, ['sultanMan', 'sultanMan', 'sultanMan'], {});
    group(ctx, 74, -10, 4, ['villagerMan', 'villagerMan', 'child', 'villagerMan'], { poses: ['sitGround', 'sitGround', 'idle', 'sitGround'] });
    for (let i = 0; i < 4; i++) crowd.add({ x: DIGHI.x + DIGHI.hw + 8, z: 14, outfit: ctx.dress(r, 'child'), scale: 0.62, behavior: { type: 'wander', x: DIGHI.x + DIGHI.hw + 9, z: 16, r: 5, speed: 1.8 } });
    // animals & boats
    for (let i = 0; i < 5; i++) herd.add('goat', 90 + r() * 8, 30 + r() * 8, { behavior: { type: 'graze', x: 92, z: 34, r: 7 } });
    for (let i = 0; i < 3; i++) herd.add('cow', -40 + r() * 10, -80 + r() * 10, { behavior: { type: 'graze', x: -40, z: -80, r: 12 } });
    herd.add('dog', 55, 10, { behavior: { type: 'graze', x: 60, z: 0, r: 25 } });
    const canal = new Path([[-190, 117], [0, 121], [190, 117], [190, 125], [0, 129], [-190, 125]]);
    for (let i = 0; i < 3; i++) {
      const m = person(ctx, 0, 0, 'villagerMan', {});
      m.ridePose = 'row';
      vehicles.add(i === 2 ? 'sailboat' : 'boat', { path: canal, d: (i * canal.total) / 3, speed: 2, water: true, riders: [m] });
    }
    const dpath = new Path([[DIGHI.x - 15, -25], [DIGHI.x + 15, -25], [DIGHI.x + 15, 25], [DIGHI.x - 15, 25]]);
    const fm = person(ctx, 0, 0, 'villagerMan', {});
    fm.ridePose = 'row';
    vehicles.add('boat', { path: dpath, speed: 1.0, water: true, riders: [fm], scale: 0.8 });
    fx.flock({ x: -95, z: 0, y: 20, r: 40, n: 12, color: '#f4f4f0', speed: 0.3, size: 1.2 });
    fx.flock({ x: 30, z: 20, y: 34, r: 60, n: 9, color: '#1a1a1a', speed: 0.25 });
    fx.motesAround(140, '#fff1c8', 0.1);
    fx.fire(88, world.terrainAt(88, -55), -55, 0.6);
    // ---- discoveries
    ctx.poi({ x: CW + 6, z: 6, title: { bn: 'খান জাহান আলী ও খলিফাতাবাদ', en: 'Khan Jahan Ali & Khalifatabad' }, text: {
      bn: 'পঞ্চদশ শতকে খান জাহান আলী সুন্দরবনের প্রান্তে জঙ্গল কেটে খলিফাতাবাদ নগর গড়েন। তিনি রাস্তা, সেতু, দিঘি আর বহু মসজিদ নির্মাণ করেন। ১৪৫৯ সালে তাঁর মৃত্যু হয়। আজকের বাগেরহাট এই নগরেরই উত্তরসূরি।',
      en: 'In the 15th century Khan Jahan Ali cleared the forest at the edge of the Sundarbans and built the city of Khalifatabad. He built roads, bridges, tanks and many mosques, and died in 1459. Today’s Bagerhat grew from this city.' } });
    ctx.poi({ x: 2, z: 3, title: { bn: '৬০টি স্তম্ভ, ৭৭টি গম্বুজ', en: '60 pillars, 77 domes' }, text: {
      bn: 'নাম ‘ষাট গম্বুজ’ হলেও ছাদে আসলে ৭৭টি গম্বুজ, সাতটি সারিতে। মাঝের সারির সাতটি চৌচালা ছাদের মতো, চারকোণা মিনারের মাথায় আরও চারটি গম্বুজ। ভেতরে পাথরের ৬০টি স্তম্ভ ছাদের ভার বহন করে। হয়তো এই ষাট স্তম্ভ থেকেই নামটি এসেছে।',
      en: 'Despite the name “Sixty Domes”, the roof carries 77 domes in seven rows. The seven over the central aisle are shaped like four-sided chauchala roofs, and the four corner towers carry four more. Inside, 60 stone pillars hold up the roof, which may be where the name comes from.' } });
    ctx.poi({ x: 56, z: 22, title: { bn: 'বাংলা সালতানাত', en: 'The Bengal Sultanate' }, text: {
      bn: '১৩৫২ সালে শামসুদ্দিন ইলিয়াস শাহ লখনৌতি, সাতগাঁও আর সোনারগাঁওকে এক করে ‘শাহ-ই-বাঙ্গালাহ’ উপাধি নেন। প্রথমবার পুরো অঞ্চল ‘বাঙ্গালাহ’ নামে এক রাষ্ট্রের অধীনে আসে। এই সালতানাত প্রায় দুশো বছর টিকে ছিল।',
      en: 'In 1352 Shamsuddin Ilyas Shah united Lakhnauti, Satgaon and Sonargaon and took the title “Shah-i-Bangalah”. For the first time the whole region was one state called “Bangalah”. The Sultanate lasted about two hundred years.' } });
    ctx.poi({ x: MX + 4, z: -MZ - 4, title: { bn: 'বাঁকা কার্নিশ: কুঁড়েঘরের প্রভাব', en: 'The curved cornice: a hut’s influence' }, text: {
      bn: 'বৃষ্টিবহুল বাংলার খড়ের চালাঘরের বাঁকা চাল থেকে মসজিদের বাঁকা কার্নিশের ধারণা এসেছে। ইটের তৈরি এই স্থাপত্য, গোলাকার কোণের মিনার আর পোড়ামাটির অলংকরণ মিলে গড়ে উঠেছিল এক স্বতন্ত্র ‘বাংলা রীতি’।',
      en: 'The curved cornice comes from the bent thatched roofs of rainy Bengal’s village huts. Together with brick construction, round corner towers and terracotta ornament it formed a distinct “Bengal style”.' } });
    ctx.poi({ x: DIGHI.x + DIGHI.hw + 10, z: -6, title: { bn: 'ঘোড়া দিঘি', en: 'Ghora Dighi' }, text: {
      bn: 'মসজিদের পশ্চিমে খান জাহান আলীর কাটানো বিশাল দিঘি। লোনা পানির এই অঞ্চলে দিঘিগুলোই ছিল মিঠা পানির প্রধান উৎস। লোকে বলে, ঘোড়ায় চড়ে এর পাড় ঘুরে সীমানা ঠিক করা হয়েছিল, তাই এমন নাম।',
      en: 'West of the mosque lies a huge tank dug under Khan Jahan Ali. In this saline region such tanks were the main source of fresh water. Legend says its banks were marked out on horseback, hence the name “horse tank”.' } });
    ctx.poi({ x: -IX + 3, z: 4, title: { bn: 'মিহরাব ও মসজিদের শহর', en: 'Mihrabs & the mosque city' }, text: {
      bn: 'পশ্চিম দেয়ালে পাথর ও পোড়ামাটির কাজ করা এগারোটি মিহরাব। ১৯৮৫ সালে ইউনেস্কো ‘বাগেরহাটের ঐতিহাসিক মসজিদের শহর’কে বিশ্ব ঐতিহ্য ঘোষণা করে। এখানে পঞ্চাশটিরও বেশি প্রাচীন স্থাপনা আছে।',
      en: 'The west wall has eleven mihrabs worked in stone and terracotta. In 1985 UNESCO inscribed the “Historic Mosque City of Bagerhat” as a World Heritage Site. More than fifty historic monuments survive here.' } });
  },
};
