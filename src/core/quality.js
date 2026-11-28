// Device-adaptive quality presets.
import { isTouchDevice, safeStorage } from './util.js';

const store = safeStorage();

const PRESETS = {
  low: { name: 'low', pixelRatio: 1, shadows: true, shadowSize: 1024, bloom: false, terrainSeg: 160, crowd: 0.55, grass: 0.35, mapSeg: 200 },
  medium: { name: 'medium', pixelRatio: 1.5, shadows: true, shadowSize: 2048, bloom: true, terrainSeg: 220, crowd: 0.8, grass: 0.7, mapSeg: 300 },
  high: { name: 'high', pixelRatio: 2, shadows: true, shadowSize: 2048, bloom: true, terrainSeg: 256, crowd: 1, grass: 1, mapSeg: 380 },
};

function detect() {
  const touch = isTouchDevice();
  const small = Math.min(screen.width, screen.height) < 820;
  const cores = navigator.hardwareConcurrency || 4;
  if (touch && small) return 'low';
  if (touch || cores <= 4) return 'medium';
  return 'high';
}

let current = store.get('ctb.quality', null) || detect();
if (!PRESETS[current]) current = 'medium';

export const quality = {
  get: () => PRESETS[current],
  name: () => current,
  set(name) {
    if (!PRESETS[name]) return;
    current = name;
    store.set('ctb.quality', name);
  },
  presets: Object.keys(PRESETS),
};
