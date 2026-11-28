// First-person controller: WASD/arrow keys + mouse (pointer lock or drag),
// touch joystick + drag-look on mobile, jumping, stairs, head-bob, footsteps.
import { clamp } from '../core/util.js';
import { audio } from '../core/audio.js';

export class Player {
  constructor(world, camera, canvas) {
    this.world = world;
    this.camera = camera;
    this.canvas = canvas;
    this.x = 0;
    this.z = 0;
    this.feet = 0;
    this.vy = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.radius = 0.32;
    this.eye = 1.62;
    this.walk = 2.7;
    this.run = 5.6;
    this.keys = new Set();
    this.enabled = false;
    this.bob = 0;
    this.lastStep = 0;
    this.grounded = true;
    this.touchMove = { x: 0, y: 0 };
    this.touchRun = false;
    this.dragging = false;
    this.speedNow = 0;
    this.sens = 0.0022;
    this._handlers = [];
    this._bind();
  }

  _on(target, ev, fn, opts) {
    target.addEventListener(ev, fn, opts);
    this._handlers.push([target, ev, fn, opts]);
  }

  _bind() {
    this._on(window, 'keydown', (e) => {
      if (!this.enabled) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      this.keys.add(e.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (e.code === 'Space' && this.grounded) {
        this.vy = 4.3;
        this.grounded = false;
      }
    });
    this._on(window, 'keyup', (e) => this.keys.delete(e.code));
    this._on(window, 'blur', () => this.keys.clear());
    this._on(document, 'mousemove', (e) => {
      if (!this.enabled) return;
      if (document.pointerLockElement === this.canvas || this.dragging) {
        const k = document.pointerLockElement === this.canvas ? 1 : 1.6;
        this.look(e.movementX * k, e.movementY * k);
      }
    });
    this._on(this.canvas, 'mousedown', (e) => {
      if (!this.enabled || e.button !== 0) return;
      this.dragging = true;
      if (!this.noLock && document.pointerLockElement !== this.canvas) {
        try {
          const p = this.canvas.requestPointerLock?.();
          if (p && p.catch) p.catch(() => (this.noLock = true));
        } catch {
          this.noLock = true;
        }
      }
    });
    this._on(window, 'mouseup', () => (this.dragging = false));
    // touch look on right half (left half is the joystick, handled by HUD)
    let lookId = null, lx = 0, ly = 0;
    this._on(this.canvas, 'touchstart', (e) => {
      if (!this.enabled) return;
      for (const t of e.changedTouches) {
        if (lookId === null) {
          lookId = t.identifier;
          lx = t.clientX;
          ly = t.clientY;
        }
      }
    }, { passive: true });
    this._on(this.canvas, 'touchmove', (e) => {
      if (!this.enabled) return;
      for (const t of e.changedTouches) {
        if (t.identifier === lookId) {
          this.look((t.clientX - lx) * 2.2, (t.clientY - ly) * 2.2);
          lx = t.clientX;
          ly = t.clientY;
        }
      }
      e.preventDefault();
    }, { passive: false });
    const end = (e) => {
      for (const t of e.changedTouches) if (t.identifier === lookId) lookId = null;
    };
    this._on(this.canvas, 'touchend', end);
    this._on(this.canvas, 'touchcancel', end);
  }

  look(dx, dy) {
    this.yaw -= dx * this.sens;
    this.pitch = clamp(this.pitch - dy * this.sens, -1.45, 1.45);
  }

  place(x, z, yaw = 0) {
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.pitch = -0.04;
    this.feet = this.world.terrainAt(x, z);
    const f = this.world.col.floorAt(x, z, this.feet, 0.6);
    if (f > this.feet) this.feet = f;
    this.vy = 0;
    this.camFeet = this.feet;
    this.applyCamera(0);
  }

  get forward() {
    return [-Math.sin(this.yaw), -Math.cos(this.yaw)];
  }

  _canStand(x, z) {
    const w = this.world;
    if (Math.abs(x) > w.bound || Math.abs(z) > w.bound) return false;
    const terrain = w.terrainAt(x, z);
    if (terrain < w.waterLevel - 0.55) {
      const fl = w.col.floorAt(x, z, this.feet, 0.6);
      if (fl < w.waterLevel - 0.2) return false;
    }
    return true;
  }

  update(dt) {
    if (!this.enabled) {
      this.applyCamera(dt);
      return;
    }
    const k = this.keys;
    let mx = 0, mz = 0;
    if (k.has('KeyW') || k.has('ArrowUp')) mz += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) mz -= 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;
    mx += this.touchMove.x;
    mz += this.touchMove.y;
    const len = Math.hypot(mx, mz);
    if (len > 1) {
      mx /= len;
      mz /= len;
    }
    const running = k.has('ShiftLeft') || k.has('ShiftRight') || this.touchRun;
    const speed = (running ? this.run : this.walk) * Math.min(1, len);
    this.speedNow += (speed - this.speedNow) * Math.min(1, dt * 8);
    const [fx, fz] = this.forward;
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    let dx = (fx * mz + rx * mx) * this.speedNow * dt;
    let dz = (fz * mz + rz * mx) * this.speedNow * dt;
    if (len < 0.01) dx = dz = 0;
    // move with axis fallback for sliding
    const tryMove = (nx, nz) => {
      if (!this._canStand(nx, nz)) return false;
      const pos = { x: nx, z: nz };
      this.world.col.resolve(pos, this.radius, this.feet, 0.55, 1.75);
      if (!this._canStand(pos.x, pos.z)) return false;
      this.x = pos.x;
      this.z = pos.z;
      return true;
    };
    if (dx || dz) {
      if (!tryMove(this.x + dx, this.z + dz)) if (!tryMove(this.x + dx, this.z)) tryMove(this.x, this.z + dz);
    } else {
      const pos = { x: this.x, z: this.z };
      this.world.col.resolve(pos, this.radius, this.feet, 0.55, 1.75);
      this.x = pos.x;
      this.z = pos.z;
    }
    // vertical
    const terrain = this.world.terrainAt(this.x, this.z);
    const floor = this.world.col.floorAt(this.x, this.z, this.feet, 0.55);
    const ground = Math.max(terrain, floor);
    this.vy -= 13 * dt;
    this.feet += this.vy * dt;
    if (this.feet <= ground) {
      if (!this.grounded && this.vy < -3) audio.footstep(this.surface(), true);
      this.feet = ground;
      this.vy = 0;
      this.grounded = true;
    } else if (this.grounded && this.vy <= 0 && this.feet - ground < 0.4) {
      this.feet = ground; // stick to slopes & stairs going down
      this.vy = 0;
    } else if (this.feet - ground > 0.05) this.grounded = false;
    // head bob & steps
    const moving = this.speedNow > 0.3 && this.grounded;
    if (moving) {
      this.bob += dt * this.speedNow * 2.3;
      const step = Math.floor(this.bob / Math.PI);
      if (step !== this.lastStep) {
        this.lastStep = step;
        audio.footstep(this.surface(), running);
      }
    }
    this.applyCamera(dt, moving);
  }

