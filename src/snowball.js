// Snowball balance: jump on a big bouncy snowball and keep it under you. The rider is an inverted pendulum,
// so rolling the ball one way tips you the other, and you save a wobble by chasing the fall.
import * as THREE from 'three';
import { Kit, PAT } from './kit.js';
import { ground, BOUND } from './terrain.js';
import { glows } from './materials.js';

export const R = 1.15;
// a longer pendulum tips more slowly, so size sets how fast you have to react
export const FALL = .8;
const TIP = 3.1 * .85 / R;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);

export class Balance {
  constructor(scene, mat, world, home) {
    this.world = world; this.home = home.clone(); this.near = [];
    const k = new Kit(); k.sph(R, { c: '#f7f9ff', c2: '#d5def5', p: PAT.puff, r: .9, s: 1, nc: 1, seg: 34 });
    // lumps and a candy stripe, so you can see it turn
    for (let i = 0; i < 16; i++) { const y = 1 - (i + .5) / 8, r = Math.sqrt(1 - y * y), a = i * 2.4; k.sph(.16, { c: '#ffffff', p: PAT.puff, r: .95, nc: 1 }, [Math.cos(a) * r * R * .9, y * R * .9, Math.sin(a) * r * R * .9]); }
    k.tor(R, .05, { c: '#e2304a', r: .4, nc: 1 }, [0, 0, 0], [Math.PI / 2, 0, 0]);
    this.mesh = new THREE.Mesh(k.geometry(), mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.spin = new THREE.Group(); this.spin.add(this.mesh); scene.add(this.spin);
    const s = new Kit(); s.star(.45, .2, .14, { c: '#ffd35e', m: .3, r: .3, e: .8, s: 0, nc: 1 }); this.star = new THREE.Mesh(s.geometry(), mat); this.star.visible = false; scene.add(this.star);
    this.col = { t: 'sph', a: R, soft: false, inv: new Float64Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]), x: 0, y: 0, z: 0, step: -9, bounce: 0, ice: false }; world.dyn.push(this.col);
    this.pos = V(); this.vel = V(); this.lean = V(); this.leanV = V(); this.riding = false; this.best = 0; this.reset();
  }
  reset() { this.riding = false; this.pos.copy(this.home); this.vel.set(0, 0, 0); this.squash = 0; this.sv = 0; this.idle = 0; this.star.visible = false; this.sync(); }
  get centre() { return V(this.pos.x, ground(this.pos.x, this.pos.z) + R, this.pos.z); }
  // true when someone dropping through the air has their feet over the top of the ball
  catches(p, vy) { const c = this.centre; return !this.riding && vy <= .5 && Math.hypot(p.x - c.x, p.z - c.z) < R * .95 && p.y > c.y + .25 && p.y < c.y + R + .55; }
  mount(p, vel) {
    const c = this.centre; this.riding = true; this.time = 0; this.stars = 0; this.sv = -3.5;
    this.lean.set((p.x - c.x) * .25, 0, (p.z - c.z) * .25); this.leanV.set((vel?.x || 0) * .06, 0, (vel?.z || 0) * .06); this.wob = V(); this.placeStar();
  }
  placeStar() { for (let i = 0; i < 30; i++) { const a = Math.random() * 6.28, r = 3.5 + Math.random() * 4, x = this.home.x + Math.cos(a) * r, z = this.home.z + Math.sin(a) * r; if (Math.hypot(x - this.pos.x, z - this.pos.z) > 3) { this.star.position.set(x, ground(x, z) + 1, z); break; } } this.star.visible = true; }
  // dir: the way the player is steering, in world space; hop: jump pressed
  update(dt, dir, hop) {
    const ev = [];
    // the ball feels a bouncy spring however it is being used
    this.sv += (-this.squash * 160 - this.sv * 8) * dt; this.squash += this.sv * dt;
    if (this.riding) {
      this.time += dt;
      const ax = dir.x * 5.2, az = dir.z * 5.2, hard = Math.min(1, this.time / 45);
      this.vel.x += ax * dt; this.vel.z += az * dt;
      // gravity tips you further over; the ball moving under you pushes you back
      this.wob.x += (-this.wob.x * 1.5 + (Math.random() - .5) * 9) * dt; this.wob.z += (-this.wob.z * 1.5 + (Math.random() - .5) * 9) * dt;
      this.leanV.x += (this.lean.x * TIP - ax / 1.9 + this.wob.x * (.1 + .16 * hard)) * dt; this.leanV.z += (this.lean.z * TIP - az / 1.9 + this.wob.z * (.1 + .16 * hard)) * dt;
      this.leanV.multiplyScalar(Math.exp(-1.5 * dt)); this.lean.addScaledVector(this.leanV, dt);
      if (hop && this.squash > -.05) { this.sv = -4.5; this.leanV.x += (Math.random() - .5) * .5; this.leanV.z += (Math.random() - .5) * .5; ev.push('boing'); }
    }
    // slopes, friction and the things it runs into
    const gx = ground(this.pos.x + .4, this.pos.z) - ground(this.pos.x - .4, this.pos.z), gz = ground(this.pos.x, this.pos.z + .4) - ground(this.pos.x, this.pos.z - .4);
    this.vel.x -= gx * 3 * dt; this.vel.z -= gz * 3 * dt; this.vel.multiplyScalar(Math.exp(-(this.riding ? .9 : 1.8) * dt)); this.vel.clampLength(0, 5.5); this.pos.addScaledVector(this.vel, dt);
    const c = this.centre, w = this.world, l = w.near(c.x, c.y, c.z, 2, this.near).filter(q => !q.soft && q !== this.col), d = w.dist(l, c.x, c.y, c.z);
    if (d < R * .9 && w.hit) {
      let nx = w.dist(l, c.x + .05, c.y, c.z) - w.dist(l, c.x - .05, c.y, c.z), nz = w.dist(l, c.x, c.y, c.z + .05) - w.dist(l, c.x, c.y, c.z - .05); const n = Math.hypot(nx, nz);
      if (n > 1e-6) { nx /= n; nz /= n; this.pos.x += nx * (R * .9 - d); this.pos.z += nz * (R * .9 - d); const into = this.vel.x * nx + this.vel.z * nz; if (into < 0) { this.vel.x -= nx * into * 1.7; this.vel.z -= nz * into * 1.7; if (into < -1.2) { this.sv = -3; this.leanV.x += nx * into * .18; this.leanV.z += nz * into * .18; ev.push('bonk'); } } }
    }
    const rr = Math.hypot(this.pos.x, this.pos.z); if (rr > BOUND) this.pos.multiplyScalar(BOUND / rr);
    if (this.riding) {
      if (this.star.visible && Math.hypot(this.star.position.x - this.pos.x, this.star.position.z - this.pos.z) < 1.2) { this.stars++; ev.push('star'); this.placeStar(); }
      if (Math.hypot(this.lean.x, this.lean.z) > FALL) { this.fall(); ev.push('fall'); }
    } else if (this.pos.distanceTo(this.home) > 4) { this.idle += dt; if (this.idle > 12) { this.reset(); ev.push('home'); } }
    const sp = this.vel.length(); if (sp > .01) this.mesh.rotateOnWorldAxis(V().crossVectors(UP, this.vel).normalize(), sp * dt / R);
    this.sync(); return ev;
  }
  fall() { this.riding = false; this.star.visible = false; this.idle = 0; this.best = Math.max(this.best, this.time); }
  sync() {
    const c = this.centre, q = Math.max(.75, Math.min(1.25, 1 + this.squash * .5)); this.spin.position.set(c.x, c.y - R + R * q, c.z); this.spin.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); this.star.rotation.y += .05;
    const col = this.col, y = this.riding ? -999 : c.y; col.x = c.x; col.y = y; col.z = c.z; col.inv[3] = -c.x; col.inv[7] = -y; col.inv[11] = -c.z;
  }
  // where the rider stands
  feet(out) { const c = this.spin.position, top = R * this.spin.scale.y; return out.set(c.x + this.lean.x * .9, c.y + top * Math.cos(Math.min(1, Math.hypot(this.lean.x, this.lean.z))) - .04, c.z + this.lean.z * .9); }
}
