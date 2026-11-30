// Shared WebGL renderer + post-processing + main loop.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { quality } from './quality.js';

/** Global animated time uniform shared by every custom shader. */
export const uTime = { value: 0 };

export class Engine {
  constructor(canvas) {
    const q = quality.get();
    this.canvas = canvas;
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = q.shadows;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer = renderer;
    this.basePixelRatio = Math.min(window.devicePixelRatio || 1, q.pixelRatio);
    this.pixelRatio = this.basePixelRatio;
    renderer.setPixelRatio(this.pixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight, false);

    // HDR buffer only where the GPU can render to it; otherwise plain 8-bit.
    const ext = renderer.extensions;
    const halfFloat = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float');
    const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
      type: halfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
      samples: q.msaa,
    });
    this.minPixelRatio = q.minPixelRatio;
    this.lost = false;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true;
      this.onLost?.();
    });
    this.composer = new EffectComposer(renderer, rt);
    this.composer.setPixelRatio(this.pixelRatio);
    this.composer.setSize(window.innerWidth, window.innerHeight);
    this.renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
    this.composer.addPass(this.renderPass);
    if (q.bloom) {
      this.bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.6, 0.6, 0.85);
      this.composer.addPass(this.bloom);
    }
    // gentle colour grade in linear HDR: vibrance + warm/cool split
    this.grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uSat: { value: 1.12 }, uWarm: { value: 0.0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float uSat; uniform float uWarm; varying vec2 vUv;
        void main(){
          vec4 c = texture2D(tDiffuse, vUv);
          float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
          float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
          c.rgb = mix(vec3(l), c.rgb, uSat + (1.0 - sat) * 0.08);
          c.rgb *= mix(vec3(1.0), vec3(1.04, 1.0, 0.95), uWarm);
          gl_FragColor = c;
        }`,
    });
    this.composer.addPass(this.grade);
    this.composer.addPass(new OutputPass());

    this.active = null;
    this.timer = new THREE.Timer();
    this.timer.connect?.(document);
    this.fpsAcc = 0;
    this.fpsFrames = 0;
    this.fps = 60;
    this.lowFpsTime = 0;
    this.onResize = this.onResize.bind(this);
    window.addEventListener('resize', this.onResize);
    this.loop = this.loop.bind(this);
    renderer.setAnimationLoop(this.loop);
  }

  setController(c) {
    this.active = c;
    this.renderPass.scene = c.scene;
    this.renderPass.camera = c.camera;
    const b = c.bloom || { strength: 0.5, radius: 0.6, threshold: 0.85 };
    if (this.bloom) {
      this.bloom.strength = b.strength;
      this.bloom.radius = b.radius;
      this.bloom.threshold = b.threshold;
      this.bloom.enabled = b.strength > 0;
    }
    this.renderer.toneMappingExposure = c.exposure ?? 1;
    this.grade.uniforms.uSat.value = c.saturation ?? 1.12;
    this.grade.uniforms.uWarm.value = c.warm ?? 0;
    this.onResize();
  }

  onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    if (this.active && this.active.camera) {
      this.active.camera.aspect = w / h;
      this.active.camera.updateProjectionMatrix();
      this.active.onResize?.(w, h);
    }
  }

  setPixelRatio(pr) {
    this.pixelRatio = pr;
    this.renderer.setPixelRatio(pr);
    this.composer.setPixelRatio(pr);
    this.onResize();
  }

  loop() {
    this.timer.update();
    const raw = this.timer.getDelta();
    const dt = Math.min(raw, 1 / 20);
    if (document.hidden || this.lost) return;
    uTime.value += dt;
    // simple adaptive resolution
    this.fpsAcc += Math.min(raw, 0.5);
    this.fpsFrames++;
    if (this.fpsAcc > 1) {
      this.fps = this.fpsFrames / this.fpsAcc;
      this.fpsAcc = 0;
      this.fpsFrames = 0;
      if (this.fps < 38 && this.pixelRatio > this.minPixelRatio) {
        this.lowFpsTime++;
        if (this.lowFpsTime >= 3) {
          this.setPixelRatio(Math.max(this.minPixelRatio, this.pixelRatio - 0.2));
          this.lowFpsTime = 0;
        }
      } else this.lowFpsTime = 0;
    }
    if (!this.active) return;
    this.active.update(dt, uTime.value);
    if (this.active.exposure != null) this.renderer.toneMappingExposure = this.active.exposure;
    this.composer.render(dt);
  }
}
