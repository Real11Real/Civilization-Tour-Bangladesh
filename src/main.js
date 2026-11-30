import '@fontsource/tiro-bangla/400.css';
import '@fontsource/hind-siliguri/400.css';
import '@fontsource/hind-siliguri/500.css';
import '@fontsource/hind-siliguri/600.css';
import './styles/main.css';
import gsap from 'gsap';
import { Engine } from './core/engine.js';
import { audio } from './core/audio.js';
import { quality } from './core/quality.js';
import { t, setLang, getLang, onLang, applyDict } from './core/i18n.js';
import { safeStorage, nextFrame, wait } from './core/util.js';
import { ERAS } from './data/eras.js';
import { MapScene } from './map/MapScene.js';
import { TimelineUI } from './ui/timeline.js';
import { Hud } from './ui/hud.js';
import { World } from './world/World.js';

const WORLDS = {
  wari: () => import('./world/eras/wari.js'),
  pundra: () => import('./world/eras/pundra.js'),
  pala: () => import('./world/eras/pala.js'),
  sultanate: () => import('./world/eras/sultanate.js'),
  mughal: () => import('./world/eras/mughal.js'),
  colonial: () => import('./world/eras/colonial.js'),
  language: () => import('./world/eras/language.js'),
  liberation: () => import('./world/eras/liberation.js'),
  modern: () => import('./world/eras/modern.js'),
};

const DICT = {
  kicker: { bn: 'আড়াই হাজার বছরের সময়-ভ্রমণ', en: 'A journey through 2,500 years' },
  title: { bn: 'বাংলার সভ্যতা', en: 'Civilizations of Bengal' },
  sub: {
    bn: 'উয়ারী-বটেশ্বর থেকে আজকের ঢাকা। মানচিত্রে সময়ের স্রোত দেখুন, তারপর যেকোনো যুগের নগরে নিজে হেঁটে বেড়ান।',
    en: 'From Wari-Bateshwar to today’s Dhaka. Watch time flow across the map, then walk into any era and explore it yourself.',
  },
  begin: { bn: 'যাত্রা শুরু করুন', en: 'Begin the journey' },
  loading: { bn: 'মানচিত্র তৈরি হচ্ছে…', en: 'Building the map…' },
  note: { bn: 'হেডফোন ব্যবহার করুন · কম্পিউটারে সবচেয়ে ভালো', en: 'Best with headphones · best on a computer' },
  paused: { bn: 'বিরতি', en: 'Paused' },
  resume: { bn: 'আবার শুরু করুন', en: 'Resume' },
  back: { bn: 'টাইমলাইনে ফিরুন', en: 'Back to the timeline' },
  jump: { bn: 'অন্য যুগে যান', en: 'Travel to another era' },
  settings: { bn: 'সেটিংস', en: 'Settings' },
  sound: { bn: 'শব্দ চালু/বন্ধ', en: 'Sound on/off' },
  q_lite: { bn: 'অতি হালকা', en: 'Lite' },
  q_low: { bn: 'হালকা', en: 'Low' },
  q_medium: { bn: 'মাঝারি', en: 'Medium' },
  q_high: { bn: 'উচ্চ', en: 'High' },
  lostTitle: { bn: 'গ্রাফিক্স থেমে গেছে', en: 'The 3D view stopped' },
  lostText: {
    bn: 'এই ডিভাইসের গ্রাফিক্স প্রসেসর ত্রিমাত্রিক দৃশ্যটি চালাতে পারেনি। হালকা গ্রাফিক্সে আবার চালু করলে সাধারণত ঠিকমতো চলে।',
    en: 'This device’s graphics processor could not keep the 3D scene running. Restarting with lighter graphics usually fixes it.',
  },
  lostBtn: { bn: 'হালকা গ্রাফিক্সে আবার চালু করুন', en: 'Restart with lighter graphics' },
  lostNote: { bn: 'আগের জায়গাতেই ফিরে আসবেন।', en: 'You will come back to where you were.' },
  qnote: { bn: 'গ্রাফিক্স মান পরের বার কোনো যুগে ঢুকলে কার্যকর হবে।', en: 'Graphics quality applies the next time you enter an era.' },
};

