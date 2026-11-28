// In-world heads-up display: era chip, compass, minimap, prompts, NPC dialogue,
// discovery panel, big map, help, toasts and touch controls.
import gsap from 'gsap';
import { t, num, getLang, onLang } from '../core/i18n.js';
import { audio } from '../core/audio.js';
import { isTouchDevice } from '../core/util.js';
import { ICONS } from './icons.js';

const L = {
  talk: { bn: 'কথা বলুন', en: 'Talk' },
  read: { bn: 'পড়ুন', en: 'Read' },
  found: { bn: 'আবিষ্কার', en: 'Discoveries' },
  discovered: { bn: 'নতুন আবিষ্কার', en: 'Discovered' },
  next: { bn: 'চালিয়ে যেতে E চাপুন', en: 'Press E to continue' },
  nextTouch: { bn: 'চালিয়ে যেতে ট্যাপ করুন', en: 'Tap to continue' },
  complete: { bn: 'এই যুগের সব নিদর্শন আবিষ্কার করেছেন!', en: 'You found every discovery in this era!' },
  map: { bn: 'মানচিত্র (M)', en: 'Map (M)' },
  help: { bn: 'নিয়ন্ত্রণ (H)', en: 'Controls (H)' },
  sound: { bn: 'শব্দ', en: 'Sound' },
  exit: { bn: 'টাইমলাইনে ফিরুন', en: 'Back to timeline' },
  menu: { bn: 'মেনু (Esc)', en: 'Menu (Esc)' },
  hint: {
    bn: '<b>W A S D</b> হাঁটুন · <b>Shift</b> দৌড় · <b>মাউস</b> চারপাশ দেখুন · <b>E</b> কথা বলুন/পড়ুন · <b>Space</b> লাফ · <b>M</b> মানচিত্র · <b>Esc</b> মেনু',
    en: '<b>W A S D</b> walk · <b>Shift</b> run · <b>Mouse</b> look · <b>E</b> talk/read · <b>Space</b> jump · <b>M</b> map · <b>Esc</b> menu',
  },
  hintTouch: {
    bn: 'বাঁ দিকের জয়স্টিক দিয়ে হাঁটুন, ডান দিকে আঙুল টেনে চারপাশ দেখুন',
    en: 'Walk with the left joystick, drag on the right to look around',
  },
  helpTitle: { bn: 'নিয়ন্ত্রণ', en: 'Controls' },
  goal: { bn: 'সোনালি চিহ্নগুলো খুঁজে বের করুন আর মানুষের সঙ্গে কথা বলুন।', en: 'Find the golden markers and talk to the people you meet.' },
  bigmapTitle: { bn: 'এলাকার মানচিত্র', en: 'Area map' },
  you: { bn: 'আপনি', en: 'You' },
  close: { bn: 'বন্ধ করুন', en: 'Close' },
  run: { bn: 'দৌড়', en: 'Run' },
  jump: { bn: 'লাফ', en: 'Jump' },
};

const HELP = [
  ['W A S D / ↑ ↓ ← →', { bn: 'হাঁটা', en: 'Walk' }],
  ['Shift', { bn: 'দৌড়ানো', en: 'Run' }],
  [{ bn: 'মাউস / টেনে আনা', en: 'Mouse / drag' }, { bn: 'চারপাশ দেখা', en: 'Look around' }],
  ['E / F / Enter', { bn: 'কথা বলা, নিদর্শন পড়া', en: 'Talk, read discoveries' }],
  ['Space', { bn: 'লাফ (শুরুর দৃশ্য বাদ দিতেও)', en: 'Jump (also skips the intro flight)' }],
  ['M', { bn: 'বড় মানচিত্র', en: 'Big map' }],
  ['H', { bn: 'এই তালিকা', en: 'This list' }],
  ['Esc', { bn: 'মেনু', en: 'Menu' }],
];

