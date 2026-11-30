// The 3D relief map of Bangladesh used for the time-series timeline.
import * as THREE from 'three';
import gsap from 'gsap';
import geo from '../data/geo.json';
import { ERAS, EVENTS, CITIES } from '../data/eras.js';
import { fbm, smoothstep, clamp, lerp } from '../core/util.js';
import { uTime } from '../core/engine.js';
import { quality } from '../core/quality.js';
import { makeMiniature } from './miniatures.js';
import { t } from '../core/i18n.js';

const [LON0, LAT0, LON1, LAT1] = geo.bbox;
const K = 10;
const COS = Math.cos(THREE.MathUtils.degToRad((LAT0 + LAT1) / 2));
const W = (LON1 - LON0) * COS * K, H = (LAT1 - LAT0) * K;
const TEX = 2048;

export function project(lat, lon) {
  return [((lon - LON0) / (LON1 - LON0) - 0.5) * W, (0.5 - (lat - LAT0) / (LAT1 - LAT0)) * H];
}

function lonlatToPx(lon, lat, S = TEX) {
  return [((lon - LON0) / (LON1 - LON0)) * S, (1 - (lat - LAT0) / (LAT1 - LAT0)) * S];
}

// Major rivers (approximate courses, lon/lat).
const RIVERS = [
  { w: 7, pts: [[85.6, 25.35], [86.6, 25.3], [87.4, 25.25], [87.95, 24.95], [88.15, 24.75], [88.45, 24.45], [88.6, 24.36], [88.9, 24.15], [89.05, 24.05], [89.3, 23.95], [89.55, 23.85], [89.77, 23.8], [90.1, 23.6], [90.35, 23.45], [90.55, 23.3], [90.65, 23.2]] },
  { w: 3.5, pts: [[88.15, 24.75], [88.2, 24.3], [88.3, 23.8], [88.35, 23.2], [88.25, 22.6], [88.15, 22.0], [88.05, 21.6]] },
  { w: 7, pts: [[89.75, 26.3], [89.72, 25.95], [89.68, 25.55], [89.68, 25.15], [89.7, 24.75], [89.75, 24.45], [89.78, 24.2], [89.77, 23.95], [89.77, 23.8]] },
  { w: 4, pts: [[88.7, 26.5], [89.0, 26.2], [89.3, 25.85], [89.6, 25.55], [89.68, 25.45]] },
  { w: 4, pts: [[89.7, 25.25], [90.0, 25.05], [90.4, 24.75], [90.6, 24.45], [90.85, 24.2], [90.98, 24.05]] },
  { w: 4.5, pts: [[92.5, 24.95], [92.0, 24.9], [91.87, 24.9], [91.45, 25.05], [91.2, 24.75], [91.05, 24.4], [90.98, 24.05], [90.85, 23.7], [90.7, 23.45], [90.65, 23.2], [90.62, 22.9], [90.7, 22.55], [90.85, 22.25], [91.0, 21.95]] },
  { w: 3, pts: [[89.15, 23.9], [89.35, 23.55], [89.55, 23.2], [89.7, 22.8], [89.75, 22.45], [89.6, 22.0], [89.45, 21.75]] },
  { w: 2.5, pts: [[92.3, 22.75], [92.15, 22.55], [91.95, 22.4], [91.82, 22.25]] },
  { w: 2.2, pts: [[89.1, 25.85], [89.25, 25.4], [89.33, 25.0], [89.4, 24.6], [89.5, 24.3]] },
  { w: 2.5, pts: [[89.9, 24.3], [90.1, 24.0], [90.3, 23.75], [90.45, 23.6]] },
];

function relief(lon, lat) {
  let h = 0;
  const box = (lo0, lo1, la0, la1, edge) => smoothstep(lo0 - edge, lo0 + edge, lon) * smoothstep(lo1 + edge, lo1 - edge, lon) * smoothstep(la0 - edge, la0 + edge, lat) * smoothstep(la1 + edge, la1 - edge, lat);
  const ridge = (k) => 1 - Math.abs(fbm(lon * k * 0.7 - lat * k * 0.25, lat * k * 0.9 + lon * 0.2, 4));
  h += 3.4 * box(89.7, 92.9, 25.2, 26.1, 0.25) * (0.6 + 0.5 * ridge(2.5));
  h += 6.5 * smoothstep(26.55, 27.9, lat) * (0.5 + 0.7 * ridge(1.8));
  h += 2.0 * box(91.65, 92.75, 21.0, 23.9, 0.2) * ridge(5);
  h += 2.2 * box(91.2, 93.6, 22.3, 24.6, 0.25) * ridge(4.5);
  h += 2.8 * smoothstep(92.6, 93.4, lon) * smoothstep(19.6, 21.5, lat) * ridge(3.5);
  h += 1.4 * box(85.6, 87.3, 22.4, 24.7, 0.4) * (0.5 + 0.5 * ridge(3));
  h += 0.5 * box(90.0, 90.6, 24.0, 24.8, 0.15);
  return h;
}

