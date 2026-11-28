// Jahangirnagar (Mughal Dhaka), c. 1680: Lalbagh Fort, Pari Bibi's tomb, the bazaar and the Buriganga.
import { fbm, smoothstep } from '../../core/util.js';
import { frustumRoof } from '../Builder.js';
import { hut, stall, shed, pots, walkers, group, person, ghat, roadStrip, rot } from './common.js';

const FW = 70, FD = 50; // fort half-extents
const riverZ = (x) => 122 + 5 * Math.sin(x * 0.015);

function height(x, z) {
  let h = 0.8 + fbm(x * 0.012, z * 0.012, 3) * 0.5;
  const inFort = Math.max(Math.abs(x) / (FW + 6), Math.abs(z) / (FD + 6));
  h = h + (0.9 - h) * smoothstep(1.1, 0.95, inFort);
  const dr = z - riverZ(x);
  h = h + (-3 - h) * smoothstep(-34, -18, dr);
  return h;
}

const SAY = {
  weaver: [
    { bn: 'এক থান মিহি মসলিন বুনতে কয়েক মাস লেগে যায়।', en: 'One length of fine muslin takes months to weave.' },
    { bn: 'সুতো এত মিহি যে ভোরের ভেজা বাতাসে কাটতে হয়, নইলে ছিঁড়ে যায়।', en: 'The thread is so fine it must be spun in the damp morning air, or it snaps.' },
    { bn: 'লোকে বলে, আমাদের একটা গোটা শাড়ি আংটির ভেতর দিয়ে গলে যায়!', en: 'People say a whole sari of ours can pass through a finger ring!' },
  ],
  guard: [
    { bn: '১৬৭৮ সালে শাহজাদা আজম এই কেল্লার কাজ শুরু করেন। এখন সুবাদার শায়েস্তা খান দেখাশোনা করছেন।', en: 'Prince Azam began this fort in 1678. Now Subahdar Shaista Khan looks after it.' },
    { bn: 'দক্ষিণের দরজা দিয়ে বুড়িগঙ্গার ঘাট আর বাজারে যাওয়া যায়।', en: 'The south gate leads to the Buriganga landing and the bazaar.' },
  ],
  noble: [
    { bn: 'শায়েস্তা খানের আমলে টাকায় আট মণ চাল মেলে, অন্তত লোকে তাই বলে!', en: 'Under Shaista Khan, a rupee buys eight maunds of rice, or so people say!' },
    { bn: 'সুবা বাংলা সাম্রাজ্যের সবচেয়ে সমৃদ্ধ প্রদেশগুলোর একটি।', en: 'Bengal Subah is one of the richest provinces of the empire.' },
  ],
  lady: [
    { bn: 'পরী বিবি ছিলেন শায়েস্তা খানের প্রিয় কন্যা। তাঁর মৃত্যুর পর কেল্লার কাজ আর এগোয়নি।', en: 'Pari Bibi was Shaista Khan’s beloved daughter. After she died, work on the fort stopped.' },
  ],
  merchant: [
    { bn: 'ওলন্দাজ, ইংরেজ, পর্তুগিজ, আর্মেনীয় — সবাই ঢাকার মসলিন কিনতে আসে।', en: 'The Dutch, English, Portuguese and Armenians all come to buy Dhaka muslin.' },
    { bn: 'বড় কাটরায় বণিকরা রাত কাটায়, মাল রাখে, তারপর নৌকায় চড়ে।', en: 'Merchants stay the night at the Bara Katra, store their goods, then board their boats.' },
  ],
  mahout: [
    { bn: 'ভয় পাবেন না, আমাদের হাতি খুব শান্ত। সুবাদারের শোভাযাত্রায় ও-ই সবার আগে হাঁটে।', en: 'Don’t worry, our elephant is very calm. She walks at the head of the Subahdar’s processions.' },
  ],
};

