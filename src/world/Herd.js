// Instanced quadrupeds: cows/bullocks, goats, dogs, horses, elephants, ducks.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { colorize } from './Builder.js';
import { getVColor } from './materials.js';
import { angleLerp, rng } from '../core/util.js';

const g = (geo, c = '#ffffff') => colorize(geo, c);

const SPECIES = {
  cow: { len: 1.6, hip: 0.85, legLen: 0.82, legR: 0.07, body: [0.5, 0.55, 1.6], neck: 0.5, head: [0.26, 0.3, 0.42], horns: true, colors: ['#d8d0c0', '#8a6a4a', '#5a4434', '#efe8dc', '#a88a68'], speed: 0.8, tail: 0.6 },
  goat: { len: 0.8, hip: 0.5, legLen: 0.48, legR: 0.035, body: [0.28, 0.34, 0.8], neck: 0.25, head: [0.13, 0.17, 0.28], horns: true, colors: ['#2a2420', '#efe8dc', '#7a5a3a'], speed: 0.9, tail: 0.15 },
  dog: { len: 0.75, hip: 0.45, legLen: 0.42, legR: 0.035, body: [0.24, 0.28, 0.72], neck: 0.2, head: [0.13, 0.15, 0.27], colors: ['#b58a5a', '#d9b98a', '#3a2c22', '#8a6a4a'], speed: 1.6, tail: 0.3 },
  horse: { len: 1.8, hip: 1.15, legLen: 1.1, legR: 0.06, body: [0.5, 0.6, 1.7], neck: 0.85, head: [0.2, 0.28, 0.6], colors: ['#5a3a24', '#2a1e18', '#8a6a4a', '#d8d0c0'], speed: 1.8, tail: 0.8, mane: true },
  elephant: { len: 3.4, hip: 1.6, legLen: 1.5, legR: 0.26, body: [1.25, 1.4, 3.2], neck: 0.25, head: [0.65, 0.8, 0.8], trunk: true, ears: true, colors: ['#6e6a66', '#7a7470'], speed: 1.0, tail: 0.9 },
};

function build(sp) {
  const d = SPECIES[sp];
  const [bw, bh, bl] = d.body;
  const body = [g(new THREE.CapsuleGeometry(bw * 0.5, bl - bw, 4, 10).rotateX(Math.PI / 2).scale(1, bh / bw, 1).translate(0, 0, 0))];
  if (d.mane) body.push(g(new THREE.BoxGeometry(0.08, 0.3, 0.8).translate(0, bh * 0.45, bl * 0.35), '#1d1612'));
  const head = [];
  // neck + head in head frame (origin at front-top of body)
  head.push(g(new THREE.CylinderGeometry(bw * 0.22, bw * 0.3, d.neck + 0.1, 8).rotateX(-0.9).translate(0, d.neck * 0.3, d.neck * 0.25)));
  const [hw, hh, hl] = d.head;
  head.push(g(new THREE.BoxGeometry(hw, hh, hl).translate(0, d.neck * 0.62, d.neck * 0.5 + hl * 0.45)));
  head.push(g(new THREE.SphereGeometry(0.02 + hw * 0.08, 5, 4).translate(hw * 0.5, d.neck * 0.68, d.neck * 0.5 + hl * 0.25), '#111'));
  head.push(g(new THREE.SphereGeometry(0.02 + hw * 0.08, 5, 4).translate(-hw * 0.5, d.neck * 0.68, d.neck * 0.5 + hl * 0.25), '#111'));
  if (d.horns) {
    head.push(g(new THREE.ConeGeometry(hw * 0.12, hh * 0.9, 5).rotateZ(-0.6).translate(hw * 0.5, d.neck * 0.62 + hh * 0.6, d.neck * 0.5 + hl * 0.1), '#d8cbb0'));
    head.push(g(new THREE.ConeGeometry(hw * 0.12, hh * 0.9, 5).rotateZ(0.6).translate(-hw * 0.5, d.neck * 0.62 + hh * 0.6, d.neck * 0.5 + hl * 0.1), '#d8cbb0'));
  }
  if (d.trunk) {
    for (let i = 0; i < 5; i++) {
      head.push(g(new THREE.CylinderGeometry(0.16 - i * 0.022, 0.18 - i * 0.022, 0.4, 8).translate(0, d.neck * 0.62 - hh * 0.3 - i * 0.33, d.neck * 0.5 + hl * 0.9 + i * 0.05)));
    }
    head.push(g(new THREE.ConeGeometry(0.06, 0.5, 5).rotateX(1.9).translate(0.25, d.neck * 0.5 - 0.2, d.neck * 0.5 + hl * 0.9), '#efe6d6'));
    head.push(g(new THREE.ConeGeometry(0.06, 0.5, 5).rotateX(1.9).translate(-0.25, d.neck * 0.5 - 0.2, d.neck * 0.5 + hl * 0.9), '#efe6d6'));
  }
  if (d.ears) {
    head.push(g(new THREE.CircleGeometry(0.55, 10).rotateY(1.3).translate(hw * 0.55, d.neck * 0.62, d.neck * 0.5 + hl * 0.1)));
    head.push(g(new THREE.CircleGeometry(0.55, 10).rotateY(-1.3).translate(-hw * 0.55, d.neck * 0.62, d.neck * 0.5 + hl * 0.1)));
  }
  const leg = g(new THREE.CylinderGeometry(d.legR, d.legR * 0.85, d.legLen, 6).translate(0, -d.legLen / 2, 0));
  const hoof = g(new THREE.CylinderGeometry(d.legR * 1.05, d.legR * 1.1, d.legLen * 0.08, 6).translate(0, -d.legLen * 0.96, 0), '#2a221c');
  const tail = g(new THREE.CylinderGeometry(0.015 + d.legR * 0.2, 0.01, d.tail, 4).translate(0, -d.tail / 2, 0));
  return {
    d,
    body: mergeGeometries(body),
    head: mergeGeometries(head),
    leg: mergeGeometries([leg, hoof]),
    tail,
  };
}