function pathOf(ctx, ring) {
  ctx.beginPath();
  ring.forEach(([lon, lat], i) => {
    const [x, y] = lonlatToPx(lon, lat);
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  });
  ctx.closePath();
}

function drawRivers(ctx, scale, color, glow) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const r of RIVERS) {
    ctx.beginPath();
    r.pts.forEach(([lon, lat], i) => {
      const [x, y] = lonlatToPx(lon, lat);
      if (i === 0) ctx.moveTo(x, y);
      else {
        const [px, py] = lonlatToPx(...r.pts[i - 1]);
        ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
      }
    });
    const last = lonlatToPx(...r.pts[r.pts.length - 1]);
    ctx.lineTo(last[0], last[1]);
    if (glow) {
      ctx.shadowColor = glow;
      ctx.shadowBlur = 14;
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = r.w * scale;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
}

function buildTextures() {
  const c = document.createElement('canvas');
  c.width = c.height = TEX;
  const ctx = c.getContext('2d');
  const e = document.createElement('canvas');
  e.width = e.height = TEX;
  const ectx = e.getContext('2d');
  ectx.fillStyle = '#000';
  ectx.fillRect(0, 0, TEX, TEX);
  // neighbours
  for (const [code, rings] of Object.entries(geo.countries)) {
    if (code === 'BGD') continue;
    for (const ring of rings) {
      pathOf(ctx, ring);
      ctx.fillStyle = '#3a3f33';
      ctx.fill();
    }
  }
  // texture noise over neighbours
  ctx.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '80,90,60' : '30,30,26'},${Math.random() * 0.12})`;
    const s = 20 + Math.random() * 120;
    ctx.beginPath();
    ctx.arc(Math.random() * TEX, Math.random() * TEX, s, 0, 7);
    ctx.fill();
  }
  // fade the neighbours out into an irregular island so the map has no hard rectangle edge
  {
    const n = 256;
    const mc = document.createElement('canvas');
    mc.width = mc.height = n;
    const mx = mc.getContext('2d');
    const img = mx.createImageData(n, n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const u = i / n - 0.5, v = j / n - 0.5;
        const d = Math.hypot(u * 1.0, v * 1.05) + fbm(i * 0.05, j * 0.05, 4) * 0.06;
        const a = smoothstep(0.5, 0.42, d);
        img.data[(j * n + i) * 4 + 3] = a * 255;
      }
    mx.putImageData(img, 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mc, 0, 0, TEX, TEX);
  }
  ctx.globalCompositeOperation = 'source-over';
  // Bangladesh
  ctx.save();
  ctx.beginPath();
  for (const ring of geo.countries.BGD) {
    ring.forEach(([lon, lat], i) => {
      const [x, y] = lonlatToPx(lon, lat);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.closePath();
  }
  const grad = ctx.createLinearGradient(0, 0, 0, TEX);
  grad.addColorStop(0, '#7f9a4a');
  grad.addColorStop(0.5, '#5f8a3e');
  grad.addColorStop(1, '#3f7a48');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.clip();
  const blob = (lon, lat, r, col, a) => {
    const [x, y] = lonlatToPx(lon, lat);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col.replace('A', a));
    g.addColorStop(1, col.replace('A', 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  blob(89.4, 21.95, 260, 'rgba(30,70,40,A)', 0.85);
  blob(92.2, 22.6, 300, 'rgba(50,90,45,A)', 0.6);
  blob(91.9, 24.7, 180, 'rgba(70,110,60,A)', 0.4);
  blob(89.0, 25.6, 300, 'rgba(160,160,90,A)', 0.35);
  blob(90.2, 24.4, 160, 'rgba(120,100,60,A)', 0.3);
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * TEX, y = Math.random() * TEX, s = 3 + Math.random() * 22;
    ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '140,170,80' : '40,80,40'},${Math.random() * 0.14})`;
    ctx.beginPath();
    ctx.ellipse(x, y, s, s * (0.4 + Math.random() * 0.6), Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // rivers
  drawRivers(ctx, 1.0, '#3f8fae', 'rgba(120,220,255,0.45)');
  drawRivers(ctx, 0.4, '#a7e6f5', null);
  drawRivers(ectx, 0.55, '#1d6f8c', null);
  // borders
  for (const ring of geo.countries.BGD) {
    pathOf(ctx, ring);
    ctx.strokeStyle = '#f1c46b';
    ctx.lineWidth = 2.6;
    ctx.shadowColor = 'rgba(241,196,107,0.7)';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;
    pathOf(ectx, ring);
    ectx.strokeStyle = '#8a6424';
    ectx.lineWidth = 2.4;
    ectx.stroke();
  }
  // city dots
  for (const city of CITIES) {
    const [x, y] = lonlatToPx(city.coords[1], city.coords[0]);
    ctx.fillStyle = '#fff4d6';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, 7);
    ctx.fill();
    ectx.fillStyle = '#ffdca0';
    ectx.beginPath();
    ectx.arc(x, y, 6, 0, 7);
    ectx.fill();
  }
  // mask for relief
  const m = document.createElement('canvas');
  m.width = m.height = 256;
  const mctx = m.getContext('2d');
  mctx.drawImage(c, 0, 0, 256, 256);
  const small = document.createElement('canvas');
  small.width = small.height = 96;
  const sctx = small.getContext('2d');
  sctx.drawImage(m, 0, 0, 96, 96);
  const mdata = sctx.getImageData(0, 0, 96, 96).data;
  const sharp = mctx.getImageData(0, 0, 256, 256).data;
  const mask = (u, v) => {
    const x = clamp(u * 95, 0, 95), y = clamp(v * 95, 0, 95);
    const x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(95, x0 + 1), y1 = Math.min(95, y0 + 1);
    const a = (i, j) => mdata[(j * 96 + i) * 4 + 3] / 255;
    const tx = x - x0, ty = y - y0;
    return lerp(lerp(a(x0, y0), a(x1, y0), tx), lerp(a(x0, y1), a(x1, y1), tx), ty);
  };
  const solid = (u, v) => sharp[(Math.floor(clamp(v, 0, 0.999) * 256) * 256 + Math.floor(clamp(u, 0, 0.999) * 256)) * 4 + 3] / 255;
  const fit = (src) => {
    const S = quality.get().mapTex;
    if (S >= TEX) return src;
    const d = document.createElement('canvas');
    d.width = d.height = S;
    const dctx = d.getContext('2d');
    dctx.imageSmoothingQuality = 'high';
    dctx.drawImage(src, 0, 0, S, S);
    return d;
  };
  const colorTex = new THREE.CanvasTexture(fit(c));
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.anisotropy = 8;
  const emisTex = new THREE.CanvasTexture(fit(e));
  emisTex.colorSpace = THREE.SRGBColorSpace;
  return { colorTex, emisTex, mask, solid };
}

