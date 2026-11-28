// Ekushey February: the barefoot dawn procession (Prabhat Feri) to the Shaheed Minar.
import * as THREE from 'three';
import { fbm } from '../../core/util.js';
import { group, person, roadStrip, lampPost, rot } from './common.js';
import { getVColor } from '../materials.js';
import { colorize } from '../Builder.js';

const MZ = -30; // minar platform z
const SLOGANS = [
  { text: 'রাষ্ট্রভাষা বাংলা চাই', bg: '#f4f1e8', fg: '#141414' },
  { text: 'শহীদ স্মৃতি অমর হোক', bg: '#151515', fg: '#f4f1e8' },
  { text: 'আমার ভাইয়ের রক্তে রাঙানো একুশে ফেব্রুয়ারি', bg: '#f4f1e8', fg: '#b3202a' },
];

function height(x, z) {
  return 1.0 + fbm(x * 0.01, z * 0.01, 3) * 0.25;
}

function bannerTexture(s) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = s.bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = s.fg;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
  ctx.fillStyle = s.fg;
  let size = 84;
  ctx.font = `700 ${size}px "Hind Siliguri", "Noto Sans Bengali", sans-serif`;
  while (ctx.measureText(s.text).width > c.width - 80 && size > 30) {
    size -= 4;
    ctx.font = `700 ${size}px "Hind Siliguri", "Noto Sans Bengali", sans-serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(s.text, c.width / 2, c.height / 2 + 6);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const SAY = {
  student: [
    { bn: 'আমরা খালি পায়ে এসেছি, শহীদদের সম্মানে। ভোরের আলো ফোটার আগেই হাঁটা শুরু করেছি।', en: 'We came barefoot, in honour of the martyrs. We started walking before dawn.' },
    { bn: '“রাষ্ট্রভাষা বাংলা চাই”, এই দাবিতেই আমার ভাইয়েরা প্রাণ দিয়েছে।', en: '“We want Bangla as a state language.” My brothers gave their lives for that demand.' },
  ],
  artist: [
    { bn: 'সারারাত জেগে আমরা রাস্তায় আলপনা এঁকেছি। চালের গুঁড়ো আর রং দিয়ে।', en: 'We stayed up all night painting alpona on the road, with rice powder and colour.' },
  ],
  elder: [
    { bn: 'সেদিন আমতলায় ছাত্রদের সভায় সিদ্ধান্ত হলো, ১৪৪ ধারা ভাঙা হবে। দশজন দশজন করে মিছিল বের হলো।', en: 'That day, at the meeting under the mango tree, the students decided to break Section 144. They marched out in groups of ten.' },
    { bn: 'মেডিকেল কলেজের সামনে গুলি চলল। বরকত, জব্বার, রফিক… ওদের মুখ আজও চোখে ভাসে।', en: 'Shots were fired in front of the Medical College. Barkat, Jabbar, Rafiq… I can still see their faces.' },
  ],
  child: [
    { bn: 'বাবা বলেছে, ভাষার জন্য যারা প্রাণ দিয়েছে, তাদের কখনো ভুলতে নেই।', en: 'Father says we must never forget those who gave their lives for our language.' },
  ],
  mother: [
    { bn: 'মায়ের ভাষায় কথা বলার অধিকার, এর চেয়ে বড় আর কী আছে?', en: 'The right to speak in our mother tongue: what could matter more?' },
  ],
};

export default {
  id: 'language',
  seed: 71,
  size: 300,
  start: { x: 8, z: 46, yaw: 0.1 },
  intro: { x: 30, y: 35, z: 70, look: [0, 6, MZ] },
  env: {
    top: '#46588e', horizon: '#f6b48e', bottom: '#a8846a',
    sunElev: 5, sunAzim: 98, sunColor: '#ffa868', sunIntensity: 2.6,
    hemiSky: '#a8b4d8', hemiGround: '#5a4434', hemiIntensity: 1.45,
    fog: ['#e8b498', 40, 260], exposure: 1.15, clouds: 0.5, cloudColor: '#ffc8b0',
    bloom: { strength: 0.35, radius: 0.6, threshold: 0.8 },
  },
  audio: { wind: 0.3, birds: 1.3, koel: 1.2, crowd: 0.35, pad: 1, crows: 0.4 },
  height,
  async preload() {
    try {
      await document.fonts.load('700 48px "Hind Siliguri"', 'রাষ্ট্রভাষা বাংলা');
    } catch {
      /* fall back to system font */
    }
  },
  paint(p) {
    p.fill('#6f8442');
    p.blotches(['#7e9248', '#62783a', '#8a9658'], 200, 4, 16, 0.4);
    // plaza and approach
    p.rect(0, -6, 64, 54, '#8e8a82');
    p.rect(0, -6, 64, 54, '#a8a49a', { alpha: 0.4 });
    for (let i = -4; i <= 4; i++) p.path([[i * 7, -32], [i * 7, 20]], 0.15, '#7a766e', { soft: 0 });
    for (let j = -4; j <= 7; j++) p.path([[-32, j * 5], [32, j * 5]], 0.15, '#7a766e', { soft: 0 });
    p.rect(0, 40, 300, 12, '#5e5c58');
    p.rect(-48, -40, 8, 160, '#5e5c58');
    p.rect(48, -40, 8, 160, '#5e5c58');
    // alpona floor art on the plaza and the road
    p.alpona(0, 6, 7, { seed: 3 });
    p.alpona(-17, 2, 4.5, { seed: 5, accent: '#e8a020' });
    p.alpona(17, 2, 4.5, { seed: 7, accent: '#e8a020' });
    p.alpona(-12, 16, 3.5, { seed: 9 });
    p.alpona(12, 16, 3.5, { seed: 11 });
    for (let i = 0; i < 9; i++) p.alpona(-120 + i * 30, 40, 4.2, { seed: 20 + i, accent: i % 2 ? '#d33a2c' : '#e8a020' });
    p.path([[-150, 37.2], [150, 37.2]], 0.35, '#f2eee4', { soft: 0 });
    p.path([[-150, 42.8], [150, 42.8]], 0.35, '#f2eee4', { soft: 0 });
  },
  build(ctx) {
    const { b, veg, crowd, fx, r, world, Path, graphFromPaths } = ctx;
    const y0 = world.terrainAt(0, MZ);
    // ---- the Shaheed Minar
    b.box('stone', 46, 0.5, 24, 0, y0 - 0.2, MZ - 2, { color: '#cfcac0' });
    b.box('stone', 36, 0.5, 16, 0, y0 + 0.3, MZ - 4, { color: '#d8d4ca' });
    b.box('marble', 28, 0.5, 9, 0, y0 + 0.8, MZ - 6, { color: '#f2f0ea' });
    const top = y0 + 1.3;
    const zc = MZ - 6;
    const white = '#fbfaf6', bar = '#141414';
    const frame = (cx, h, wd, ry, bend = 0) => {
      const P = (lx, lz) => rot(cx, zc, ry, lx, lz);
      for (const s of [-1, 1]) {
        const [px, pz] = P((s * wd) / 2, 0);
        b.box('marble', 0.55, h, 0.7, px, top, pz, { ry, color: white });
        if (bend) {
          const L = 3.4;
          b.box('marble', 0.55, L, 0.7, px, top + h - 0.05, pz, { ry, rx: bend, color: white, solid: false });
        }
      }
      const yTop = bend ? top + h + Math.cos(bend) * 3.35 : top + h;
      const [tx, tz] = P(0, bend ? Math.sin(bend) * 3.35 : 0);
      b.box('marble', wd + 0.55, 0.55, 0.7, tx, yTop - 0.3, tz, { ry, color: white, solid: false });
      const n = Math.max(3, Math.round(wd / 0.42));
      for (let k = 1; k < n; k++) {
        const lx = -wd / 2 + (k / n) * wd;
        const [bx, bz] = P(lx, 0);
        b.box('metal', 0.07, h - 0.6, 0.07, bx, top + 0.3, bz, { ry, color: bar, solid: false });
      }
      b.box('metal', wd, 0.07, 0.07, ...P(0, 0).flatMap((v, i) => (i === 0 ? [v, top + h * 0.33] : [v])), { ry, color: bar, solid: false });
      b.box('metal', wd, 0.07, 0.07, ...P(0, 0).flatMap((v, i) => (i === 0 ? [v, top + h * 0.66] : [v])), { ry, color: bar, solid: false });
      world.col.addBox(cx, zc, wd + 0.6, 0.8, ry, top, top + h);
    };
    frame(0, 12.5, 3.8, 0, 0.62);
    frame(-5.6, 10, 2.6, 0.18);
    frame(5.6, 10, 2.6, -0.18);
    frame(-9.8, 8, 2.2, 0.34);
    frame(9.8, 8, 2.2, -0.34);
    // the red sun
    b.geom('paint', new THREE.CylinderGeometry(4.6, 4.6, 0.3, 40).rotateX(Math.PI / 2), 0, top + 7.8, zc - 2.4, { color: '#c81e1e' });
    // wreath stands and flowers along the base
    for (let i = 0; i < 18; i++) {
      const x = -12 + (i % 9) * 3, z = MZ + 2.2 + Math.floor(i / 9) * 1.4;
      const tor = new THREE.TorusGeometry(0.55, 0.16, 6, 16);
      b.geom('paint', tor, x, y0 + 1.25, z, { color: ['#c81e1e', '#f4f0e6', '#e8a020', '#c81e1e'][i % 4] });
      b.box('wood', 0.05, 1.3, 0.05, x - 0.4, y0 + 0.3, z + 0.1, { color: '#6a4a30', solid: false, rz: 0.2 });
      b.box('wood', 0.05, 1.3, 0.05, x + 0.4, y0 + 0.3, z + 0.1, { color: '#6a4a30', solid: false, rz: -0.2 });
    }
    // ---- growing heap of offered flowers (instanced)
    const flowerGeo = colorize(new THREE.IcosahedronGeometry(0.09, 0), '#ffffff');
    const flowers = new THREE.InstancedMesh(flowerGeo, getVColor('flowers', { roughness: 0.7 }), 900);
    flowers.count = 0;
    flowers.castShadow = true;
    ctx.add(flowers);
    const fc = new THREE.Color(), fm = new THREE.Matrix4();
    const addFlower = (x, z) => {
      for (let k = 0; k < 6 && flowers.count < 900; k++) {
        const i = flowers.count++;
        fm.makeTranslation(x + (r() - 0.5) * 0.9, y0 + 0.35 + r() * 0.12, z + (r() - 0.5) * 0.6);
        flowers.setMatrixAt(i, fm);
        flowers.setColorAt(i, fc.set(['#c81e1e', '#f4f0e6', '#e8a020', '#d8254a', '#c81e1e'][Math.floor(r() * 5)]));
      }
      flowers.instanceMatrix.needsUpdate = true;
      if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    };
    for (let i = 0; i < 60; i++) addFlower(-14 + r() * 28, MZ + 4.3 + r() * 1.2);
    // ---- Dhaka Medical College (west) & Curzon Hall (east)
    {
      const x = -72, z = -10;
      const ops = [];
      for (let i = 0; i < 12; i++) ops.push({ c: -33 + (i + 0.5) * 5.5, w: 2.6, h: 3.2 });
      for (let f = 0; f < 3; f++) b.archWall('plaster', 66, 4, 0.6, x + 7, world.terrainAt(x, z) + f * 4, z, { ry: Math.PI / 2, openings: ops.map((o) => ({ ...o, sill: f ? 0.9 : 0 })), color: '#e8c890', trim: 'paint', trimColor: '#f6f2e8' });
      b.box('plaster', 12, 12, 66, x, world.terrainAt(x, z), z, { color: '#dcb880' });
      b.box('paint', 14.4, 0.6, 67, x + 1, world.terrainAt(x, z) + 12, z, { color: '#f6f2e8' });
      b.box('plaster', 8, 15, 10, x + 6, world.terrainAt(x, z), z, { color: '#e8c890' });
    }
    {
      const x = 78, z = -50;
      const ops = [];
      for (let i = 0; i < 7; i++) ops.push({ c: -17.5 + (i + 0.5) * 5, w: 2.8, h: 4.4, kind: 'pointed' });
      b.box('brickRed', 12, 9, 36, x, world.terrainAt(x, z), z, { color: '#e88a70' });
      b.archWall('brickRed', 35, 7, 0.7, x - 6.6, world.terrainAt(x, z), z, { ry: Math.PI / 2, openings: ops, color: '#f09a80', trim: 'paint', trimColor: '#f6f0e8' });
      b.box('paint', 13, 0.4, 37, x, world.terrainAt(x, z) + 9, z, { color: '#f6f0e8' });
      for (const s of [-1, 1]) {
        b.cyl('brickRed', 1.6, 1.8, 13, x - 5.5, world.terrainAt(x, z), z + s * 17, { seg: 8, color: '#e88a70' });
        b.dome('plasterClean', 1.6, x - 5.5, world.terrainAt(x, z) + 13, z + s * 17, { seg: 12, sy: 1.3, color: '#f6f0e8', finial: 'gold' });
      }
      b.box('brickRed', 8, 4, 8, x, world.terrainAt(x, z) + 9, z, { color: '#e88a70' });
      b.dome('plasterClean', 2.6, x, world.terrainAt(x, z) + 13, z, { seg: 14, sy: 1.2, color: '#f6f0e8', finial: 'gold' });
    }
    // ---- roads & lamps
    roadStrip(ctx, [[-150, 40], [150, 40]], 12, 'asphalt', { color: '#e8e4dc', lift: 0.02 });
    for (let i = 0; i < 12; i++) {
      lampPost(ctx, -138 + i * 25, 33);
      lampPost(ctx, -125 + i * 25, 47);
    }
    for (let i = 0; i < 9; i++) fx.fire(-138 + i * 25, world.terrainAt(0, 33) + 3.4, 33, 0.12);
    // ---- trees: shimul in bloom, rain trees, debdaru
    const shimul = [[-36, 24], [36, 24], [-38, -24], [38, -24], [-60, 50], [60, 50], [-90, 30], [95, 30]];
    shimul.forEach(([x, z]) => veg.add('shimul', x, z));
    fx.petalsAt(shimul.map(([x, z]) => [x, z, 7]), '#d8321f');
    veg.add('mango', -42, 18, { variant: 0, s: 1.3 });
    for (let i = 0; i < 10; i++) {
      veg.add('debdaru', -140 + i * 30, 52);
      veg.add('raintree', -125 + i * 30, 28 + (i % 2) * 2);
    }
    veg.scatter('debdaru', 16, { x: 0, z: -90, w: 280, d: 100 }, { filter: (x, z) => z < -55 });
    veg.scatter('raintree', 14, { x: 0, z: -90, w: 280, d: 100 }, { filter: (x, z) => z < -60 && Math.abs(x) > 20 });
    veg.scatter('grass', Math.round(1400 * ctx.grass), { x: 0, z: 0, w: 290, d: 290 }, { filter: (x, z) => (Math.abs(x) > 34 || z < -40 || z > 24) && Math.abs(z - 40) > 7, clear: 0.5 });
    veg.scatter('flowerbed', 12, { x: 0, z: -20, w: 70, d: 40 }, { filter: (x, z) => Math.abs(x) > 26 });
    // ---- the procession (Prabhat Feri)
    const loop = [[140, 38.5], [8, 38.5], [6, 28], [5, 14], [4, MZ + 7], [0, MZ + 6.2], [-4, MZ + 7], [-5, 14], [-6, 28], [-8, 41.5], [-140, 41.5], [-145, 50], [145, 50]];
    const stopIdx = 5;
    const n = Math.round(46 * ctx.density) + 10;
    const procession = [];
    for (let i = 0; i < n; i++) {
      const female = r() < 0.45;
      const child = r() < 0.12;
      const kind = child ? 'child' : female ? 'student52f' : 'student52m';
      const a = crowd.add({
        x: 0, z: 40,
        outfit: ctx.dress(r, kind, { over: child ? { carry: 'flowers', top: '#f4f2ec', bottom: '#151515' } : {} }),
        scale: child ? 0.65 : undefined,
        talk: i === 3 ? SAY.student : i === 11 ? SAY.mother : i === 17 && child ? SAY.child : null,
        name: i === 3 ? { bn: 'ছাত্র', en: 'Student' } : i === 11 ? { bn: 'মা', en: 'Mother' } : null,
        behavior: { type: 'loop', path: loop, speed: 0.75, offset: i / n, spread: 1.1, stops: [{ i: stopIdx, time: 2.6, pose: 'offer', onStop: (ag) => addFlower(ag.x + (r() - 0.5) * 4, MZ + 4.6 + r() * 0.9) }] },
      });
      procession.push(a);
    }
    // banners carried by pairs of marchers
    const banners = [];
    for (let k = 0; k < 3; k++) {
      const pair = [0, 1].map(() => crowd.add({ x: 0, z: 40, outfit: ctx.dress(r, 'student52m', { carry: 'staff', over: { carryColor: '#5a4330' } }), behavior: { type: 'stand' } }));
      const mat = new THREE.MeshStandardMaterial({ map: bannerTexture(SLOGANS[k]), side: THREE.DoubleSide, roughness: 0.9 });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      mesh.castShadow = true;
      ctx.add(mesh);
      banners.push({ pair, mesh, d: (k / 3 + 0.08) * 1 });
    }
    const bannerPath = new Path(loop.filter((_, i) => i !== stopIdx));
    const pv = new THREE.Vector3();
    ctx.onUpdate((dt) => {
      for (const bn of banners) {
        const blocked = world.player && Math.hypot(world.player.x - bn.pair[0].x, world.player.z - bn.pair[0].z) < 2;
        if (!blocked) bn.d += dt * 0.75;
        const center = bn.d * bannerPath.total;
        const p0 = bannerPath.at(center + 1.6), p1 = bannerPath.at(center - 1.6);
        const pts = [p0, p1];
        bn.pair.forEach((a, i) => {
          const pp = pts[i];
          const nx = Math.cos(pp.yaw), nz = -Math.sin(pp.yaw);
          a.x = pp.x + nx * 0.0;
          a.z = pp.z + nz * 0.0;
          a.y = world.terrainAt(a.x, a.z);
          a.yaw = pp.yaw;
          a.attached = { pose: 'walk', moving: !blocked, speed: 0.75 };
        });
        const ax = bn.pair[0], bx = bn.pair[1];
        pv.set((ax.x + bx.x) / 2, (ax.y + bx.y) / 2 + 1.95, (ax.z + bx.z) / 2);
        bn.mesh.position.copy(pv);
        const len = Math.hypot(ax.x - bx.x, ax.z - bx.z);
        bn.mesh.scale.set(Math.max(1, len), 0.62, 1);
        bn.mesh.rotation.set(0, Math.atan2(-(ax.z - bx.z), ax.x - bx.x), 0);
      }
    });
    // people standing in silence, alpona painters, an elder by the mango tree
    group(ctx, -18, 8, 5, ['student52m', 'student52f', 'student52f', 'student52m', 'child'], { radius: 1.6, poses: ['idle'] });
    group(ctx, 18, 12, 4, ['student52f', 'student52m', 'student52f', 'student52m'], { radius: 1.4, poses: ['idle'] });
    person(ctx, -14, 18, 'student52f', { pose: 'sitGround', yaw: 0.4, extra: { carry: null }, talk: SAY.artist, name: { bn: 'আলপনা শিল্পী', en: 'Alpona painter' } });
    person(ctx, -11.5, 19.5, 'student52f', { pose: 'work', yaw: 2, extra: { carry: null } });
    person(ctx, -40, 22, 'student52m', { yaw: 0.6, extra: { carry: null, over: { hairColor: '#d8d4cc', beard: true, beardColor: '#e4e0d8', carry: 'staff', carryColor: '#5a4330' } }, talk: SAY.elder, name: { bn: 'ভাষাসৈনিক', en: 'Language Movement veteran' } });
    // street traffic: a few rickshaws waiting, people walking
    const g = graphFromPaths([[[-140, 46], [-60, 46], [0, 46], [60, 46], [140, 46]], [[-48, 46], [-48, -100]], [[48, 46], [48, -100]]]);
    for (let i = 0; i < Math.round(10 * ctx.density); i++) {
      const nd = g.nodes[Math.floor(r() * g.nodes.length)];
      crowd.add({ x: nd[0], z: nd[1], outfit: ctx.dress(r, r() < 0.5 ? 'visitorM' : 'visitorF', { carry: 'flowers' }), behavior: { type: 'graph', graph: g, speed: 0.9 } });
    }
    const road = new Path([[-148, 44.5], [148, 44.5]], { closed: false, pingpong: true });
    for (let i = 0; i < 3; i++) addRickshaw(ctx, road, i);
    fx.flock({ x: 0, z: -20, y: 30, r: 50, n: 14, color: '#151515', speed: 0.25 });
    fx.motesAround(120, '#ffd8b8', 0.08);
    // ---- discoveries
    ctx.poi({ x: 0, z: 22, title: { bn: '২১ ফেব্রুয়ারি ১৯৫২', en: '21 February 1952' }, text: {
      bn: '১৯৪৮ সালে পাকিস্তানের একমাত্র রাষ্ট্রভাষা উর্দু করার ঘোষণা এলে প্রতিবাদ শুরু হয়। ১৯৫২ সালের ২১ ফেব্রুয়ারি ঢাকায় ছাত্ররা ১৪৪ ধারা ভেঙে মিছিল করে। ঢাকা মেডিকেল কলেজের কাছে পুলিশের গুলিতে আবুল বরকত, রফিক উদ্দিন আহমদ, আবদুল জব্বারসহ কয়েকজন শহীদ হন। আহত আবদুস সালাম পরে মারা যান, আর ২২ ফেব্রুয়ারি শহীদ হন শফিউর রহমান।',
      en: 'When Urdu was declared Pakistan’s only state language in 1948, protests began. On 21 February 1952 students in Dhaka broke Section 144 and marched. Near Dhaka Medical College police opened fire, killing Abul Barkat, Rafiquddin Ahmed, Abdul Jabbar and others. Abdus Salam died of his wounds later, and Shafiur Rahman was killed on 22 February.' } });
    ctx.poi({ x: 10, z: MZ + 9, title: { bn: 'শহীদ মিনার', en: 'The Shaheed Minar' }, text: {
      bn: '১৯৫২ সালের ২৩ ফেব্রুয়ারি রাতে মেডিকেলের ছাত্ররা প্রথম শহীদ মিনার গড়েন, যা কয়েক দিনের মধ্যেই ভেঙে দেওয়া হয়। বর্তমান মিনারের নকশা শিল্পী হামিদুর রহমানের, ১৯৬৩ সালে উদ্বোধন হয়। মাঝের নত স্তম্ভগুলো সন্তানদের আগলে রাখা মায়ের প্রতীক, আর পেছনের লাল বৃত্ত উদীয়মান সূর্য।',
      en: 'On the night of 23 February 1952 medical students built the first Shaheed Minar, which was torn down within days. The present design is by the artist Hamidur Rahman and was inaugurated in 1963. The bowed central columns represent a mother sheltering her children, and the red circle behind is the rising sun.' } });
    ctx.poi({ x: -38, z: 14, title: { bn: 'আমতলার সভা', en: 'The meeting under the mango tree' }, text: {
      bn: 'তখনকার কলাভবনের প্রাঙ্গণে একটি আমগাছের নিচে, যা ‘আমতলা’ নামে পরিচিত, ছাত্ররা সভা করে ১৪৪ ধারা ভাঙার সিদ্ধান্ত নেয়। সেই প্রাঙ্গণ আজ ঢাকা মেডিকেল কলেজের অংশ।',
      en: 'Under a mango tree in the grounds of the then Arts Building, known as “Amtala”, the students met and decided to break Section 144. Those grounds are now part of Dhaka Medical College.' } });
    ctx.poi({ x: 26, z: 36, title: { bn: 'প্রভাতফেরি', en: 'Prabhat Feri' }, text: {
      bn: 'প্রতি বছর ২১ ফেব্রুয়ারি ভোরে মানুষ খালি পায়ে, ফুল হাতে শহীদ মিনারে যায়। সঙ্গে গাওয়া হয় আবদুল গাফফার চৌধুরীর লেখা ও আলতাফ মাহমুদের সুর করা গান “আমার ভাইয়ের রক্তে রাঙানো একুশে ফেব্রুয়ারি”।',
      en: 'Every 21 February at dawn, people walk barefoot to the Shaheed Minar carrying flowers. They sing “Amar bhaier rokte rangano Ekushey February”, written by Abdul Gaffar Choudhury and set to music by Altaf Mahmud.' } });
    ctx.poi({ x: 66, z: -34, title: { bn: '১৯৫৬: বাংলা রাষ্ট্রভাষা', en: '1956: Bangla becomes a state language' }, text: {
      bn: 'আন্দোলনের চাপে ১৯৫৬ সালে পাকিস্তানের সংবিধানে উর্দুর পাশাপাশি বাংলাও রাষ্ট্রভাষার স্বীকৃতি পায়। ভাষা আন্দোলন বাঙালির জাতীয় চেতনার ভিত্তি গড়ে দেয়, যার পথ ধরে আসে ১৯৭১।',
      en: 'Under the movement’s pressure, Pakistan’s 1956 constitution recognised Bangla as a state language alongside Urdu. The Language Movement laid the foundation of Bengali national consciousness that led on to 1971.' } });
    ctx.poi({ x: 8, z: 2, title: { bn: 'আন্তর্জাতিক মাতৃভাষা দিবস', en: 'International Mother Language Day' }, text: {
      bn: '১৯৯৯ সালের ১৭ নভেম্বর ইউনেস্কো ২১ ফেব্রুয়ারিকে আন্তর্জাতিক মাতৃভাষা দিবস ঘোষণা করে। ২০০০ সাল থেকে সারা বিশ্বে দিনটি পালিত হয়, পৃথিবীর সব ভাষা ও সংস্কৃতির প্রতি সম্মান জানিয়ে।',
      en: 'On 17 November 1999 UNESCO proclaimed 21 February International Mother Language Day. Since 2000 it has been observed worldwide, honouring all of the world’s languages and cultures.' } });
  },
};

function addRickshaw(ctx, path, i) {
  const puller = ctx.crowd.add({ x: 0, z: 0, outfit: ctx.dress(ctx.r, 'puller'), behavior: { type: 'stand' } });
  ctx.vehicles.add('rickshaw', { path, d: i * 90, speed: 2.2, puller, riders: [], tint: ['#e8d4a0', '#d8e0e8', '#f0c8c8'][i % 3] });
}