const _B = new THREE.Matrix4(), _L = new THREE.Matrix4(), _M = new THREE.Matrix4();
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const ONE = new THREE.Vector3(1, 1, 1);

function loc(x, y, z, rx = 0, ry = 0, rz = 0) {
  _e.set(rx, ry, rz);
  _q.setFromEuler(_e);
  return _L.compose(_p.set(x, y, z), _q, ONE);
}

export class Herd {
  constructor(world) {
    this.world = world;
    this.animals = [];
    this.ims = {};
    this.r = rng((world.def.seed || 3) * 7 + 1);
  }

  /** behaviour: {type:'graze', x,z,r} | {type:'stand'} | attached by a vehicle */
  add(species, x, z, { behavior = { type: 'graze', x, z, r: 6 }, yaw, color, scale = 1 } = {}) {
    const d = SPECIES[species];
    const a = {
      sp: species, x, z, y: this.world.groundAt(x, z), yaw: yaw ?? this.r() * 6.28,
      color: color || d.colors[Math.floor(this.r() * d.colors.length)],
      s: scale * (0.9 + this.r() * 0.2), b: behavior, t: this.r() * 50, phase: 0, wait: this.r() * 4, target: null,
      headPitch: 0, attached: null,
    };
    this.animals.push(a);
    return a;
  }

  finalize(scene) {
    const bySp = {};
    for (const a of this.animals) (bySp[a.sp] = bySp[a.sp] || []).push(a);
    const mat = getVColor('animal', { roughness: 0.9 });
    const c = new THREE.Color();
    for (const [sp, list] of Object.entries(bySp)) {
      const geo = build(sp);
      const mk = (geom, n) => {
        const im = new THREE.InstancedMesh(geom, mat, n);
        im.castShadow = true;
        im.receiveShadow = true;
        im.frustumCulled = false;
        scene.add(im);
        return im;
      };
      const set = { d: geo.d, list, body: mk(geo.body, list.length), head: mk(geo.head, list.length), leg: mk(geo.leg, list.length * 4), tail: mk(geo.tail, list.length) };
      list.forEach((a, i) => {
        c.set(a.color);
        set.body.setColorAt(i, c);
        set.head.setColorAt(i, c);
        set.tail.setColorAt(i, c);
        for (let k = 0; k < 4; k++) set.leg.setColorAt(i * 4 + k, c);
      });
      [set.body, set.head, set.leg, set.tail].forEach((im) => (im.instanceColor.needsUpdate = true));
      this.ims[sp] = set;
    }
  }