  surface() {
    const w = this.world;
    if (w.terrainAt(this.x, this.z) < w.waterLevel) return 'water';
    if (w.col.floorAt(this.x, this.z, this.feet, 0.1) > -Infinity) return 'stone';
    return 'dirt';
  }

  applyCamera(dt, moving = false) {
    const c = this.camera;
    if (this.camFeet == null) this.camFeet = this.feet;
    this.camFeet += (this.feet - this.camFeet) * Math.min(1, dt * 14);
    if (Math.abs(this.feet - this.camFeet) > 2) this.camFeet = this.feet;
    const bobY = moving ? Math.sin(this.bob * 2) * 0.035 : 0;
    const bobX = moving ? Math.cos(this.bob) * 0.02 : 0;
    c.position.set(this.x + Math.cos(this.yaw) * bobX, this.camFeet + this.eye + bobY, this.z - Math.sin(this.yaw) * bobX);
    c.rotation.order = 'YXZ';
    c.rotation.y = this.yaw;
    c.rotation.x = this.pitch;
    c.rotation.z = 0;
  }

  dispose() {
    for (const [t, ev, fn, opts] of this._handlers) t.removeEventListener(ev, fn, opts);
    this._handlers = [];
    if (document.pointerLockElement) document.exitPointerLock?.();
  }
}
