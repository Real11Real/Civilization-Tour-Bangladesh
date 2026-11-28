// 1971: Victory Day morning at the National Martyrs' Memorial (Jatiyo Smriti Soudho), Savar.
import * as THREE from 'three';
import { fbm, smoothstep } from '../../core/util.js';
import { group, person, roadStrip } from './common.js';
import { colorize } from '../Builder.js';
import { getVColor } from '../materials.js';
import { uTime } from '../../core/engine.js';

const Z0 = -34; // front apex line of the memorial
const LAKE = { z: 82, hd: 11 };

function height(x, z) {
  let h = 1.0 + fbm(x * 0.012, z * 0.012, 3) * 0.6;
  const plaza = Math.max(Math.abs(x) / 60, Math.abs(z + 20) / 60);
  h = h + (1.0 - h) * smoothstep(1.2, 0.9, plaza);
  // artificial lake crossing the approach
  const lz = Math.abs(z - LAKE.z - Math.sin(x * 0.03) * 3);
  h = h + (-2.4 - h) * smoothstep(LAKE.hd + 6, LAKE.hd - 2, lz);
  // mass grave mounds east of the walk
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 2; j++) {
      const cx = 46 + j * 16, cz = -6 + i * 13;
      const d = Math.hypot((x - cx) / 5, (z - cz) / 2.4);
      if (d < 1) h += 0.9 * Math.cos(d * Math.PI * 0.5);
    }
  return h;
}

