// Freestyle snowboarding on the valley walls: four runs with kickers and rails, open powder between them,
// and a chairlift back up. No clock and no finish line, just a trick score to play with.
import * as THREE from 'three';
import { Kit, PAT } from './kit.js';
import { ground } from './terrain.js';

const PI = Math.PI, TAU = PI * 2;
export const TOP = 405, FOOT = 172, EDGE = 470;
export const RUNS = [['Gingerbread Glide', 5.45], ['Frosty Bowl', .3], ['Reindeer Ridge', 1.15], ['Moonlit Chute', 4.62]].map(([name, a]) => ({ name, a, dx: -Math.cos(a), dz: -Math.sin(a) }));
// u runs downhill from the top of a run, w across it
const at = (run, u, w = 0) => { const r = TOP - u; return [Math.cos(run.a) * r - run.dz * w, Math.sin(run.a) * r + run.dx * w]; };
const local = (run, x, z) => { const r = x * Math.cos(run.a) + z * Math.sin(run.a); return { u: TOP - r, w: (x - Math.cos(run.a) * r) * -run.dz + (z - Math.sin(run.a) * r) * run.dx }; };
export const inRun = (x, z, m = 17) => RUNS.some(run => { const l = local(run, x, z); return l.u > -25 && l.u < TOP - FOOT + 25 && Math.abs(l.w) < m; });

export const KICKERS = [], RAILS = [];
RUNS.forEach((run, i) => {
  for (const [u, w, h] of [[42, i % 2 ? 4 : -4, 1.6], [104, i % 2 ? -5 : 5, 2.1], [172, 0, 2.6]]) KICKERS.push({ run, u, w, h, len: 8, wid: 7 });
  for (const [u, w] of [[72, i % 2 ? -6 : 6], [142, i % 2 ? 6 : -6]]) RAILS.push({ run, u, w, len: 13 });
});
const lift = (x, z) => { let h = 0; for (const k of KICKERS) { const l = local(k.run, x, z), u = l.u - k.u, w = Math.abs(l.w - k.w); if (u > 0 && u < k.len && w < k.wid / 2 + 1) h = Math.max(h, k.h * (u / k.len) ** 1.6 * Math.min(1, k.wid / 2 + 1 - w)); } return h; };
export const snowAt = (x, z) => ground(x, z) + lift(x, z);
const railY = (r, u) => { const a = at(r.run, r.u, r.w), b = at(r.run, r.u + r.len, r.w), t = (u - r.u) / r.len; return ground(...a) + (ground(...b) - ground(...a)) * t + .75; };

export function boardModel(col = '#e8435a') {
  const k = new Kit(), o = (c, r = .3, m = .1) => ({ c, r, m, e: 0, s: 0, nc: 1 });
  k.box([.42, .06, 1.35], { ...o(col, .18, .25), rad: .03 }, [0, .05, 0]); for (const s of [-1, 1]) { k.cyl(.21, .06, o(col, .18, .25), [0, .06, s * .66]); k.box([.3, .09, .16], o('#1d1b2c', .7), [0, .12, s * .26]); k.box([.43, .012, .09], o('#ffd35e', .3, .9), [0, .083, s * .48]); }
  return k.geometry();
}

