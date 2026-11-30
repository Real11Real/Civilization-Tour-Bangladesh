// Device-adaptive quality presets. Phones default to "low" (no shadows, small
// textures, cheaper sky/water shaders); "lite" is the fallback after a GPU reset.
import { isTouchDevice, safeStorage } from './util.js';

const store = safeStorage();

const PRESETS = {
  lite: { name: 'lite', pixelRatio: 0.8, minPixelRatio: 0.55, shadows: false, shadowSize: 512, bloom: false, msaa: 0, terrainSeg: 96, crowd: 0.35, grass: 0, mapSeg: 140, texSize: 128, mapTex: 1024, ground: 512, cheap: true },
  low: { name: 'low', pixelRatio: 1, minPixelRatio: 0.6, shadows: false, shadowSize: 1024, bloom: false, msaa: 0, terrainSeg: 128, crowd: 0.5, grass: 0.25, mapSeg: 180, texSize: 256, mapTex: 1024, ground: 1024, cheap: true },
  medium: { name: 'medium', pixelRatio: 1.5, minPixelRatio: 0.75, shadows: true, shadowSize: 2048, bloom: true, msaa: 4, terrainSeg: 220, crowd: 0.8, grass: 0.7, mapSeg: 300, texSize: 512, mapTex: 2048, ground: 2048, cheap: false },
  high: { name: 'high', pixelRatio: 2, minPixelRatio: 0.75, shadows: true, shadowSize: 2048, bloom: true, msaa: 4, terrainSeg: 256, crowd: 1, grass: 1, mapSeg: 380, texSize: 512, mapTex: 2048, ground: 2048, cheap: false },
};

function detect() {
  const touch = isTouchDevice();
  const small = Math.min(screen.width, screen.height) < 820;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 8;
  if ((touch && small) || mem <= 3) return 'low';
  if (touch || cores <= 4 || mem <= 4) return 'medium';
  return 'high';
}

let fromUrl = null;
try {
  fromUrl = new URLSearchParams(location.search).get('q');
  if (fromUrl && PRESETS[fromUrl]) store.set('ctb.quality', fromUrl);
  else fromUrl = null;
} catch {
  /* ignore */
}
let current = fromUrl || store.get('ctb.quality', null) || detect();
if (!PRESETS[current]) current = 'medium';

export const quality = {
  get: () => PRESETS[current],
  name: () => current,
  set(name) {
    if (!PRESETS[name]) return;
    current = name;
    store.set('ctb.quality', name);
  },
  /** Next lighter preset (used after the GPU drops the WebGL context). */
  lighter() {
    const order = ['high', 'medium', 'low', 'lite'];
    return order[Math.min(order.length - 1, order.indexOf(current) + 1)];
  },
  presets: Object.keys(PRESETS),
};
