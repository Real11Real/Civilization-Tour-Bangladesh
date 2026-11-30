// Procedural canvas textures + world-space triplanar materials.
// Every surface is textured in world space, so merged geometry never needs UVs
// and brick courses line up across separate meshes.
import * as THREE from 'three';
import { rng } from '../core/util.js';
import { uTime } from '../core/engine.js';
import { quality } from '../core/quality.js';

const texCache = new Map();
const matCache = new Map();
/** Materials shared between worlds (never disposed). */
export const sharedMaterials = new WeakSet();

function makeCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function shade(hex, amt) {
  const c = new THREE.Color(hex);
  const hsl = {};
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + amt)));
  return '#' + c.getHexString();
}

function speckle(ctx, w, h, r, count, alpha, light = true) {
  for (let i = 0; i < count; i++) {
    const v = light && r() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * r()})`;
    const s = 1 + r() * 2.5;
    ctx.fillRect(r() * w, r() * h, s, s);
  }
}

function toTex(canvas, { repeat = true, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// ------------------------------------------------------------------ textures
const GEN = {
  brick({ base = '#9c5a3e', mortar = '#c2b29a', rows = 14, cols = 4, vary = 0.07, seed = 3, size = 512 }) {
    const [c, ctx] = makeCanvas(size);
    const r = rng(seed);
    ctx.fillStyle = mortar;
    ctx.fillRect(0, 0, size, size);
    speckle(ctx, size, size, r, 3000, 0.25);
    const rh = size / rows, cw = size / cols, m = Math.max(2, size / 170);
    const colors = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) colors.push(shade(base, (r() - 0.5) * vary * 2 + (r() < 0.08 ? -0.07 : 0)));
    for (let y = 0; y < rows; y++) {
      const off = (y % 2) * cw * 0.5;
      for (let x = -1; x <= cols; x++) {
        const ci = y * cols + ((x % cols) + cols) % cols;
        ctx.fillStyle = colors[ci];
        ctx.fillRect(x * cw + off + m / 2, y * rh + m / 2, cw - m, rh - m);
        // soft top highlight + bottom shadow for relief
        ctx.fillStyle = 'rgba(255,240,220,0.10)';
        ctx.fillRect(x * cw + off + m / 2, y * rh + m / 2, cw - m, 2);
        ctx.fillStyle = 'rgba(0,0,0,0.13)';
        ctx.fillRect(x * cw + off + m / 2, y * rh + rh - m / 2 - 2, cw - m, 2);
      }
    }
    speckle(ctx, size, size, r, 6000, 0.18);
    return c;
  },
  terracotta({ base = '#b7613a', seed = 9 }) {
    const S = 512;
    const [c, ctx] = makeCanvas(S);
    const r = rng(seed);
    ctx.fillStyle = shade(base, -0.12);
    ctx.fillRect(0, 0, S, S);
    const n = 3, cell = S / n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const px = x * cell, py = y * cell;
        ctx.fillStyle = shade(base, (r() - 0.5) * 0.08);
        ctx.fillRect(px + 6, py + 6, cell - 12, cell - 12);
        ctx.strokeStyle = shade(base, -0.2);
        ctx.lineWidth = 4;
        ctx.strokeRect(px + 14, py + 14, cell - 28, cell - 28);
        // motif
        ctx.save();
        ctx.translate(px + cell / 2, py + cell / 2);
        ctx.fillStyle = shade(base, -0.17);
        ctx.strokeStyle = shade(base, 0.1);
        ctx.lineWidth = 3;
        const kind = (x + y * n + seed) % 4;
        if (kind === 0) {
          for (let k = 0; k < 8; k++) {
            ctx.rotate(Math.PI / 4);
            ctx.beginPath();
            ctx.ellipse(0, -cell * 0.18, cell * 0.07, cell * 0.17, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.beginPath(); ctx.arc(0, 0, cell * 0.08, 0, 7); ctx.fillStyle = shade(base, 0.08); ctx.fill();
        } else if (kind === 1) {
          // dancing figure
          ctx.beginPath(); ctx.arc(0, -cell * 0.24, cell * 0.07, 0, 7); ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-cell * 0.06, -cell * 0.15); ctx.lineTo(cell * 0.06, -cell * 0.15);
          ctx.lineTo(cell * 0.1, cell * 0.12); ctx.lineTo(-cell * 0.1, cell * 0.12); ctx.closePath(); ctx.fill();
          ctx.lineWidth = 9; ctx.strokeStyle = shade(base, -0.17);
          ctx.beginPath(); ctx.moveTo(-cell * 0.05, -cell * 0.1); ctx.lineTo(-cell * 0.2, -cell * 0.22); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cell * 0.05, -cell * 0.1); ctx.lineTo(cell * 0.2, 0); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-cell * 0.06, cell * 0.1); ctx.lineTo(-cell * 0.15, cell * 0.3); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cell * 0.06, cell * 0.1); ctx.lineTo(cell * 0.12, cell * 0.3); ctx.stroke();
        } else if (kind === 2) {
          // elephant-ish animal
          ctx.beginPath(); ctx.ellipse(0, 0, cell * 0.24, cell * 0.13, 0, 0, 7); ctx.fill();
          ctx.beginPath(); ctx.arc(cell * 0.22, -cell * 0.06, cell * 0.08, 0, 7); ctx.fill();
          ctx.lineWidth = 8; ctx.strokeStyle = shade(base, -0.17);
          ctx.beginPath(); ctx.moveTo(cell * 0.28, 0); ctx.quadraticCurveTo(cell * 0.32, cell * 0.15, cell * 0.25, cell * 0.2); ctx.stroke();
          for (const lx of [-0.16, -0.06, 0.06, 0.15]) { ctx.beginPath(); ctx.moveTo(cell * lx, cell * 0.08); ctx.lineTo(cell * lx, cell * 0.26); ctx.stroke(); }
        } else {
          // lotus / geometric
          ctx.beginPath();
          for (let k = 0; k < 4; k++) {
            ctx.rotate(Math.PI / 2);
            ctx.moveTo(0, 0); ctx.quadraticCurveTo(cell * 0.2, -cell * 0.1, 0, -cell * 0.3); ctx.quadraticCurveTo(-cell * 0.2, -cell * 0.1, 0, 0);
          }
          ctx.fill();
          ctx.beginPath(); ctx.arc(0, 0, cell * 0.3, 0, 7); ctx.stroke();
        }
        ctx.restore();
      }
    speckle(ctx, S, S, r, 5000, 0.2);
    return c;
  },
  plaster({ base = '#ece4d4', seed = 5, stains = 0.5 }) {
    const S = 512;
    const [c, ctx] = makeCanvas(S);
    const r = rng(seed);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 60; i++) {
      const g = ctx.createRadialGradient(r() * S, r() * S, 0, r() * S, r() * S, 30 + r() * 120);
      const a = 0.05 * stains * r();
      g.addColorStop(0, `rgba(80,70,50,${a})`);
      g.addColorStop(1, 'rgba(80,70,50,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, S, S);
    }
    // vertical rain streaks
    for (let i = 0; i < 40 * stains; i++) {
      ctx.fillStyle = `rgba(60,55,45,${0.04 * r()})`;
      ctx.fillRect(r() * S, r() * S, 2 + r() * 5, 40 + r() * 200);
    }
    speckle(ctx, S, S, r, 9000, 0.1);
    return c;
  },
  mud({ base = '#8d6a48', seed = 7 }) {
    const S = 512;
    const [c, ctx] = makeCanvas(S);
    const r = rng(seed);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 900; i++) {
      ctx.strokeStyle = `rgba(${r() > 0.5 ? '255,230,190' : '40,25,10'},${0.06 * r()})`;
      ctx.lineWidth = 2 + r() * 8;
      const x = r() * S, y = r() * S;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 20, x + (r() - 0.5) * 120, y + (r() - 0.5) * 30);
      ctx.stroke();
    }
    speckle(ctx, S, S, r, 8000, 0.2);
    return c;
  },
  thatch({ base = '#b8944f', seed = 11 }) {
    const S = 512;
    const [c, ctx] = makeCanvas(S);
    const r = rng(seed);
    ctx.fillStyle = shade(base, -0.12);
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 5000; i++) {
      const x = r() * S, y = r() * S;
      ctx.strokeStyle = shade(base, (r() - 0.45) * 0.3);
      ctx.globalAlpha = 0.6 + r() * 0.4;
      ctx.lineWidth = 1 + r() * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (r() - 0.5) * 8, y + 30 + r() * 50);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (let y = 0; y < S; y += 64) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(0, y, S, 5);
    }
    return c;
  },
  wood({ base = '#7a5233', seed = 13 }) {
    const S = 512;
    const [c, ctx] = makeCanvas(S);
    const r = rng(seed);
    const plank = S / 8;
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = shade(base, (r() - 0.5) * 0.1);
      ctx.fillRect(0, i * plank, S, plank);
      for (let k = 0; k < 40; k++) {
        ctx.strokeStyle = `rgba(30,15,5,${0.1 * r()})`;
        ctx.lineWidth = 1 + r() * 2;
        const y = i * plank + r() * plank;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(S * 0.3, y + (r() - 0.5) * 6, S * 0.6, y + (r() - 0.5) * 6, S, y);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(0, i * plank, S, 3);
    }
    return c;
  },
  weave({ base = '#c9a76a', seed = 17 }) {
    const S = 512;
    const [c, ctx] = makeCanvas(S);
    const r = rng(seed);
    ctx.fillStyle = shade(base, -0.2);
    ctx.fillRect(0, 0, S, S);
    const n = 16, w = S / n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const hor = (x + y) % 2 === 0;
        ctx.fillStyle = shade(base, (r() - 0.5) * 0.12);
        if (hor) ctx.fillRect(x * w + 1, y * w + 4, w - 2, w - 8);
        else ctx.fillRect(x * w + 4, y * w + 1, w - 8, w - 2);
        ctx.fillStyle = 'rgba(255,255,230,0.12)';
        if (hor) ctx.fillRect(x * w + 1, y * w + 4, w - 2, 3);
        else ctx.fillRect(x * w + 4, y * w + 1, 3, w - 2);
      }
    return c;
  },
  stone({ base = '#b9a58a', seed = 19, rows = 4 }) {
    const S = 512;
    const [c, ctx] = makeCanvas(S);
    const r = rng(seed);
    ctx.fillStyle = shade(base, -0.18);
    ctx.fillRect(0, 0, S, S);
    const rh = S / rows;
    for (let y = 0; y < rows; y++) {
      let x = -((y * 97) % 120);
      while (x < S) {
        const w = 110 + r() * 120;
        ctx.fillStyle = shade(base, (r() - 0.5) * 0.12);
        ctx.fillRect(x + 3, y * rh + 3, w - 6, rh - 6);
        x += w;
      }
    }
    speckle(ctx, S, S, r, 12000, 0.15);
    return c;
  },
  marble({ base = '#efeee8', seed = 23 }) {
    const S = 512;
    const [c, ctx] = makeCanvas(S);
    const r = rng(seed);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 26; i++) {
      ctx.strokeStyle = `rgba(110,110,120,${0.06 + r() * 0.12})`;
      ctx.lineWidth = 0.5 + r() * 2;
      let x = r() * S, y = r() * S;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 12; k++) {
        x += (r() - 0.3) * 60;
        y += (r() - 0.5) * 50;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, S, S);
    return c;
  },
  concrete({ base = '#a7a39a', seed = 29, band = true }) {
    const S = 512;
    const [c, ctx] = makeCanvas(S);
    const r = rng(seed);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 80; i++) {
      const g = ctx.createRadialGradient(r() * S, r() * S, 0, r() * S, r() * S, 20 + r() * 90);
      g.addColorStop(0, `rgba(60,58,52,${0.06 * r()})`);
      g.addColorStop(1, 'rgba(60,58,52,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, S, S);
    }
    // formwork board lines
    for (let x = 0; x < S; x += 64) {
      ctx.fillStyle = 'rgba(0,0,0,0.05)';
      ctx.fillRect(x, 0, 2, S);
    }
    if (band) {
      // white marble inlay band (Kahn)
      ctx.fillStyle = '#efece4';
      ctx.fillRect(0, 0, S, 18);
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(0, 18, S, 3);
    }
    speckle(ctx, S, S, r, 14000, 0.14);
    return c;
  },
  tile({ base = '#a5492c', seed = 31 }) {
    const S = 512;
    const [c, ctx] = makeCanvas(S);
    const r = rng(seed);
    const rows = 8, cols = 6, rh = S / rows, cw = S / cols;
    ctx.fillStyle = shade(base, -0.25);
    ctx.fillRect(0, 0, S, S);
    for (let y = 0; y < rows; y++)
      for (let x = -1; x <= cols; x++) {
        const off = (y % 2) * cw * 0.5;
        const g = ctx.createLinearGradient(0, y * rh, 0, y * rh + rh);
        const col = shade(base, (r() - 0.5) * 0.12);
        g.addColorStop(0, shade(col, -0.1));
        g.addColorStop(0.7, col);
        g.addColorStop(1, shade(col, -0.2));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(x * cw + off + 2, y * rh + 2, cw - 4, rh - 2, 10);
        ctx.fill();
      }
    return c;
  },
  tin({ base = '#8f969a', seed = 37 }) {
    const S = 512;
    const [c, ctx] = makeCanvas(S);
    const r = rng(seed);
    for (let x = 0; x < S; x += 16) {
      const g = ctx.createLinearGradient(x, 0, x + 16, 0);
      g.addColorStop(0, shade(base, -0.12));
      g.addColorStop(0.5, shade(base, 0.12));
      g.addColorStop(1, shade(base, -0.12));
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 16, S);
    }
    for (let i = 0; i < 40; i++) {
      const gr = ctx.createRadialGradient(r() * S, r() * S, 0, r() * S, r() * S, 10 + r() * 70);
      gr.addColorStop(0, `rgba(140,70,30,${0.25 * r()})`);
      gr.addColorStop(1, 'rgba(140,70,30,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, S, S);
    }
    return c;
  },
  asphalt({ base = '#626264', seed = 41 }) {
    const S = 512;
    const [c, ctx] = makeCanvas(S);
    const r = rng(seed);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, S, S);
    speckle(ctx, S, S, r, 30000, 0.25);
    for (let i = 0; i < 30; i++) {
      const g = ctx.createRadialGradient(r() * S, r() * S, 0, r() * S, r() * S, 20 + r() * 80);
      g.addColorStop(0, `rgba(0,0,0,${0.12 * r()})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, S, S);
    }
    return c;
  },
  windows({ base = '#6d8796', frame = '#d7d9d6', seed = 43, lit = 0 }) {
    const S = 512;
    const [c, ctx] = makeCanvas(S);
    const r = rng(seed);
    ctx.fillStyle = frame;
    ctx.fillRect(0, 0, S, S);
    const n = 2;
    const cell = S / n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const g = ctx.createLinearGradient(0, y * cell, 0, y * cell + cell);
        const col = r() < lit ? '#f3d9a0' : shade(base, (r() - 0.5) * 0.15);
        g.addColorStop(0, shade(col, 0.15));
        g.addColorStop(1, shade(col, -0.1));
        ctx.fillStyle = g;
        ctx.fillRect(x * cell + 26, y * cell + 30, cell - 52, cell - 60);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(x * cell + 26, y * cell + cell - 34, cell - 52, 6);
      }
    speckle(ctx, S, S, r, 3000, 0.1);
    return c;
  },
  leaf({ seed = 53 }) {
    const S = 256;
    const [c, ctx] = makeCanvas(S);
    const r = rng(seed);
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 520; i++) {
      const v = Math.floor(150 + r() * 105);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      const x = r() * S, y = r() * S;
      ctx.ellipse(x, y, 3 + r() * 6, 1.5 + r() * 3, r() * 3.14, 0, 7);
      ctx.fill();
      // wrap for tiling
      ctx.beginPath(); ctx.ellipse(x - S, y, 4, 2, 0, 0, 7); ctx.ellipse(x, y - S, 4, 2, 0, 0, 7); ctx.fill();
    }
    return c;
  },
  noise({ seed = 47, size = 256, scale = 1 }) {
    const [c, ctx] = makeCanvas(size);
    const img = ctx.createImageData(size, size);
    const r = rng(seed);
    // tileable value noise with octaves
    const grid = (n) => {
      const g = new Float32Array(n * n);
      for (let i = 0; i < g.length; i++) g[i] = r();
      return (x, y) => {
        const fx = (x / size) * n, fy = (y / size) * n;
        const x0 = Math.floor(fx), y0 = Math.floor(fy);
        const tx = fx - x0, ty = fy - y0;
        const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const a = g[(y0 % n) * n + (x0 % n)], b = g[(y0 % n) * n + ((x0 + 1) % n)];
        const cc = g[((y0 + 1) % n) * n + (x0 % n)], d = g[((y0 + 1) % n) * n + ((x0 + 1) % n)];
        return (a + (b - a) * sx) * (1 - sy) + (cc + (d - cc) * sx) * sy;
      };
    };
    const octs = [grid(4 * scale), grid(8 * scale), grid(16 * scale), grid(32 * scale), grid(64 * scale)];
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        let v = 0, a = 0.5;
        for (const o of octs) {
          v += o(x, y) * a;
          a *= 0.5;
        }
        const k = Math.floor(Math.min(1, Math.max(0, v)) * 255);
        const i = (y * size + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = k;
        img.data[i + 3] = 255;
      }
    ctx.putImageData(img, 0, 0);
    return c;
  },
};

