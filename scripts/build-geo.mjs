// Extracts Bangladesh + neighbouring countries from Natural Earth (world-atlas)
// into a compact lon/lat JSON used by the 3D relief map.
import { readFileSync, writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';

const topo = JSON.parse(readFileSync(new URL('../node_modules/world-atlas/countries-10m.json', import.meta.url)));
const all = feature(topo, topo.objects.countries).features;

const BBOX = [85.6, 19.6, 94.9, 28.0]; // lonMin, latMin, lonMax, latMax
const WANT = { '050': 'BGD', '356': 'IND', '104': 'MMR', '524': 'NPL', '064': 'BTN', '156': 'CHN' };

function clipRing(ring, [x0, y0, x1, y1]) {
  const edges = [
    (p) => p[0] >= x0, (p) => p[0] <= x1, (p) => p[1] >= y0, (p) => p[1] <= y1,
  ];
  const inter = [
    (a, b) => [x0, a[1] + (b[1] - a[1]) * (x0 - a[0]) / (b[0] - a[0])],
    (a, b) => [x1, a[1] + (b[1] - a[1]) * (x1 - a[0]) / (b[0] - a[0])],
    (a, b) => [a[0] + (b[0] - a[0]) * (y0 - a[1]) / (b[1] - a[1]), y0],
    (a, b) => [a[0] + (b[0] - a[0]) * (y1 - a[1]) / (b[1] - a[1]), y1],
  ];
  let out = ring;
  for (let e = 0; e < 4; e++) {
    const input = out; out = [];
    for (let i = 0; i < input.length; i++) {
      const cur = input[i], prev = input[(i + input.length - 1) % input.length];
      const ci = edges[e](cur), pi = edges[e](prev);
      if (ci) { if (!pi) out.push(inter[e](prev, cur)); out.push(cur); }
      else if (pi) out.push(inter[e](prev, cur));
    }
    if (!out.length) break;
  }
  return out;
}

function dp(points, eps) {
  if (points.length < 4) return points;
  const keep = new Uint8Array(points.length); keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let max = 0, idx = -1;
    const [ax, ay] = points[a], [bx, by] = points[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1e-9;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * points[i][0] - dx * points[i][1] + bx * ay - by * ax) / len;
      if (d > max) { max = d; idx = i; }
    }
    if (max > eps) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return points.filter((_, i) => keep[i]);
}

const out = {};
for (const f of all) {
  const code = WANT[f.id];
  if (!code) continue;
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const rings = [];
  for (const poly of polys) {
    const outer = poly[0];
    let clipped = clipRing(outer.slice(0, -1), BBOX);
    if (clipped.length < 3) continue;
    clipped = dp(clipped, code === 'BGD' ? 0.003 : 0.012);
    if (clipped.length < 3) continue;
    rings.push(clipped.map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)]));
  }
  if (rings.length) out[code] = rings;
}
writeFileSync(new URL('../src/data/geo.json', import.meta.url), JSON.stringify({ bbox: BBOX, countries: out }));
for (const [k, v] of Object.entries(out)) console.log(k, v.length, 'rings', v.reduce((s, r) => s + r.length, 0), 'pts');
