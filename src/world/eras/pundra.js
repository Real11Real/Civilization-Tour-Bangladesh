// Pundranagara (Mahasthangarh), c. 3rd century BCE: a walled brick citadel on the Karatoya.
import { fbm, smoothstep } from '../../core/util.js';
import { frustumRoof } from '../Builder.js';
import { hut, shed, stall, pots, well, haystack, walkers, group, person, roadStrip, ring } from './common.js';

const HW = 75, HD = 62, TOP = 4.6; // citadel half-size & plateau height
const riverX = (z) => 152 + 7 * Math.sin(z * 0.02);

function height(x, z) {
  let h = 0.8 + fbm(x * 0.011, z * 0.011, 3) * 0.8 + fbm(x * 0.07, z * 0.07, 2) * 0.1;
  const dx = Math.abs(x) - HW, dz = Math.abs(z) - HD;
  const out = Math.max(dx, dz);
  const plat = smoothstep(9, 1, out);
  h += plat * TOP;
  // ramp out of the east gate
  if (x > HW - 2 && x < HW + 24 && Math.abs(z) < 5) {
    const k = smoothstep(HW + 24, HW + 2, x) * smoothstep(5, 3, Math.abs(z));
    h = Math.max(h, 0.8 + k * TOP);
  }
  // north gate ramp
  if (z < -HD + 2 && z > -HD - 24 && Math.abs(x) < 5) {
    const k = smoothstep(-HD - 24, -HD + 2, z) * smoothstep(5, 3, Math.abs(x));
    h = Math.max(h, 0.8 + k * TOP);
  }
  const dr = Math.abs(x - riverX(z));
  h = h + (-3 - h) * smoothstep(40, 22, dr);
  return h;
}

const SAY = {
  clerk: [
    { bn: 'মহামাত্রের আদেশ: দুর্যোগে কষ্ট পাওয়া মানুষদের ধান আর গণ্ডক মুদ্রা দেওয়া হবে।', en: 'The Mahamatra’s order: those struck by disaster shall be given paddy and gandaka coins.' },
    { bn: 'সুদিন এলে আবার শস্যভাণ্ডার ভরে দিতে হবে। এটাই নিয়ম।', en: 'When good times return, the granary must be filled again. That is the rule.' },
    { bn: 'আদেশটা পাথরে খোদাই করা আছে, ব্রাহ্মী অক্ষরে।', en: 'The order is carved in stone, in Brahmi letters.' },
  ],
  keeper: [
    { bn: 'এই কোষ্ঠাগারে পুরো নগরের বিপদের দিনের ধান জমা থাকে।', en: 'This storehouse keeps the whole city’s grain for hard times.' },
    { bn: 'বন্যা বা খরা, যা-ই আসুক, মানুষ যেন না খেয়ে থাকে।', en: 'Flood or drought, nobody should go hungry.' },
  ],
  boatman: [
    { bn: 'করতোয়া পবিত্র নদী। এই পথেই নৌকা যায় দক্ষিণের বন্দরগুলোতে।', en: 'The Karatoya is a sacred river. Boats go this way to the ports in the south.' },
    { bn: 'নুন, কাপড়, মাটির পাত্র — সব আসে-যায় এই ঘাট দিয়ে।', en: 'Salt, cloth, pottery: everything comes and goes through this landing.' },
  ],
  monk: [
    { bn: 'স্তূপকে ডানে রেখে ঘুরে প্রদক্ষিণ করতে হয়।', en: 'We walk around the stupa keeping it on our right.' },
    { bn: 'শান্ত মনে হাঁটুন, পথিক।', en: 'Walk with a calm mind, traveller.' },
  ],
  guard: [
    { bn: 'নগরটা উঁচু ঢিবির ওপর, তাই বন্যার পানি ঢুকতে পারে না।', en: 'The city stands on a high mound, so floodwater cannot get in.' },
    { bn: 'প্রাচীরের ইট কত পুরু দেখেছেন? শত্রু এখানে সুবিধা করতে পারবে না।', en: 'See how thick the brick walls are? No enemy will get far here.' },
  ],
  trader: [
    { bn: 'কড়ি দিয়েও কেনাবেচা হয়, তবে বড় কেনাকাটায় রুপার মুদ্রা লাগে।', en: 'Cowrie shells buy small things; big purchases need silver coins.' },
  ],
};

