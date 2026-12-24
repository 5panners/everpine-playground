// Collision world (signed distance functions) and the character controller. No rendering, so tests run it in node.
import * as THREE from 'three';

const CELL = 5;
const key = (x, y, z) => (x + 512) + (y + 512) * 1024 + (z + 512) * 1048576;
const _m = new THREE.Matrix4(), _v = new THREE.Vector3();

function pack(m, out) { const e = m.elements; out[0] = e[0]; out[1] = e[4]; out[2] = e[8]; out[3] = e[12]; out[4] = e[1]; out[5] = e[5]; out[6] = e[9]; out[7] = e[13]; out[8] = e[2]; out[9] = e[6]; out[10] = e[10]; out[11] = e[14]; return out; }
function bound(c) {
  if (c.t === 'box' || c.t === 'ell') return Math.hypot(c.a, c.b, c.c);
  if (c.t === 'cyl') return Math.hypot(c.a, c.c);
  if (c.t === 'cone') return Math.hypot(Math.max(c.a, c.b), c.c);
  if (c.t === 'cap') return c.a + c.c;
  if (c.t === 'tor') return c.a + c.b;
  return c.a;
}

function sdf(c, wx, wy, wz) {
  const i = c.inv, x = i[0] * wx + i[1] * wy + i[2] * wz + i[3], y = i[4] * wx + i[5] * wy + i[6] * wz + i[7], z = i[8] * wx + i[9] * wy + i[10] * wz + i[11];
  switch (c.t) {
    case 'box': {
      const qx = Math.abs(x) - c.a, qy = Math.abs(y) - c.b, qz = Math.abs(z) - c.c;
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0);
    }
    case 'cyl': { const dr = Math.hypot(x, z) - c.a, dy = Math.abs(y) - c.c; return Math.min(Math.max(dr, dy), 0) + Math.hypot(Math.max(dr, 0), Math.max(dy, 0)); }
    case 'cone': {
      const h = c.c, r1 = c.a, r2 = c.b, qx = Math.hypot(x, z), qy = y;
      const k2x = r2 - r1, k2y = 2 * h, cax = qx - Math.min(qx, qy < 0 ? r1 : r2), cay = Math.abs(qy) - h;
      const t = Math.min(1, Math.max(0, ((r2 - qx) * k2x + (h - qy) * k2y) / (k2x * k2x + k2y * k2y)));
      const cbx = qx - r2 + k2x * t, cby = qy - h + k2y * t, s = cbx < 0 && cay < 0 ? -1 : 1;
      return s * Math.sqrt(Math.min(cax * cax + cay * cay, cbx * cbx + cby * cby));
    }
    case 'sph': return Math.hypot(x, y, z) - c.a;
    case 'ell': {
      const k0 = Math.hypot(x / c.a, y / c.b, z / c.c), k1 = Math.hypot(x / (c.a * c.a), y / (c.b * c.b), z / (c.c * c.c));
      return k1 < 1e-5 ? -Math.min(c.a, c.b, c.c) : k0 * (k0 - 1) / k1;
    }
    case 'tor': return Math.hypot(Math.hypot(x, z) - c.a, y) - c.b;
    case 'cap': return Math.hypot(x, y - Math.max(-c.c, Math.min(c.c, y)), z) - c.a;
  }
}

export function moverMatrix(mv, t, out) {
  const a = mv.a; out.identity();
  if (a.type === 'lin') { const s = .5 - .5 * Math.cos((t / a.T + (a.ph || 0)) * Math.PI * 2), q = s * s * (3 - 2 * s); out.makeTranslation(a.d[0] * q, a.d[1] * q, a.d[2] * q); }
  else if (a.type === 'spin') out.makeRotationY(t * a.w + (a.ph || 0));
  else if (a.type === 'swing') {
    const an = Math.sin((t / a.T + (a.ph || 0)) * Math.PI * 2) * a.amp;
    out.makeTranslation(0, a.h, 0).multiply(_m.identity()[a.axis === 'x' ? 'makeRotationX' : 'makeRotationZ'](an)).multiply(_m.makeTranslation(0, -a.h, 0));
  } else if (a.type === 'bob') { out.makeRotationY(Math.sin(t * .5 + (a.ph || 0)) * (a.yaw || 0)); out.elements[13] = Math.sin(t * Math.PI * 2 / a.T + (a.ph || 0)) * a.amp; }
  else if (a.type === 'orbit') { const an = t * Math.PI * 2 / a.T + (a.ph || 0); out.makeRotationY(-an); out.setPosition(Math.cos(an) * a.R, a.y + Math.sin(an * 3) * (a.wave || 0), Math.sin(an) * a.R); }
  return out.premultiply(mv.base);
}

