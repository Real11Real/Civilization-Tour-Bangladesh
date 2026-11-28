// 2.5D collision world: oriented boxes & circles with vertical extents.
// A box is an obstacle when its top is above the player's step height, and
// a floor when the player can step onto it (stairs, terraces, platforms).

export class Collision {
  constructor(cell = 8) {
    this.cell = cell;
    this.grid = new Map();
    this.items = [];
    this.stamp = 0;
  }

  _key(ix, iz) {
    return (ix + 2048) * 4096 + (iz + 2048);
  }

  _insert(item, minX, minZ, maxX, maxZ) {
    const c = this.cell;
    for (let ix = Math.floor(minX / c); ix <= Math.floor(maxX / c); ix++)
      for (let iz = Math.floor(minZ / c); iz <= Math.floor(maxZ / c); iz++) {
        const k = this._key(ix, iz);
        let arr = this.grid.get(k);
        if (!arr) this.grid.set(k, (arr = []));
        arr.push(item);
      }
  }

  addBox(cx, cz, w, d, ry = 0, y0 = 0, y1 = 3, tag = null) {
    const cos = Math.cos(ry), sin = Math.sin(ry);
    const hw = w / 2, hd = d / 2;
    const ex = Math.abs(cos) * hw + Math.abs(sin) * hd;
    const ez = Math.abs(sin) * hw + Math.abs(cos) * hd;
    const item = { t: 0, cx, cz, hw, hd, cos, sin, y0, y1, tag, s: 0 };
    this.items.push(item);
    this._insert(item, cx - ex, cz - ez, cx + ex, cz + ez);
    return item;
  }

  addCircle(cx, cz, r, y0 = 0, y1 = 3, tag = null) {
    const item = { t: 1, cx, cz, r, y0, y1, tag, s: 0 };
    this.items.push(item);
    this._insert(item, cx - r, cz - r, cx + r, cz + r);
    return item;
  }

  query(x, z, r, out = []) {
    out.length = 0;
    this.stamp++;
    const c = this.cell;
    for (let ix = Math.floor((x - r) / c); ix <= Math.floor((x + r) / c); ix++)
      for (let iz = Math.floor((z - r) / c); iz <= Math.floor((z + r) / c); iz++) {
        const arr = this.grid.get(this._key(ix, iz));
        if (!arr) continue;
        for (const it of arr) {
          if (it.s === this.stamp) continue;
          it.s = this.stamp;
          out.push(it);
        }
      }
    return out;
  }

  _local(it, x, z) {
    const dx = x - it.cx, dz = z - it.cz;
    return [it.cos * dx - it.sin * dz, it.sin * dx + it.cos * dz];
  }

  /** Highest walkable surface under (x,z) that is reachable from feetY. */
  floorAt(x, z, feetY, stepUp = 0.55, margin = 0.18) {
    let best = -Infinity;
    const list = this.query(x, z, margin, this._tmp || (this._tmp = []));
    for (const it of list) {
      if (it.y1 > feetY + stepUp) continue;
      if (it.t === 0) {
        const [lx, lz] = this._local(it, x, z);
        if (Math.abs(lx) <= it.hw + margin && Math.abs(lz) <= it.hd + margin && it.y1 > best) best = it.y1;
      } else if (Math.hypot(x - it.cx, z - it.cz) <= it.r + margin && it.y1 > best) best = it.y1;
    }
    return best;
  }

  /** Push a circle (pos.x,pos.z) out of obstacles. Returns true if collided. */
  resolve(pos, radius, feetY, stepUp = 0.55, height = 1.75) {
    let hit = false;
    const list = this.query(pos.x, pos.z, radius + 0.5, this._tmp2 || (this._tmp2 = []));
    for (let pass = 0; pass < 2; pass++) {
      for (const it of list) {
        if (it.y1 <= feetY + stepUp || it.y0 >= feetY + height) continue;
        if (it.t === 1) {
          const dx = pos.x - it.cx, dz = pos.z - it.cz;
          const d = Math.hypot(dx, dz), min = it.r + radius;
          if (d < min) {
            const k = d > 1e-5 ? (min - d) / d : 0;
            pos.x += d > 1e-5 ? dx * k : min;
            pos.z += dz * k;
            hit = true;
          }
          continue;
        }
        const [lx, lz] = this._local(it, pos.x, pos.z);
        const qx = Math.max(-it.hw, Math.min(it.hw, lx));
        const qz = Math.max(-it.hd, Math.min(it.hd, lz));
        let ox = lx - qx, oz = lz - qz;
        const d = Math.hypot(ox, oz);
        let px = 0, pz = 0;
        if (d > 1e-6) {
          if (d >= radius) continue;
          const k = (radius - d) / d;
          px = ox * k;
          pz = oz * k;
        } else {
          const penX = it.hw - Math.abs(lx), penZ = it.hd - Math.abs(lz);
          if (penX < penZ) px = Math.sign(lx || 1) * (penX + radius);
          else pz = Math.sign(lz || 1) * (penZ + radius);
        }
        // local -> world
        pos.x += it.cos * px + it.sin * pz;
        pos.z += -it.sin * px + it.cos * pz;
        hit = true;
      }
    }
    return hit;
  }

  /** True if any obstacle body overlaps the point (used for scattering props). */
  occupied(x, z, r = 0.5, yMin = 0.2) {
    const list = this.query(x, z, r + 0.5, this._tmp3 || (this._tmp3 = []));
    for (const it of list) {
      if (it.y1 < yMin) continue;
      if (it.t === 1) {
        if (Math.hypot(x - it.cx, z - it.cz) < it.r + r) return true;
      } else {
        const [lx, lz] = this._local(it, x, z);
        if (Math.abs(lx) < it.hw + r && Math.abs(lz) < it.hd + r) return true;
      }
    }
    return false;
  }
}