// everything built into the snow: kickers, rails, run gates and the board stand by the start
export function boardPark(mat, standAt) {
  const k = new Kit(), snow = { c: '#dfeaff', c2: '#b9d0f7', p: PAT.puff, r: .9, s: 1, nc: 1 }, metal = { c: '#c9d3e8', r: .18, m: 1, s: 0, nc: 1 }, wood = { c: '#8a5a36', c2: '#4a2c19', p: PAT.wood, s: .8, nc: 1 }, flag = c => ({ c, r: .5, s: 0, e: .25, nc: 1 });
  for (const q of KICKERS) {
    const nu = 8, nw = 8, g = new THREE.BufferGeometry(), pos = [], idx = [], W = q.wid + 2;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nw; j++) { const u = q.u + q.len * i / nu, w = q.w - W / 2 + W * j / nw, [x, z] = at(q.run, u, w); pos.push(x, snowAt(x, z) - (i === nu ? .05 : 0) + .06, z); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) { const a = i * (nw + 1) + j, b = a + nw + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const lip = pos.length / 3; for (let j = 0; j <= nw; j++) { const [x, z] = at(q.run, q.u + q.len, q.w - W / 2 + W * j / nw); pos.push(x, ground(x, z) - .1, z); }
    for (let j = 0; j < nw; j++) { const a = nu * (nw + 1) + j, b = lip + j; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); k.mesh(g, snow);
    for (const s of [-1, 1]) { const [x, z] = at(q.run, q.u + q.len, q.w + s * q.wid / 2), y = ground(x, z); k.cyl(.06, q.h + 1.4, wood, [x, y + (q.h + 1.4) / 2, z]); k.box([.5, .3, .06], flag(s < 0 ? '#ff4d5e' : '#ffd35e'), [x, y + q.h + 1.3, z], [0, -q.run.a, 0]); }
  }
  for (const r of RAILS) {
    const pts = [0, .25, .5, .75, 1].map(t => { const u = r.u + r.len * t, [x, z] = at(r.run, u, r.w); return [x, railY(r, u) - .06, z]; });
    k.tube(pts, .09, metal, 16); for (const [x, y, z] of pts) { const gy = ground(x, z); k.cyl(.07, Math.max(.2, y - gy), metal, [x, (y + gy) / 2, z]); }
  }
  for (const [i, run] of RUNS.entries()) for (const [u, top] of [[-4, true], [TOP - FOOT, false]]) {
    const c = ['#ff4d5e', '#4fbf7a', '#5c9dff', '#c98bff'][i], p = [-8, 8].map(w => { const [x, z] = at(run, u, w); return new THREE.Vector3(x, ground(x, z), z); }), hi = Math.max(p[0].y, p[1].y) + 4.6;
    for (const q of p) { k.cyl(.22, hi - q.y + .4, wood, [q.x, (q.y + hi) / 2, q.z]); k.sph(.34, flag(top ? '#ffd35e' : c), [q.x, hi + .35, q.z]); }
    k.tube([0, .25, .5, .75, 1].map(t => [p[0].x + (p[1].x - p[0].x) * t, hi - Math.sin(t * PI) * .7, p[0].z + (p[1].z - p[0].z) * t]), .2, flag(c), 16);
  }
  { const [x, z, yaw] = standAt, y = ground(x, z); k.push([x, y, z], [0, yaw, 0]); for (const s of [-1.3, 1.3]) k.box([.16, 1.5, .16], wood, [s, .75, 0]); k.box([2.9, .14, .14], wood, [0, 1.15, 0]); k.pop(); }
  const m = new THREE.Mesh(k.geometry(), mat); m.castShadow = m.receiveShadow = true;
  const stand = new THREE.Group(); stand.add(m);
  { const [x, z, yaw] = standAt, y = ground(x, z); ['#e8435a', '#3fae74', '#4f8bf0', '#f0a030'].forEach((c, i) => { const b = new THREE.Mesh(boardModel(c), mat), s = (i - 1.5) * .6; b.position.set(x + Math.cos(yaw) * s, y + .75, z - Math.sin(yaw) * s + .0); b.rotation.set(-PI / 2 + .18, yaw, 0, 'YXZ'); b.castShadow = true; stand.add(b); }); }
  return stand;
}