export class World {
  constructor(cols, movers, ground, zones = []) {
    this.grid = new Map(); this.movers = movers; this.ground = ground; this.zones = zones; this.stamp = 0; this.dyn = [];
    for (const c of cols) this.add(c);
    this.prepare(movers);
    this.tick(0); this.tick(0);
  }
  add(c) {
    c.inv = pack(_m.copy(c.m).invert(), new Float64Array(12)); c.br = bound(c); c.stamp = 0;
    const e = c.m.elements; c.x = e[12]; c.y = e[13]; c.z = e[14];
    const lo = v => Math.floor((v - c.br) / CELL), hi = v => Math.floor((v + c.br) / CELL);
    for (let x = lo(c.x); x <= hi(c.x); x++) for (let y = lo(c.y); y <= hi(c.y); y++) for (let z = lo(c.z); z <= hi(c.z); z++) {
      const k = key(x, y, z); let l = this.grid.get(k); if (!l) this.grid.set(k, l = []); l.push(c);
    }
  }
  prepare(movers) {
    for (const m of movers) {
      m.mat = new THREE.Matrix4(); m.prev = new THREE.Matrix4(); m.prevInv = new THREE.Matrix4(); m.br = 0;
      for (const c of m.cols) { c.li = c.m.clone().invert(); c.inv = new Float64Array(12); c.br = bound(c); c.mover = m; const e = c.m.elements; m.br = Math.max(m.br, Math.hypot(e[12], e[13], e[14]) + c.br); }
    }
  }
  // take out every collider marked as belonging to a climb, and put another climb's in
  setLevel(cols, movers, zones, t) {
    for (const [k, l] of this.grid) { const keep = l.filter(c => !c.level); if (keep.length !== l.length) this.grid.set(k, keep); }
    for (const c of cols) { c.level = true; this.add(c); }
    this.movers = movers; this.zones = zones; this.prepare(movers); this.tick(t); this.tick(t);
  }
  tick(t) {
    for (const m of this.movers) { m.prev.copy(m.mat); moverMatrix(m, t, m.mat); m.fresh = false; }
  }
  near(x, y, z, r, out = []) {
    out.length = 0; const st = ++this.stamp;
    const f = v => Math.floor(v / CELL);
    for (let i = f(x - r); i <= f(x + r); i++) for (let j = f(y - r); j <= f(y + r); j++) for (let k = f(z - r); k <= f(z + r); k++) {
      const l = this.grid.get(key(i, j, k)); if (!l) continue;
      for (const c of l) if (c.stamp !== st) { c.stamp = st; if (Math.hypot(c.x - x, c.y - y, c.z - z) < c.br + r) out.push(c); }
    }
    for (const m of this.movers) {
      const e = m.mat.elements;
      if (!m.cols.length || Math.hypot(e[12] - x, e[13] - y, e[14] - z) > m.br + r + 1) continue;
      if (!m.fresh) { m.fresh = true; m.prevInv.copy(m.prev).invert(); const mi = _m.copy(m.mat).invert(); for (const c of m.cols) pack(new THREE.Matrix4().multiplyMatrices(c.li, mi), c.inv); }
      for (const c of m.cols) out.push(c);
    }
    for (const c of this.dyn) if (Math.hypot(c.x - x, c.y - y, c.z - z) < 1 + r) out.push(c);
    return out;
  }
  dist(l, x, y, z) {
    let d = (y - this.ground(x, z)) * .9, hit = null;
    for (const c of l) { const s = sdf(c, x, y, z); if (s < d) { d = s; hit = c; } }
    this.hit = hit; return d;
  }
  // sphere-trace straight down; returns surface y or null
  down(l, x, y, z, max) {
    let t = 0;
    for (let i = 0; i < 60; i++) { const d = this.dist(l, x, y - t, z); if (d < .008) return y - t; t += Math.max(d, .008); if (t > max) return null; }
    return y - t;
  }
  ray(l, o, d, max, r) {
    let t = 0;
    for (let i = 0; i < 40; i++) { const s = this.dist(l, o.x + d.x * t, o.y + d.y * t, o.z + d.z * t) - r; if (s < .02) return t; t += s; if (t > max) return max; }
    return t;
  }
}