const TIPS = [
  { bn: 'সোনালি হীরার মতো চিহ্নের কাছে গিয়ে E চাপুন — ইতিহাসের তথ্য খুলবে।', en: 'Walk up to a golden diamond marker and press E to reveal its history.' },
  { bn: 'নীল বিন্দুর মানুষগুলো কথা বলতে চায়। মিনিম্যাপে তাদের খুঁজুন।', en: 'People shown as blue dots on the minimap have something to say.' },
  { bn: 'M চাপলে পুরো এলাকার মানচিত্র দেখা যাবে।', en: 'Press M to see a map of the whole area.' },
  { bn: 'Shift চেপে ধরে দৌড়ান, Space দিয়ে লাফ দিন।', en: 'Hold Shift to run and press Space to jump.' },
];

const store = safeStorage();

class App {
  constructor() {
    this.engine = new Engine(document.getElementById('gl'));
    this.state = 'boot';
    this.paused = false;
    this.world = null;
    this.complete = new Set(store.get('ctb.complete', []));
    this.map = new MapScene(this);
    this.timeline = new TimelineUI(this);
    this.hud = new Hud(this);
    this.mapController = {
      scene: this.map.scene,
      camera: this.map.camera,
      bloom: this.map.bloom,
      exposure: this.map.exposure,
      update: (dt, time) => {
        this.timeline.tick(dt);
        this.map.update(dt, time);
        this.timeline.updateLabels();
      },
      onResize: () => {},
    };
    this._wireIntro();
    this._wirePause();
    this.engine.onLost = () => this.contextLost();
    document.querySelector('[data-lost="restart"]').addEventListener('click', () => {
      quality.set(quality.lighter());
      location.reload();
    });
    applyDict(document, DICT);
    onLang(() => {
      applyDict(document, DICT);
      this._langButtons();
      this._fillIntroEras();
      this._fillPause();
    });
    this._langButtons();
    this._fillIntroEras();
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.state === 'world') {
        e.preventDefault();
        if (performance.now() - (this._pausedAt || 0) < 400) return;
        if (this.paused) this.resume();
        else this.pause();
      }
    });
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && this.state === 'world' && !this.paused && !this._unlocking && this.world?.player?.enabled) {
        this.pause();
      }
    });
    window.addEventListener('hashchange', () => this._route());
  }

  _langButtons() {
    document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('on', b.dataset.lang === getLang()));
  }

  _fillIntroEras() {
    document.querySelector('.intro-eras').innerHTML = ERAS.map((e) => `<span>${t(e.name)}</span>`).join('');
  }

  _wireIntro() {
    const intro = document.getElementById('intro');
    intro.addEventListener('click', (e) => {
      const b = e.target.closest('[data-lang]');
      if (b) setLang(b.dataset.lang);
    });
    this.beginBtn = intro.querySelector('.intro-begin');
    this.beginBtn.addEventListener('click', () => this.begin());
  }

  _wirePause() {
    const p = document.getElementById('pause');
    p.addEventListener('click', (e) => {
      const b = e.target.closest('[data-p],[data-lang],[data-q],[data-era]');
      if (!b) return;
      audio.click();
      if (b.dataset.lang) return setLang(b.dataset.lang);
      if (b.dataset.q) {
        quality.set(b.dataset.q);
        this._fillPause();
        return;
      }
      if (b.dataset.era) return this.enterEra(+b.dataset.era);
      const a = b.dataset.p;
      if (a === 'resume') this.resume();
      if (a === 'timeline') this.exitToTimeline();
      if (a === 'sound') this.toggleSound();
    });
    p.addEventListener('pointerdown', (e) => {
      if (e.target === p) this.resume();
    });
    this._fillPause();
  }

  _fillPause() {
    const grid = document.querySelector('#pause .era-grid');
    grid.innerHTML = ERAS.map((e, i) => `<button data-era="${i}" style="--c:${e.color}" class="${this.world?.def.id === e.id ? 'on' : ''}">${this.isComplete(e.id) ? '★ ' : ''}${t(e.name)}<small>${t(e.range)}</small></button>`).join('');
    document.querySelectorAll('#pause [data-q]').forEach((b) => {
      b.textContent = t(DICT['q_' + b.dataset.q]);
      b.classList.toggle('on', quality.name() === b.dataset.q);
    });
    document.querySelector('#pause .pause-sub').textContent = this.world ? `${t(this.world.era.name)} · ${t(this.world.era.range)}` : '';
  }

  async start() {
    const bar = document.querySelector('.intro-load i');
    gsap.from('.intro-kicker', { autoAlpha: 0, y: 10, duration: 1, delay: 0.2 });
    gsap.from('.intro-title', { autoAlpha: 0, y: 30, scale: 0.97, duration: 1.6, ease: 'power3.out', delay: 0.3 });
    gsap.from('.intro-sub, .intro-eras, .intro-begin', { autoAlpha: 0, y: 16, duration: 1, stagger: 0.15, delay: 0.8 });
    await document.fonts?.ready?.catch?.(() => {});
    await nextFrame();
    await this.map.build((p) => (bar.style.width = `${Math.round(p * 100)}%`));
    this.engine.setController(this.mapController);
    // a gentle overview while the intro is shown
    this.map.override = { ...this.map.overview() };
    this.map.override.pos.y += 40;
    this.map.override.pos.z += 30;
    this.state = 'intro';
    this.beginBtn.disabled = false;
    gsap.to('.intro-load', { autoAlpha: 0, duration: 0.6 });
    const params = new URLSearchParams(location.search);
    if (params.has('autostart') || params.has('world')) this.begin();
  }

  begin() {
    if (this.state !== 'intro') return;
    audio.init();
    audio.resume();
    audio.setScene({ drone: 1, wind: 0.35 });
    audio.whoosh(2);
    this.state = 'timeline';
    const intro = document.getElementById('intro');
    gsap.to(intro, { autoAlpha: 0, duration: 1.1, ease: 'power2.inOut', onComplete: () => (intro.style.display = 'none') });
    this.map.override = null;
    this.map.intro(3.4).then(() => this.map.release(2.4));
    this.timeline.setSound(audio.enabled);
    this.hud.setSound(audio.enabled);
    setTimeout(() => {
      this.timeline.show();
      this.timeline.onProgress();
      if (!this._route()) setTimeout(() => this.timeline.play(), 2200);
    }, 1200);
  }

  _route() {
    const params = new URLSearchParams(location.search);
    const m = location.hash.match(/^#(?:\/era\/)?([a-z]+)$/) || (params.get('world') ? [0, params.get('world')] : null);
    if (!m) return false;
    const i = ERAS.findIndex((e) => e.id === m[1]);
    if (i < 0) return false;
    if (this.state === 'timeline' || (this.state === 'world' && this.world?.def.id !== m[1])) this.enterEra(i);
    return true;
  }

  contextLost() {
    // the GPU dropped the WebGL context: silence the world and offer a lighter restart
    audio.setScene({});
    if (this.world?.player) this.world.player.enabled = false;
    if (document.pointerLockElement) document.exitPointerLock?.();
    document.getElementById('gpu-lost').classList.add('open');
  }

  isComplete(id) {
    return this.complete.has(id);
  }

  markComplete(id) {
    this.complete.add(id);
    store.set('ctb.complete', [...this.complete]);
  }

  toggleSound() {
    audio.init();
    audio.setEnabled(!audio.enabled);
    this.timeline.setSound(audio.enabled);
    this.hud.setSound(audio.enabled);
  }

  toggleFullscreen() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen?.();
    } catch {
      /* not allowed */
    }
  }

  async enterEra(i) {
    if (this.state === 'loading') return;
    const era = ERAS[i];
    const fromWorld = this.state === 'world';
    this.state = 'loading';
    audio.init();
    audio.resume();
    audio.whoosh(1.6);
    this.paused = false;
    document.getElementById('pause').classList.remove('open');
    if (!fromWorld) {
      this.timeline.stop();
      this.timeline.goTo(i, 0.8);
      this.timeline.hide();
      await this.map.dive(i, 1.5).then();
    }
    const veil = document.getElementById('veil');
    veil.style.setProperty('--era', era.color);
    veil.querySelector('.veil-kicker').textContent = t(era.range);
    veil.querySelector('.veil-name').textContent = t(era.name);
    veil.querySelector('.veil-sub').textContent = t(era.sub);
    veil.querySelector('.veil-tip').textContent = t(TIPS[Math.floor(Math.random() * TIPS.length)]);
    const bar = veil.querySelector('.veil-bar i');
    bar.style.width = '0%';
    await gsap.to(veil, { autoAlpha: 1, duration: 0.6 }).then();
    if (this.world) {
      this.hud.leaveWorld();
      this.world.dispose();
      this.world = null;
    }
    this.map.override = null;
    let mod;
    try {
      mod = await WORLDS[era.id]();
    } catch (err) {
      console.error(err);
      veil.querySelector('.veil-tip').textContent = 'Failed to load this era. ' + err.message;
      this.state = 'timeline';
      return;
    }
    const world = new World(this, mod.default, era);
    await wait(30);
    await world.build((p) => (bar.style.width = `${Math.round(p * 100)}%`));
    this.world = world;
    this.engine.setController(world);
    this.state = 'world';
    if (location.hash !== `#${era.id}`) {
      try { history.replaceState(null, '', `#${era.id}`); } catch { /* sandboxed */ }
    }
    this.hud.enterWorld(world);
    world.enter();
    this._fillPause();
    gsap.to(veil, { autoAlpha: 0, duration: 1.1, delay: 0.2 });
  }

  async exitToTimeline() {
    if (!this.world) return;
    this.paused = false;
    document.getElementById('pause').classList.remove('open');
    const veil = document.getElementById('veil');
    veil.querySelector('.veil-name').textContent = t({ bn: 'টাইমলাইন', en: 'Timeline' });
    veil.querySelector('.veil-kicker').textContent = '';
    veil.querySelector('.veil-sub').textContent = '';
    veil.querySelector('.veil-tip').textContent = '';
    veil.querySelector('.veil-bar i').style.width = '100%';
    this.state = 'loading';
    await gsap.to(veil, { autoAlpha: 1, duration: 0.5 }).then();
    const idx = ERAS.findIndex((e) => e.id === this.world.def.id);
    this.hud.leaveWorld();
    this.world.dispose();
    this.world = null;
    try { history.replaceState(null, '', location.pathname + location.search.replace(/[?&]world=\w+/, '')); } catch { /* sandboxed */ }
    this.engine.setController(this.mapController);
    audio.setScene({ drone: 1, wind: 0.35 });
    this.map.override = null;
    this.timeline.p = idx;
    this.timeline.active = -1;
    this.timeline.onProgress();
    this.state = 'timeline';
    this.timeline.show();
    gsap.to(veil, { autoAlpha: 0, duration: 0.9 });
  }

  pause() {
    if (this.state !== 'world' || this.paused) return;
    this.paused = true;
    this._pausedAt = performance.now();
    this.world?.setEnabled(false);
    this._fillPause();
    this._unlocking = true;
    if (document.pointerLockElement) document.exitPointerLock();
    setTimeout(() => (this._unlocking = false), 100);
    const p = document.getElementById('pause');
    p.classList.add('open');
    gsap.fromTo(p.querySelector('.pause-panel'), { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, ease: 'power3.out' });
  }

  resume() {
    if (!this.paused) return;
    this.paused = false;
    document.getElementById('pause').classList.remove('open');
    this.world?.setEnabled(true);
  }
}

const app = new App();
window.__app = app;
app.start().catch((err) => {
  console.error(err);
  document.querySelector('.intro-note').textContent = 'WebGL error: ' + err.message;
});
