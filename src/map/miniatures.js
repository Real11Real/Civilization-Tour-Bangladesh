// Tiny vertex-coloured landmark models that rise out of the relief map.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { colorize } from '../world/Builder.js';

const box = (w, h, d, x, y, z, c, ry = 0) => colorize(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0).rotateY(ry).translate(x, y, z), c);
const cyl = (rt, rb, h, x, y, z, c, seg = 12) => colorize(new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y + h / 2, z), c);
const cone = (r, h, x, y, z, c, seg = 10) => colorize(new THREE.ConeGeometry(r, h, seg).translate(x, y + h / 2, z), c);
const dome = (r, x, y, z, c, sy = 1) => colorize(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, sy, 1).translate(x, y, z), c);

function cross(w, arm, h, y, c) {
  return [box(w, h, w, 0, y, 0, c), box(w + arm * 2, h, w * 0.55, 0, y, 0, c), box(w * 0.55, h, w + arm * 2, 0, y, 0, c)];
}

const MODELS = {
  wari() {
    const p = [colorize(new THREE.TorusGeometry(1.1, 0.14, 6, 4).rotateX(Math.PI / 2).rotateY(Math.PI / 4).scale(1, 0.6, 1).translate(0, 0.06, 0), '#7a6a3a')];
    p.push(box(2.6, 0.02, 0.18, 0.4, 0.01, 0, '#a8684a'));
    [[-0.4, -0.4], [0.4, -0.3], [-0.3, 0.45], [0.35, 0.4]].forEach(([x, z]) => {
      p.push(cyl(0.16, 0.16, 0.18, x, 0, z, '#a88a66', 8));
      p.push(cone(0.26, 0.24, x, 0.18, z, '#c9a45a', 8));
    });
    return p;
  },
  pundra() {
    const p = [];
    const c = '#9a4a30';
    p.push(box(2.2, 0.35, 0.16, 0, 0, -1.0, c), box(2.2, 0.35, 0.16, 0, 0, 1.0, c), box(0.16, 0.35, 2.0, -1.1, 0, 0, c), box(0.16, 0.35, 2.0, 1.1, 0, 0, c));
    [[-1.1, -1], [1.1, -1], [-1.1, 1], [1.1, 1]].forEach(([x, z]) => p.push(cyl(0.16, 0.18, 0.45, x, 0, z, c, 8)));
    p.push(cyl(0.35, 0.38, 0.1, 0, 0, 0, '#cdb07a'), dome(0.3, 0, 0.1, 0, '#e8dcc0'), box(0.12, 0.1, 0.12, 0, 0.38, 0, '#cdb07a'));
    p.push(box(0.5, 0.3, 0.4, 0.5, 0, 0.4, '#b5653a'), box(0.5, 0.3, 0.4, -0.5, 0, 0.45, '#b5653a'));
    return p;
  },
  pala() {
    const c = '#c0623a';
    const p = [...cross(1.0, 0.25, 0.3, 0, c), ...cross(0.75, 0.18, 0.3, 0.3, '#cc6c40'), ...cross(0.5, 0.1, 0.3, 0.6, '#d47548')];
    p.push(box(0.32, 0.35, 0.32, 0, 0.9, 0, '#d47548'), cone(0.22, 0.3, 0, 1.25, 0, '#d47548', 4));
    const w = 2.4;
    p.push(box(w, 0.2, 0.2, 0, 0, -w / 2, c), box(w, 0.2, 0.2, 0, 0, w / 2, c), box(0.2, 0.2, w, -w / 2, 0, 0, c), box(0.2, 0.2, w, w / 2, 0, 0, c));
    return p;
  },
  sultanate() {
    const c = '#b5603a';
    const p = [box(2.0, 0.45, 1.4, 0, 0, 0, c)];
    for (let i = 0; i < 11; i++) for (let j = 0; j < 7; j++) p.push(dome(0.075, -0.9 + i * 0.18, 0.45, -0.54 + j * 0.18, '#c46c45', 0.8));
    [[-1, -0.7], [1, -0.7], [-1, 0.7], [1, 0.7]].forEach(([x, z]) => {
      p.push(cyl(0.12, 0.13, 0.55, x, 0, z, c, 10));
      p.push(dome(0.12, x, 0.55, z, '#c46c45'));
    });
    p.push(box(1.0, 0.01, 0.7, -1.9, 0, 0, '#3a6a6a'));
    return p;
  },
  mughal() {
    const p = [];
    const red = '#a8402e';
    const w = 2.4, d = 1.8;
    p.push(box(w, 0.32, 0.1, 0, 0, -d / 2, red), box(w, 0.32, 0.1, 0, 0, d / 2, red), box(0.1, 0.32, d, -w / 2, 0, 0, red), box(0.1, 0.32, d, w / 2, 0, 0, red));
    p.push(box(0.7, 0.4, 0.7, 0, 0, 0, '#efe9dc'), cyl(0.22, 0.24, 0.15, 0, 0.4, 0, '#efe9dc', 8), dome(0.28, 0, 0.55, 0, '#c9a24a', 1.2));
    [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]].forEach(([x, z]) => p.push(cyl(0.06, 0.06, 0.55, x, 0, z, '#efe9dc', 8), dome(0.07, x, 0.55, z, '#efe9dc')));
    p.push(box(0.7, 0.3, 0.3, -0.85, 0, 0, '#efe9dc'), dome(0.1, -1.05, 0.3, 0, '#efe9dc'), dome(0.12, -0.85, 0.3, 0, '#efe9dc'), dome(0.1, -0.65, 0.3, 0, '#efe9dc'));
    p.push(box(0.5, 0.01, 0.05, 0, 0, 0.6, '#5aa0c0'));
    return p;
  },
  colonial() {
    const pink = '#d98aa6';
    const p = [box(2.4, 0.5, 0.7, 0, 0, 0, pink), box(0.6, 0.6, 0.85, 0, 0, 0.05, '#e7a0b8')];
    p.push(cyl(0.25, 0.27, 0.25, 0, 0.6, 0, pink, 8), dome(0.28, 0, 0.85, 0, '#e7a0b8', 1.3));
    for (let i = 0; i < 9; i++) p.push(box(0.05, 0.4, 0.04, -1.1 + i * 0.275, 0.04, 0.37, '#fff3f6'));
    p.push(box(2.6, 0.01, 0.6, 0, 0, 0.9, '#6a9a4a'));
    return p;
  },
  language() {
    const w = '#f4f2ec';
    const p = [box(2.0, 0.12, 0.8, 0, 0, 0, '#d8d4c8')];
    const frame = (x, h, wd) => {
      p.push(box(0.05, h, 0.05, x - wd / 2, 0.12, -0.2, w), box(0.05, h, 0.05, x + wd / 2, 0.12, -0.2, w), box(wd + 0.05, 0.05, 0.05, x, 0.12 + h, -0.2, w));
      for (let i = 1; i < 4; i++) p.push(box(0.012, h, 0.012, x - wd / 2 + (i * wd) / 4, 0.12, -0.2, '#222'));
    };
    frame(0, 1.4, 0.32);
    frame(-0.45, 1.05, 0.22);
    frame(0.45, 1.05, 0.22);
    frame(-0.8, 0.8, 0.18);
    frame(0.8, 0.8, 0.18);
    p.push(colorize(new THREE.CircleGeometry(0.42, 24).translate(0, 0.95, -0.35), '#d6261e'));
    return p;
  },
  liberation() {
    const p = [box(2.4, 0.04, 2.0, 0, 0, 0.3, '#9a4a30')];
    for (let i = 0; i < 7; i++) {
      const h = 1.6 - i * 0.16, wd = 0.5 + i * 0.22, z = -i * 0.12;
      const pos = [0, h, z, -wd / 2, 0, z - 0.25, 0, 0, z + 0.05, 0, h, z, 0, 0, z + 0.05, wd / 2, 0, z - 0.25];
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      p.push(colorize(g, '#d8cbb0'));
    }
    p.push(box(0.6, 0.01, 0.3, 0, 0.04, 0.8, '#4a8aa0'));
    return p;
  },
  modern() {
    const g = '#9e9a90';
    const p = [cyl(0.45, 0.45, 0.9, 0, 0, 0, g, 8)];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      p.push(box(0.45, 0.75, 0.45, Math.cos(a) * 0.65, 0, Math.sin(a) * 0.65, '#b5b0a5', -a));
    }
    p.push(colorize(new THREE.RingGeometry(0.95, 1.25, 24, 1, 0, Math.PI * 1.3).rotateX(-Math.PI / 2).translate(0, 0.02, 0), '#3f7f9a'));
    [[1.6, -0.8, 1.3], [1.9, 0.2, 1.8], [-1.7, 0.6, 1.5], [-1.5, -0.9, 2.1], [1.4, 1.0, 1.1]].forEach(([x, z, h]) => p.push(box(0.35, h, 0.35, x, 0, z, '#6d8796')));
    p.push(box(0.12, 0.35, 3.2, -2.2, 0, 0, '#d8d8d4'));
    return p;
  },
};

export function makeMiniature(id) {
  const geo = mergeGeometries(MODELS[id]());
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.05, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