function fitCanvas(src, max) {
  if (src.width <= max) return src;
  const [c, ctx] = makeCanvas(max);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, max, max);
  return c;
}

export function getTexture(kind, opts = {}) {
  const key = kind + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);
  const canvas = fitCanvas(GEN[kind](opts), quality.get().texSize);
  const tex = toTex(canvas, { srgb: kind !== 'noise' });
  texCache.set(key, tex);
  return tex;
}

// ------------------------------------------------------------------ shaders
const NOISE_GLSL = /* glsl */ `
float triHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float triNoise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(triHash(i), triHash(i+vec2(1,0)), u.x), mix(triHash(i+vec2(0,1)), triHash(i+vec2(1,1)), u.x), u.y);
}
vec3 triPerturb(vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDir){
  vec3 vSigmaX = normalize(dFdx(surf_pos)); vec3 vSigmaY = normalize(dFdy(surf_pos));
  vec3 R1 = cross(vSigmaY, surf_norm); vec3 R2 = cross(surf_norm, vSigmaX);
  float fDet = dot(vSigmaX, R1) * faceDir;
  vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2);
  return normalize(abs(fDet) * surf_norm - vGrad);
}
`;

/**
 * Patch a MeshStandardMaterial so its `map` is sampled triplanar in world space.
 * scale = metres per texture tile. bump = relief strength from luminance.
 */