function flagMesh(count) {
  const geo = colorize(new THREE.PlaneGeometry(3, 1.8, 24, 12), '#ffffff');
  const pos = geo.attributes.position, col = geo.attributes.color;
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const d = Math.hypot(x - (-1.5 + 3 * 0.45), y);
    c.set(d < 0.6 ? '#e0262f' : '#0a6b45');
    col.setXYZ(i, c.r, c.g, c.b);
  }
  geo.translate(1.5, 0, 0);
  const mat = getVColor('bigflag', { side: THREE.DoubleSide, roughness: 0.85 });
  if (!mat.userData.patched) {
    mat.userData.patched = true;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uTime;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float k = clamp(transformed.x / 3.0, 0.0, 1.0);
        float ph = uTime * 4.0 - transformed.x * 2.2;
        #ifdef USE_INSTANCING
          ph += instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.3;
        #endif
        transformed.z += sin(ph) * 0.28 * k;
        transformed.y += cos(ph * 0.6) * 0.08 * k;`
      );
    };
    mat.customProgramCacheKey = () => 'bigflag';
  }
  const im = new THREE.InstancedMesh(geo, mat, count);
  im.castShadow = true;
  return im;
}

const SAY = {
  veteran: [
    { bn: 'আমরা নয় মাস যুদ্ধ করেছি। অস্ত্র ছিল সামান্য, কিন্তু মনোবল ছিল অটুট।', en: 'We fought for nine months. We had few weapons, but our spirit never broke.' },
    { bn: '১৬ ডিসেম্বর বিকেলে বিজয়ের খবর এলো। আমরা সবাই একসঙ্গে কেঁদে ফেলেছিলাম।', en: 'On the afternoon of 16 December the news of victory came. We all wept together.' },
    { bn: 'যাঁরা ফেরেননি, এই সৌধ তাঁদের জন্য। তাঁদের কথা ভুলবেন না।', en: 'This memorial is for those who never came back. Do not forget them.' },
  ],
  teacher: [
    { bn: 'বাচ্চাদের নিয়ে এসেছি, যাতে ওরা বোঝে স্বাধীনতার দাম কত।', en: 'I brought the children so they understand what freedom cost.' },
  ],
  child: [
    { bn: 'পতাকার লাল বৃত্তটা সূর্য, আর সবুজটা আমাদের দেশ!', en: 'The red circle on the flag is the sun, and the green is our country!' },
  ],
  woman: [
    { bn: 'আমার নানা ছিলেন মুক্তিযোদ্ধা। প্রতি বিজয় দিবসে তাঁর নামে ফুল দিতে আসি।', en: 'My grandfather was a freedom fighter. Every Victory Day I bring flowers in his name.' },
  ],
};

export default {
  id: 'liberation',
  seed: 83,
  size: 360,
  waterLevel: 0,
  start: { x: 3, z: 128, yaw: 0 },
  intro: { x: 70, y: 50, z: 60, look: [0, 18, Z0] },
  env: {
    top: '#3f7fd0', horizon: '#d8e6ee', bottom: '#a8b098',
    sunElev: 32, sunAzim: 22, sunColor: '#fff2dc', sunIntensity: 3.4,
    hemiSky: '#c8dcf4', hemiGround: '#5a5a3a', hemiIntensity: 1.3,
    fog: ['#d8e4ea', 90, 460], exposure: 1.0, clouds: 0.45, cloudColor: '#ffffff',
    water: { deep: '#2f5a64', shallow: '#6a9a92', flow: [0.01, 0.0] },
    bloom: { strength: 0.2, radius: 0.5, threshold: 0.9 },
  },
  audio: { wind: 0.5, water: 0.6, birds: 1.1, koel: 0.8, crowd: 0.6, pad: 0.6 },
  height,
  paint(p, w) {
    p.fill('#5f8a3a');
    p.blotches(['#6c9442', '#548034', '#76a04a'], 240, 4, 18, 0.4);
    p.rect(0, -36, 70, 44, '#a8543a');
    p.rect(0, -36, 70, 44, '#b86a4a', { alpha: 0.35 });
    p.byHeight(w, (h) => (h < 0.2 ? ['#4e5a40', 0.9] : h > 1.4 ? ['#4f8a32', 0.6] : null));
    p.path([[0, 150], [0, -14]], 7, '#a8543a', { soft: 0.2 });
    p.path([[-12, 50], [-12, -14]], 4, '#a8543a', { soft: 0.2 });
    p.path([[12, 50], [12, -14]], 4, '#a8543a', { soft: 0.2 });
  },
  build(ctx) {
    const { b, veg, crowd, herd, fx, r, world } = ctx;
    const y0 = 1.0;
    // ---- the memorial: seven folded triangles
    for (let i = 0; i < 7; i++) {
      const H = 45.72 - i * 4.9, W = 11 + i * 9.2, D = 5 + i * 1.6, zf = Z0 - i * 3.0;
      const L = Math.hypot(W / 2, D);
      const tri = [[0, 0], [L, 0], [0, H]];
      for (const s of [1, -1]) {
        const ry = Math.atan2(D, s * (W / 2));
        b.extrude('concretePlain', tri, 0.7, 0, y0, zf, { ry, color: '#e8dcc4' });
        const mx = (s * W) / 4, mz = zf - D / 2;
        world.col.addBox(mx, mz, L, 1.0, Math.atan2(D, (s * W) / 2), y0, y0 + H * 0.6);
      }
    }
    // plaza & wreath stands
    b.box('brickPave', 70, 0.12, 44, 0, y0 - 0.06, -36, { color: '#e0a080' });
    for (let i = 0; i < 16; i++) {
      const x = -14 + (i % 8) * 4, z = Z0 + 5 + Math.floor(i / 8) * 1.6;
      b.geom('paint', new THREE.TorusGeometry(0.6, 0.17, 6, 18), x, y0 + 1.3, z, { color: ['#c81e1e', '#0a6b45', '#f4f0e6', '#e8a020'][i % 4] });
      b.box('wood', 0.05, 1.4, 0.05, x - 0.4, y0, z + 0.1, { color: '#6a4a30', solid: false, rz: 0.2 });
      b.box('wood', 0.05, 1.4, 0.05, x + 0.4, y0, z + 0.1, { color: '#6a4a30', solid: false, rz: -0.2 });
    }
    // reflecting pool in front & long pool along the approach
    b.box('stone', 34, 0.5, 9, 0, y0 - 0.3, Z0 + 16, { color: '#d8d4cc' });
    ctx.pool(32, 7, 0, y0 + 0.15, Z0 + 16, { water: { deep: '#2a5a6a', shallow: '#6aa0aa', flow: [0.003, 0.002] } });
    b.box('stone', 10, 0.5, 52, 0, y0 - 0.3, 24, { color: '#d8d4cc' });
    ctx.pool(8.4, 50.4, 0, y0 + 0.15, 24, { water: { deep: '#2a5a6a', shallow: '#6aa0aa', flow: [0.002, 0.004] } });
    // walkways
    roadStrip(ctx, [[-8, 150], [-8, -14]], 5, 'brickPave', { color: '#e8b098' });
    roadStrip(ctx, [[8, 150], [8, -14]], 5, 'brickPave', { color: '#e8b098' });
    roadStrip(ctx, [[-8, -14], [8, -14]], 8, 'brickPave', { color: '#e8b098' });
    // bridges over the lake
    for (const x of [-8, 8]) {
      b.box('concretePlain', 5, 0.6, 36, x, y0 - 0.5, LAKE.z, { color: '#d8d0c0' });
      for (const s of [-1, 1]) b.box('metal', 0.08, 1.0, 36, x + s * 2.4, y0 + 0.1, LAKE.z, { color: '#3a3a3a' });
    }
    // entrance gate
    for (const s of [-1, 1]) {
      b.box('brickRed', 12, 3, 1.2, s * 17, y0, 150, { color: '#d87a5a' });
      b.box('concretePlain', 1.6, 5, 1.6, s * 11, y0, 150, { color: '#e8dcc4' });
    }
    // mass grave mounds: brick edging
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 2; j++) {
        const cx = 46 + j * 16, cz = -6 + i * 13;
        b.box('brickPave', 11, 0.25, 0.4, cx, world.terrainAt(cx, cz + 2.7) - 0.1, cz + 2.7, { color: '#d89070', solid: false });
        b.box('brickPave', 11, 0.25, 0.4, cx, world.terrainAt(cx, cz - 2.7) - 0.1, cz - 2.7, { color: '#d89070', solid: false });
      }
    // ---- flags along the approach
    const poles = [];
    for (let k = 0; k < 14; k++) for (const s of [-1, 1]) if (world.terrainAt(s * 12.5, 128 - k * 10) > 0.5) poles.push([s * 12.5, 128 - k * 10]);
    const flags = flagMesh(poles.length);
    const m4 = new THREE.Matrix4();
    poles.forEach(([x, z], i) => {
      const y = world.terrainAt(x, z);
      b.cyl('metal', 0.06, 0.08, 9, x, y, z, { seg: 6, color: '#d8d8d8' });
      b.sphere('gold', 0.14, x, y + 9.05, z, { ws: 8, hs: 6 });
      m4.makeTranslation(x + 0.05, y + 7.9, z);
      flags.setMatrixAt(i, m4);
    });
    ctx.add(flags);
    // ---- trees
    for (let k = 0; k < 16; k++) for (const s of [-1, 1]) veg.add(k % 2 ? 'krishnachura' : 'debdaru', s * 22, 140 - k * 9);
    const free = (x, z) => Math.abs(x) > 26 && !(Math.abs(z - LAKE.z) < LAKE.hd + 4) && !(x > 36 && x < 72 && z > -14 && z < 56) && !(Math.abs(x) < 40 && z < -10);
    veg.scatter('raintree', 22, { x: 0, z: 0, w: 350, d: 350 }, { filter: free });
    veg.scatter('palm', 30, { x: 0, z: 0, w: 350, d: 350 }, { filter: free });
    veg.scatter('krishnachura', 14, { x: 0, z: 0, w: 350, d: 350 }, { filter: free });
    veg.scatter('mango', 16, { x: 0, z: 0, w: 350, d: 350 }, { filter: free });
    veg.scatter('flowerbed', 20, { x: 0, z: 40, w: 60, d: 180 }, { filter: (x) => Math.abs(x) > 15 && Math.abs(x) < 26 });
    veg.scatter('grass', Math.round(2400 * ctx.grass), { x: 0, z: 20, w: 350, d: 320 }, { filter: (x, z) => Math.abs(x) > 15 && z > -12, clear: 0.4 });
    veg.scatter('reed', 80, { x: 0, z: LAKE.z, w: 340, d: 34 }, { clear: 0, filter: (x, z) => { const h = world.terrainAt(x, z); return h > -0.5 && h < 0.4 && Math.abs(x) > 12; } });
    veg.scatter('lotus', 30, { x: 0, z: LAKE.z, w: 300, d: 20 }, { clear: 0, filter: (x, z) => Math.abs(x) > 14 && world.terrainAt(x, z) < -0.8 });
    // ---- people
    const loop = [[-6, 146], [-6, 60], [-8, 20], [-8, -10], [-4, Z0 + 9], [0, Z0 + 8.5], [4, Z0 + 9], [8, -10], [8, 20], [6, 60], [6, 146]];
    const n = Math.round(40 * ctx.density) + 8;
    const flowerHeap = [];
    for (let i = 0; i < n; i++) {
      const roll = r();
      const kind = roll < 0.4 ? 'visitorM' : roll < 0.82 ? 'visitorF' : 'child';
      const carry = r() < 0.5 ? 'flag' : 'flowers';
      crowd.add({
        x: 0, z: 120,
        outfit: ctx.dress(r, kind, { carry, over: kind === 'child' ? { carry } : {} }),
        scale: kind === 'child' ? 0.65 : undefined,
        talk: i === 4 ? SAY.woman : i === 9 && kind === 'child' ? SAY.child : null,
        name: i === 4 ? { bn: 'দর্শনার্থী', en: 'Visitor' } : null,
        behavior: { type: 'loop', path: loop, speed: 0.95, offset: i / n, spread: 1.0, stops: [{ i: 5, time: 3, pose: 'offer', onStop: (a) => flowerHeap.push([a.x, a.z]) }] },
      });
    }
    // flowers accumulate at the base
    const fl = new THREE.InstancedMesh(colorize(new THREE.IcosahedronGeometry(0.09, 0), '#ffffff'), getVColor('flowers', { roughness: 0.7 }), 700);
    fl.count = 0;
    ctx.add(fl);
    const fc = new THREE.Color();
    const place = (x, z) => {
      for (let k = 0; k < 5 && fl.count < 700; k++) {
        const i = fl.count++;
        m4.makeTranslation(x + (r() - 0.5) * 1.2, y0 + 0.12 + r() * 0.1, z + (r() - 0.5) * 0.8);
        fl.setMatrixAt(i, m4);
        fl.setColorAt(i, fc.set(['#c81e1e', '#f4f0e6', '#e8a020', '#0a6b45'][Math.floor(r() * 4)]));
      }
      fl.instanceMatrix.needsUpdate = true;
      if (fl.instanceColor) fl.instanceColor.needsUpdate = true;
    };
    for (let i = 0; i < 50; i++) place(-12 + r() * 24, Z0 + 6.5 + r());
    ctx.onUpdate(() => {
      while (flowerHeap.length) {
        const [x] = flowerHeap.pop();
        place(x + (r() - 0.5) * 6, Z0 + 6.4 + r() * 1.2);
      }
    });
    // freedom fighter veterans
    const vets = group(ctx, -22, -14, 4, ['visitorM', 'visitorM', 'visitorM', 'visitorM'], { radius: 1.3, poses: ['talk', 'idle'], talk: SAY.veteran, name: { bn: 'মুক্তিযোদ্ধা', en: 'Freedom fighter' }, extra: { carry: null, over: { top: '#f4f2ec', legs: '#f4f2ec', hairColor: '#d8d4cc', beard: true, beardColor: '#e8e4dc', head: 'cap', headColor: '#f4f2ec' } } });
    void vets;
    // a school group
    person(ctx, 24, 6, 'visitorF', { yaw: -Math.PI / 2, pose: 'talk', extra: { carry: null }, talk: SAY.teacher, name: { bn: 'শিক্ষিকা', en: 'Teacher' } });
    for (let i = 0; i < 8; i++) {
      const a = -1.1 + (i / 7) * 2.2;
      const x = 24 - Math.cos(a) * 3, z = 6 + Math.sin(a) * 3;
      crowd.add({ x, z, yaw: Math.atan2(24 - x, 6 - z), outfit: ctx.dress(r, 'child', { over: { top: '#f4f4f4', bottom: '#1f2a4a', carry: i % 2 ? 'flag' : null } }), scale: 0.62 + r() * 0.08, behavior: { type: 'stand', pose: 'idle' } });
    }
    // picnicking families on the lawns, kids running with flags
    for (const [x, z] of [[-40, 40], [-55, 20], [40, 100], [-35, 105]]) group(ctx, x, z, 4, ['visitorM', 'visitorF', 'child', 'visitorF'], { radius: 1.2, poses: ['sitGround'], extra: { carry: null } });
    for (let i = 0; i < 6; i++) crowd.add({ x: -45, z: 60, outfit: ctx.dress(r, 'child', { over: { carry: 'flag' } }), scale: 0.62, behavior: { type: 'wander', x: -45 + (i % 2) * 90, z: 60, r: 10, speed: 2.2 } });
    herd.add('dog', -60, -60, { behavior: { type: 'graze', x: -60, z: -60, r: 20 } });
    fx.flock({ x: 0, z: -30, y: 55, r: 50, n: 14, color: '#151515', speed: 0.22 });
    fx.flock({ x: 0, z: LAKE.z, y: 12, r: 70, n: 10, color: '#f4f4f0', speed: 0.3, size: 1.1 });
    fx.motesAround(80, '#fff8e0', 0.07);
    // ---- discoveries
    ctx.poi({ x: 16, z: 140, title: { bn: 'মুক্তিযুদ্ধ, ১৯৭১', en: 'The Liberation War, 1971' }, text: {
      bn: '১৯৭০ সালের নির্বাচনের পর ক্ষমতা হস্তান্তর না করে ১৯৭১ সালের ২৫ মার্চ রাতে পাকিস্তানি সেনাবাহিনী ঢাকায় গণহত্যা শুরু করে। ২৬ মার্চ স্বাধীনতার ঘোষণা আসে। নয় মাসের মুক্তিযুদ্ধে অসংখ্য মানুষ প্রাণ দেন, প্রায় এক কোটি মানুষ শরণার্থী হয়ে ভারতে আশ্রয় নেন।',
      en: 'Instead of handing over power after the 1970 election, the Pakistani army began a massacre in Dhaka on the night of 25 March 1971. Independence was declared on 26 March. In the nine-month Liberation War countless people were killed and about ten million fled to India as refugees.' } });
    ctx.poi({ x: 14, z: Z0 + 10, title: { bn: 'সাতটি ত্রিভুজের অর্থ', en: 'What the seven triangles mean' }, text: {
      bn: 'স্মৃতিসৌধের সাতটি ত্রিভুজাকার দেয়াল স্বাধীনতা সংগ্রামের সাতটি পর্বের প্রতীক: ১৯৫২-র ভাষা আন্দোলন, ১৯৫৪-র যুক্তফ্রন্ট নির্বাচন, ১৯৫৬-র শাসনতন্ত্র আন্দোলন, ১৯৬২-র শিক্ষা আন্দোলন, ১৯৬৬-র ছয় দফা, ১৯৬৯-এর গণঅভ্যুত্থান এবং ১৯৭১-এর মুক্তিযুদ্ধ।',
      en: 'The seven triangular walls stand for seven stages of the independence struggle: the 1952 Language Movement, the 1954 United Front election, the 1956 constitution movement, the 1962 education movement, the 1966 six-point movement, the 1969 mass uprising and the 1971 Liberation War.' } });
    ctx.poi({ x: -30, z: -30, title: { bn: 'স্থপতি ও নির্মাণ', en: 'Architect & construction' }, text: {
      bn: '১৯৭২ সালের ১৬ ডিসেম্বর ভিত্তিপ্রস্তর স্থাপিত হয়। স্থপতি সৈয়দ মাইনুল হোসেনের নকশায় ১৯৮২ সালে নির্মাণ শেষ হয়। মূল স্তম্ভটি ১৫০ ফুট, অর্থাৎ প্রায় ৪৫.৭২ মিটার উঁচু।',
      en: 'The foundation stone was laid on 16 December 1972. Built to a design by the architect Syed Mainul Hossain, it was completed in 1982. The main structure is 150 feet (about 45.72 m) tall.' } });
    ctx.poi({ x: 40, z: 22, title: { bn: 'গণকবর', en: 'Mass graves' }, text: {
      bn: 'সৌধের প্রাঙ্গণে মুক্তিযুদ্ধে শহীদদের কয়েকটি গণকবর রয়েছে। এগুলো মনে করিয়ে দেয়, স্বাধীনতার জন্য সাধারণ মানুষকে কত বড় মূল্য দিতে হয়েছে।',
      en: 'The memorial grounds hold several mass graves of those killed in the Liberation War. They are a reminder of the enormous price ordinary people paid for independence.' } });
    ctx.poi({ x: 16, z: 112, title: { bn: 'জাতীয় পতাকা', en: 'The national flag' }, text: {
      bn: 'সবুজ জমিনের ওপর লাল বৃত্ত। সবুজ বাংলার প্রকৃতি আর তারুণ্যের প্রতীক, লাল বৃত্ত উদীয়মান সূর্য আর শহীদদের রক্তের। বৃত্তটি একটু বাঁ দিকে সরানো, যাতে পতাকা উড়লে মাঝখানে মনে হয়। ১৯৭২ সালের ১৭ জানুয়ারি এটি সরকারিভাবে গৃহীত হয়।',
      en: 'A red disc on a green field. Green stands for Bengal’s land and youth; the red disc for the rising sun and the blood of the martyrs. The disc is set slightly towards the hoist so it looks centred when the flag flies. It was officially adopted on 17 January 1972.' } });
    ctx.poi({ x: -16, z: Z0 + 18, title: { bn: 'বিজয় দিবস: ১৬ ডিসেম্বর', en: 'Victory Day: 16 December' }, text: {
      bn: '১৯৭১ সালের ১৬ ডিসেম্বর ঢাকার রেসকোর্স ময়দানে (আজকের সোহরাওয়ার্দী উদ্যান) পাকিস্তানি বাহিনী মিত্রবাহিনী ও মুক্তিবাহিনীর কাছে আত্মসমর্পণ করে। জন্ম নেয় স্বাধীন বাংলাদেশ। প্রতি বছর এই দিনে লাখো মানুষ এখানে শ্রদ্ধা জানাতে আসে।',
      en: 'On 16 December 1971 the Pakistani forces surrendered to the allied Indian and Bangladeshi forces at Dhaka’s Racecourse (today’s Suhrawardy Udyan), and independent Bangladesh was born. Every year on this day, hundreds of thousands come here to pay tribute.' } });
  },
};