export default {
  id: 'mughal',
  seed: 53,
  size: 400,
  waterLevel: 0,
  start: { x: 6, z: 74, yaw: 0 },
  intro: { x: -90, y: 60, z: 120, look: [0, 4, 0] },
  env: {
    top: '#5a7fb8', horizon: '#f7c88c', bottom: '#c89a6a',
    sunElev: 17, sunAzim: 285, sunColor: '#ffc07a', sunIntensity: 3.4,
    hemiSky: '#c8d2e8', hemiGround: '#6a4a30', hemiIntensity: 1.25,
    fog: ['#f0cfa4', 70, 440], exposure: 1.02, clouds: 0.45, cloudColor: '#ffe6c8',
    water: { deep: '#3a4f50', shallow: '#7a8a72', flow: [0.06, 0.0] },
    bloom: { strength: 0.35, radius: 0.6, threshold: 0.82 },
  },
  audio: { wind: 0.4, water: 0.9, birds: 1, koel: 0.8, crowd: 0.7, hooves: 0.4 },
  height,
  paint(p, w) {
    p.fill('#7a8a48');
    p.blotches(['#8a9a52', '#6a7c3e', '#9a9a62'], 240, 4, 18, 0.4);
    // garden inside the fort: lawns and paths (charbagh)
    p.rect(0, 0, FW * 2 - 4, FD * 2 - 4, '#b8a682', { alpha: 0.9 });
    for (const [x, z] of [[-24, -24], [24, -24], [-24, 24], [24, 24]]) p.rect(x, z, 34, 32, '#5f8a3a', { stroke: '#d8c8a0', lw: 0.8 });
    for (const [x, z] of [[-24, -24], [24, -24], [-24, 24], [24, 24]]) p.rect(x, z, 12, 10, '#7aa048', { alpha: 0.8 });
    p.byHeight(w, (h) => (h < 0.2 ? ['#5e5038', 0.9] : h < 0.6 ? ['#8a7a58', 0.6] : null));
    p.path([[-200, 74], [200, 74]], 8, '#a08a66');
    p.path([[0, 50], [0, 74]], 5, '#a08a66');
  },
  build(ctx) {
    const { b, veg, crowd, herd, vehicles, fx, r, world, Path, graphFromPaths } = ctx;
    const y0 = 0.9;
    const wallCol = '#f0a890';
    // ---- fort walls with merlons & bastions
    const fortWall = (len, x, z, ry, gate) => {
      const ops = gate ? [{ c: 0, w: 5, h: 5.2, kind: 'pointed' }] : [];
      b.archWall('brickRed', len, 6.5, 2.2, x, y0, z, { ry, openings: ops, color: wallCol });
      const n = Math.floor(len / 2);
      for (let i = 0; i < n; i += 2) {
        const lx = -len / 2 + (i + 0.5) * (len / n);
        if (gate && Math.abs(lx) < 9) continue;
        const [cx, cz] = rot(x, z, ry, lx, 0);
        b.box('brickRed', 1.1, 0.9, 2.2, cx, y0 + 6.5, cz, { ry, color: wallCol, solid: false });
      }
    };
    fortWall(FW * 2, 0, -FD, 0, true);
    fortWall(FW * 2, 0, FD, 0, true);
    fortWall(FD * 2, -FW, 0, Math.PI / 2, false);
    fortWall(FD * 2, FW, 0, Math.PI / 2, false);
    for (const [x, z] of [[-FW, -FD], [FW, -FD], [-FW, FD], [FW, FD], [-FW, 0], [FW, 0], [-35, FD], [35, FD], [-35, -FD], [35, -FD]]) {
      b.cyl('brickRed', 3.6, 4.0, 8, x, y0, z, { seg: 8, color: '#e89880' });
      b.cyl('brickRed', 4.2, 4.2, 0.4, x, y0 + 8, z, { seg: 8, color: '#d88870', solid: false });
    }
    // ---- grand south gate
    const gate = (gz, s) => {
      b.archWall('brickRed', 18, 12, 8, 0, y0, gz, { openings: [{ c: 0, w: 5, h: 8, kind: 'pointed' }], color: '#f0b098', trim: 'sandstone', trimColor: '#f0c0a0' });
      for (const sx of [-1, 1]) {
        b.cyl('brickRed', 1.3, 1.5, 15, sx * 9.6, y0, gz, { seg: 8, color: '#f0b098' });
        b.dome('plasterClean', 1.3, sx * 9.6, y0 + 15.4, gz, { seg: 12, color: '#f4ece0', finial: 'gold' });
        for (let k = 0; k < 6; k++) b.cyl('wood', 0.07, 0.07, 1.6, sx * 9.6 + Math.cos(k) * 1.1, y0 + 15, gz + Math.sin(k) * 1.1, { seg: 5, color: '#f4ece0', solid: false });
      }
      for (const sx of [-4.5, 0, 4.5]) {
        b.box('plasterClean', 2.4, 0.2, 2.4, sx, y0 + 12, gz, { color: '#f4ece0', solid: false });
        for (const [px, pz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) b.cyl('stone', 0.1, 0.1, 1.6, sx + px, y0 + 12.2, gz + pz, { seg: 6, color: '#f0e0c8', solid: false });
        b.dome('plasterClean', 1.25, sx, y0 + 13.8, gz, { seg: 12, color: '#f4ece0', finial: 'gold' });
      }
      void s;
    };
    gate(FD, 1);
    gate(-FD, -1);
    // ---- Pari Bibi's tomb
    {
      const T = 9.8;
      b.box('stone', 26, 1.2, 26, 0, y0 - 0.2, 0, { color: '#e8e0d0' });
      b.stairs('stone', 5, 1.2, 0.5, 3, 0, y0 - 0.2, 14.5, { ry: Math.PI, color: '#e0d8c8' });
      const yT = y0 + 1.0;
      for (const [x, z, ry] of [[0, T - 0.75, 0], [0, -T + 0.75, 0], [T - 0.75, 0, Math.PI / 2], [-T + 0.75, 0, Math.PI / 2]]) {
        b.archWall('marble', T * 2, 8, 1.5, x, yT, z, { ry, openings: [{ c: -5.5, w: 2.2, h: 4.5, kind: 'pointed' }, { c: 0, w: 3.0, h: 6, kind: 'pointed' }, { c: 5.5, w: 2.2, h: 4.5, kind: 'pointed' }], color: '#f8f4ec', trim: 'sandstone', trimColor: '#e8b090' });
      }
      b.box('woodDark', 2.6, 1.4, 4, 0, yT, 0, { color: '#3a3028' });
      b.box('marble', T * 2 + 0.6, 0.6, T * 2 + 0.6, 0, yT + 8, 0, { color: '#f0ece4' });
      for (let i = 0; i < 16; i++) {
        const lx = -T + (i + 0.5) * (T * 2 / 16);
        for (const [x, z, ry] of [[lx, -T, 0], [lx, T, 0], [-T, lx, Math.PI / 2], [T, lx, Math.PI / 2]]) b.box('marble', 0.6, 0.6, 0.5, x, yT + 8.6, z, { ry, color: '#f0ece4', solid: false });
      }
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        b.cyl('marble', 1.15, 1.25, 10.8, sx * T, yT, sz * T, { seg: 8, color: '#f8f4ec' });
        b.dome('plasterClean', 1.15, sx * T, yT + 10.8, sz * T, { seg: 12, color: '#f4ece0', finial: 'gold' });
      }
      b.cyl('marble', 5.4, 5.4, 3, 0, yT + 8.6, 0, { seg: 8, color: '#f4efe6' });
      b.dome('gold', 5.2, 0, yT + 11.6, 0, { seg: 24, sy: 1.15, color: '#c9a050', finial: 'gold' });
    }
    // ---- water channels & fountains
    const channel = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0);
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      const nx = -(z1 - z0) / len, nz = (x1 - x0) / len;
      for (const s of [-1, 1]) b.box('sandstone', len, 0.45, 0.5, mx + nx * s * 1.45, y0 - 0.1, mz + nz * s * 1.45, { ry, color: '#f0c8a8' });
      b.box('stone', len, 0.05, 2.4, mx, y0 - 0.35, mz, { ry, color: '#8a9a9a', solid: false });
      const pool = ctx.pool(Math.abs(x1 - x0) > 1 ? len : 2.4, Math.abs(x1 - x0) > 1 ? 2.4 : len, mx, y0 + 0.15, mz);
      void pool;
      const n = Math.floor(len / 9);
      for (let k = 1; k < n; k++) fx.fountain(x0 + ((x1 - x0) * k) / n, y0 + 0.2, z0 + ((z1 - z0) * k) / n, 1.8);
    };
    channel(0, 15.5, 0, 38);
    channel(0, -15.5, 0, -38);
    channel(15.5, 0, 30, 0);
    channel(-15.5, 0, -32, 0);
    // tank before the Diwan
    b.box('sandstone', 12, 0.5, 12, 36, y0 - 0.6, 0, { color: '#f0c8a8', solid: false });
    ctx.pool(10.8, 10.8, 36, y0 - 0.1, 0);
    for (const [x, z, ry] of [[36, -6, 0], [36, 6, 0], [30, 0, Math.PI / 2], [42, 0, Math.PI / 2]]) b.box('sandstone', 12.4, 0.5, 0.6, x, y0 - 0.1, z, { ry, color: '#f0c8a8' });
    // ---- three-domed mosque (west)
    {
      const mx = -46, W2 = 11, D2 = 5.5;
      b.box('stone', D2 * 2 + 6, 0.8, W2 * 2 + 4, mx + 2, y0 - 0.3, 0, { color: '#e8e0d0' });
      const yM = y0 + 0.5;
      b.archWall('plasterClean', W2 * 2, 7.5, 1.2, mx + D2, yM, 0, { ry: Math.PI / 2, openings: [{ c: -7, w: 2.6, h: 4.8, kind: 'pointed' }, { c: 0, w: 3.4, h: 6, kind: 'pointed' }, { c: 7, w: 2.6, h: 4.8, kind: 'pointed' }], color: '#f4ece0', trim: 'sandstone', trimColor: '#e8b090' });
      b.box('plasterClean', 1.2, 7.5, W2 * 2, mx - D2, yM, 0, { color: '#f4ece0' });
      b.box('plasterClean', D2 * 2, 7.5, 1.2, mx, yM, -W2, { color: '#f4ece0' });
      b.box('plasterClean', D2 * 2, 7.5, 1.2, mx, yM, W2, { color: '#f4ece0' });
      b.box('plasterClean', D2 * 2 + 0.6, 0.6, W2 * 2 + 0.6, mx, yM + 7.5, 0, { color: '#ece4d8' });
      [[-7, 2.8], [0, 3.6], [7, 2.8]].forEach(([z, rr]) => {
        b.cyl('plasterClean', rr + 0.2, rr + 0.2, 1.2, mx, yM + 8.1, z, { seg: 16, color: '#f4ece0', solid: false });
        b.dome('plasterDS', rr, mx, yM + 9.3, z, { seg: 18, sy: 1.15, color: '#f8f4ee', finial: 'gold' });
      });
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        b.cyl('plasterClean', 0.8, 0.9, 10, mx + sx * D2, yM, sz * W2, { seg: 8, color: '#f4ece0' });
        b.dome('plasterClean', 0.85, mx + sx * D2, yM + 10, sz * W2, { seg: 10, color: '#f4ece0', finial: 'gold' });
      }
    }
    // ---- Diwan-i-Aam (east): two-storied arcaded hall
    {
      const dx = 50, W2 = 15, D2 = 6;
      for (const [fy, h] of [[y0, 5], [y0 + 5.4, 4.6]]) {
        const ops = [];
        for (let i = 0; i < 7; i++) ops.push({ c: -W2 + (i + 0.5) * ((W2 * 2) / 7), w: 2.6, h: h - 1.2, kind: 'pointed' });
        b.archWall('plasterClean', W2 * 2, h, 1, dx - D2, fy, 0, { ry: Math.PI / 2, openings: ops, color: '#f0e4d0' });
        b.box('plasterClean', 1, h, W2 * 2, dx + D2, fy, 0, { color: '#f0e4d0' });
        b.box('plasterClean', D2 * 2, h, 1, dx, fy, -W2, { color: '#f0e4d0' });
        b.box('plasterClean', D2 * 2, h, 1, dx, fy, W2, { color: '#f0e4d0' });
        b.box('plasterClean', D2 * 2 + 0.8, 0.4, W2 * 2 + 0.8, dx, fy + h, 0, { color: '#e4d8c4' });
      }
      b.box('woodDark', 0.2, 2.2, 1.6, dx - D2 + 0.6, y0, 0, { color: '#3a2a20', solid: false });
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const cx = dx + sx * D2, cz = sz * W2;
        for (const [px, pz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) b.cyl('stone', 0.1, 0.1, 1.6, cx + px, y0 + 10.4, cz + pz, { seg: 6, color: '#f0e0c8', solid: false });
        b.dome('plasterClean', 1.2, cx, y0 + 12, cz, { seg: 12, color: '#f4ece0', finial: 'gold' });
      }
      // hammam annex
      b.box('brickRed', 8, 4, 8, dx, y0, -W2 - 5, { color: '#f0b8a0' });
      b.dome('plasterClean', 2.4, dx, y0 + 4, -W2 - 5, { seg: 14, color: '#f4ece0' });
    }
    // ---- outside: bazaar, weavers, Bara Katra, ghat, town
    roadStrip(ctx, [[-195, 74], [195, 74]], 7, 'brickPave', { color: '#e0c0a8' });
    roadStrip(ctx, [[0, FD], [0, 74]], 5, 'brickPave', { color: '#e0c0a8' });
    roadStrip(ctx, [[0, -FD], [0, -FD - 40]], 4, 'brickPave', { color: '#e0c0a8' });
    for (let i = 0; i < 9; i++) {
      const x = -60 + i * 9;
      if (Math.abs(x) < 6) continue;
      stall(ctx, x, 66, { ry: 0, cloth: ['#b3263a', '#d9a944', '#2f6b4f', '#e8dcc0', '#5a2f7a', '#e06a2a'][i % 6], goods: ['#e0a020', '#c03020', '#6a3a1a', '#e8d050', '#2a6a2a'] });
    }
    // muslin weavers' shed with looms
    shed(ctx, 40, 64, { w: 12, d: 5 });
    for (let i = 0; i < 4; i++) {
      const x = 35.5 + i * 3;
      b.box('wood', 1.6, 0.1, 1.2, x, y0 + 0.5, 64.8, { color: '#8a6a44', solid: false });
      b.box('cloth', 1.4, 0.02, 1.0, x, y0 + 0.62, 64.8, { color: '#fbf8f0', solid: false });
      for (const s of [-1, 1]) b.box('wood', 0.08, 1.4, 0.08, x + s * 0.75, y0, 64.2, { color: '#6a4a30', solid: false });
      b.box('wood', 1.6, 0.06, 0.06, x, y0 + 1.35, 64.2, { color: '#6a4a30', solid: false });
    }
    // hanging muslin to dry
    for (let i = 0; i < 6; i++) b.box('cloth', 2.2, 1.6, 0.02, 52 + i * 2.6, y0 + 0.9, 60, { color: ['#fbf8f0', '#f4ecd8', '#fbf8f0'][i % 3], solid: false });
    b.box('wood', 16, 0.05, 0.05, 58.5, y0 + 2.5, 60, { color: '#6a4a30', solid: false });
    // Bara Katra (caravanserai) facade on the river
    {
      const kx = -125, kz = 64;
      b.archWall('brickRed', 34, 9, 6, kx, y0, kz, { openings: [{ c: 0, w: 4.4, h: 7.4, kind: 'pointed' }, { c: -10, w: 2.4, h: 3.6, kind: 'pointed' }, { c: 10, w: 2.4, h: 3.6, kind: 'pointed' }], color: '#f0c0a8', trim: 'sandstone', trimColor: '#f0c8b0' });
      b.box('brickRed', 9, 4, 6.5, kx, y0 + 9, kz, { color: '#f0c0a8' });
      b.dome('plasterClean', 2.6, kx, y0 + 13, kz, { seg: 14, color: '#f4ece0', finial: 'gold' });
      for (const s of [-1, 1]) {
        b.cyl('brickRed', 2.2, 2.4, 13, kx + s * 17, y0, kz, { seg: 8, color: '#f0c0a8' });
        b.dome('plasterClean', 2.0, kx + s * 17, y0 + 13, kz, { seg: 12, color: '#f4ece0', finial: 'gold' });
      }
      b.box('brickRed', 34, 9, 30, kx, y0, kz - 18, { color: '#e8b098' });
    }
    ghat(ctx, 18, riverZ(18) - 26, { ry: Math.PI, w: 12, steps: 10, rise: 0.36, run: 0.6, y: -2.7, mat: 'brick' });
    // town houses beyond the fort
    const town = [[-100, 10], [-110, -20], [-95, -45], [-120, 18], [100, 20], [112, -10], [96, -40], [118, 40], [-100, 50], [104, 52], [-60, -80], [-30, -85], [30, -82], [60, -78]];
    town.forEach(([x, z], i) => hut(ctx, x, z, { ry: Math.abs(x) > 80 ? (x > 0 ? -Math.PI / 2 : Math.PI / 2) : 0, w: 7, d: 5, h: 3.4, wall: i % 2 ? 'brickRed' : 'plaster', roof: 'tile', color: i % 2 ? '#f0b8a0' : '#f0e0c8', roofColor: '#e8a080', curve: 0.25 }));
    // ---- gardens
    for (let k = 0; k < 5; k++) {
      veg.add('cypress', -3.2, 20 + k * 4.4, { collide: true });
      veg.add('cypress', 3.2, 20 + k * 4.4, { collide: true });
      veg.add('cypress', -3.2, -20 - k * 4.4, { collide: true });
      veg.add('cypress', 3.2, -20 - k * 4.4, { collide: true });
    }
    for (const [x, z] of [[-24, -24], [24, -24], [-24, 24], [24, 24]]) {
      veg.add('mango', x - 10, z - 9);
      veg.add('mango', x + 10, z + 9);
      veg.add('palm', x + 11, z - 10);
      veg.add('palm', x - 11, z + 10);
      for (let k = 0; k < 4; k++) veg.add('flowerbed', x - 4 + (k % 2) * 8, z - 3.5 + Math.floor(k / 2) * 7, { collide: false });
    }
    veg.scatter('grass', Math.round(900 * ctx.grass), { x: 0, z: 0, w: 130, d: 92 }, { filter: (x, z) => Math.abs(x) > 4 && Math.abs(z) > 4 && Math.hypot(x, z) > 18, clear: 0.6 });
    const outside = (x, z) => Math.max(Math.abs(x) / (FW + 8), Math.abs(z) / (FD + 8)) > 1 && z < 58;
    veg.scatter('mango', 30, { x: 0, z: -40, w: 390, d: 300 }, { filter: outside });
    veg.scatter('palm', 40, { x: 0, z: -40, w: 390, d: 300 }, { filter: outside });
    veg.scatter('banyan', 3, { x: 0, z: -40, w: 390, d: 300 }, { filter: (x, z) => outside(x, z) && Math.abs(x) > 85 });
    veg.scatter('grass', Math.round(1500 * ctx.grass), { x: 0, z: -40, w: 390, d: 300 }, { filter: outside, clear: 0.4 });
    veg.scatter('palm', 26, { x: 0, z: 186, w: 390, d: 12 }, { clear: 0 });
    // ---- people
    const g = graphFromPaths([
      [[-190, 74], [-125, 74], [0, 74], [80, 74], [190, 74]],
      [[0, 74], [0, 56], [0, 46], [-8, 40], [-8, 14], [-20, 6], [-38, 6]],
      [[0, 46], [8, 40], [8, 14], [20, 6], [30, -8], [42, -8]],
      [[-8, 14], [-8, -14], [0, -40], [0, -60], [0, -90]],
      [[8, 14], [8, -14], [0, -40]],
      [[-125, 74], [-125, 66]],
    ]);
    walkers(ctx, g, 30, ['mughalNoble', 'villagerMan', 'mughalWoman', 'villagerWoman', 'villagerMan', 'mughalNoble', 'child'], {});
    for (const s of [-1, 1]) {
      person(ctx, s * 3.6, FD + 5.5, 'mughalSoldier', { yaw: 0, talk: s < 0 ? SAY.guard : null, name: s < 0 ? { bn: 'কেল্লার প্রহরী', en: 'Fort guard' } : null });
      person(ctx, s * 3.6, -FD - 5.5, 'mughalSoldier', { yaw: Math.PI });
    }
    for (let i = 0; i < 4; i++) person(ctx, 35.5 + i * 3, 65.8, 'weaver', { yaw: Math.PI, pose: 'work', talk: i === 1 ? SAY.weaver : null, name: i === 1 ? { bn: 'মসলিন তাঁতি', en: 'Muslin weaver' } : null });
    for (let i = 0; i < 8; i++) {
      const x = -60 + i * 9;
      if (Math.abs(x) < 6) continue;
      person(ctx, x, 64.2, i % 3 ? 'villagerMan' : 'mughalNoble', { yaw: 0, pose: i % 2 ? 'talk' : 'idle', talk: i === 5 ? SAY.merchant : null, name: i === 5 ? { bn: 'সওদাগর', en: 'Merchant' } : null });
    }
    // court at the Diwan
    person(ctx, 46, 0, 'mughalNoble', { pose: 'sit', yaw: -Math.PI / 2, extra: { over: { top: '#f4ecd8', bottom: '#f4ecd8', headColor: '#d9a944' } }, talk: SAY.noble, name: { bn: 'আমির', en: 'Nobleman' } });
    for (let i = 0; i < 4; i++) person(ctx, 41, -4 + i * 2.6, i % 2 ? 'mughalNoble' : 'mughalSoldier', { yaw: Math.PI / 2 });
    group(ctx, -10, 22, 4, ['mughalWoman', 'mughalWoman', 'mughalWoman', 'child'], { talk: SAY.lady, name: { bn: 'বেগম', en: 'Noblewoman' } });
    group(ctx, 18, -26, 3, ['mughalNoble', 'mughalNoble', 'villagerMan'], {});
    for (let i = 0; i < 3; i++) person(ctx, -30 + i * 8, -20 - i * 3, 'villagerMan', { pose: 'bow' });
    // elephant procession around the garden
    const elePath = new Path([[-60, -43], [60, -43], [60, 43], [-60, 43]]);
    const ele = herd.add('elephant', -60, -42, { behavior: { type: 'attached' } });
    const mahout = person(ctx, 0, 0, 'villagerMan', { talk: SAY.mahout, name: { bn: 'মাহুত', en: 'Mahout' }, extra: { over: { head: 'turban', headColor: '#d9a944' } } });
    const eleState = { d: 0 };
    ctx.onUpdate((dt) => {
      const near = Math.hypot(world.player.x - ele.x, world.player.z - ele.z) < 5;
      eleState.d += (near ? 0 : 1.1) * dt;
      const p = elePath.at(eleState.d);
      ele.x = p.x; ele.z = p.z; ele.y = world.terrainAt(p.x, p.z);
      ele.yaw = p.yaw;
      ele.attached = { moving: !near, speed: 1.1 };
      const fx2 = Math.sin(p.yaw), fz2 = Math.cos(p.yaw);
      mahout.x = p.x + fx2 * 1.2 * ele.s; mahout.z = p.z + fz2 * 1.2 * ele.s; mahout.y = ele.y + 2.79 * ele.s - 0.82; mahout.yaw = p.yaw;
      mahout.attached = { pose: 'ride', moving: false };
    });
    // animals & boats
    herd.add('horse', 30, -36, { behavior: { type: 'graze', x: 30, z: -36, r: 3 } });
    herd.add('horse', 34, -38, { behavior: { type: 'graze', x: 30, z: -36, r: 3 } });
    for (let i = 0; i < 3; i++) herd.add('goat', 110 + r() * 6, 0 + r() * 6, { behavior: { type: 'graze', x: 112, z: 2, r: 6 } });
    const river = new Path([[-210, 108], [0, 112], [210, 108], [210, 132], [0, 136], [-210, 132]]);
    const b1 = person(ctx, 0, 0, 'mughalNoble', {}); b1.ridePose = 'sit';
    vehicles.add('bajra', { path: river, d: 40, speed: 2.4, water: true, riders: [b1] });
    for (let i = 0; i < 3; i++) {
      const m = person(ctx, 0, 0, 'villagerMan', {}); m.ridePose = 'row';
      vehicles.add(i === 0 ? 'sailboat' : 'boat', { path: river, d: 140 + i * 110, speed: 2.6, water: true, riders: [m] });
    }
    fx.flock({ x: 0, z: 40, y: 32, r: 60, n: 12, color: '#1a1a1a', speed: 0.25 });
    fx.flock({ x: 0, z: 120, y: 15, r: 60, n: 10, color: '#f4f4f0', speed: 0.3, size: 1.1 });
    fx.motesAround(160, '#ffd8a0', 0.11);
    // ---- discoveries
    ctx.poi({ x: 9, z: FD + 9, title: { bn: 'লালবাগ কেল্লা', en: 'Lalbagh Fort' }, text: {
      bn: '১৬৭৮ সালে সম্রাট আওরঙ্গজেবের পুত্র শাহজাদা মুহাম্মদ আজম কেল্লার নির্মাণ শুরু করেন, প্রথমে নাম ছিল কেল্লা আওরঙ্গাবাদ। পরে সুবাদার শায়েস্তা খান কাজ চালিয়ে যান। কিন্তু ১৬৮৪ সালে কন্যা পরী বিবির মৃত্যুর পর কেল্লাটি অসমাপ্তই থেকে যায়।',
      en: 'Prince Muhammad Azam, son of Emperor Aurangzeb, began the fort in 1678, at first calling it Fort Aurangabad. Subahdar Shaista Khan continued the work, but after his daughter Pari Bibi died in 1684 the fort was left unfinished.' } });
    ctx.poi({ x: 6, z: 19, title: { bn: 'পরী বিবির সমাধি', en: 'Tomb of Pari Bibi' }, text: {
      bn: 'কেল্লার মাঝখানে শায়েস্তা খানের কন্যা পরী বিবির সমাধিসৌধ। এতে ব্যবহার করা হয়েছে রাজমহলের কালো ব্যাসল্ট, জয়পুরের সাদা মার্বেল আর নানা রঙের টালি। মাঝের গম্বুজটি একসময় তামা বা পিতলের পাতে মোড়া ছিল।',
      en: 'At the heart of the fort stands the tomb of Pari Bibi, Shaista Khan’s daughter. It uses black basalt from Rajmahal, white marble from Jaipur and coloured tiles. Its central dome was once sheathed in copper or brass.' } });
    ctx.poi({ x: -36, z: 9, title: { bn: 'তিন গম্বুজ মসজিদ', en: 'The three-domed mosque' }, text: {
      bn: 'কেল্লার পশ্চিমে শাহজাদা আজমের আমলে (১৬৭৮–৭৯) নির্মিত তিন গম্বুজবিশিষ্ট মসজিদ। মুঘল ঢাকার স্থাপত্যে এমন তিন গম্বুজের মসজিদ খুব জনপ্রিয় ছিল।',
      en: 'West of the fort stands a three-domed mosque built under Prince Azam (1678–79). Three-domed mosques like this were very popular in the architecture of Mughal Dhaka.' } });
    ctx.poi({ x: 36, z: 10, title: { bn: 'দিওয়ান-ই-আম ও হাম্মাম', en: 'Diwan-i-Aam & the hammam' }, text: {
      bn: 'পূর্ব দিকের দোতলা ভবনটি শায়েস্তা খানের বাসভবন ও দরবার হিসেবে ব্যবহৃত হতো বলে ধারণা করা হয়। এর সঙ্গে যুক্ত ছিল গরম পানির হাম্মাম (স্নানাগার), আর সামনে চৌকো জলাধার।',
      en: 'The two-storied building on the east is thought to have served as Shaista Khan’s residence and audience hall. A hammam (bath house) with heated water was attached, with a square tank in front.' } });
    ctx.poi({ x: 40, z: 70, title: { bn: 'ঢাকাই মসলিন', en: 'Dhaka muslin' }, text: {
      bn: 'মেঘনা-শীতলক্ষ্যার পাড়ে জন্মানো ‘ফুটি কার্পাস’ তুলা থেকে কাটা অবিশ্বাস্য মিহি সুতায় বোনা হতো মসলিন। মুঘল দরবার থেকে ইউরোপ পর্যন্ত এর চাহিদা ছিল। উনিশ শতকে এই শিল্প হারিয়ে যায়। এর উত্তরসূরি জামদানি আজ ইউনেস্কো স্বীকৃত ঐতিহ্য।',
      en: 'Muslin was woven from incredibly fine thread spun from “phuti karpas” cotton grown along the Meghna and Shitalakshya. It was prized from the Mughal court to Europe. The craft died out in the 19th century; its descendant, jamdani, is now UNESCO-recognised heritage.' } });
    ctx.poi({ x: -111, z: 70, title: { bn: 'বড় কাটরা ও বুড়িগঙ্গা', en: 'The Bara Katra & the Buriganga' }, text: {
      bn: '১৬৪১ থেকে ১৬৪৬ সালের মধ্যে সুবাদার শাহ সুজার আমলে বুড়িগঙ্গার তীরে বড় কাটরা নির্মিত হয়। এটি ছিল বণিক ও পর্যটকদের থাকার সরাইখানা। নদীপথই ছিল মুঘল ঢাকার বাণিজ্যের প্রাণ।',
      en: 'The Bara Katra was built on the Buriganga between 1641 and 1646, under Subahdar Shah Shuja. It was a caravanserai where merchants and travellers stayed. The river was the lifeline of Mughal Dhaka’s trade.' } });
    ctx.poi({ x: 26, z: riverZ(26) - 33, title: { bn: 'রাজধানী জাহাঙ্গীরনগর', en: 'Capital Jahangirnagar' }, text: {
      bn: '১৬১০ সালে সুবাদার ইসলাম খান চিশতী বারো ভূঁইয়াদের দমন করে ঢাকায় সুবা বাংলার রাজধানী স্থাপন করেন। সম্রাট জাহাঙ্গীরের নামে নগরের নাম হয় জাহাঙ্গীরনগর। ঢাকার রাজধানী হওয়ার ইতিহাস সেখান থেকেই শুরু।',
      en: 'In 1610 Subahdar Islam Khan Chisti, after subduing the Baro-Bhuiyans, set up the capital of Bengal Subah at Dhaka. The city was named Jahangirnagar after Emperor Jahangir. Dhaka’s story as a capital begins here.' } });
  },
};