  update(dt, player) {
    for (const a of this.animals) {
      const d = SPECIES[a.sp];
      a.t += dt;
      let moving = false, speed = 0;
      if (a.attached) {
        moving = a.attached.moving;
        speed = a.attached.speed || d.speed;
      } else if (a.b.type === 'graze') {
        if (a.wait > 0) {
          a.wait -= dt;
          a.headPitch += ((Math.sin(a.t * 0.3) > -0.2 ? 0.9 : 0) - a.headPitch) * dt * 2;
        } else {
          if (!a.target) {
            const ang = this.r() * 6.28, rr = Math.sqrt(this.r()) * a.b.r;
            a.target = [a.b.x + Math.cos(ang) * rr, a.b.z + Math.sin(ang) * rr];
          }
          const dx = a.target[0] - a.x, dz = a.target[1] - a.z;
          const dist = Math.hypot(dx, dz);
          speed = d.speed * 0.5;
          if (player && Math.hypot(player.x - a.x, player.z - a.z) < 1.6) speed = 0;
          if (dist < 0.3) {
            a.target = null;
            a.wait = 3 + this.r() * 8;
          } else if (speed > 0) {
            a.x += (dx / dist) * speed * dt;
            a.z += (dz / dist) * speed * dt;
            a.yaw = angleLerp(a.yaw, Math.atan2(dx, dz), dt * 3);
            moving = true;
          }
          a.headPitch += (0 - a.headPitch) * dt * 3;
        }
        a.y += (this.world.groundAt(a.x, a.z) - a.y) * Math.min(1, dt * 8);
      }
      if (moving) a.phase += dt * speed * 5 / Math.max(0.5, d.legLen);
      a.moving = moving;
    }
    this._write();
  }

  _write() {
    for (const set of Object.values(this.ims)) {
      const d = set.d;
      set.list.forEach((a, i) => {
        _e.set(0, a.yaw, 0);
        _q.setFromEuler(_e);
        const bob = a.moving ? Math.abs(Math.sin(a.phase)) * 0.03 * d.hip : 0;
        _B.compose(_p.set(a.x, a.y + bob, a.z), _q, _s.set(a.s, a.s, a.s));
        _M.multiplyMatrices(_B, loc(0, d.hip + d.body[1] * 0.35, 0));
        set.body.setMatrixAt(i, _M);
        const swing = Math.sin(a.t * 0.8) * 0.15;
        _M.multiplyMatrices(_B, loc(0, d.hip + d.body[1] * 0.55, d.body[2] * 0.42, a.headPitch, swing * (a.moving ? 0.3 : 1), 0));
        set.head.setMatrixAt(i, _M);
        _M.multiplyMatrices(_B, loc(0, d.hip + d.body[1] * 0.6, -d.body[2] * 0.48, 0.3, 0, Math.sin(a.t * 2.3) * 0.25));
        set.tail.setMatrixAt(i, _M);
        const lx = d.body[0] * 0.32, lz = d.body[2] * 0.36;
        const legs = [[lx, lz, 0], [-lx, lz, Math.PI], [lx, -lz, Math.PI], [-lx, -lz, 0]];
        legs.forEach(([x, z, off], k) => {
          const sw = a.moving ? Math.sin(a.phase + off) * 0.45 : 0;
          _M.multiplyMatrices(_B, loc(x, d.hip, z, sw));
          set.leg.setMatrixAt(i * 4 + k, _M);
        });
      });
      set.body.instanceMatrix.needsUpdate = set.head.instanceMatrix.needsUpdate = set.leg.instanceMatrix.needsUpdate = set.tail.instanceMatrix.needsUpdate = true;
    }
  }
}