const GRIP = 21; // hardest sideways pull the edge can hold, m/s²
const TRICKS = ['', '180', '360', '540', '720', '900', '1080'];
export class Boarder {
  constructor(trees) {
    this.pos = new THREE.Vector3(); this.run = 0; this.score = 0; this.best = 0;
    this.grid = new Map(); for (const t of trees) { const key = `${Math.floor(t.x / 8)},${Math.floor(t.z / 8)}`; (this.grid.get(key) || this.grid.set(key, []).get(key)).push(t); }
  }
  // stand at the top of a run, pointing down it
  drop(i) { this.run = ((i % RUNS.length) + RUNS.length) % RUNS.length; const run = RUNS[this.run], [x, z] = at(run, 0); this.pos.set(x, ground(x, z), z); this.yaw = Math.atan2(run.dx, run.dz); this.vx = run.dx * 5; this.vz = run.dz * 5; this.vy = 0; this.grounded = true; this.spin = this.flip = this.air = this.down = this.pitch = this.roll = 0; this.rail = null; this.grab = false; this.score = 0; this.edge = this.brake = this.slide = this.skid = 0; this.side = 1; this.carried = false; return run; }
  get speed() { return Math.hypot(this.vx, this.vz); }
  // c: {turn, gas, jump, hold}. Returns things that happened, for sound and effects.
  update(dt, c) {
    const ev = [], p = this.pos; dt = Math.min(dt, .05);
    if (this.down > 0) { this.down -= dt; const f = Math.exp(-2.5 * dt); this.vx *= f; this.vz *= f; p.x += this.vx * dt; p.z += this.vz * dt; p.y = snowAt(p.x, p.z); this.flip = this.down * 9; if (this.down <= 0) this.flip = this.spin = 0; this.keep(); return ev; }
    if (this.rail) return this.grind(dt, c, ev);
    const gy0 = snowAt(p.x, p.z), gx = (snowAt(p.x + .7, p.z) - snowAt(p.x - .7, p.z)) / 1.4, gz = (snowAt(p.x, p.z + .7) - snowAt(p.x, p.z - .7)) / 1.4, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    if (this.grounded) {
      const k = 15 / (1 + gx * gx + gz * gz); this.vx -= gx * k * dt; this.vz -= gz * k * dt;
      const tuck = c.gas > .2, brake = c.gas < -.2;
      // weight takes a moment to roll from one edge to the other, and a fast board turns wider
      this.edge += (c.turn - this.edge) * (1 - Math.exp(-7 * dt));
      let v = this.speed; this.yaw -= this.edge * Math.min(2.6, .9 + 17 / (v + 4)) * dt;
      // the edge only holds so much: ask for more and the board skids wide and scrubs speed
      if (v > .05) {
        let dir = Math.atan2(this.vx, this.vz); const along = this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw), want = along < -1 ? this.yaw + PI : this.yaw, off = Math.atan2(Math.sin(want - dir), Math.cos(want - dir));
        const bite = Math.sign(off) * Math.min(Math.abs(off) * (1 - Math.exp(-9 * dt)), GRIP / Math.max(v, 3) * dt); dir += bite;
        this.skid = Math.min(1, Math.max(0, Math.abs(off - bite) - .17) * 4); // a clean carve lags a little; more than that is sliding
        v = Math.max(0, v - (Math.abs(Math.sin(off - bite)) * 11 + Math.abs(this.edge) * v * .05) * dt);
        this.vx = Math.sin(dir) * v; this.vz = Math.cos(dir) * v;
      }
      // brakes: throw the board sideways and dig the edge in
      this.brake += ((brake ? 1 : 0) - this.brake) * (1 - Math.exp(-(brake ? 9 : 6) * dt));
      if (this.brake < .02) this.side = this.edge < -.1 ? -1 : 1;
      // wax against snow, plus air that builds with speed. Crouching cuts through it.
      const slow = (.35 + v * v * (tuck ? .0065 : .011) + this.brake * 11) * dt, next = Math.max(0, v - slow);
      if (v > 0) { this.vx *= next / v; this.vz *= next / v; }
      if (tuck) { const push = v < 9 ? 7 : 1.8; this.vx += Math.sin(this.yaw) * push * dt; this.vz += Math.cos(this.yaw) * push * dt; } // skate from a standstill, then pump
      this.slide = this.side * this.brake * 1.3 * Math.min(1, next / 2 + .3);
      this.roll += (this.edge * Math.min(1, v / 12) * .6 - this.side * this.brake * .3 - this.roll) * Math.min(1, dt * 10);
    } else {
      // tricks: steer to spin, lean to flip, hold jump to grab. Let go and the board levels itself.
      this.air += dt; this.grab = c.hold && this.air > .15;
      if (Math.abs(c.turn) > .25) this.spin -= c.turn * 6.2 * dt; else this.spin += (Math.round(this.spin / PI) * PI - this.spin) * Math.min(1, dt * 4);
      if (Math.abs(c.gas) <= .5) this.carried = false; // still held from the run-in: not a flip
      if (Math.abs(c.gas) > .5 && !this.carried && this.air > .12) this.flip += Math.sign(c.gas) * 6 * dt; else this.flip += (Math.round(this.flip / TAU) * TAU - this.flip) * Math.min(1, dt * 4);
      if (this.grab) this.score += 40 * dt;
      this.roll *= Math.exp(-3 * dt);
    }
    p.x += this.vx * dt; p.z += this.vz * dt; this.keep();
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const t of this.grid.get(`${Math.floor(p.x / 8) + i},${Math.floor(p.z / 8) + j}`) || []) {
      const dx = p.x - t.x, dz = p.z - t.z, d = Math.hypot(dx, dz), R = .55 * t.s; if (d >= R || d < .01 || p.y > t.y + 4 * t.s) continue;
      const nx = dx / d, nz = dz / d, into = this.vx * nx + this.vz * nz; p.x = t.x + nx * R; p.z = t.z + nz * R; if (into < 0) { this.vx -= nx * into * 1.2; this.vz -= nz * into * 1.2; if (into < -11) this.wipe(ev); else if (into < -3) ev.push('bump'); }
    }
    const gy = snowAt(p.x, p.z), was = this.vy; this.vy -= 17 * dt; const ny = p.y + this.vy * dt;
    // knees soak up rolls in the slope; only a real lip throws you
    if (this.grounded) {
      if (gy >= ny - .14 - this.speed * dt * .5) { this.vy = Math.max(-25, Math.min(14, (gy - gy0) / dt)); p.y = gy; if (c.jump) { this.vy = Math.max(0, this.vy) + 6.5; p.y += .12; this.takeOff(ev); ev.push('jump'); } }
      else { this.vy = Math.max(-25, was - 17 * dt); p.y = ny; this.takeOff(ev); }
    } else if (ny <= gy) { p.y = gy; this.land(ev); this.vy = 0; }
    else p.y = ny;
    const nose = Math.atan2(snowAt(p.x + fx * .7, p.z + fz * .7) - snowAt(p.x - fx * .7, p.z - fz * .7), 1.4);
    this.pitch += ((this.grounded ? -nose : Math.max(-.35, Math.min(.35, -this.vy * .025))) - this.pitch) * Math.min(1, dt * 12);
    for (const r of RAILS) { const l = local(r.run, p.x, p.z), u = l.u - r.u; if (u < 0 || u > r.len - 2 || Math.abs(l.w - r.w) > 1 || this.vx * r.run.dx + this.vz * r.run.dz < 3) continue; const y = railY(r, l.u); if (p.y < y + .35 && p.y > y - 1.2 && this.vy < 2) { if (!this.grounded) this.land(ev, true); if (this.down > 0) break; this.rail = r; this.grounded = false; this.railT = this.brake = this.slide = this.skid = 0; ev.push('grind'); break; } }
    return ev;
  }
  grind(dt, c, ev) {
    const r = this.rail, p = this.pos, l = local(r.run, p.x, p.z), v = Math.max(6, this.vx * r.run.dx + this.vz * r.run.dz), u = l.u + v * dt, [x, z] = at(r.run, u, r.w);
    this.vx = r.run.dx * v; this.vz = r.run.dz * v; p.set(x, railY(r, u), z); this.railT += dt; this.score += 90 * dt; this.roll = 0; this.pitch = 0;
    this.spin += ((Math.abs(c.turn) > .25 ? -Math.sign(c.turn) * PI / 2 : 0) - this.spin) * Math.min(1, dt * 8);
    if (c.jump || u > r.u + r.len) { this.rail = null; this.air = 0; this.vy = c.jump ? 6 : 1.5; this.spin = 0; if (this.railT > .4) { const n = Math.round(this.railT * 90); ev.push({ trick: 'Rail slide', pts: n }); } if (c.jump) ev.push('jump'); }
    return ev;
  }
  takeOff(ev) { this.grounded = false; this.air = 0; this.spin = this.flip = this.brake = this.slide = this.skid = 0; this.carried = true; }
  land(ev, rail) {
    const half = Math.round(this.spin / PI), turns = Math.round(this.flip / TAU), off = Math.abs(this.spin - half * PI), flipOff = Math.abs(this.flip - turns * TAU);
    this.grounded = true;
    if (!rail && (off > 1.05 || flipOff > 1.15)) return this.wipe(ev);
    if (this.air > .45) {
      const names = []; if (turns) names.push(`${Math.abs(turns) > 1 ? 'Double ' : ''}${turns > 0 ? 'Front' : 'Back'}flip`); if (half) names.push(TRICKS[Math.min(6, Math.abs(half))]); if (this.grab) names.push('grab');
      const pts = Math.round(this.air * 100 + Math.abs(half) * 150 + Math.abs(turns) * 400 + (this.grab ? 100 : 0));
      this.score += pts; ev.push({ trick: names.length ? names.join(' ') : this.air > 1.1 ? 'Big air' : 'Air', pts });
    }
    if (half % 2) this.yaw += PI; this.spin = this.flip = 0; this.grab = false; ev.push('land');
  }
  wipe(ev) { if (this.down > 0) return; this.down = 1.1; this.grounded = true; this.rail = null; this.grab = false; this.brake = this.slide = this.skid = this.edge = 0; this.vx *= .5; this.vz *= .5; this.vy = 0; ev.push('wipe'); }
  keep() { const r = Math.hypot(this.pos.x, this.pos.z); if (r > EDGE) { this.pos.x *= EDGE / r; this.pos.z *= EDGE / r; this.vx *= .5; this.vz *= .5; } }
}
