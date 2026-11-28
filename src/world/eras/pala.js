// Somapura Mahavihara (Paharpur), Pala Empire, c. 800 CE: the great monastery at dawn.
import { fbm, smoothstep } from '../../core/util.js';
import { hut, well, walkers, group, person, ghat, roadStrip, ring } from './common.js';

const S = 120; // outer side of the monastery square
const D = 9; // depth of the cell block (wall + cell + veranda)
const BASE = 0.6;
const CW = 3.4; // cell width
const PLINTH = 1.0;

function height(x, z) {
  let h = BASE + fbm(x * 0.012, z * 0.012, 3) * 0.7 + fbm(x * 0.07, z * 0.07, 2) * 0.08;
  const inside = Math.max(Math.abs(x), Math.abs(z)) - S / 2;
  h = h + (BASE - h) * smoothstep(8, -2, inside);
  // pond outside the south wall
  const pd = Math.max(Math.abs(x) / 24, Math.abs(z - 98) / 13);
  h = h + (-2.4 - h) * smoothstep(1.15, 0.85, pd);
  return h;
}

// cross-shaped outline (square half a, arm half-width w, arm extent e)
function crossOutline(a, w, e) {
  return [[-w, -e], [w, -e], [w, -a], [a, -a], [a, -w], [e, -w], [e, w], [a, w], [a, a], [w, a], [w, e], [-w, e], [-w, a], [-a, a], [-a, w], [-e, w], [-e, -w], [-a, -w], [-a, -a], [-w, -a]];
}

const SAY = {
  student: [
    { bn: 'আমি এখানে ব্যাকরণ, যুক্তিবিদ্যা আর চিকিৎসাশাস্ত্র পড়ি।', en: 'I study grammar, logic and medicine here.' },
    { bn: 'দূর দেশ থেকেও ছাত্ররা এই বিহারে পড়তে আসে।', en: 'Students come to this vihara even from distant lands.' },
    { bn: 'রাতে প্রদীপের আলোয় তালপাতার পুঁথি নকল করি।', en: 'At night we copy palm-leaf manuscripts by lamplight.' },
  ],
  teacher: [
    { bn: 'জ্ঞান প্রদীপের মতো। একটা থেকে আরেকটা জ্বালালে আলো কমে না, বাড়ে।', en: 'Knowledge is like a lamp. Light one from another and the light grows, it never shrinks.' },
    { bn: 'মহারাজ ধর্মপাল এই বিহার গড়েছেন সবার শিক্ষার জন্য।', en: 'King Dharmapala built this vihara so that all might learn.' },
  ],
  monk: [
    { bn: 'মন্দিরকে ডানে রেখে প্রদক্ষিণ করুন। ভোরের এই সময়টা সবচেয়ে শান্ত।', en: 'Walk around the temple keeping it on your right. This hour before sunrise is the calmest.' },
    { bn: 'দেয়ালের পোড়ামাটির ফলকগুলো দেখুন। কৃষক, বানর, হাতি, দেবতা, সবাই আছে।', en: 'Look at the terracotta plaques on the walls: farmers, monkeys, elephants and gods are all there.' },
  ],
  devotee: [
    { bn: 'গ্রাম থেকে ফুল নিয়ে এসেছি। বিহারের দরজা সবার জন্য খোলা।', en: 'I brought flowers from the village. The vihara’s gate is open to everyone.' },
  ],
  cook: [
    { bn: 'এত ভিক্ষুর জন্য প্রতিদিন রান্না করা কি সহজ কথা!', en: 'Cooking every day for so many monks is no small job!' },
  ],
};

