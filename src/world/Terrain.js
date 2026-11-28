// Terrain mesh + canvas "ground painter" (paths, fields, plazas, alpona art).
import * as THREE from 'three';
import { rng } from '../core/util.js';
import { getTexture } from './materials.js';

function rgbOf(col) {
  const h = new THREE.Color(col).getHex();
  return [(h >> 16) & 255, (h >> 8) & 255, h & 255];
}

export class GroundPainter {
  constructor(size, res = 2048, seed = 1) {
    this.size = size;
    this.res = res;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = res;
    this.ctx = this.canvas.getContext('2d');
    this.r = rng(seed);
  }

  px(x) {
    return (x / this.size + 0.5) * this.res;
  }
  pz(z) {
    return (z / this.size + 0.5) * this.res;
  }
  pl(len) {
    return (len / this.size) * this.res;
  }

  fill(color) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.res, this.res);
    return this;
  }

  /** Random soft blobs for natural variation. */
  blotches(colors, n, rMin, rMax, alpha = 0.35, area = null) {
    const { ctx, r } = this;
    for (let i = 0; i < n; i++) {
      const x = area ? area.x + (r() - 0.5) * area.w : (r() - 0.5) * this.size;
      const z = area ? area.z + (r() - 0.5) * area.d : (r() - 0.5) * this.size;
      const rad = this.pl(rMin + r() * (rMax - rMin));
      const g = ctx.createRadialGradient(this.px(x), this.pz(z), 0, this.px(x), this.pz(z), rad);
      const rgb = rgbOf(colors[Math.floor(r() * colors.length)]).join(',');
      g.addColorStop(0, `rgba(${rgb},${alpha})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(this.px(x) - rad, this.pz(z) - rad, rad * 2, rad * 2);
    }
    return this;
  }

  path(points, width, color, { soft = 0.6, alpha = 1, edge } = {}) {
    const { ctx } = this;
    const trace = () => {
      ctx.beginPath();
      points.forEach(([x, z], i) => (i ? ctx.lineTo(this.px(x), this.pz(z)) : ctx.moveTo(this.px(x), this.pz(z))));
    };
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (soft > 0) {
      ctx.globalAlpha = 0.35 * alpha;
      ctx.strokeStyle = edge || color;
      ctx.lineWidth = this.pl(width * (1 + soft));
      trace();
      ctx.stroke();
    }
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = this.pl(width);
    trace();
    ctx.stroke();
    ctx.globalAlpha = 1;
    return this;
  }

  poly(points, color, alpha = 1) {
    const { ctx } = this;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x, z], i) => (i ? ctx.lineTo(this.px(x), this.pz(z)) : ctx.moveTo(this.px(x), this.pz(z))));
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    return this;
  }

  rect(x, z, w, d, color, { ry = 0, alpha = 1, stroke = null, lw = 0.3 } = {}) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(this.px(x), this.pz(z));
    ctx.rotate(-ry);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(-this.pl(w) / 2, -this.pl(d) / 2, this.pl(w), this.pl(d));
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = this.pl(lw);
      ctx.strokeRect(-this.pl(w) / 2, -this.pl(d) / 2, this.pl(w), this.pl(d));
    }
    ctx.restore();
    return this;
  }

  circle(x, z, rad, color, { alpha = 1, soft = 0 } = {}) {
    const { ctx } = this;
    ctx.globalAlpha = alpha;
    if (soft > 0) {
      const rgb = rgbOf(color).join(',');
      const g = ctx.createRadialGradient(this.px(x), this.pz(z), this.pl(rad) * (1 - soft), this.px(x), this.pz(z), this.pl(rad));
      g.addColorStop(0, `rgba(${rgb},1)`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
    } else ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(this.px(x), this.pz(z), this.pl(rad), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    return this;
  }

  /** Paddy-field style stripes inside a rotated rect. */
  stripes(x, z, w, d, ry, colA, colB, spacing = 0.6) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(this.px(x), this.pz(z));
    ctx.rotate(-ry);
    ctx.fillStyle = colA;
    ctx.fillRect(-this.pl(w) / 2, -this.pl(d) / 2, this.pl(w), this.pl(d));
    ctx.fillStyle = colB;
    for (let s = -d / 2; s < d / 2; s += spacing) ctx.fillRect(-this.pl(w) / 2, this.pl(s), this.pl(w), Math.max(1, this.pl(spacing * 0.4)));
    // bund (raised edge)
    ctx.strokeStyle = 'rgba(120,95,60,0.8)';
    ctx.lineWidth = this.pl(0.5);
    ctx.strokeRect(-this.pl(w) / 2, -this.pl(d) / 2, this.pl(w), this.pl(d));
    ctx.restore();
    return this;
  }

  /** Bengali "alpona" floor art: concentric petals, dots & rings. */
  alpona(x, z, rad, { color = '#f7f3ea', accent = '#d33a2c', seed = 1 } = {}) {
    const { ctx } = this;
    const r = rng(seed);
    const cx = this.px(x), cz = this.pz(z), R = this.pl(rad);
    ctx.save();
    ctx.translate(cx, cz);
    ctx.lineCap = 'round';
    const rings = 3 + Math.floor(r() * 2);
    for (let k = rings; k >= 1; k--) {
      const rr = (R * k) / rings;
      const petals = 8 + k * 4;
      ctx.fillStyle = k % 2 ? color : accent;
      for (let i = 0; i < petals; i++) {
        ctx.save();
        ctx.rotate((i / petals) * Math.PI * 2 + k * 0.3);
        ctx.beginPath();
        ctx.moveTo(0, -rr * 0.55);
        ctx.quadraticCurveTo(rr * 0.16, -rr * 0.8, 0, -rr);
        ctx.quadraticCurveTo(-rr * 0.16, -rr * 0.8, 0, -rr * 0.55);
        ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.5, R * 0.025);
      ctx.beginPath();
      ctx.arc(0, 0, rr * 0.52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = color;
      for (let i = 0; i < petals * 2; i++) {
        const a = (i / (petals * 2)) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * rr * 1.05, Math.sin(a) * rr * 1.05, Math.max(1, R * 0.018), 0, 7);
        ctx.fill();
      }
    }
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.12, 0, 7);
    ctx.fill();
    ctx.restore();
    return this;
  }

  /** Paint by sampling the terrain height (banks, mud flats, slopes); smooth bilinear upscale. */
  byHeight(world, fn, n = 256) {
    const small = document.createElement('canvas');
    small.width = small.height = n;
    const sctx = small.getContext('2d');
    const img = sctx.createImageData(n, n);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const x = ((i + 0.5) / n - 0.5) * this.size, z = ((j + 0.5) / n - 0.5) * this.size;
        const res = fn(world.terrainAt(x, z), x, z);
        if (!res) continue;
        const [cr, cg, cb] = rgbOf(res[0]);
        const k = (j * n + i) * 4;
        img.data[k] = cr;
        img.data[k + 1] = cg;
        img.data[k + 2] = cb;
        img.data[k + 3] = (res[1] ?? 1) * 255;
      }
    sctx.putImageData(img, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    this.ctx.drawImage(small, 0, 0, this.res, this.res);
    return this;
  }

  /** Grain overlay to avoid flat colour. */
  grain(amount = 0.08) {
    const n = document.createElement('canvas');
    n.width = n.height = 128;
    const c = n.getContext('2d');
    const img = c.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    const { ctx } = this;
    ctx.globalAlpha = amount;
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = ctx.createPattern(n, 'repeat');
    ctx.fillRect(0, 0, this.res, this.res);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    return this;
  }

  texture() {
    const t = new THREE.CanvasTexture(this.canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
}

export function makeTerrain(size, seg, heightFn, groundTex) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, heightFn(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  const detail = getTexture('noise', { seed: 71, size: 256, scale: 1 });
  const mat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.97, metalness: 0 });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.detailMap = { value: detail };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGXZ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGXZ = position.xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGXZ;\nuniform sampler2D detailMap;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float d1 = texture2D(detailMap, vGXZ * 0.35).r;
        float d2 = texture2D(detailMap, vGXZ * 0.045).r;
        float d3 = texture2D(detailMap, vGXZ * 1.7).r;
        diffuseColor.rgb *= (0.72 + d1 * 0.5) * (0.82 + d2 * 0.36) * (0.9 + d3 * 0.2);`
      );
  };
  mat.customProgramCacheKey = () => 'terrain';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'terrain';
  return mesh;
}
