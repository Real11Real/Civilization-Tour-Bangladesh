// Wari-Bateshwar, c. 450 BCE: a fortified river-port town of bead makers and traders.
import { fbm, smoothstep, clamp } from '../../core/util.js';
import { hut, shed, stall, pots, well, haystack, fence, walkers, group, person, rot, roadStrip } from './common.js';

const FX = -15, FZ = 0, HALF = 55;
const riverX = (z) => 122 + 10 * Math.sin(z * 0.018);

function gateFactor(x, z) {
  // north gate (FX, FZ-HALF), east gate (FX+HALF, FZ)
  const n = Math.hypot((x - FX) / 6, (z - (FZ - HALF)) / 22);
  const e = Math.hypot((x - (FX + HALF)) / 22, (z - FZ) / 6);
  return smoothstep(1, 0.6, Math.min(n, e));
}

function height(x, z) {
  let h = 0.7 + fbm(x * 0.012, z * 0.012, 3) * 0.9 + fbm(x * 0.06, z * 0.06, 2) * 0.12;
  const dx = Math.abs(x - FX), dz = Math.abs(z - FZ);
  const cheb = Math.max(dx, dz);
  const g = gateFactor(x, z);
  const ram = Math.max(0, 1 - Math.abs(cheb - HALF) / 6.5);
  h += 3.6 * ram * ram * (3 - 2 * ram) * (1 - g);
  const m = cheb - HALF;
  if (m > 8 && m < 19) h -= 3.4 * Math.sin(((m - 8) / 11) * Math.PI) * (1 - g);
  const dr = Math.abs(x - riverX(z));
  h = h + (-3.2 - h) * smoothstep(48, 28, dr);
  return h;
}

const SAY = {
  bead: [
    { bn: 'এই লাল পাথরটা কার্নেলিয়ান। ঘষে ঘষে গোল করি, তারপর সুতা পরানোর জন্য ফুটো করি।', en: 'This red stone is carnelian. I grind it round, then drill a hole for the thread.' },
    { bn: 'আমাদের পুঁতি নৌকায় করে সমুদ্র পেরিয়ে দূর দেশে যায়।', en: 'Our beads go by boat across the sea to distant lands.' },
    { bn: 'কাচের পুঁতিও বানাই। নীল আর সবুজ রঙের খুব কদর।', en: 'We make glass beads too. Blue and green are in great demand.' },
  ],
  trader: [
    { bn: 'এই রুপার মুদ্রায় ছাপ দেখছেন? সূর্য, গাছ, পশু — এগুলোই বাজারের পয়সা।', en: 'See the marks punched on this silver coin? Sun, tree, animal. This is market money.' },
    { bn: 'নদীপথে মাল আসে, নদীপথেই যায়। ব্রহ্মপুত্র আমাদের রাজপথ।', en: 'Goods come by river and leave by river. The Brahmaputra is our highway.' },
  ],
  guard: [
    { bn: 'প্রাচীর আর পরিখা পার হয়ে কেউ বিনা অনুমতিতে ঢুকতে পারে না।', en: 'Nobody gets past the rampart and moat without leave.' },
    { bn: 'উত্তরের দরজা দিয়ে মাঠে যাওয়া যায়, পুবের দরজা নদীর ঘাটে।', en: 'The north gate leads to the fields, the east gate to the river landing.' },
  ],
  elder: [
    { bn: 'আমার দাদা বলতেন, এই নগর তাঁর দাদারও আগের।', en: 'My grandfather used to say this town was older than his grandfather.' },
    { bn: 'বর্ষায় নদী ফুলে ওঠে, তাই আমরা উঁচু ভিটায় ঘর বাঁধি।', en: 'In the monsoon the river swells, so we build our homes on raised plinths.' },
  ],
  potter: [
    { bn: 'চাকায় ঘুরিয়ে হাঁড়ি গড়ি, তারপর আগুনে পোড়াই।', en: 'I shape pots on the wheel, then fire them in the kiln.' },
    { bn: 'চাকতির নকশা করা এই পাত্রকে লোকে রুলেটেড ওয়্যার বলবে একদিন!', en: 'One day people will call these patterned pots “rouletted ware”!' },
  ],
};