function beamMaterial(color) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uI: { value: 0.35 }, uTime },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 uColor; uniform float uI; uniform float uTime; varying vec2 vUv;
      void main(){ float a = pow(1.0 - vUv.y, 2.2) * uI; a *= 0.75 + 0.25 * sin(vUv.y * 40.0 - uTime * 6.0); gl_FragColor = vec4(uColor * 1.6, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

function glowDiscMaterial(color) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uI: { value: 0 }, uTime },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 uColor; uniform float uI; uniform float uTime; varying vec2 vUv;
      void main(){ float d = length(vUv - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d) * 0.14;
        a += smoothstep(0.03, 0.0, abs(fract(d * 3.0 - uTime * 0.35) - 0.5) - 0.47) * (1.0 - d) * 0.45;
        gl_FragColor = vec4(uColor, a * uI); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

export class MapScene {
  constructor(app) {
    this.app = app;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.5, 1500);
    this.bloom = { strength: 0.6, radius: 0.5, threshold: 0.72 };
    this.exposure = 1.05;
    this.markers = [];
    this.ripples = [];
    this.progress = 0;
    this.orbit = 0;
    this.camState = { pos: new THREE.Vector3(0, 160, 120), look: new THREE.Vector3(0, 0, 0) };
    this.override = null;
    this.hover = -1;
  }

  heightAt(x, z) {
    const u = x / W + 0.5, v = 0.5 - z / H;
    const lon = LON0 + u * (LON1 - LON0), lat = LAT0 + (1 - (0.5 + z / H)) * (LAT1 - LAT0);
    void v;
    const m = this.tex.mask(u, 0.5 + z / H);
    if (m <= 0.001) return 0;
    return m * (0.35 + relief(lon, lat) * 1.0 + fbm(lon * 3, lat * 3, 3) * 0.08);
  }

  async build(progress = () => {}) {
    const q = quality.get();
    this.tex = buildTextures();
    progress(0.3);
    const s = this.scene;
    s.background = new THREE.Color('#0c1218');
    s.fog = new THREE.Fog('#0c1218', 140, 420);
    // sky dome gradient
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(900, 32, 16),
      new THREE.ShaderMaterial({
        uniforms: {},
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'varying vec3 vP; void main(){ float h = vP.y; vec3 top = vec3(0.012,0.02,0.04); vec3 hor = vec3(0.09,0.07,0.07); vec3 col = mix(hor, top, smoothstep(-0.05, 0.6, h)); col += vec3(0.25,0.12,0.05) * pow(max(0.0, 1.0 - abs(h) * 3.0), 3.0) * max(0.0, -vP.x * 0.6 + 0.4); gl_FragColor = vec4(col, 1.0); }',
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      })
    );
    s.add(sky);
    // lights
    s.add(new THREE.HemisphereLight('#9fb8d8', '#2a2418', 0.9));
    const sun = new THREE.DirectionalLight('#ffd2a0', 3.2);
    sun.position.set(-60, 45, 30);
    sun.castShadow = q.shadows;
    sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
    Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 250 });
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.05;
    s.add(sun);
    const rim = new THREE.DirectionalLight('#6fa8ff', 0.6);
    rim.position.set(50, 30, -60);
    s.add(rim);
    // land relief
    const seg = q.mapSeg;
    const g = new THREE.PlaneGeometry(W, H, seg, seg);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const u = x / W + 0.5, v = 0.5 + z / H;
      const lon = LON0 + u * (LON1 - LON0), lat = LAT0 + (1 - v) * (LAT1 - LAT0);
      const m = this.tex.mask(u, v);
      const solid = this.tex.solid(u, v);
      const hgt = m > 0.001 ? m * (0.35 + relief(lon, lat) + fbm(lon * 3, lat * 3, 3) * 0.08) + solid * 0.06 : -0.2;
      pos.setY(i, hgt);
    }
    g.computeVertexNormals();
    progress(0.65);
    this.landMat = new THREE.MeshStandardMaterial({
      map: this.tex.colorTex,
      emissiveMap: this.tex.emisTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 1.25,
      roughness: 0.88,
      metalness: 0.0,
      alphaTest: 0.5,
    });
    const land = new THREE.Mesh(g, this.landMat);
    land.castShadow = true;
    land.receiveShadow = true;
    s.add(land);
    this.land = land;
    // sea
    const seaMat = new THREE.ShaderMaterial({
      uniforms: { uTime, fogColor: { value: new THREE.Color('#0c1218') }, fogNear: { value: 140 }, fogFar: { value: 420 } },
      vertexShader: 'varying vec3 vW; varying float vFog; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vFog = -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform float uTime; uniform vec3 fogColor; uniform float fogNear; uniform float fogFar; varying vec3 vW; varying float vFog;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),u.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x), u.y); }
        void main(){
          vec2 p = vW.xz;
          float w = n(p * 0.35 + uTime * 0.05) * 0.6 + n(p * 1.1 - uTime * 0.08) * 0.4;
          vec3 deep = vec3(0.02, 0.07, 0.11); vec3 shal = vec3(0.04, 0.16, 0.2);
          float k = smoothstep(60.0, 0.0, length(p - vec2(0.0, 20.0)));
          vec3 col = mix(deep, shal, k * 0.8) + vec3(0.06, 0.12, 0.14) * pow(w, 6.0) * 2.0;
          float lines = smoothstep(0.96, 1.0, sin(length(p - vec2(0.0, 8.0)) * 1.4 - uTime * 0.6)) * 0.05 * k;
          col += lines;
          float f = smoothstep(fogNear, fogFar, vFog);
          gl_FragColor = vec4(mix(col, fogColor, f), 1.0);
        }`,
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2), seaMat);
    sea.position.y = -0.08;
    sea.receiveShadow = false;
    s.add(sea);
    // dust
    {
      const n = 700;
      const pp = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        pp[i * 3] = (Math.random() - 0.5) * W * 1.2;
        pp[i * 3 + 1] = Math.random() * 18 + 1;
        pp[i * 3 + 2] = (Math.random() - 0.5) * H * 1.2;
      }
      const pg = new THREE.BufferGeometry();
      pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
      const pm = new THREE.PointsMaterial({ color: '#ffd9a0', size: 0.22, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
      this.dust = new THREE.Points(pg, pm);
      s.add(this.dust);
    }
    // era markers
    ERAS.forEach((era, i) => {
      const [x, z] = project(era.coords[0], era.coords[1]);
      const y = this.heightAt(x, z);
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 16, 12, 1, true).translate(0, 8, 0), beamMaterial(era.color));
      grp.add(beam);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(era.color).multiplyScalar(2.2) }));
      orb.position.y = 0.4;
      grp.add(orb);
      const ringMat = new THREE.MeshBasicMaterial({ color: era.color, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.52, 48).rotateX(-Math.PI / 2), ringMat);
      ring.position.y = 0.08;
      grp.add(ring);
      const disc = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glowDiscMaterial(era.color));
      disc.position.y = 0.12;
      const reach = [7, 9, 18, 14, 12, 10, 7, 12, 14][i];
      disc.scale.setScalar(reach);
      grp.add(disc);
      const mini = makeMiniature(era.id);
      mini.scale.setScalar(0.0001);
      mini.position.y = 0.02;
      grp.add(mini);
      s.add(grp);
      this.markers.push({ era, grp, beam, orb, ring, disc, mini, pos: new THREE.Vector3(x, y, z), active: 0, idx: i });
    });
    this.raycaster = new THREE.Raycaster();
    progress(1);
  }

  /** Camera framing for era index i (float). */
  frame(p) {
    const n = ERAS.length;
    const i0 = clamp(Math.floor(p), 0, n - 1), i1 = clamp(i0 + 1, 0, n - 1);
    const f = p - i0;
    const e = f * f * (3 - 2 * f);
    const a = this.markers[i0].pos, b = this.markers[i1].pos;
    const look = a.clone().lerp(b, e);
    const dist = 30 + Math.sin(f * Math.PI) * Math.min(38, a.distanceTo(b) * 0.9 + 12);
    const ang0 = -0.5 + i0 * 0.32, ang1 = -0.5 + i1 * 0.32;
    const ang = lerp(ang0, ang1, e) + this.orbit;
    const pos = new THREE.Vector3(look.x + Math.sin(ang) * dist * 0.62, look.y + dist * 0.82, look.z + Math.cos(ang) * dist * 0.62);
    return { pos, look };
  }

  setProgress(p) {
    this.progress = p;
  }

  overview() {
    return { pos: new THREE.Vector3(0, 105, 62), look: new THREE.Vector3(2, 0, 2) };
  }

  /** Dive camera into an era's site (used when entering a world). */
  dive(i, duration = 1.6) {
    const m = this.markers[i];
    const from = { pos: this.camera.position.clone(), look: this.camState.look.clone() };
    const to = { pos: m.pos.clone().add(new THREE.Vector3(0.6, 2.2, 2.6)), look: m.pos.clone().add(new THREE.Vector3(0, 0.6, 0)) };
    const st = { t: 0 };
    const ov = (this.override = { pos: from.pos.clone(), look: from.look.clone() });
    this.camTween?.kill();
    this.blend = null;
    return (this.camTween = gsap.to(st, {
      t: 1,
      duration,
      ease: 'power3.in',
      onUpdate: () => {
        ov.pos.copy(from.pos).lerp(to.pos, st.t);
        ov.look.copy(from.look).lerp(to.look, st.t);
      },
    }));
  }

  intro(duration = 3.2) {
    const ov = this.overview();
    const st = { t: 0 };
    const start = { pos: new THREE.Vector3(-20, 240, 220), look: new THREE.Vector3(0, 0, 0) };
    const o = (this.override = { pos: start.pos.clone(), look: start.look.clone() });
    this.camTween?.kill();
    return (this.camTween = gsap.to(st, {
      t: 1,
      duration,
      ease: 'power2.inOut',
      onUpdate: () => {
        o.pos.copy(start.pos).lerp(ov.pos, st.t);
        o.look.copy(start.look).lerp(ov.look, st.t);
      },
    }));
  }

  release(duration = 2.2) {
    // smoothly hand camera control back to the timeline framing
    if (!this.override || this.camTween?.isActive()) return;
    const ov = this.override;
    const st = { t: 0 };
    const from = { pos: ov.pos.clone(), look: ov.look.clone() };
    this.blend = { t: 0, from };
    gsap.to(this.blend, { t: 1, duration, ease: 'power2.inOut', onComplete: () => (this.blend = null) });
    this.override = null;
    void st;
  }

  ripple(lat, lon, color = '#ffd27a') {
    const [x, z] = project(lat, lon);
    const y = this.heightAt(x, z) + 0.15;
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.45, 48).rotateX(-Math.PI / 2), mat);
    m.position.set(x, y, z);
    this.scene.add(m);
    gsap.to(m.scale, { x: 9, y: 9, z: 9, duration: 2.6, ease: 'power2.out' });
    gsap.to(mat, { opacity: 0, duration: 2.6, ease: 'power1.in', onComplete: () => { this.scene.remove(m); m.geometry.dispose(); mat.dispose(); } });
  }

  pick(clientX, clientY) {
    const ndc = new THREE.Vector2((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
    let best = -1, bd = 40;
    const v = new THREE.Vector3();
    this.markers.forEach((m, i) => {
      v.copy(m.pos).project(this.camera);
      const dx = (v.x - ndc.x) * window.innerWidth * 0.5, dy = (v.y - ndc.y) * window.innerHeight * 0.5;
      const d = Math.hypot(dx, dy);
      if (d < bd) (bd = d), (best = i);
    });
    return best;
  }

  screenOf(vec) {
    const v = vec.clone().project(this.camera);
    return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight, visible: v.z < 1 };
  }

  update(dt, time) {
    this.orbit += dt * 0.015;
    const fr = this.frame(this.progress);
    let pos = fr.pos, look = fr.look;
    if (this.override) {
      pos = this.override.pos;
      look = this.override.look;
    } else if (this.blend) {
      pos = this.blend.from.pos.clone().lerp(fr.pos, this.blend.t);
      look = this.blend.from.look.clone().lerp(fr.look, this.blend.t);
    }
    this.camState.pos.lerp(pos, Math.min(1, dt * 4));
    this.camState.look.lerp(look, Math.min(1, dt * 4));
    if (this.override) {
      this.camState.pos.copy(pos);
      this.camState.look.copy(look);
    }
    this.camera.position.copy(this.camState.pos);
    this.camera.lookAt(this.camState.look);
    const active = Math.round(this.progress);
    const near = 1 - Math.min(1, Math.abs(this.progress - active) * 2.2);
    this.markers.forEach((m, i) => {
      const target = i === active ? near : 0;
      m.active += (target - m.active) * Math.min(1, dt * 3);
      const k = m.active;
      m.beam.material.uniforms.uI.value = 0.28 + k * 0.9 + (i === this.hover ? 0.4 : 0);
      m.beam.scale.set(1 + k * 1.2, 0.55 + k * 0.6, 1 + k * 1.2);
      m.disc.material.uniforms.uI.value = k;
      const s = 0.0001 + k * 1.45;
      m.mini.scale.setScalar(s);
      m.mini.rotation.y = time * 0.15;
      m.orb.scale.setScalar(1 + Math.sin(time * 3 + i) * 0.15 + k * 0.6);
      const rp = (time * 0.6 + i * 0.13) % 1;
      m.ring.scale.setScalar(1 + rp * (2 + k * 3));
      m.ring.material.opacity = (1 - rp) * (0.4 + k * 0.6);
    });
    // time tint: ancient warm sepia -> present natural
    const tt = this.progress / (ERAS.length - 1);
    this.landMat.color.setRGB(lerp(1.0, 1, tt), lerp(0.86, 1, tt), lerp(0.7, 1, tt));
    if (this.dust) this.dust.rotation.y = time * 0.005;
  }

  labelPositions() {
    const out = [];
    this.markers.forEach((m, i) => {
      const p = this.screenOf(m.pos.clone().add(new THREE.Vector3(0, 1.2 + m.active * 2.4, 0)));
      out.push({ i, ...p, label: t(m.era.name) });
    });
    return out;
  }

  cityPositions() {
    return CITIES.map((c) => {
      const [x, z] = project(c.coords[0], c.coords[1]);
      const p = this.screenOf(new THREE.Vector3(x, this.heightAt(x, z) + 0.3, z));
      return { ...p, label: t(c) };
    });
  }

  eventCoords(ev) {
    return ev.coords;
  }
}

export { EVENTS };