export class Hud {
  constructor(app) {
    this.app = app;
    this.touch = isTouchDevice();
    this.el = document.createElement('div');
    this.el.className = 'hud';
    this.el.setAttribute('aria-hidden', 'true');
    this.el.innerHTML = `
      <div class="hud-chip">
        <span class="hud-dot"></span>
        <div><div class="hud-era"></div><div class="hud-meta"></div></div>
      </div>
      <div class="hud-compass" aria-hidden="true"><div class="hud-compass-track"></div><div class="hud-compass-mark"></div></div>
      <div class="hud-actions">
        <button class="icon-btn" data-a="map">${ICONS.map}</button>
        <button class="icon-btn" data-a="help">${ICONS.help}</button>
        <button class="icon-btn" data-a="sound">${ICONS.sound}</button>
        <button class="icon-btn" data-a="menu">${ICONS.menu}</button>
      </div>
      <div class="hud-progress"><div class="hud-progress-label"></div><div class="hud-progress-dots"></div></div>
      <div class="hud-minimap"><canvas width="360" height="360"></canvas><span class="hud-n">N</span></div>
      <div class="hud-cross"></div>
      <button class="hud-prompt" type="button"><kbd>E</kbd><span class="hud-prompt-verb"></span><span class="hud-prompt-what"></span></button>
      <div class="hud-dialog" role="status"><div class="hud-dialog-name"></div><div class="hud-dialog-text"></div><div class="hud-dialog-hint"></div></div>
      <aside class="hud-info" role="dialog">
        <button class="icon-btn hud-info-close">${ICONS.close}</button>
        <div class="hud-info-kicker"></div>
        <h3 class="hud-info-title"></h3>
        <p class="hud-info-text"></p>
      </aside>
      <div class="hud-hint"></div>
      <div class="hud-toast"></div>
      <div class="hud-bigmap"><div class="hud-bigmap-inner"><div class="hud-bigmap-head"><h3></h3><button class="icon-btn" data-a="map">${ICONS.close}</button></div><canvas width="900" height="900"></canvas><ol class="hud-bigmap-legend"></ol></div></div>
      <div class="hud-help"><div class="hud-help-inner"><div class="hud-bigmap-head"><h3></h3><button class="icon-btn" data-a="help">${ICONS.close}</button></div><p class="hud-help-goal"></p><dl></dl></div></div>
      <div class="touch-ui">
        <div class="joy"><div class="joy-knob"></div></div>
        <button class="touch-btn" data-a="jump"></button>
        <button class="touch-btn touch-run" data-a="run"></button>
      </div>
      <div class="hud-intro-title"><div class="hud-intro-kicker"></div><div class="hud-intro-name"></div><div class="hud-intro-sub"></div><div class="hud-intro-skip"></div></div>
    `;
    document.body.appendChild(this.el);
    this.$ = (s) => this.el.querySelector(s);
    this.mini = this.$('.hud-minimap canvas');
    this.miniCtx = this.mini.getContext('2d');
    this.big = this.$('.hud-bigmap canvas');
    this.bigCtx = this.big.getContext('2d');
    this.infoOpen = null;
    this.promptKey = '';
    this.frame = 0;
    if (this.touch) this.el.classList.add('is-touch');
    this._wire();
    onLang(() => this.relabel());
  }