export default {
  id: 'wari',
  seed: 11,
  size: 360,
  waterLevel: 0,
  start: { x: -62, z: 2, yaw: -Math.PI / 2 },
  intro: { x: 40, y: 70, z: 110, look: [-15, 0, 0] },
  env: {
    top: '#6f9ccc', horizon: '#e9d3a6', bottom: '#b9a27a',
    sunElev: 26, sunAzim: 300, sunColor: '#ffd9a0', sunIntensity: 3.2,
    hemiSky: '#bcd3e8', hemiGround: '#6a5a3a', hemiIntensity: 1.25,
    fog: ['#e3cfa5', 60, 420], exposure: 1.0, clouds: 0.45, cloudColor: '#fff4e2',
    water: { deep: '#3e5a4e', shallow: '#7a8a62', flow: [0.0, 0.06] },
    bloom: { strength: 0.25, radius: 0.5, threshold: 0.9 },
  },
  audio: { wind: 0.6, water: 0.9, birds: 1.1, koel: 1, crowd: 0.5, crows: 0.3 },
  height,
  paint(p, w) {
    p.fill('#6f8a3e');
    p.blotches(['#7f9a48', '#5e7a34', '#8c9a52', '#6a7a3a'], 260, 4, 22, 0.4);
    // inside the fort: trodden earth
    p.rect(FX, FZ, HALF * 2 - 10, HALF * 2 - 10, '#8f7a52', { alpha: 0.55 });
    p.blotches(['#9c8058', '#8a6e48', '#a68a5e'], 120, 3, 12, 0.45, { x: FX, z: FZ, w: 100, d: 100 });
    // paddy fields outside the moat
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 3; j++) p.stripes(-125 + j * 18, -60 + i * 22, 16, 20, 0, '#6f9a3a', '#8bb24a', 0.7);
    for (let i = 0; i < 5; i++) p.stripes(-40 + i * 21, 100 + (i % 2) * 6, 19, 30, 0.05, '#7aa33e', '#97bb52', 0.7);
    // banks & ramparts by height
    p.byHeight(w, (h, x, z) => {
      if (h < 0.3) return ['#6a5a3e', 0.9];
      if (h < 0.8 && Math.abs(x - riverX(z)) < 60) return ['#8a7a58', 0.6];
      if (h > 2.6) return ['#7a8a44', 0.5];
      return null;
    });
    // the ancient road and lanes
    p.path([[-95, 0], [FX + HALF + 30, 0]], 6, '#9a5c3c', { soft: 0.4 });
    p.path([[-95, 0], [FX + HALF + 30, 0]], 4.6, '#a8684a', { soft: 0 });
    const lanes = [[[FX, 0], [FX, -80]], [[-45, 0], [-45, -32]], [[-45, 0], [-45, 32]], [[12, 0], [12, -30]], [[12, 0], [12, 32]], [[FX, -80], [-130, -100]]];
    lanes.forEach((l) => p.path(l, 2.6, '#9c7a55', { soft: 0.6 }));
    ['#a08055'].forEach((c) => [[-45, -30], [-45, 30], [12, -30], [12, 30], [-10, 6]].forEach(([x, z]) => p.circle(x, z, 11, c, { soft: 0.5, alpha: 0.7 })));
  },
  build(ctx) {
    const { b, veg, crowd, herd, vehicles, fx, r, world, Path, graphFromPaths } = ctx;
    roadStrip(ctx, [[-92, 0], [FX + HALF + 26, 0]], 5.6, 'brickOld', { color: '#d9a080', lift: 0.06 });
    // --- huts in courtyard clusters
    const cluster = (cx, cz, n, rad) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r() * 0.3;
        const x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad;
        const ry = Math.atan2(cx - x, cz - z) + Math.PI;
        const round = r() < 0.35;
        hut(ctx, x, z, { ry: ry + Math.PI, w: round ? 4.2 : 5 + r() * 1.5, d: 3.6 + r() * 0.6, round, wall: r() < 0.7 ? 'mud' : 'weave', color: '#ffffff' });
      }
      haystack(ctx, cx + rad + 4, cz - 3, 0.9);
      fx.fire(cx + 1.5, world.terrainAt(cx + 1.5, cz) + 0.1, cz + 1, 0.6);
      b.box('stone', 0.8, 0.25, 0.8, cx + 1.5, world.terrainAt(cx + 1.5, cz + 1) - 0.1, cz + 1, { color: '#6a5a4a', solid: false });
    };
    cluster(-45, -30, 5, 9);
    cluster(-45, 30, 5, 9);
    cluster(12, -30, 4, 8);
    // granary on stilts
    {
      const gx = 24, gz = -36, y = world.terrainAt(gx, gz);
      for (const [sx, sz] of [[-1.5, -1.2], [1.5, -1.2], [-1.5, 1.2], [1.5, 1.2]]) b.cyl('wood', 0.12, 0.14, 1.4, gx + sx, y, gz + sz, { seg: 6, color: '#7a5a3a' });
      b.box('weave', 3.6, 2, 3, gx, y + 1.4, gz, { color: '#e6cf9a' });
      b.cone('thatch', 3.0, 1.8, gx, y + 3.3, gz, { seg: 10 });
    }
    // --- bead workshop
    shed(ctx, 12, 32, { w: 8, d: 5, ry: 0.1 });
    for (let i = 0; i < 5; i++) {
      const x = 8 + i * 2, z = 32;
      b.box('cloth', 1.2, 0.04, 0.9, x, world.terrainAt(x, z) + 0.02, z + 0.9, { color: ['#b33a2a', '#2a4a8a', '#3a6a3a'][i % 3], solid: false });
      for (let k = 0; k < 6; k++) b.sphere('paint', 0.06, x - 0.4 + (k % 3) * 0.3, world.terrainAt(x, z) + 0.08, z + 0.7 + Math.floor(k / 3) * 0.3, { color: ['#d84a2a', '#e88a2a', '#3a8aa8', '#4aa86a', '#f2e8c8'][k % 5], ws: 6, hs: 4 });
    }
    // pottery kiln
    b.cyl('mud', 1.6, 2.0, 1.8, 26, world.terrainAt(26, 28), 28, { seg: 14, color: '#8a5a3a' });
    fx.fire(26, world.terrainAt(26, 28) + 1.9, 28, 1);
    pots(ctx, 22, 25, 9, { spread: 1.6 });
    pots(ctx, -8, 12, 6);
    // --- market along the road
    for (let i = 0; i < 6; i++) {
      stall(ctx, -22 + i * 7.5, 6.5, { ry: Math.PI, cloth: ['#c9473d', '#d9a944', '#e8dcc0', '#8a3a2a'][i % 4] });
      if (i % 2 === 0) stall(ctx, -18 + i * 7.5, -6.5, { ry: 0, cloth: ['#d9a944', '#c9473d', '#e8dcc0'][i % 3] });
    }
    well(ctx, -15, 18);
    well(ctx, -30, -12);
    // --- river port: jetty, boats
    {
      const jy = 0.75;
      b.box('wood', 26, 0.25, 3.2, 82, jy - 0.25, 1, { color: '#7a5a3a' });
      for (let i = 0; i < 7; i++) {
        b.cyl('wood', 0.12, 0.14, 3.6, 70 + i * 4, -2.8, -0.5, { seg: 6, color: '#5a4030', solid: false });
        b.cyl('wood', 0.12, 0.14, 3.6, 70 + i * 4, -2.8, 2.5, { seg: 6, color: '#5a4030', solid: false });
      }
      shed(ctx, 66, -6, { w: 6, d: 4 });
      pots(ctx, 66, -6, 8, { spread: 2 });
    }
    // --- vegetation
    veg.add('banyan', -15, -70, { variant: 0 });
    veg.add('banyan', -100, 40, { variant: 0 });
    const outside = (x, z) => Math.max(Math.abs(x - FX), Math.abs(z - FZ)) > HALF + 22 || Math.max(Math.abs(x - FX), Math.abs(z - FZ)) < HALF - 10;
    veg.scatter('palm', 40, { x: 0, z: 0, w: 320, d: 320 }, { filter: (x, z) => outside(x, z) && Math.abs(z) > 6 && x < 95 && !(x < -78 && x > -136 && Math.abs(z) < 74) });
    veg.scatter('mango', 26, { x: 0, z: 0, w: 320, d: 320 }, { filter: (x, z) => outside(x, z) && Math.abs(z) > 8 && x < 90 && !(x < -80 && x > -140 && z > -75 && z < 75) });
    veg.scatter('bamboo', 14, { x: -20, z: -120, w: 260, d: 60 }, { filter: (x, z) => outside(x, z) && !(x < -78 && x > -136 && Math.abs(z) < 74) });
    veg.scatter('banana', 26, { x: FX, z: FZ, w: 100, d: 100 }, { filter: (x, z) => Math.abs(z) > 6 && Math.abs(x - FX) < 45 && Math.abs(z - FZ) < 45 });
    veg.scatter('palm', 8, { x: FX, z: FZ, w: 95, d: 95 }, { filter: (x, z) => Math.abs(z) > 10 });
    veg.scatter('shrub', 60, { x: 0, z: 0, w: 330, d: 330 }, { filter: (x, z) => Math.abs(z) > 5 && !(x < -78 && x > -136 && Math.abs(z) < 74) });
    veg.scatter('grass', Math.round(2200 * ctx.grass), { x: 0, z: 0, w: 330, d: 330 }, { filter: (x, z) => Math.abs(z) > 4 && world.terrainAt(x, z) > 0.4, clear: 0.5 });
    veg.scatter('paddy', Math.round(1600 * ctx.grass), { x: -107, z: -5, w: 54, d: 130 }, { clear: 0 });
    veg.scatter('reed', 120, { x: 85, z: 0, w: 30, d: 330 }, { filter: (x, z) => { const h = world.terrainAt(x, z); return h > -0.6 && h < 0.4; }, clear: 0 });
    veg.scatter('palm', 30, { x: 172, z: 0, w: 14, d: 340 }, { clear: 0 });
    veg.scatter('mango', 20, { x: 172, z: 0, w: 14, d: 340 }, { clear: 0 });

    // --- people
    const roads = [
      [[-95, 0], [FX, 0], [12, 0], [FX + HALF + 10, 0], [68, 0.5]],
      [[FX, 0], [FX, -45], [FX, -80], [-60, -88], [-105, -95]],
      [[-45, 0], [-45, -20]], [[-45, 0], [-45, 20]], [[12, 0], [12, -20]], [[12, 0], [12, 22]],
    ];
    const graph = graphFromPaths(roads);
    walkers(ctx, graph, 22, ['ancientMan', 'ancientWoman', 'ancientMan', 'ancientWoman', 'child'], { extra: { ancient: true } });
    // women fetching water from the river ghat
    for (let i = 0; i < Math.round(5 * ctx.density + 1); i++) {
      crowd.add({ x: 30, z: 4, outfit: ctx.dress(r, 'ancientWoman', { over: { carry: 'pot', carryColor: '#b5653a' } }), behavior: { type: 'loop', path: [[-40, 3], [60, 3], [66, 6], [60, 8], [-40, 8]], speed: 1.0, offset: i / 6, spread: 0.4 } });
    }
    // bead makers
    for (let i = 0; i < 5; i++)
      person(ctx, 8 + i * 2, 32.2, i % 2 ? 'ancientWoman' : 'ancientMan', { yaw: 0, pose: 'work', talk: i === 1 ? SAY.bead : null, name: i === 1 ? { bn: 'পুঁতি কারিগর', en: 'Bead maker' } : null });
    person(ctx, 23.5, 27, 'ancientMan', { yaw: 0.9, pose: 'work', talk: SAY.potter, name: { bn: 'কুমোর', en: 'Potter' } });
    // traders
    for (let i = 0; i < 6; i++) person(ctx, -22 + i * 7.5, 8.2, i % 3 === 2 ? 'ancientWoman' : 'ancientMan', { yaw: Math.PI, pose: i % 2 ? 'talk' : 'idle', talk: i === 2 ? SAY.trader : null, name: i === 2 ? { bn: 'বণিক', en: 'Trader' } : null });
    group(ctx, -8, -4, 3, ['ancientMan', 'ancientWoman', 'ancientMan'], {});
    group(ctx, 4, 4, 2, ['ancientWoman', 'ancientWoman'], {});
    // guards at the gates
    person(ctx, FX - 4, FZ - HALF + 3, 'ancientMan', { yaw: Math.PI, extra: { over: { carry: 'spear', head: 'turban', headColor: '#c98f3a' } }, talk: SAY.guard, name: { bn: 'প্রহরী', en: 'Gate guard' } });
    person(ctx, FX + 4, FZ - HALF + 3, 'ancientMan', { yaw: Math.PI, extra: { over: { carry: 'spear' } } });
    person(ctx, FX + HALF - 3, FZ - 4, 'ancientMan', { yaw: -Math.PI / 2, extra: { over: { carry: 'spear' } } });
    // elder under the banyan with listeners
    person(ctx, -15, -66, 'ancientMan', { yaw: Math.PI, pose: 'sitGround', extra: { over: { hairColor: '#cfcac2', beard: true, beardColor: '#e0ddd6' } }, talk: SAY.elder, name: { bn: 'গ্রামের মুরুব্বি', en: 'Village elder' } });
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * 0.2 + (i / 4) * Math.PI * 0.6;
      const x = -15 + Math.cos(a) * 2.4, z = -66 - Math.sin(a) * 2.4;
      crowd.add({ x, z, yaw: Math.atan2(-15 - x, -66 - z), outfit: ctx.dress(r, i < 3 ? 'child' : 'ancientWoman', { extra: { ancient: true } }), scale: i < 3 ? 0.65 : undefined, behavior: { type: 'stand', pose: 'sitGround' } });
    }
    // farmers bent over paddy
    for (let i = 0; i < 6; i++) person(ctx, -120 + (i % 3) * 18, -40 + Math.floor(i / 3) * 44, 'ancientMan', { pose: 'bow', yaw: r() * 6 });
    // kids playing
    for (let i = 0; i < 4; i++) crowd.add({ x: -45, z: 30, outfit: ctx.dress(r, 'child', { extra: { ancient: true } }), scale: 0.62, behavior: { type: 'wander', x: -45, z: 30, r: 6, speed: 1.8 } });
    // --- animals
    for (let i = 0; i < 5; i++) herd.add('cow', -110 + r() * 20, 75 + r() * 20, { behavior: { type: 'graze', x: -100, z: 80, r: 14 } });
    for (let i = 0; i < 4; i++) herd.add('goat', -50 + r() * 6, -22 + r() * 6, { behavior: { type: 'graze', x: -50, z: -20, r: 5 } });
    herd.add('dog', 0, 2, { behavior: { type: 'graze', x: 0, z: 0, r: 20 } });
    herd.add('dog', -40, 25, { behavior: { type: 'graze', x: -40, z: 25, r: 8 } });
    // --- vehicles
    const boatPath = new Path([[100, -150], [104, -60], [100, 20], [104, 150], [140, 150], [138, 40], [142, -60], [138, -150]]);
    for (let i = 0; i < 3; i++) {
      const man = person(ctx, 0, 0, 'ancientMan', {});
      man.ridePose = 'row';
      vehicles.add('boat', { path: boatPath, d: i * (boatPath.total / 3), speed: 2.2, water: true, riders: [man] });
    }
    const sailPath = new Path([[115, -170], [118, 170], [130, 170], [128, -170]]);
    const sailor = person(ctx, 0, 0, 'ancientMan', {});
    sailor.ridePose = 'idle';
    vehicles.add('sailboat', { path: sailPath, speed: 2.8, water: true, riders: [sailor] });
    const cartPath = new Path([[-92, 1.8], [40, 1.8], [62, 2]], { closed: false, pingpong: true });
    const driver = person(ctx, 0, 0, 'ancientMan', {});
    vehicles.add('cart', { path: cartPath, speed: 1.4, riders: [driver] });
    // --- sky life
    fx.flock({ x: -100, z: 0, y: 22, r: 50, n: 12, color: '#f4f4f0', speed: 0.3, size: 1.3 });
    fx.flock({ x: 40, z: -40, y: 35, r: 70, n: 8, color: '#1a1a1a', speed: 0.25 });
    fx.motesAround(140, '#ffe7b0', 0.1);
    // --- points of interest
    ctx.poi({ x: FX - 18, z: FZ - HALF + 1, title: { bn: 'মাটির দুর্গপ্রাচীর ও পরিখা', en: 'Earthen rampart & moat' }, text: {
      bn: 'প্রায় ৬০০ × ৬০০ মিটারের এই দুর্গনগরকে ঘিরে ছিল মাটির উঁচু প্রাচীর আর তার বাইরে গভীর পরিখা। আরও বাইরে প্রায় ৫.৮ কিলোমিটার লম্বা একটি বাঁধ ছিল, স্থানীয়ভাবে যার নাম অসম রাজার গড়।',
      en: 'This fortified town, about 600 × 600 m, was enclosed by a high earthen rampart with a deep moat outside it. Further out ran an embankment about 5.8 km long, known locally as Asom Rajar Garh.' } });
    ctx.poi({ x: -32, z: -2.5, title: { bn: 'আড়াই হাজার বছরের রাস্তা', en: 'A 2,500-year-old road' }, text: {
      bn: '২০০৪ সালের খননে এখানে ১৬০ মিটার লম্বা ও ৬ মিটার চওড়া একটি রাস্তা পাওয়া যায়। ইটের টুকরো, চুন আর ল্যাটেরাইট দিয়ে শক্ত করে বাঁধানো এই রাস্তা উপমহাদেশের প্রাচীনতম রাস্তাগুলোর একটি।',
      en: 'Excavations in 2004 uncovered a road here 160 m long and 6 m wide. It was hardened with brick-bats, lime and laterite, making it one of the oldest known roads in the subcontinent.' } });
    ctx.poi({ x: 12, z: 28, title: { bn: 'পুঁতির কারখানা', en: 'Bead workshops' }, text: {
      bn: 'উয়ারী-বটেশ্বর ছিল পুঁতি তৈরির বড় কেন্দ্র। কার্নেলিয়ান, অ্যাগেট, স্ফটিক আর কাচের হাজারো পুঁতি পাওয়া গেছে। এসব পুঁতি দক্ষিণ-পূর্ব এশিয়া পর্যন্ত বাণিজ্য হতো।',
      en: 'Wari-Bateshwar was a major bead-making centre. Thousands of carnelian, agate, quartz and glass beads have been found here, and they were traded as far as Southeast Asia.' } });
    ctx.poi({ x: -8, z: 3, title: { bn: 'ছাপাঙ্কিত রৌপ্যমুদ্রা', en: 'Punch-marked silver coins' }, text: {
      bn: 'এখানে উপমহাদেশের প্রাচীনতম মুদ্রাগুলোর মধ্যে পড়ে এমন ছাপাঙ্কিত রুপার মুদ্রার ভাণ্ডার পাওয়া গেছে। স্থানীয় স্কুলশিক্ষক হানিফ পাঠান ১৯৩০-এর দশক থেকে এসব নিদর্শন সংগ্রহ শুরু করেন।',
      en: 'Hoards of punch-marked silver coins, among the earliest coins of the subcontinent, have been found here. A local schoolteacher, Hanif Pathan, began collecting these finds in the 1930s.' } });
    ctx.poi({ x: 68, z: -3, title: { bn: 'নদীবন্দর ও বিদেশি বাণিজ্য', en: 'River port & foreign trade' }, text: {
      bn: 'রুলেটেড মৃৎপাত্র আর নানা পুঁতি থেকে বোঝা যায়, এই নগরের সঙ্গে দক্ষিণ-পূর্ব এশিয়া ও ভূমধ্যসাগরীয় অঞ্চলের যোগাযোগ ছিল। কোনো কোনো গবেষক মনে করেন, টলেমির বিবরণে যে ‘সৌনাগড়া’র কথা আছে, সেটি এই জায়গা।',
      en: 'Rouletted pottery and beads show links with Southeast Asia and the Mediterranean world. Some scholars identify the site with “Sounagoura” in Ptolemy’s Geography.' } });
    ctx.poi({ x: -38, z: -24, title: { bn: 'গর্তবসতি ও উঁচু ভিটা', en: 'Pit-houses & raised plinths' }, text: {
      bn: 'খননে আধা-ভূগর্ভস্থ ঘরের চিহ্ন পাওয়া গেছে। বন্যাপ্রবণ বদ্বীপে মানুষ উঁচু ভিটায় মাটি আর বাঁশের ঘর বানাত, যে রীতি বাংলার গ্রামে আজও চোখে পড়ে।',
      en: 'Traces of semi-sunken pit-houses were excavated. On the flood-prone delta people built mud-and-bamboo homes on raised plinths, a practice still seen in Bengali villages today.' } });
  },
};

export { clamp, rot };