export function triplanar(mat, { scale = 1, bump = 0.6, macro = 0.25, wind = 0 } = {}) {
  mat.userData.tri = { scale, bump, macro };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.triScale = { value: 1 / scale };
    shader.uniforms.triBump = { value: bump };
    shader.uniforms.triMacro = { value: macro };
    shader.uniforms.uTime = uTime;
    shader.uniforms.uWind = { value: wind };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vTriPos;\nvarying vec3 vTriN;\nuniform float uTime;\nuniform float uWind;'
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        if (uWind > 0.0) {
          vec3 ip = vec3(0.0);
          #ifdef USE_INSTANCING
            ip = instanceMatrix[3].xyz;
          #endif
          float hh = max(transformed.y, 0.0);
          float ph = uTime * 1.4 + ip.x * 0.31 + ip.z * 0.23;
          transformed.x += (sin(ph) * 0.6 + sin(ph * 2.7 + transformed.y * 2.0) * 0.4) * uWind * hh * 0.035;
          transformed.z += cos(ph * 0.8 + 1.3) * uWind * hh * 0.025;
        }`
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 triWP = vec4(transformed, 1.0);
        vec3 triNo = objectNormal;
        #ifdef USE_INSTANCING
          triWP = instanceMatrix * triWP;
          triNo = mat3(instanceMatrix) * triNo;
        #endif
        triWP = modelMatrix * triWP;
        vTriPos = triWP.xyz;
        vTriN = normalize(mat3(modelMatrix) * triNo);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vTriPos;\nvarying vec3 vTriN;\nuniform float triScale;\nuniform float triBump;\nuniform float triMacro;\n${NOISE_GLSL}`
      )
      .replace(
        '#include <map_fragment>',
        `
        vec3 tw = pow(abs(vTriN), vec3(4.0));
        tw /= (tw.x + tw.y + tw.z + 1e-5);
        vec2 uvX = vTriPos.zy * triScale;
        vec2 uvY = vTriPos.xz * triScale;
        vec2 uvZ = vTriPos.xy * triScale;
        vec4 tc = texture2D(map, uvX) * tw.x + texture2D(map, uvY) * tw.y + texture2D(map, uvZ) * tw.z;
        float triH = dot(tc.rgb, vec3(0.299, 0.587, 0.114));
        float mac = triNoise(vTriPos.xz * 0.11 + vTriPos.y * 0.07) * 0.6 + triNoise(vTriPos.zx * 0.37 - vTriPos.y * 0.19) * 0.4;
        diffuseColor *= tc;
        diffuseColor.rgb *= (1.0 - triMacro * 0.5) + triMacro * mac;
        `
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        if (triBump > 0.0) {
          vec2 dH = vec2(dFdx(triH), dFdy(triH)) * triBump;
          normal = triPerturb(-vViewPosition, normal, dH, faceDirection);
        }`
      );
  };
  mat.customProgramCacheKey = () => `tri-${wind > 0 ? 'w' : ''}`;
  return mat;
}

// ------------------------------------------------------------------ material registry
const DEFS = {
  brick: { tex: ['brick', {}], scale: 1, rough: 0.92, bump: 1.2 },
  brickRed: { tex: ['brick', { base: '#9a3b24', mortar: '#c8b7a0', seed: 4 }], scale: 1, rough: 0.9, bump: 1.2 },
  brickOld: { tex: ['brick', { base: '#8c5a3e', mortar: '#a08a6e', vary: 0.12, seed: 6, rows: 10, cols: 3 }], scale: 1.2, rough: 0.95, bump: 1.4 },
  brickPave: { tex: ['brick', { base: '#9c5236', mortar: '#7d6a55', rows: 8, cols: 4, seed: 8 }], scale: 1.6, rough: 0.95, bump: 1 },
  terracotta: { tex: ['terracotta', {}], scale: 1.0, rough: 0.9, bump: 2.2 },
  plaster: { tex: ['plaster', {}], scale: 3, rough: 0.9, bump: 0.25 },
  plasterClean: { tex: ['plaster', { stains: 0.15, seed: 6 }], scale: 4, rough: 0.85, bump: 0.15 },
  mud: { tex: ['mud', {}], scale: 2, rough: 1, bump: 0.6 },
  mudLight: { tex: ['mud', { base: '#a88a66', seed: 8 }], scale: 2, rough: 1, bump: 0.5 },
  thatch: { tex: ['thatch', {}], scale: 1.6, rough: 1, bump: 1.6 },
  wood: { tex: ['wood', {}], scale: 1.5, rough: 0.85, bump: 0.6 },
  bark: { tex: ['mud', { base: '#d9d2c6', seed: 61 }], scale: 0.9, rough: 0.95, bump: 1.4 },
  woodDark: { tex: ['wood', { base: '#4a2f1c', seed: 14 }], scale: 1.5, rough: 0.8, bump: 0.6 },
  weave: { tex: ['weave', {}], scale: 0.8, rough: 1, bump: 1.2 },
  stone: { tex: ['stone', {}], scale: 2.4, rough: 0.9, bump: 0.8 },
  sandstone: { tex: ['stone', { base: '#b0563b', seed: 21 }], scale: 2.4, rough: 0.88, bump: 0.8 },
  basalt: { tex: ['stone', { base: '#4b4a48', seed: 22, rows: 6 }], scale: 1.6, rough: 0.6, bump: 0.5 },
  marble: { tex: ['marble', {}], scale: 1.2, rough: 0.35, bump: 0.15 },
  concrete: { tex: ['concrete', {}], scale: 3.2, rough: 0.95, bump: 0.35 },
  concretePlain: { tex: ['concrete', { band: false, seed: 30 }], scale: 3, rough: 0.95, bump: 0.3 },
  tile: { tex: ['tile', {}], scale: 1.4, rough: 0.8, bump: 1.4 },
  tin: { tex: ['tin', {}], scale: 1.2, rough: 0.55, metal: 0.4, bump: 0.6 },
  asphalt: { tex: ['asphalt', {}], scale: 3, rough: 0.95, bump: 0.2 },
  windows: { tex: ['windows', {}], scale: 3.2, rough: 0.35, metal: 0.2, bump: 0.2 },
  windowsWarm: { tex: ['windows', { base: '#58707e', frame: '#c9b89a', seed: 44, lit: 0.25 }], scale: 3, rough: 0.4, bump: 0.2 },
  paint: { tex: ['plaster', { stains: 0.05, seed: 2, base: '#f4f2ee' }], scale: 4, rough: 0.6, bump: 0.05 },
  metal: { tex: ['plaster', { stains: 0.05, seed: 3, base: '#dcdcdc' }], scale: 4, rough: 0.35, metal: 0.8, bump: 0 },
  gold: { tex: ['plaster', { stains: 0.02, seed: 3, base: '#ffffff' }], scale: 4, rough: 0.3, metal: 1, bump: 0, color: '#d9a944' },
  cloth: { tex: ['weave', { base: '#e8e2d6', seed: 19 }], scale: 0.4, rough: 1, bump: 0.3, side: THREE.DoubleSide },
  domeIn: { tex: ['brick', { base: '#b0603d', mortar: '#cdbca2', seed: 12 }], scale: 1, rough: 0.92, bump: 0.8, side: THREE.DoubleSide },
  plasterDS: { tex: ['plaster', {}], scale: 3, rough: 0.9, bump: 0.2, side: THREE.DoubleSide },
};

/** Shared triplanar material (vertex colours tint the texture). */
export function getMaterial(key) {
  if (matCache.has(key)) return matCache.get(key);
  const d = DEFS[key];
  if (!d) throw new Error('Unknown material ' + key);
  const mat = new THREE.MeshStandardMaterial({
    map: getTexture(d.tex[0], d.tex[1]),
    roughness: d.rough,
    metalness: d.metal || 0,
    vertexColors: true,
    side: d.side || THREE.FrontSide,
    color: d.color || '#ffffff',
  });
  triplanar(mat, { scale: d.scale, bump: quality.get().cheap ? 0 : d.bump });
  matCache.set(key, mat);
  sharedMaterials.add(mat);
  return mat;
}

/** Plain vertex-coloured material for props, people, vehicles. */
export function getVColor(key = 'vc', opts = {}) {
  const k = 'vc:' + key;
  if (matCache.has(k)) return matCache.get(k);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, ...opts });
  matCache.set(k, mat);
  sharedMaterials.add(mat);
  return mat;
}

/** Foliage material with wind sway (vertex coloured + noise texture). */
export function getFoliage(key = 'leaf', { wind = 1, side = THREE.DoubleSide, rough = 0.85 } = {}) {
  const k = 'fol:' + key + wind;
  if (matCache.has(k)) return matCache.get(k);
  const mat = new THREE.MeshStandardMaterial({
    map: getTexture('leaf', {}),
    vertexColors: true,
    roughness: rough,
    side,
  });
  triplanar(mat, { scale: 0.9, bump: 0.9, macro: 0.35, wind });
  matCache.set(k, mat);
  sharedMaterials.add(mat);
  return mat;
}

export function disposeMaterialCache() {
  // materials/textures are intentionally shared across worlds; nothing to do.
}