  _wire() {
    this.el.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-a]');
      if (!btn) return;
      const a = btn.dataset.a;
      audio.click();
      if (a === 'map') this.toggleBigMap(this.world);
      if (a === 'help') this.toggleHelp();
      if (a === 'sound') this.app.toggleSound();
      if (a === 'menu') this.app.pause();
    });
    this.$('.hud-info-close').addEventListener('click', () => this.closeInfo());
    this.$('.hud-prompt').addEventListener('click', () => this.world?.interact());
    this.$('.hud-dialog').addEventListener('click', () => this.world?.interact());
    // touch joystick
    const joy = this.$('.joy'), knob = this.$('.joy-knob');
    let id = null, cx = 0, cy = 0;
    const R = 46;
    joy.addEventListener('touchstart', (e) => {
      const t0 = e.changedTouches[0];
      id = t0.identifier;
      const rc = joy.getBoundingClientRect();
      cx = rc.left + rc.width / 2;
      cy = rc.top + rc.height / 2;
      e.preventDefault();
    }, { passive: false });
    joy.addEventListener('touchmove', (e) => {
      for (const tt of e.changedTouches) {
        if (tt.identifier !== id) continue;
        let dx = tt.clientX - cx, dy = tt.clientY - cy;
        const d = Math.hypot(dx, dy);
        if (d > R) { dx *= R / d; dy *= R / d; }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        if (this.world?.player) this.world.player.touchMove = { x: dx / R, y: -dy / R };
      }
      e.preventDefault();
    }, { passive: false });
    const end = (e) => {
      for (const tt of e.changedTouches) if (tt.identifier === id) {
        id = null;
        knob.style.transform = '';
        if (this.world?.player) this.world.player.touchMove = { x: 0, y: 0 };
      }
    };
    joy.addEventListener('touchend', end);
    joy.addEventListener('touchcancel', end);
    this.$('.touch-btn[data-a="jump"]').addEventListener('touchstart', (e) => {
      e.preventDefault();
      const p = this.world?.player;
      if (p && p.grounded) { p.vy = 4.3; p.grounded = false; }
      if (this.world?.intro) this.world.skipIntro();
    }, { passive: false });
    const runBtn = this.$('.touch-run');
    runBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const p = this.world?.player;
      if (!p) return;
      p.touchRun = !p.touchRun;
      runBtn.classList.toggle('on', p.touchRun);
    }, { passive: false });
  }

  relabel() {
    this.$('[data-a="map"]').title = t(L.map);
    this.$('[data-a="help"]').title = t(L.help);
    this.$('[data-a="sound"]').title = t(L.sound);
    this.$('[data-a="menu"]').title = t(L.menu);
    this.el.querySelectorAll('.icon-btn').forEach((b) => b.setAttribute('aria-label', b.title || t(L.close)));
    this.$('.hud-progress-label').textContent = t(L.found);
    this.$('.hud-hint').innerHTML = t(this.touch ? L.hintTouch : L.hint);
    this.$('.hud-bigmap h3').textContent = t(L.bigmapTitle);
    this.$('.hud-help h3').textContent = t(L.helpTitle);
    this.$('.hud-help-goal').textContent = t(L.goal);
    this.$('.touch-btn[data-a="jump"]').textContent = t(L.jump);
    this.$('.touch-run').textContent = t(L.run);
    this.$('.hud-help dl').innerHTML = HELP.map(([k, v]) => `<dt>${t(k)}</dt><dd>${t(v)}</dd>`).join('');
    if (this.world) {
      const era = this.world.era;
      this.$('.hud-era').textContent = t(era.name);
      this.$('.hud-meta').textContent = `${t(era.range)} · ${t(era.place)}`;
      this.updateProgress(this.world);
      this.promptKey = '';
      if (this.infoOpen) this.info(this.infoOpen, this.world, true);
      if (this.world.talkingTo) this.dialog(this.world.talkingTo, this.world.talkingTo.line, true);
    }
  }

  setSound(on) {
    this.$('[data-a="sound"]').innerHTML = on ? ICONS.sound : ICONS.mute;
  }

  enterWorld(world) {
    this.world = world;
    const era = world.era;
    this.el.style.setProperty('--era', era.color);
    this.el.classList.add('show');
    this.el.setAttribute('aria-hidden', 'false');
    this.relabel();
    this.setSound(audio.enabled);
    this.prompt(null);
    this.closeDialog();
    this.closeInfo(true);
    // cinematic title card
    const it = this.$('.hud-intro-title');
    it.querySelector('.hud-intro-kicker').textContent = t(era.range);
    it.querySelector('.hud-intro-name').textContent = t(era.name);
    it.querySelector('.hud-intro-sub').textContent = t(era.sub);
    it.querySelector('.hud-intro-skip').textContent = this.touch ? (getLang() === 'bn' ? 'লাফ বোতামে বাদ দিন' : 'Tap Jump to skip') : getLang() === 'bn' ? 'Space চেপে বাদ দিন' : 'Press Space to skip';
    const tl = gsap.timeline();
    tl.set(this.el.querySelectorAll('.hud-chip,.hud-compass,.hud-actions,.hud-progress,.hud-minimap,.touch-ui'), { autoAlpha: 0 });
    tl.fromTo(it, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 });
    tl.fromTo(it.querySelector('.hud-intro-name'), { y: 30, letterSpacing: '0.2em', autoAlpha: 0 }, { y: 0, letterSpacing: '0em', autoAlpha: 1, duration: 1.4, ease: 'power3.out' }, '<');
    tl.fromTo([it.querySelector('.hud-intro-kicker'), it.querySelector('.hud-intro-sub')], { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.15, duration: 0.8 }, '<0.3');
    tl.to(it, { autoAlpha: 0, duration: 0.8 }, '+=2.2');
    tl.to(this.el.querySelectorAll('.hud-chip,.hud-compass,.hud-actions,.hud-progress,.hud-minimap,.touch-ui'), { autoAlpha: 1, duration: 0.6, stagger: 0.06 });
    this.introTl = tl;
  }

  leaveWorld() {
    this.introTl?.kill();
    this.el.classList.remove('show');
    this.el.setAttribute('aria-hidden', 'true');
    this.closeDialog();
    this.closeInfo(true);
    this.$('.hud-bigmap').classList.remove('open');
    this.$('.hud-help').classList.remove('open');
    this.world = null;
  }

  showHint() {
    const h = this.$('.hud-hint');
    gsap.fromTo(h, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6 });
    gsap.to(h, { autoAlpha: 0, duration: 1, delay: 9 });
  }

  updateProgress(world) {
    const dots = this.$('.hud-progress-dots');
    dots.innerHTML = world.pois.map((p, i) => `<span class="${world.found.has(i) ? 'on' : ''}"></span>`).join('') + `<em>${num(world.found.size)}/${num(world.pois.length)}</em>`;
  }

  prompt(target) {
    const el = this.$('.hud-prompt');
    const key = target ? (target.kind === 'poi' ? 'p' + target.poi.idx : 'n' + target.agent.x.toFixed(0)) + getLang() : '';
    if (this.world?.talkingTo) {
      el.classList.remove('show');
      return;
    }
    if (key === this.promptKey) return;
    this.promptKey = key;
    if (!target) {
      el.classList.remove('show');
      return;
    }
    el.querySelector('kbd').textContent = this.touch ? '●' : 'E';
    if (target.kind === 'poi') {
      el.querySelector('.hud-prompt-verb').textContent = t(L.read);
      el.querySelector('.hud-prompt-what').textContent = t(target.poi.title);
    } else {
      el.querySelector('.hud-prompt-verb').textContent = t(L.talk);
      el.querySelector('.hud-prompt-what').textContent = target.agent.name ? t(target.agent.name) : '';
    }
    el.classList.add('show');
  }

  dialog(agent, line, silent = false) {
    const d = this.$('.hud-dialog');
    d.querySelector('.hud-dialog-name').textContent = agent.name ? t(agent.name) : '';
    const txt = d.querySelector('.hud-dialog-text');
    const words = t(agent.talk[line]).split(' ');
    txt.innerHTML = words.map((w) => `<span>${w}</span>`).join(' ');
    d.querySelector('.hud-dialog-hint').textContent = `${num(line + 1)}/${num(agent.talk.length)} · ${t(this.touch ? L.nextTouch : L.next)}`;
    d.classList.add('show');
    if (!silent) gsap.fromTo(txt.children, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, stagger: 0.035, duration: 0.3, ease: 'power2.out' });
    this.$('.hud-prompt').classList.remove('show');
    this.promptKey = '';
  }

  closeDialog() {
    this.$('.hud-dialog').classList.remove('show');
  }

  info(poi, world, silent = false) {
    const el = this.$('.hud-info');
    el.querySelector('.hud-info-kicker').textContent = `${t(L.discovered)} · ${num(poi.idx + 1)}/${num(world.pois.length)}`;
    el.querySelector('.hud-info-title').textContent = t(poi.title);
    el.querySelector('.hud-info-text').textContent = t(poi.text);
    this.infoOpen = poi;
    if (!el.classList.contains('open')) {
      el.classList.add('open');
      if (!silent) gsap.fromTo(el, { x: 40, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.55, ease: 'power3.out' });
      else gsap.set(el, { x: 0, autoAlpha: 1 });
    }
  }

  closeInfo(instant = false) {
    const el = this.$('.hud-info');
    this.infoOpen = null;
    if (!el.classList.contains('open')) return;
    el.classList.remove('open');
    if (instant) gsap.set(el, { autoAlpha: 0 });
    else gsap.to(el, { x: 40, autoAlpha: 0, duration: 0.35, ease: 'power2.in' });
  }

  toast(kind, world) {
    const el = this.$('.hud-toast');
    el.textContent = kind === 'complete' ? `★ ${t(L.complete)}` : kind;
    gsap.fromTo(el, { autoAlpha: 0, y: -16 }, { autoAlpha: 1, y: 0, duration: 0.5 });
    gsap.to(el, { autoAlpha: 0, duration: 0.8, delay: 4 });
    if (kind === 'complete') this.app.markComplete(world.def.id);
  }

  toggleHelp() {
    this.$('.hud-help').classList.toggle('open');
  }

  toggleBigMap(world) {
    const el = this.$('.hud-bigmap');
    el.classList.toggle('open');
    if (el.classList.contains('open') && world) this.drawBig(world);
  }

  _poiColor(world, i) {
    return world.found.has(i) ? '#7fe0a8' : '#ffcf6a';
  }

  drawMini(world) {
    const ctx = this.miniCtx, S = this.mini.width;
    const p = world.player;
    const range = 90; // metres from centre to edge
    const k = S / (range * 2);
    ctx.clearRect(0, 0, S, S);
    ctx.save();
    const src = world.minimap, ms = src.width;
    const toSrc = (v) => (v / world.size + 0.5) * ms;
    const sx = toSrc(p.x - range), sz = toSrc(p.z - range), sw = (range * 2 / world.size) * ms;
    ctx.globalAlpha = 0.95;
    ctx.drawImage(src, sx, sz, sw, sw, 0, 0, S, S);
    ctx.globalAlpha = 1;
    const toX = (x) => S / 2 + (x - p.x) * k, toZ = (z) => S / 2 + (z - p.z) * k;
    // people
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const a of world.crowd.agents) {
      const x = toX(a.x), z = toZ(a.z);
      if (x < 0 || z < 0 || x > S || z > S) continue;
      ctx.fillStyle = a.talk ? '#9fe3ff' : 'rgba(255,255,255,0.6)';
      ctx.fillRect(x - (a.talk ? 3 : 2), z - (a.talk ? 3 : 2), a.talk ? 6 : 4, a.talk ? 6 : 4);
    }
    // POIs
    world.pois.forEach((poi, i) => {
      let x = toX(poi.x), z = toZ(poi.z);
      const out = x < 10 || z < 10 || x > S - 10 || z > S - 10;
      if (out) {
        const ang = Math.atan2(z - S / 2, x - S / 2);
        x = S / 2 + Math.cos(ang) * (S / 2 - 14);
        z = S / 2 + Math.sin(ang) * (S / 2 - 14);
      }
      ctx.fillStyle = this._poiColor(world, i);
      ctx.beginPath();
      ctx.moveTo(x, z - 9); ctx.lineTo(x + 7, z); ctx.lineTo(x, z + 9); ctx.lineTo(x - 7, z); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    // player arrow
    ctx.translate(S / 2, S / 2);
    ctx.rotate(-p.yaw);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(11, 12); ctx.lineTo(0, 6); ctx.lineTo(-11, 12); ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  drawBig(world) {
    const ctx = this.bigCtx, S = this.big.width;
    const toX = (x) => (x / world.size + 0.5) * S;
    ctx.clearRect(0, 0, S, S);
    ctx.drawImage(world.minimap, 0, 0, S, S);
    const legend = [];
    world.pois.forEach((poi, i) => {
      const x = toX(poi.x), z = toX(poi.z);
      ctx.fillStyle = this._poiColor(world, i);
      ctx.beginPath(); ctx.arc(x, z, 15, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#1a1410';
      ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(num(i + 1), x, z + 1);
      legend.push(`<li class="${world.found.has(i) ? 'on' : ''}">${t(poi.title)}</li>`);
    });
    const p = world.player;
    ctx.save();
    ctx.translate(toX(p.x), toX(p.z));
    ctx.rotate(-p.yaw);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(15, 16); ctx.lineTo(0, 8); ctx.lineTo(-15, 16); ctx.closePath();
    ctx.stroke(); ctx.fill();
    ctx.restore();
    this.$('.hud-bigmap-legend').innerHTML = legend.join('');
  }

  updateWorld(world) {
    this.frame++;
    if (this.frame % 2 === 0) this.drawMini(world);
    if (this.$('.hud-bigmap').classList.contains('open') && this.frame % 10 === 0) this.drawBig(world);
    // compass
    const heading = -world.player.yaw;
    const track = this.$('.hud-compass-track');
    const W = track.clientWidth || 360;
    const items = [
      ['N', 0], ['NE', Math.PI / 4], ['E', Math.PI / 2], ['SE', (3 * Math.PI) / 4], ['S', Math.PI], ['SW', -(3 * Math.PI) / 4], ['W', -Math.PI / 2], ['NW', -Math.PI / 4],
    ];
    const bn = getLang() === 'bn';
    const BN = { N: 'উ', NE: 'উপূ', E: 'পূ', SE: 'দপূ', S: 'দ', SW: 'দপ', W: 'প', NW: 'উপ' };
    let html = '';
    const place = (b) => {
      let rel = b - heading;
      rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      if (Math.abs(rel) > Math.PI / 2) return null;
      return W / 2 + (rel / (Math.PI / 2)) * (W / 2);
    };
    for (const [lab, b] of items) {
      const x = place(b);
      if (x == null) continue;
      html += `<span class="cp ${lab.length === 1 ? 'major' : ''}" style="left:${x.toFixed(1)}px">${bn ? BN[lab] : lab}</span>`;
    }
    const p = world.player;
    world.pois.forEach((poi, i) => {
      const x = place(Math.atan2(poi.x - p.x, -(poi.z - p.z)));
      if (x == null) return;
      html += `<span class="cp poi ${world.found.has(i) ? 'found' : ''}" style="left:${x.toFixed(1)}px">◆</span>`;
    });
    if (html !== this._compassHtml) {
      track.innerHTML = html;
      this._compassHtml = html;
    }
  }
}
