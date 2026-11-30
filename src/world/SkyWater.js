// Procedural sky dome (gradient + sun + drifting clouds) and animated water.
import * as THREE from 'three';
import { uTime } from '../core/engine.js';
import { quality } from '../core/quality.js';

const SKY_NOISE = /* glsl */ `
float hsh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hsh(i),hsh(i+vec2(1,0)),u.x), mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),u.x), u.y); }
#ifndef OCT
#define OCT 5
#endif
float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<OCT;i++){ s+=a*vn(p); p*=2.03; a*=0.5; } return s; }
`;

export function makeSky(env) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color(env.top) },
      uHorizon: { value: new THREE.Color(env.horizon) },
      uBottom: { value: new THREE.Color(env.bottom || env.horizon) },
      uSunDir: { value: env.sunDir.clone() },
      uSunColor: { value: new THREE.Color(env.sunColor) },
      uCloud: { value: env.clouds ?? 0.5 },
      uCloudColor: { value: new THREE.Color(env.cloudColor || '#ffffff') },
      uTime,
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main(){
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop, uHorizon, uBottom, uSunDir, uSunColor, uCloudColor;
      uniform float uCloud, uTime;
      varying vec3 vDir;
      ${SKY_NOISE}
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(uHorizon, uTop, pow(clamp(h, 0.0, 1.0), 0.55));
        col = mix(col, uBottom, smoothstep(0.0, -0.25, h));
        float sd = max(dot(d, uSunDir), 0.0);
        col += uSunColor * (pow(sd, 900.0) * 30.0 + pow(sd, 40.0) * 0.5 + pow(sd, 6.0) * 0.18);
        if (h > 0.0) {
          vec2 p = d.xz / (h + 0.12) * 0.9 + vec2(uTime * 0.006, uTime * 0.002);
          float n = fbm(p * 1.1) + (fbm(p * 4.0 + 7.0) - 0.5) * 0.18;
          float c = smoothstep(0.6 - uCloud * 0.14, 0.76 - uCloud * 0.08, n) * smoothstep(0.0, 0.18, h) * (0.55 + uCloud * 0.6);
          vec3 cc = mix(uCloudColor, uSunColor * 1.2, pow(sd, 5.0) * 0.6);
          cc *= 0.82 + 0.25 * fbm(p * 3.0 + 4.0);
          col = mix(col, cc, c * 0.85);
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
    fog: false,
    defines: { OCT: quality.get().cheap ? 3 : 5 },
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat);
  mesh.scale.setScalar(1800);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  mesh.name = 'sky';
  return mesh;
}

export function makeWater(size, level, env) {
  const w = env.water || {};
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uDeep: { value: new THREE.Color(w.deep || '#2b4a4a') },
        uShallow: { value: new THREE.Color(w.shallow || '#5d7d6a') },
        uSky: { value: new THREE.Color(env.horizon) },
        uSkyTop: { value: new THREE.Color(env.top) },
        uSunDir: { value: env.sunDir.clone() },
        uSunColor: { value: new THREE.Color(env.sunColor) },
        uFlow: { value: new THREE.Vector2(...(w.flow || [0.02, 0.05])) },
        uTime: { value: 0 },
      },
    ]),
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      #include <fog_pars_vertex>
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uDeep, uShallow, uSky, uSkyTop, uSunDir, uSunColor;
      uniform vec2 uFlow;
      uniform float uTime;
      varying vec3 vWorld;
      #include <fog_pars_fragment>
      ${SKY_NOISE}
      float hgt(vec2 p){
        float t = uTime;
        return fbm(p * 0.35 + uFlow * t) * 0.6 + fbm(p * 1.1 - uFlow.yx * t * 1.7) * 0.3 + vn(p * 3.3 + t * 0.4) * 0.1;
      }
      void main(){
        vec2 p = vWorld.xz;
        float e = 0.08;
        float h0 = hgt(p);
        vec3 n = normalize(vec3((h0 - hgt(p + vec2(e, 0.0))) * 3.2, 1.0, (h0 - hgt(p + vec2(0.0, e))) * 3.2));
        vec3 V = normalize(cameraPosition - vWorld);
        float fres = pow(1.0 - max(dot(n, V), 0.0), 4.0);
        vec3 R = reflect(-V, n);
        vec3 sky = mix(uSky, uSkyTop, clamp(R.y * 1.6, 0.0, 1.0));
        vec3 base = mix(uDeep, uShallow, h0 * 0.8);
        vec3 col = mix(base, sky, 0.12 + 0.78 * fres);
        float spec = pow(max(dot(R, uSunDir), 0.0), 220.0) * 5.0 + pow(max(dot(R, uSunDir), 0.0), 18.0) * 0.12;
        col += uSunColor * spec;
        float a = mix(0.78, 0.97, fres);
        gl_FragColor = vec4(col, a);
        #include <fog_fragment>
      }`,
    transparent: true,
    depthWrite: true,
    fog: true,
    defines: { OCT: quality.get().cheap ? 2 : 5 },
  });
  mat.uniforms.uTime = uTime;
  const geo = new THREE.PlaneGeometry(size, size, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = level;
  mesh.renderOrder = 2;
  mesh.name = 'water';
  return mesh;
}

/** Small fountain/pool water surface reusing the same shader. */
export function makePool(w, d, level, env, opts = {}) {
  const m = makeWater(1, level, { ...env, water: opts.water || env.water });
  m.geometry.dispose();
  const g = new THREE.PlaneGeometry(w, d);
  g.rotateX(-Math.PI / 2);
  m.geometry = g;
  return m;
}