export default {
  id: 'pundra',
  seed: 23,
  size: 380,
  waterLevel: 0,
  start: { x: 104, z: 2, yaw: Math.PI / 2 },
  intro: { x: 150, y: 60, z: 120, look: [0, 5, 0] },
  env: {
    top: '#8fb0cf', horizon: '#efe2c8', bottom: '#c8b89a',
    sunElev: 15, sunAzim: 75, sunColor: '#ffd8a8', sunIntensity: 2.8,
    hemiSky: '#cfdbe6', hemiGround: '#6a5a40', hemiIntensity: 1.35,
    fog: ['#e8dcc6', 30, 300], exposure: 1.02, clouds: 0.35, cloudColor: '#fff6ea',
    water: { deep: '#4a5e58', shallow: '#8a9a80', flow: [0.0, -0.05] },
    bloom: { strength: 0.3, radius: 0.6, threshold: 0.85 },
  },
  audio: { wind: 0.5, water: 0.8, birds: 1.2, koel: 0.8, crowd: 0.45, bells: 0.3 },
  height,
  paint(p, w) {
    p.fill('#748c44');
    p.blotches(['#82984c', '#64803a', '#8f9a58', '#6c7c40'], 260, 4, 22, 0.4);
    p.rect(0, 0, HW * 2 - 4, HD * 2 - 4, '#9a8460', { alpha: 0.55 });
    p.blotches(['#a08a64', '#8c7550', '#7e8a4a'], 120, 3, 12, 0.45, { x: 0, z: 0, w: 140, d: 120 });
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) p.stripes(-150 + j * 20, -150 + i * 20, 18, 18, 0.05, '#7aa33e', '#96b752', 0.7);
    for (let i = 0; i < 6; i++) p.stripes(-60 + i * 22, 110, 20, 26, 0, '#6f9a3a', '#8bb24a', 0.7);
    p.byHeight(w, (h, x, z) => {
      if (h < 0.35) return ['#6a5a40', 0.9];
      if (h < 1.0 && Math.abs(x - riverX(z)) < 45) return ['#8f8060', 0.55];
      if (h > 2 && h < 4.2) return ['#7c8a48', 0.6];
      return null;
    });
    p.path([[-HW + 8, 0], [HW + 25, 0], [riverX(0) - 26, 0]], 5, '#a08360');
    p.path([[0, -HD - 25], [0, HD - 8]], 4, '#a08360');
    p.path([[riverX(-170) - 30, -170], [riverX(0) - 28, 0], [riverX(170) - 30, 170]], 4, '#9c8058');
    p.circle(-35, 30, 12, '#b8a070', { soft: 0.4 });
  },
  build(ctx) {
    const { b, veg, crowd, herd, vehicles, fx, r, world, Path, graphFromPaths } = ctx;
    const y0 = TOP + 0.8;
    // --- fortification walls with bastions & gates
    const wallH = 5, t = 2.6;
    const wallY = (x, z) => world.terrainAt(x, z) - 0.4;
    const side = (len, x, z, ry, gap) => {
      const ops = gap ? [{ c: 0, w: 7, h: 4.2, kind: 'round' }] : [];
      b.archWall('brickOld', len, wallH, t, x, wallY(x, z), z, { ry, openings: ops, color: '#d8a888' });
      // crenellations
      const n = Math.floor(len / 2.4);
      for (let i = 0; i < n; i++) {
        const lx = -len / 2 + (i + 0.5) * (len / n);
        if (gap && Math.abs(lx) < 6) continue;
        const cx = x + Math.cos(ry) * lx, cz = z - Math.sin(ry) * lx;
        if (i % 2 === 0) b.box('brickOld', 1.2, 0.8, t * 0.5, cx, wallY(x, z) + wallH, cz, { ry, color: '#d8a888', solid: false });
      }
    };
    side(HW * 2, 0, -HD, 0, true);
    side(HW * 2, 0, HD, 0, false);
    side(HD * 2 - t, -HW, 0, Math.PI / 2, false);
    side(HD * 2 - t, HW, 0, Math.PI / 2, true);
    // walkway on top of walls is not reachable; bastions
    const bast = (x, z) => b.cyl('brickOld', 3.2, 3.6, wallH + 1.2, x, wallY(x, z), z, { seg: 14, color: '#d0a080' });
    for (let x = -HW; x <= HW; x += 30) { bast(x, -HD); bast(x, HD); }
    for (let z = -HD + 31; z < HD; z += 31) { bast(-HW, z); bast(HW, z); }
    // gate towers
    for (const s of [-1, 1]) {
      b.box('brickOld', 4, wallH + 3, 4.5, HW + 1, wallY(HW, s * 6), s * 6, { color: '#c89070' });
      b.box('brickOld', 4.5, wallH + 3, 4, s * 6, wallY(s * 6, -HD), -HD - 1, { color: '#c89070' });
    }
    // --- streets
    roadStrip(ctx, [[-HW + 6, 0], [HW + 2, 0]], 5, 'brickPave', { color: '#d8b8a0' });
    roadStrip(ctx, [[0, -HD - 1], [0, HD - 6]], 4, 'brickPave', { color: '#d8b8a0' });
    // --- Mahamatra's office with pillared veranda
    {
      const ox = 22, oz = -22;
      b.box('brickOld', 16, 4.2, 10, ox, y0 - 0.2, oz, { color: '#e0b090' });
      b.box('brickOld', 18, 0.5, 15, ox, y0 - 0.5, oz + 2, { color: '#c8a080' });
      for (let i = 0; i < 6; i++) b.cyl('wood', 0.22, 0.25, 3.6, ox - 7.5 + i * 3, y0, oz + 7.8, { seg: 8, color: '#8a6040' });
      b.geom('tile', frustumRoof(19, 16, 3.4, { tw: 8, td: 0.1, curve: 0.25 }), ox, y0 + 3.9, oz + 2.2, { color: '#e0a080' });
      // the inscription plaque on a pedestal
      b.box('stone', 1.0, 1.0, 0.8, ox, y0, oz + 11.5, { color: '#a89c88' });
      b.box('marble', 0.55, 0.65, 0.12, ox, y0 + 1.0, oz + 11.5, { color: '#d8cfba' });
    }
    // --- granary
    {
      const gx = -32, gz = -26;
      b.box('brickOld', 22, 5, 12, gx, y0 - 0.2, gz, { color: '#d8a888' });
      b.geom('tile', frustumRoof(24, 14, 3.6, { tw: 12, td: 0.1, curve: 0.3 }), gx, y0 + 4.8, gz, { color: '#e0a080' });
      b.box('woodDark', 3, 3.2, 0.3, gx, y0, gz + 6.1, { color: '#4a3020', solid: false });
      for (let i = 0; i < 14; i++) b.sphere('cloth', 0.45, gx - 6 + (i % 7) * 1.3, y0 + 0.35 + Math.floor(i / 7) * 0.6, gz + 8, { color: '#d8c8a0', sy: 0.7, ws: 8, hs: 6 });
    }
    // --- stupa with railing
    {
      const sx = -35, sz = 30;
      b.cyl('brickOld', 6.6, 6.9, 2.4, sx, y0 - 0.4, sz, { seg: 28, color: '#d8a888' });
      b.dome('plasterClean', 5.8, sx, y0 + 2.0, sz, { seg: 28, sy: 0.92, color: '#f2ead8' });
      b.box('brickOld', 2.2, 1.2, 2.2, sx, y0 + 7.2, sz, { color: '#d8a888', solid: false });
      b.cyl('wood', 0.1, 0.1, 3, sx, y0 + 8.3, sz, { seg: 6, color: '#6a4a30', solid: false });
      [1.6, 1.2, 0.8].forEach((rr, i) => b.cyl('stone', rr, rr, 0.12, sx, y0 + 9 + i * 0.8, sz, { seg: 16, color: '#cdbb98', solid: false }));
      ring(36, 10, sx, sz).forEach(([x, z], i) => {
        if (i % 9 === 0) return;
        b.box('stone', 0.3, 1.4, 0.3, x, y0 - 0.2, z, { color: '#cdbb98' });
      });
      fx.emitter({ x: sx + 7, y: y0 + 0.3, z: sz, rate: 2, size: 0.4, color: '#b8b0a8', rise: 0.5, life: 6, alpha: 0.3 });
    }
    // --- brick houses along streets
    const houses = [];
    for (let i = 0; i < 6; i++) houses.push([-60 + i * 11, -9, 0], [-60 + i * 11, 9, Math.PI]);
    for (let i = 0; i < 4; i++) houses.push([40 + i * 9, 10, Math.PI], [9, 24 + i * 10, -Math.PI / 2], [-9, -24 - i * 10, Math.PI / 2]);
    houses.push([-9, 22, Math.PI / 2], [-9, 34, Math.PI / 2], [9, -48, -Math.PI / 2], [-50, 40, 0], [-55, -48, 0], [45, 35, Math.PI], [55, -45, 0], [40, -45, 0]);
    for (const [x, z, ry] of houses) hut(ctx, x, z, { ry, w: 6.5, d: 5, h: 3.2, wall: 'brickOld', roof: 'tile', color: '#e8b898', roofColor: '#e8a888', plinth: 0.5, curve: 0.15 });
    // --- market
    for (let i = 0; i < 4; i++) stall(ctx, 35 + i * 7, -6, { ry: 0, cloth: ['#c9473d', '#d9a944', '#e8dcc0', '#2f6b4f'][i] });
    well(ctx, 6, 6);
    well(ctx, -20, 12);
    pots(ctx, 30, -10, 5);
    // --- outside: villages, ghat, carts
    [[110, -60], [118, -40], [105, 55], [112, 70], [-120, 40], [-110, 55], [-125, -50]].forEach(([x, z], i) => hut(ctx, x, z, { ry: r() * 6, round: i % 3 === 0, w: i % 3 === 0 ? 4 : 5.2, wall: i % 2 ? 'weave' : 'mud' }));
    haystack(ctx, 100, -48);
    haystack(ctx, -112, 66);
    shed(ctx, riverX(0) - 30, -10, { w: 7, d: 4 });
    pots(ctx, riverX(0) - 30, -10, 9, { spread: 2 });
    b.box('wood', 18, 0.25, 3, riverX(0) - 22 + 9, 0.55, 3, { color: '#7a5a3a' });
    for (let i = 0; i < 5; i++) b.cyl('wood', 0.12, 0.12, 3.6, riverX(0) - 20 + i * 4, -3, 4.4, { seg: 6, color: '#5a4030', solid: false });
    // --- vegetation
    const inCity = (x, z) => Math.abs(x) < HW - 4 && Math.abs(z) < HD - 4;
    veg.scatter('mango', 14, { x: 0, z: 0, w: 140, d: 120 }, { filter: (x, z) => Math.abs(z) > 6 && Math.abs(x) > 6 });
    veg.scatter('palm', 10, { x: 0, z: 0, w: 140, d: 120 }, { filter: (x, z) => Math.abs(z) > 6 && Math.abs(x) > 6 });
    veg.scatter('palm', 40, { x: 0, z: 0, w: 360, d: 360 }, { filter: (x, z) => !inCity(x, z) && Math.abs(x - riverX(z)) > 26 && Math.max(Math.abs(x) - HW, Math.abs(z) - HD) > 12 });
    veg.scatter('mango', 30, { x: 0, z: 0, w: 360, d: 360 }, { filter: (x, z) => !inCity(x, z) && Math.abs(x - riverX(z)) > 26 && Math.max(Math.abs(x) - HW, Math.abs(z) - HD) > 12 && !(x < -60 && x > -170 && z < -60) });
    veg.scatter('bamboo', 10, { x: 0, z: 0, w: 360, d: 360 }, { filter: (x, z) => !inCity(x, z) && Math.abs(x - riverX(z)) > 30 && Math.max(Math.abs(x) - HW, Math.abs(z) - HD) > 14 });
    veg.scatter('banana', 16, { x: 0, z: 0, w: 140, d: 120 }, { filter: (x, z) => Math.abs(z) > 8 && Math.abs(x) > 8 });
    veg.scatter('grass', Math.round(2000 * ctx.grass), { x: 0, z: 0, w: 360, d: 360 }, { filter: (x, z) => Math.abs(z) > 4 && world.terrainAt(x, z) > 0.4, clear: 0.5 });
    veg.scatter('paddy', Math.round(1500 * ctx.grass), { x: -120, z: -110, w: 80, d: 80 }, { clear: 0 });
    veg.scatter('reed', 120, { x: 128, z: 0, w: 30, d: 360 }, { filter: (x, z) => { const h = world.terrainAt(x, z); return h > -0.6 && h < 0.5; }, clear: 0 });
    veg.scatter('palm', 30, { x: 186, z: 0, w: 10, d: 360 }, { clear: 0 });
    // --- people
    const graph = graphFromPaths([
      [[-HW + 8, 0], [0, 0], [HW - 2, 0], [HW + 24, 0], [riverX(0) - 26, 0]],
      [[0, -HD - 22], [0, -HD + 4], [0, 0], [0, HD - 10]],
      [[0, 0], [-20, 0], [-20, 20], [-35, 20]],
      [[0, 0], [22, 0], [22, -10]],
      [[riverX(-150) - 30, -150], [riverX(0) - 28, 0], [riverX(150) - 30, 150]],
    ]);
    walkers(ctx, graph, 26, ['ancientMan', 'ancientWoman', 'ancientMan', 'child'], { extra: { ancient: true } });
    person(ctx, 20, -9, 'ancientMan', { y: y0, yaw: 0, pose: 'talk', extra: { over: { top: '#efe6d0', topBare: false, head: 'turban', headColor: '#efe6d0' } }, talk: SAY.clerk, name: { bn: 'মহামাত্রের করণিক', en: 'Mahamatra’s clerk' } });
    person(ctx, -28, -18.5, 'ancientMan', { y: y0, yaw: 0, talk: SAY.keeper, name: { bn: 'শস্যভাণ্ডারের রক্ষক', en: 'Granary keeper' } });
    for (let i = 0; i < 3; i++) crowd.add({ x: -35, z: 20, y: y0, outfit: ctx.dress(r, 'porter'), behavior: { type: 'loop', path: [[-40, -18], [-40, 0], [-20, 0], [-20, -18]], speed: 0.9, offset: i / 3, spread: 0.3 } });
    for (let i = 0; i < 4; i++) crowd.add({ x: -35, z: 20, y: y0, outfit: ctx.dress(r, 'monk'), talk: i === 0 ? SAY.monk : null, name: i === 0 ? { bn: 'ভিক্ষু', en: 'Monk' } : null, behavior: { type: 'loop', path: ring(16, 8.4, -35, 30).reverse(), speed: 0.55, offset: i / 4, spread: 0.1 } });
    person(ctx, HW + 8, -3.5, 'ancientMan', { yaw: Math.PI / 2, extra: { over: { carry: 'spear', head: 'turban', headColor: '#b8402e' } }, talk: SAY.guard, name: { bn: 'দুর্গরক্ষী', en: 'Fort guard' } });
    person(ctx, HW + 8, 3.5, 'ancientMan', { yaw: Math.PI / 2, extra: { over: { carry: 'spear', head: 'turban', headColor: '#b8402e' } } });
    for (let i = 0; i < 4; i++) person(ctx, 35 + i * 7, -7.8, i % 2 ? 'ancientWoman' : 'ancientMan', { y: y0, yaw: 0, pose: i % 2 ? 'idle' : 'talk', talk: i === 1 ? SAY.trader : null, name: i === 1 ? { bn: 'বণিক', en: 'Merchant' } : null });
    group(ctx, 6, 10, 4, ['ancientWoman', 'ancientWoman', 'child', 'ancientWoman'], { y: y0 });
    group(ctx, -14, -14.5, 3, ['ancientMan', 'ancientMan', 'ancientMan'], { y: y0 });
    for (let i = 0; i < 5; i++) person(ctx, -140 + (i % 3) * 20, -140 + Math.floor(i / 3) * 30, 'ancientMan', { pose: 'bow' });
    // --- animals
    for (let i = 0; i < 6; i++) herd.add('cow', -130 + r() * 30, 60 + r() * 30, { behavior: { type: 'graze', x: -120, z: 70, r: 16 } });
    for (let i = 0; i < 3; i++) herd.add('goat', 108 + r() * 6, -52 + r() * 6, { behavior: { type: 'graze', x: 110, z: -50, r: 6 } });
    herd.add('dog', 10, 0, { behavior: { type: 'graze', x: 0, z: 0, r: 30 } });
    // --- vehicles
    const boats = new Path([[riverX(-180) - 6, -180], [riverX(0) - 8, 0], [riverX(180) - 6, 180], [riverX(180) + 10, 180], [riverX(0) + 8, 0], [riverX(-180) + 10, -180]]);
    for (let i = 0; i < 3; i++) {
      const m = person(ctx, 0, 0, 'ancientMan', {});
      m.ridePose = 'row';
      const v = vehicles.add(i === 1 ? 'sailboat' : 'boat', { path: boats, d: (i * boats.total) / 3, speed: 2.3, water: true, riders: [m] });
      if (i === 0) m.talk = SAY.boatman, m.name = { bn: 'মাঝি', en: 'Boatman' };
      void v;
    }
    const cart1 = new Path([[riverX(0) - 26, 1.8], [HW + 30, 1.8], [HW - 6, 1.8], [-HW + 10, 1.8]], { closed: false, pingpong: true });
    vehicles.add('cart', { path: cart1, speed: 1.3, riders: [person(ctx, 0, 0, 'ancientMan', {})] });
    const cart2 = new Path([[riverX(-150) - 31, -150], [riverX(0) - 29, 0], [riverX(150) - 31, 150]], { closed: false, pingpong: true });
    vehicles.add('cart', { path: cart2, speed: 1.2, d: 60, riders: [person(ctx, 0, 0, 'ancientMan', {})] });
    fx.flock({ x: 60, z: -30, y: 30, r: 60, n: 10, color: '#f2f2ee', speed: 0.3, size: 1.2 });
    fx.motesAround(160, '#fff3d8', 0.1);
    fx.fire(112, world.terrainAt(112, -45), -45, 0.6);
    // --- discoveries
    ctx.poi({ x: HW + 14, z: 7, title: { bn: 'উঁচু ঢিবির ওপর ইটের দুর্গ', en: 'A brick citadel on a high mound' }, text: {
      bn: 'মহাস্থানগড়ের দুর্গ প্রায় ১৫২৫ মিটার লম্বা ও ১৩৭০ মিটার চওড়া। চারপাশের জমি থেকে গড়ে প্রায় পাঁচ মিটার উঁচু, ইটের প্রাচীরে ঘেরা। এটি বাংলাদেশের প্রাচীনতম নগর-প্রত্নস্থল।',
      en: 'The Mahasthangarh citadel measures about 1,525 m by 1,370 m. It rises about five metres above the surrounding land and is enclosed by brick walls. It is the oldest known urban site in Bangladesh.' } });
    ctx.poi({ x: 22, z: -6, y: y0, title: { bn: 'মহাস্থান ব্রাহ্মী লিপি', en: 'The Mahasthan Brahmi inscription' }, text: {
      bn: '১৯৩১ সালে এখানে চুনাপাথরের একটি ফলক পাওয়া যায়, যা খ্রিস্টপূর্ব তৃতীয় শতকের ব্রাহ্মী লিপিতে প্রাকৃত ভাষায় লেখা। এতে ‘পুডনগল’ নগরের মহামাত্রকে দুর্যোগে মানুষকে ধান ও মুদ্রা দিয়ে সাহায্যের আদেশ দেওয়া হয়েছে। এটি বাংলার প্রাচীনতম লিখিত দলিলগুলোর একটি।',
      en: 'In 1931 a limestone plaque was found here, written in Prakrit in 3rd-century-BCE Brahmi script. It orders the Mahamatra of “Pudanagala” to help disaster-stricken people with paddy and coins. It is one of the oldest written records in Bengal.' } });
    ctx.poi({ x: -32, z: -15, y: y0, title: { bn: 'কোষ্ঠাগার: দুর্ভিক্ষের ভাণ্ডার', en: 'The koshthagara: a famine store' }, text: {
      bn: 'লিপিতে শস্যভাণ্ডার (কোষ্ঠাগার) থেকে দুর্গতদের সাহায্য দেওয়ার কথা আছে, আর সুদিন এলে তা আবার পূর্ণ করার নির্দেশ আছে। প্রাচীন রাষ্ট্রের জনকল্যাণমূলক ব্যবস্থার এটি এক বিরল প্রমাণ।',
      en: 'The inscription speaks of relief from the granary (koshthagara) and orders it refilled when good times return. It is rare evidence of public welfare in an ancient state.' } });
    ctx.poi({ x: -35, z: 18, y: y0, title: { bn: 'বৌদ্ধ ঐতিহ্য ও হিউয়েন সাং', en: 'Buddhist heritage & Xuanzang' }, text: {
      bn: 'সপ্তম শতকে চীনা পরিব্রাজক হিউয়েন সাং পুণ্ড্রবর্ধনে আসেন। তিনি এখানে প্রায় বিশটি বৌদ্ধ বিহার আর হাজারো ভিক্ষুর কথা লিখে গেছেন। কাছেই ভাসু বিহারের ধ্বংসাবশেষ পাওয়া গেছে।',
      en: 'The Chinese pilgrim Xuanzang visited Pundravardhana in the 7th century. He wrote of about twenty Buddhist monasteries and thousands of monks here. The ruins of Bhasu Vihara have been found nearby.' } });
    ctx.poi({ x: riverX(0) - 34, z: 6, title: { bn: 'করতোয়া নদী', en: 'The Karatoya river' }, text: {
      bn: 'একসময় করতোয়া ছিল বড় ও পবিত্র নদী, বাণিজ্যের প্রধান পথ। নদীর গতিপথ বদলে যাওয়ায় আজ এটি অনেক ছোট হয়ে গেছে, তবে দুর্গের পূর্ব পাশ দিয়ে এখনো বয়ে চলে।',
      en: 'The Karatoya was once a large, sacred river and a major trade route. As its course shifted it shrank, but it still flows past the east side of the citadel.' } });
    ctx.poi({ x: 4, z: -HD - 16, title: { bn: 'লোককথা: বেহুলার বাসরঘর', en: 'Folklore: Behula’s bridal chamber' }, text: {
      bn: 'মহাস্থানের দক্ষিণে গোকুল মেধ নামের একটি উঁচু ঢিবি আছে। লোকে একে ‘বেহুলার বাসরঘর’ বলে, মনসামঙ্গলের বেহুলা-লখিন্দরের কাহিনীর সঙ্গে মিলিয়ে। প্রত্নতাত্ত্বিকদের মতে, এটি আসলে ষষ্ঠ-সপ্তম শতকের একটি বৌদ্ধ স্থাপনা।',
      en: 'South of Mahasthan stands a tall mound called Gokul Medh. People call it “Behula’s bridal chamber”, after the tale of Behula and Lakhindar in the Manasamangal. Archaeologists say it was really a 6th–7th century Buddhist structure.' } });
  },
};