function grad(c, x, y, z, o) {
  const e = .002, a = sdf(c, x + e, y - e, z - e), b = sdf(c, x - e, y - e, z + e), d = sdf(c, x - e, y + e, z - e), f = sdf(c, x + e, y + e, z + e);
  o.set(a - b - d + f, -a - b + d + f, -a + b - d + f); const l = o.length(); return l > 1e-9 ? o.multiplyScalar(1 / l) : o.set(0, 1, 0);
}

export const R = .36, HEAD = .86; // sphere radius, centre of upper sphere above the feet
export const TUNE = { walk: 5.8, sprint: 8.4, jump: 10.2, gUp: 24, gDown: 31, gCut: 50, reach: 1.25 };
const H = 1 / 120, n = new THREE.Vector3(), OFF = [R, HEAD];

export class Player {
  constructor() { this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.cands = []; this.events = []; this.reset(this.pos); }
  reset(p, yaw = 0) {
    this.pos.copy(p); this.vel.set(0, 0, 0); this.yaw = yaw; this.grounded = false; this.on = null; this.coyote = 0; this.buffer = 0; this.air = 0;
    this.mantle = null; this.jumping = false; this.ice = 0; this.wall = null; this.plat = new THREE.Vector3(); this.acc = 0; this.stun = 0; this.inWind = false;
  }
  // inp: {x,z} wish direction in world space (length<=1), jump (edge), held, sprint
  update(dt, inp, w) {
    const m = this.on && this.on.mover;
    if (m) {
      if (!m.fresh) w.near(this.pos.x, this.pos.y, this.pos.z, 3, this.cands);
      const o = _v.copy(this.pos); this.pos.applyMatrix4(m.prevInv).applyMatrix4(m.mat);
      this.plat.subVectors(this.pos, o).multiplyScalar(1 / Math.max(dt, .004));
      const d = _m.multiplyMatrices(m.mat, m.prevInv).elements; this.yaw += Math.atan2(d[8], d[10]); this.carryYaw = Math.atan2(d[8], d[10]);
      if (this.mantle) { this.mantle.from.applyMatrix4(m.prevInv).applyMatrix4(m.mat); this.mantle.to.applyMatrix4(m.prevInv).applyMatrix4(m.mat); }
    } else { this.carryYaw = 0; if (this.grounded) this.plat.set(0, 0, 0); }
    if (inp.jump) this.buffer = .14;
    w.near(this.pos.x, this.pos.y + .6, this.pos.z, 3.4, this.cands);
    this.acc += dt; let k = 0;
    while (this.acc >= H && k++ < 12) { this.acc -= H; this.sub(H, inp, w); }
    if (k >= 12) this.acc = 0;
  }
  sub(h, inp, w) {
    const p = this.pos, v = this.vel, l = this.cands;
    if (this.mantle) {
      const a = this.mantle; a.t += h / a.dur; const t = Math.min(1, a.t), up = Math.min(1, t * 1.5), f = Math.max(0, t * 1.8 - .8);
      p.set(a.from.x + (a.to.x - a.from.x) * f, a.from.y + (a.to.y - a.from.y) * (1 - (1 - up) ** 2), a.from.z + (a.to.z - a.from.z) * f);
      if (t >= 1) { this.mantle = null; this.grounded = true; this.coyote = .1; v.set(inp.x * 3, 0, inp.z * 3); } return;
    }
    this.buffer -= h; this.coyote -= h; this.stun -= h;
    const wl = Math.hypot(inp.x, inp.z), sp = (inp.sprint ? TUNE.sprint : TUNE.walk);
    const tx = inp.x * sp, tz = inp.z * sp, ice = this.ice > 0 && this.grounded;
    let ac = this.grounded ? (ice ? 13 : (wl > .05 ? 62 : 52)) : (wl > .05 ? 24 : 5);
    if (this.stun > 0) ac *= .12;
    const dx = tx - v.x, dz = tz - v.z, dl = Math.hypot(dx, dz), s = dl > 0 ? Math.min(1, ac * h / dl) : 0;
    v.x += dx * s; v.z += dz * s;
    if (this.buffer > 0 && this.coyote > 0) {
      this.buffer = 0; this.coyote = 0; this.grounded = false; this.jumping = true;
      v.y = TUNE.jump + Math.max(0, this.plat.y); v.x += this.plat.x; v.z += this.plat.z; this.on = null; this.events.push('jump');
    }
    this.inWind = false;
    for (const z of w.zones) if (p.y > z.y - 1 && p.y < z.y + z.h && Math.hypot(p.x - z.x, p.z - z.z) < z.r) { this.inWind = true; v.y += Math.min(z.v - v.y, 60 * h); this.grounded = false; this.on = null; if (this.jumping && v.y > 0) this.jumping = false; }
    if (!this.grounded && !this.inWind) v.y = Math.max(-48, v.y - (v.y > 0 ? (this.jumping && !inp.held ? TUNE.gCut : TUNE.gUp) : TUNE.gDown) * h);
    if (v.y <= 0) this.jumping = false;
    const was = this.grounded, fall = v.y; let wx = 0, wz = 0;
    p.x += v.x * h; p.y += v.y * h; p.z += v.z * h;
    if (was) { // stick to slopes and steps
      const y = w.down(l, p.x, p.y + .25, p.z, .6);
      if (y !== null && y < p.y && y > p.y - .3) p.y = y;
      p.y -= .004;
    }
    this.grounded = false; let on = null, bounce = 0, iceHit = false;
    const land = (nx, ny, nz, d, c) => {
      if (ny > .58) { p.y += d / ny; if (v.y < 0) v.y = 0; this.grounded = true; if (!on || ny > on.ny) { on = { c, ny }; } if (c) { if (c.bounce) bounce = Math.max(bounce, c.bounce); if (c.ice) iceHit = true; } }
      else {
        p.x += nx * d; p.y += ny * d; p.z += nz * d; const vn = v.x * nx + v.y * ny + v.z * nz; if (vn < 0) { v.x -= vn * nx; v.y -= vn * ny; v.z -= vn * nz; }
        if (Math.abs(ny) < .45) { const q = Math.hypot(nx, nz); wx = nx / q; wz = nz / q; }
      }
    };
    for (let it = 0; it < 3; it++) {
      let any = false;
      for (const c of l) for (let j = 0; j < 2; j++) {
        const d = sdf(c, p.x, p.y + OFF[j], p.z) - R;
        if (d < 0 && (!c.soft || (j === 0 && fall <= 0 && p.y > c.y))) { any = true; grad(c, p.x, p.y + OFF[j], p.z, n); if (j === 1 && n.y > .58 && d < -.3) n.set(0, 1, 0); land(n.x, n.y, n.z, -d, c); }
      }
      const g = w.ground(p.x, p.z); if (p.y < g) { p.y = g; if (v.y < 0) v.y = 0; this.grounded = true; if (!on) on = { c: null, ny: 1 }; iceHit = iceHit || w.iceGround?.(p.x, p.z); }
      if (!any) break;
    }
    if (this.grounded) {
      this.on = on && on.c; this.ice = iceHit ? .2 : this.ice - h;
      if (!was && this.air > .12) this.events.push(['land', -fall, !!this.on]);
      this.air = 0; this.coyote = .12;
      if (bounce) { v.y = bounce; this.grounded = false; this.coyote = 0; this.jumping = false; this.on = null; this.events.push('bounce'); }
    } else { this.air += h; if (this.air > .05) this.on = null; }
    if ((wx || wz) && wl > .1 && -(wx * inp.x + wz * inp.z) / wl > .3 && v.y < 6 && this.stun <= 0) this.tryMantle(-wx, -wz, w, was || this.grounded);
  }
  tryMantle(fx, fz, w, gnd) {
    const p = this.pos, l = this.cands, x = p.x + fx * (R + .24), z = p.z + fz * (R + .24), top = p.y + (gnd ? .55 : TUNE.reach);
    if (w.dist(l, x, top, z) < .05) return;
    const y = w.down(l, x, top, z, top - p.y - .1); if (y === null) return;
    const c = w.hit; if (c && (c.bounce || c.soft)) return;
    if (y - p.y < .12) return;
    if (c) { grad(c, x, y, z, n); if (n.y < .7) return; }
    if (w.dist(l, x, y + R + .08, z) < R - .06 || w.dist(l, x, y + HEAD + .08, z) < R - .06 || w.dist(l, p.x, y + HEAD, p.z) < R - .1) return;
    this.mantle = { t: 0, dur: .13 + (y - p.y) * .14, from: p.clone(), to: new THREE.Vector3(x, y, z) };
    this.vel.set(0, 0, 0); this.on = c; this.air = 0; if (y - p.y > .5) this.events.push('mantle');
  }
}