export default {
  id: 'pala',
  seed: 37,
  size: 360,
  waterLevel: 0,
  start: { x: 0, z: -92, yaw: 0 },
  intro: { x: 95, y: 70, z: -110, look: [0, 10, 0] },
  env: {
    top: '#7f97c4', horizon: '#f4c9a0', bottom: '#c8a080',
    sunElev: 9, sunAzim: 100, sunColor: '#ffbf80', sunIntensity: 2.8,
    hemiSky: '#c8cfe6', hemiGround: '#6a4a38', hemiIntensity: 1.3,
    fog: ['#efcfb0', 40, 330], exposure: 1.05, clouds: 0.4, cloudColor: '#ffe2cc',
    water: { deep: '#4a5a5e', shallow: '#8a8a7a', flow: [0.01, 0.01] },
    bloom: { strength: 0.32, radius: 0.6, threshold: 0.82 },
  },
  audio: { wind: 0.35, water: 0.4, birds: 1.1, koel: 1, chant: 1, bells: 1, crowd: 0.2 },
  height,
  paint(p, w) {
    p.fill('#738a42');
    p.blotches(['#80964a', '#62803a', '#8c9856'], 240, 4, 20, 0.4);
    p.rect(0, 0, S - 4, S - 4, '#9a8a62', { alpha: 0.65 });
    p.blotches(['#a89068', '#8a7a52', '#7a8a48'], 140, 2, 9, 0.4, { x: 0, z: 0, w: 100, d: 100 });
    p.circle(0, 0, 44, '#b09a70', { soft: 0.3, alpha: 0.8 });
    p.path([[0, -S / 2 - 40], [0, -S / 2]], 5, '#a08a62');
    p.path([[0, -S / 2 - 40], [-40, -150], [-80, -175]], 4, '#9c8058');
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) p.stripes(90 + j * 22, -100 + i * 26, 20, 24, 0.04, '#7aa33e', '#97bb52', 0.7);
    p.byHeight(w, (h) => (h < 0.3 ? ['#5e5038', 0.9] : null));
  },
  build(ctx) {
    const { b, veg, crowd, herd, fx, r, world, Path, graphFromPaths } = ctx;
    const yb = BASE;
    const fy = yb + PLINTH; // veranda / cell floor
    const sides = [
      { ry: 0, P: (lx, lz) => [lx, -S / 2 + lz] },
      { ry: -Math.PI / 2, P: (lx, lz) => [S / 2 - lz, lx] },
      { ry: Math.PI, P: (lx, lz) => [-lx, S / 2 - lz] },
      { ry: Math.PI / 2, P: (lx, lz) => [-S / 2 + lz, -lx] },
    ];
    const L = S - 2 * D;
    const n = Math.floor(L / CW);
    const start = -(n * CW) / 2;
    sides.forEach((sd, si) => {
      const { ry, P } = sd;
      const gate = si === 0;
      // outer wall (with the north gateway)
      const [ox, oz] = P(0, 0.8);
      b.archWall('brick', S, 6, 1.6, ox, yb, oz, { ry, color: '#e8a888', openings: gate ? [{ c: 0, w: 4.2, h: 4.2 }] : [] });
      // plinth / floor
      const [px, pz] = P(0, 1.6 + (D - 1.6) / 2);
      if (!gate) b.box('brick', L, PLINTH, D - 1.6, px, yb, pz, { ry, color: '#d89878' });
      else {
        const half = (L - 12) / 2;
        for (const s of [-1, 1]) {
          const [gx, gz] = P(s * (6 + half / 2), 1.6 + (D - 1.6) / 2);
          b.box('brick', half, PLINTH, D - 1.6, gx, yb, gz, { ry, color: '#d89878' });
        }
      }
      // cells
      const ops = [];
      for (let k = 0; k <= n; k++) {
        const lx = start + k * CW;
        if (gate && Math.abs(lx) < 6) continue;
        const [cx, cz] = P(lx, 1.6 + 2);
        b.box('brick', 0.6, 4.2, 4, cx, fy, cz, { ry, color: '#e0a080' });
        const [vx, vz] = P(lx, D - 0.35);
        b.box('brick', 0.55, 4.2, 0.55, vx, fy, vz, { ry, color: '#e0a080' });
        if (k < n && !(gate && Math.abs(lx + CW / 2) < 6)) ops.push({ c: lx + CW / 2, w: 1.1, h: 2.3 });
      }
      if (!gate) {
        const [fx2, fz2] = P(0, 1.6 + 4 + 0.4);
        b.archWall('brick', L, 4.2, 0.8, fx2, fy, fz2, { ry, color: '#e0a080', openings: ops, kind: 'round' });
        const [rx, rz] = P(0, 1.6 + (D - 1.6) / 2);
        b.box('brick', L + 0.2, 0.6, D - 1.6, rx, fy + 4.2, rz, { ry, color: '#d89070' });
      } else {
        for (const s of [-1, 1]) {
          const half = (L - 12) / 2;
          const sub = ops.filter((o) => Math.sign(o.c) === s).map((o) => ({ ...o, c: o.c - s * (6 + half / 2) }));
          const [fx2, fz2] = P(s * (6 + half / 2), 1.6 + 4 + 0.4);
          b.archWall('brick', half, 4.2, 0.8, fx2, fy, fz2, { ry, color: '#e0a080', openings: sub, kind: 'round' });
          const [rx, rz] = P(s * (6 + half / 2), 1.6 + (D - 1.6) / 2);
          b.box('brick', half, 0.6, D - 1.6, rx, fy + 4.2, rz, { ry, color: '#d89070' });
        }
        // gate hall projecting outwards
        const [hx, hz] = P(0, -6);
        b.box('brick', 14, 0.4, 12, hx, yb - 0.2, hz, { ry, color: '#c88868', solid: false });
        for (const [a, c] of [[-6, -10], [6, -10], [-6, -3], [6, -3]]) {
          const [qx, qz] = P(a, c + 4);
          b.box('brick', 1.2, 5, 1.2, qx, yb, qz, { ry, color: '#e0a080' });
        }
        const [tx, tz] = P(0, -5);
        b.box('brick', 15, 0.8, 11, tx, yb + 5, tz, { ry, color: '#d89070' });
      }
      // steps down to the courtyard at the middle of each side (and beside the gate)
      const stepAt = (lx) => {
        const [sx, sz] = P(lx, D + 4 * 0.45);
        b.stairs('brick', 4.5, PLINTH, 0.45, 4, sx, yb, sz, { ry: ry + Math.PI, color: '#d89878' });
      };
      if (gate) { stepAt(-10); stepAt(10); } else stepAt(0);
      // terracotta frieze on the outer wall
      const [bx, bz] = P(0, -0.05);
      b.box('terracotta', S + 0.2, 0.5, 0.15, bx, yb + 3.4, bz, { ry, solid: false, color: '#ffd0b0' });
    });
    // gate floor through the cell block
    {
      const [gx, gz] = [0, -S / 2 + D / 2];
      roadStrip(ctx, [[0, -S / 2 - 12], [0, -S / 2 + D + 2]], 4, 'brickPave', { color: '#e0b090', lift: 0.05 });
      void gx; void gz;
    }
    // corner blocks
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box('brick', D, 6, D, cx * (S / 2 - D / 2), yb, cz * (S / 2 - D / 2), { color: '#e0a080' });

    // --- the central cruciform temple
    const tier = (a, w, e, y, h, col) => {
      b.box('brick', a * 2, h, a * 2, 0, y, 0, { color: col });
      b.box('brick', e * 2, h, w * 2, 0, y, 0, { color: col });
      b.box('brick', w * 2, h, e * 2, 0, y, 0, { color: col });
      const out = crossOutline(a, w, e);
      for (let i = 0; i < out.length; i++) {
        const [x0, z0] = out[i], [x1, z1] = out[(i + 1) % out.length];
        const len = Math.hypot(x1 - x0, z1 - z0);
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        const ryE = Math.atan2(-(z1 - z0), x1 - x0);
        // outward normal for a clockwise-on-screen outline
        const nx = (z1 - z0) / len, nz = -(x1 - x0) / len;
        for (const [hy, hh] of [[h * 0.22, 0.55], [h * 0.55, 0.55]]) b.box('terracotta', len + 0.1, hh, 0.12, mx + nx * 0.04, y + hy, mz + nz * 0.04, { ry: ryE, solid: false, color: '#ffc8a0' });
        b.box('brick', len + 0.1, 0.25, 0.4, mx - nx * 0.15, y + h - 0.25, mz - nz * 0.15, { ry: ryE, solid: false, color: '#c87858' });
        // parapet (gap for stairs on the north edge)
        if (z0 === z1 && z0 < 0 && Math.abs(x0) === w && Math.abs(x1) === w) continue;
        b.box('brick', len, 0.9, 0.45, mx - nx * 0.25, y + h, mz - nz * 0.25, { ry: ryE, color: col });
      }
    };
    tier(20, 10, 28, yb, 5, '#d8906a');
    tier(14, 7, 18, yb + 5, 5, '#dc966e');
    tier(9, 5, 11, yb + 10, 5, '#e09c74');
    // sanctum tower with stepped roof
    b.box('brick', 10, 6, 10, 0, yb + 15, 0, { color: '#e09c74' });
    for (let k = 0; k < 4; k++) b.box('brick', 9 - k * 2, 1.2, 9 - k * 2, 0, yb + 21 + k * 1.2, 0, { color: '#e4a27a' });
    b.dome('plasterClean', 1.2, 0, yb + 25.8, 0, { color: '#f0e0c8' });
    b.cyl('gold', 0.1, 0.15, 1.6, 0, yb + 26.8, 0, { seg: 8, solid: false });
    // shrine doorways on top tier
    for (const [x, z, ry] of [[0, -5.05, 0], [5.05, 0, Math.PI / 2], [0, 5.05, 0], [-5.05, 0, Math.PI / 2]]) b.box('woodDark', 2, 3, 0.15, x, yb + 15, z, { ry, solid: false, color: '#2a1810' });
    // stairs up the north side
    b.stairs('brick', 5, 5, 0.6, 20, 0, yb, -40, { ry: 0, color: '#d8906a' });
    b.stairs('brick', 4, 5, 0.5, 18, 0, yb + 5, -27, { ry: 0, color: '#dc966e' });
    b.stairs('brick', 3.4, 5, 0.32, 20, 0, yb + 10, -17.4, { ry: 0, color: '#e09c74' });
    // --- courtyard features
    const votive = [[-40, -35], [-30, -42], [38, -38], [30, -44], [-44, -10], [44, 8], [-42, 40], [40, -18], [-20, 44], [22, 46], [-48, 22], [12, -46]];
    votive.forEach(([x, z], i) => {
      const s = 0.8 + (i % 3) * 0.25;
      b.cyl('brick', 1.3 * s, 1.4 * s, 0.9 * s, x, yb, z, { seg: 14, color: '#d89878' });
      b.dome('plasterClean', 1.15 * s, x, yb + 0.9 * s, z, { seg: 14, color: '#efe2cc' });
      b.cyl('brick', 0.12, 0.18, 0.9 * s, x, yb + 2 * s, z, { seg: 6, color: '#d89878', solid: false });
    });
    // bodhi tree platform
    b.cyl('brick', 5.2, 5.4, 0.6, 36, yb, 36, { seg: 24, color: '#d89878' });
    veg.add('banyan', 36, 36, { y: yb + 0.6, variant: 0, s: 0.75, collide: false });
    world.col.addCircle(36, 36, 1.0, yb, yb + 5);
    well(ctx, -36, -48);
    well(ctx, 46, -48);
    // refectory / kitchen
    b.box('brick', 14, 4, 8, 34, yb, -4, { color: '#e0a888' });
    b.box('tile', 15, 0.4, 9, 34, yb + 4, -4, { color: '#d8907a', solid: false });
    fx.fire(42.6, yb + 0.1, -4, 0.7);
    fx.emitter({ x: 34, y: yb + 4.6, z: -4, rate: 4, size: 1.2, color: '#8a8580', rise: 1.0, life: 6, alpha: 0.25 });
    // lamps glowing at the temple stairs
    for (const s of [-1, 1]) fx.fire(s * 3.2, yb + 0.1, -41, 0.35);
    // --- outside: pond with ghat, village, fields
    ghat(ctx, 0, 85.5, { ry: Math.PI, w: 12, steps: 9, rise: 0.33, run: 0.55, y: -2.3, mat: 'brick' });
    veg.scatter('lotus', 40, { x: 0, z: 100, w: 44, d: 20 }, { clear: 0, filter: (x, z) => world.terrainAt(x, z) < -0.6 });
    [[-110, -120], [-125, -95], [-140, -125], [120, 110], [135, 125], [-120, 120]].forEach(([x, z], i) => hut(ctx, x, z, { ry: r() * 6, round: i % 2 === 0, w: i % 2 === 0 ? 4 : 5 }));
    const inside = (x, z) => Math.max(Math.abs(x), Math.abs(z)) < S / 2 + 6;
    veg.scatter('mango', 34, { x: 0, z: 0, w: 340, d: 340 }, { filter: (x, z) => !inside(x, z) && Math.abs(x) > 8 && !(x > 75 && x < 160 && z > -120 && z < 15) });
    veg.scatter('palm', 40, { x: 0, z: 0, w: 340, d: 340 }, { filter: (x, z) => !inside(x, z) && Math.abs(x) > 8 });
    veg.scatter('betel', 20, { x: 0, z: 0, w: 340, d: 340 }, { filter: (x, z) => !inside(x, z) && Math.abs(x) > 8 });
    veg.scatter('bamboo', 10, { x: 0, z: 0, w: 340, d: 340 }, { filter: (x, z) => !inside(x, z) && Math.abs(x) > 20 && Math.max(Math.abs(x), Math.abs(z)) > S / 2 + 20 });
    veg.scatter('shrub', 30, { x: 0, z: 0, w: 96, d: 96 }, { filter: (x, z) => Math.max(Math.abs(x), Math.abs(z)) > 33 });
    veg.scatter('flowerbed', 14, { x: 0, z: 0, w: 96, d: 96 }, { filter: (x, z) => Math.max(Math.abs(x), Math.abs(z)) > 34 });
    veg.scatter('grass', Math.round(2300 * ctx.grass), { x: 0, z: 0, w: 340, d: 340 }, { filter: (x, z) => !inside(x, z) || Math.max(Math.abs(x), Math.abs(z)) > 34, clear: 0.4 });
    veg.scatter('paddy', Math.round(1400 * ctx.grass), { x: 112, z: -48, w: 66, d: 130 }, { clear: 0 });
    // --- people
    const pradakshina = [[-13, -42], [13, -42], [13, -23], [23, -23], [23, -13], [31, -13], [31, 13], [23, 13], [23, 23], [13, 23], [13, 31], [-13, 31], [-13, 23], [-23, 23], [-23, 13], [-31, 13], [-31, -13], [-23, -13], [-23, -23], [-13, -23]];
    const nMonk = Math.round(18 * ctx.density) + 4;
    for (let i = 0; i < nMonk; i++) crowd.add({ x: 0, z: -42, outfit: ctx.dress(r, 'monk'), talk: i === 0 ? SAY.monk : null, name: i === 0 ? { bn: 'ভিক্ষু', en: 'Monk' } : null, behavior: { type: 'loop', path: pradakshina, speed: 0.6, offset: i / nMonk, spread: 0.6 } });
    for (let i = 0; i < 4; i++) crowd.add({ x: 0, z: -42, outfit: ctx.dress(r, i % 2 ? 'ancientWoman' : 'ancientMan', { over: { carry: 'flowers' } }), talk: i === 0 ? SAY.devotee : null, name: i === 0 ? { bn: 'দর্শনার্থী', en: 'Pilgrim' } : null, behavior: { type: 'loop', path: pradakshina, speed: 0.75, offset: (i + 0.5) / 4, spread: 0.6 } });
    // students in the cells' verandas (west side)
    for (let i = 0; i < 6; i++) {
      const z = -30 + i * 10;
      person(ctx, -S / 2 + D - 1.4, z, 'monk', { y: yb + PLINTH, yaw: Math.PI / 2, pose: i % 2 ? 'read' : 'sitGround', extra: { over: { carry: 'book', carryColor: '#9a6a3a' } }, talk: i === 1 ? SAY.student : null, name: i === 1 ? { bn: 'ছাত্র ভিক্ষু', en: 'Student monk' } : null });
    }
    // a teacher with a circle of students
    person(ctx, -32, 28, 'monk', { pose: 'sitGround', yaw: Math.PI / 2, extra: { over: { hairColor: '#cfcac2' } }, talk: SAY.teacher, name: { bn: 'আচার্য', en: 'Teacher' } });
    for (let i = 0; i < 7; i++) {
      const a = -0.9 + (i / 6) * 1.8;
      const x = -32 + Math.cos(a) * 3.2, z = 28 + Math.sin(a) * 3.2;
      crowd.add({ x, z, yaw: Math.atan2(-32 - x, 28 - z), outfit: ctx.dress(r, 'monk', { over: { carry: 'book', carryColor: '#9a6a3a' } }), scale: 0.85 + r() * 0.1, behavior: { type: 'stand', pose: 'read' } });
    }
    // meditating under the bodhi tree
    ring(8, 6.2, 36, 36).forEach(([x, z]) => crowd.add({ x, z, y: yb, yaw: Math.atan2(36 - x, 36 - z) + Math.PI, outfit: ctx.dress(r, 'monk'), behavior: { type: 'stand', pose: 'meditate' } }));
    person(ctx, 44.2, -3, 'monk', { pose: 'work', yaw: -Math.PI / 2, talk: SAY.cook, name: { bn: 'রাঁধুনি ভিক্ষু', en: 'Monk cook' } });
    // walking monks between cells and temple
    const g = graphFromPaths([[[0, -S / 2 + D + 2], [0, -44], [-30, -44], [-44, -30], [-44, 30], [-30, 44], [30, 44], [44, 30], [44, -30], [30, -44], [0, -44]], [[0, -S / 2 - 12], [0, -S / 2 + D + 2]]]);
    walkers(ctx, g, 10, ['monk', 'monk', 'monk', 'ancientMan'], {});
    // villagers & cattle outside
    walkers(ctx, graphFromPaths([[[0, -S / 2 - 12], [0, -S / 2 - 40], [-40, -150], [-80, -175]]]), 6, ['ancientMan', 'ancientWoman'], { extra: { ancient: true } });
    for (let i = 0; i < 6; i++) herd.add('cow', 115 + r() * 20, 70 + r() * 20, { behavior: { type: 'graze', x: 120, z: 80, r: 18 } });
    for (let i = 0; i < 4; i++) person(ctx, 95 + i * 15, -80 + i * 20, 'ancientMan', { pose: 'bow' });
    fx.flock({ x: 0, z: 0, y: 40, r: 70, n: 14, color: '#1d1d1d', speed: 0.22 });
    fx.flock({ x: 110, z: -40, y: 18, r: 40, n: 10, color: '#f4f4f0', speed: 0.3, size: 1.2 });
    fx.motesAround(180, '#ffd9a8', 0.1);
    // --- discoveries
    ctx.poi({ x: 6, z: -S / 2 - 8, title: { bn: 'ধর্মপাল ও পাল সাম্রাজ্য', en: 'Dharmapala & the Pala Empire' }, text: {
      bn: 'অষ্টম শতকের মাঝামাঝি দীর্ঘ নৈরাজ্যের (মাৎস্যন্যায়) পর বাংলার মানুষ গোপালকে রাজা নির্বাচন করে। তাঁর পুত্র ধর্মপাল (আনু. ৭৮১–৮২১) সোমপুর মহাবিহার নির্মাণ করেন। পাল রাজারা প্রায় চারশো বছর শাসন করেন।',
      en: 'In the mid-8th century, after a long anarchy (matsyanyaya), the people of Bengal chose Gopala as king. His son Dharmapala (c. 781–821) built Somapura Mahavihara. The Pala kings ruled for about four hundred years.' } });
    ctx.poi({ x: -S / 2 + D + 3, z: -14, title: { bn: '১৭৭টি ভিক্ষুকক্ষ', en: '177 monks’ cells' }, text: {
      bn: 'প্রায় ২৮১ মিটার বাহুর বর্গাকার চত্বরের চারদিকে ১৭৭টি কক্ষ ছিল, যার সামনে টানা বারান্দা। কক্ষগুলোতে ভিক্ষু ও ছাত্ররা থাকতেন, পড়তেন আর ধ্যান করতেন। এটি হিমালয়ের দক্ষিণে সবচেয়ে বড় বৌদ্ধ বিহারগুলোর একটি।',
      en: 'A square courtyard about 281 m on each side was ringed by 177 cells with a continuous veranda in front. Monks and students lived, studied and meditated in them. It was one of the largest Buddhist monasteries south of the Himalayas.' } });
    ctx.poi({ x: 31, z: 6, title: { bn: 'পোড়ামাটির ফলক', en: 'The terracotta plaques' }, text: {
      bn: 'মন্দিরের দেয়ালে সারি সারি দুই হাজারেরও বেশি পোড়ামাটির ফলক আছে। তাতে কৃষক, শিকারি, নাচিয়ে, পশুপাখি, লোককাহিনী আর হিন্দু-বৌদ্ধ দেবদেবীর ছবি। এগুলো সেকালের বাংলার দৈনন্দিন জীবনের জীবন্ত দলিল।',
      en: 'Rows of more than 2,000 terracotta plaques line the temple walls. They show farmers, hunters, dancers, animals, folk tales and Hindu and Buddhist deities, a living record of everyday life in Bengal at the time.' } });
    ctx.poi({ x: 6, z: -8, y: yb + 15, title: { bn: 'ক্রুশাকৃতির মন্দির', en: 'The cruciform temple' }, text: {
      bn: 'তিন ধাপে উঠে যাওয়া ক্রুশাকৃতির এই মন্দিরের ধ্বংসাবশেষ আজও প্রায় ২১ মিটার উঁচু। এর নকশা মিয়ানমারের পাগান ও ইন্দোনেশিয়ার জাভার মন্দির-স্থাপত্যকে প্রভাবিত করেছিল বলে মনে করা হয়। ওপরের অংশ এখানে অনুমান করে গড়া।',
      en: 'The cruciform temple rises in three terraces, and its ruins still stand about 21 m high. Its plan is thought to have influenced temples at Pagan in Myanmar and on Java in Indonesia. The upper part shown here is a reconstruction.' } });
    ctx.poi({ x: 30, z: 30, title: { bn: 'জ্ঞানচর্চার কেন্দ্র', en: 'A centre of learning' }, text: {
      bn: 'পাল যুগে সোমপুর, বিক্রমশীলা ও নালন্দা ছিল এশিয়ার বড় বিদ্যাপীঠ। এই যুগের খ্যাতনামা পণ্ডিত অতীশ দীপঙ্কর (৯৮২–১০৫৪) বিক্রমপুরে জন্মগ্রহণ করেন এবং পরে তিব্বতে বৌদ্ধধর্মের সংস্কারে বড় ভূমিকা রাখেন।',
      en: 'In the Pala age Somapura, Vikramashila and Nalanda were great centres of learning in Asia. The renowned scholar Atish Dipankar (982–1054) was born in Bikrampur and later played a major role in reviving Buddhism in Tibet.' } });
    ctx.poi({ x: -8, z: 50, title: { bn: 'পুনরাবিষ্কার ও বিশ্ব ঐতিহ্য', en: 'Rediscovery & World Heritage' }, text: {
      bn: 'বহু শতাব্দী মাটির নিচে চাপা পড়ে থাকায় স্থানীয়রা একে ‘পাহাড়’ বলত, সেখান থেকে নাম পাহাড়পুর। ১৯২৩ থেকে ১৯৩৪ সালের মধ্যে খননে বিহারটি উন্মোচিত হয়। ১৯৮৫ সালে এটি ইউনেস্কো বিশ্ব ঐতিহ্যের তালিকায় স্থান পায়।',
      en: 'Buried for centuries, the mound looked like a hill (pahar) to local people, which gave Paharpur its name. Excavations between 1923 and 1934 uncovered the monastery, and in 1985 it was inscribed on the UNESCO World Heritage List.' } });
  },
};
