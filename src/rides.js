// Snowmobiles: simple arcade driving over the height field, bumping off the same colliders the climber uses.
import * as THREE from 'three';
import { Kit, PAT } from './kit.js';
import { ground, onIce, BOUND } from './terrain.js';
import { C, treeR } from './level.js';
import { planeModel, balloonModel, fly } from './aircraft.js';

const PI = Math.PI, o = (c, r = .35, m = 0, e = 0) => ({ c, r, m, e, s: 0, nc: 1 });
export function sledModel(col) {
  const k = new Kit(), metal = o('#2b3044', .4, .7), body = o(col, .22, .15);
  k.box([.95, .42, 1.5], { ...body, rad: .18 }, [0, .5, -.1]); k.box([.8, .34, .75], { ...body, rad: .16 }, [0, .62, .75], [.22, 0, 0]);
  k.box([.98, .1, 1.2], o(C.gold, .25, 1), [0, .36, -.1]); k.box([.6, .2, .95], o('#241a2a', .8), [0, .78, -.45]); k.box([.7, .42, .06], o('#bfe4ff', .06, .6), [0, 1, .56], [-.45, 0, 0]);
  k.cyl(.04, .5, metal, [0, .9, .34], [-.4, 0, 0]); k.cyl(.035, .9, metal, [0, 1.13, .25], [0, 0, PI / 2]); for (const s of [-1, 1]) k.cyl(.055, .18, o('#14101a', .8), [s * .42, 1.13, .25], [0, 0, PI / 2]);
  k.sph(.13, o('#fff2b0', .2, 0, 1), [0, .68, 1.14]);
  k.box([.6, .34, 1.25], o('#1b1b24', .9), [0, .22, -.55]); for (let i = 0; i < 6; i++) k.box([.64, .05, .08], metal, [0, .04, -1.05 + i * .2]);
  for (const s of [-1, 1]) { k.cyl(.04, .42, metal, [s * .5, .27, .75], [0, 0, s * .35]); k.box([.17, .07, 1.15], o(col, .2, .3), [s * .6, .05, .72]); k.tube([[s * .6, .05, 1.25], [s * .6, .1, 1.5], [s * .6, .3, 1.62]], .045, o(col, .2, .3), 8); }
  k.tor(.24, .07, { c: '#1f7d4c', c2: '#0f4a30', p: PAT.needle, s: 0, nc: 1 }, [0, .62, -.87], [PI / 2, 0, 0]); k.sph(.07, o('#ff3b4a', .3, 0, .6), [0, .42, -.9]);
  return k.geometry();
}

const STEEP = 1.2; // rise over run, about 50 degrees: every snowboard run is drivable
const COLORS = [C.red, C.green, C.blue, C.orange, C.lilac, C.teal, C.pink];
export class Rides {
  constructor(scene, mat, world, spots, HT) {
    this.world = world; this.near = []; this.surface = ground; this.keepOut = y => treeR(y, HT) * .95;
    this.list = spots.map(([x, z, yaw, type = 'sled', color], i) => {
      const part = type === 'plane' ? planeModel() : type === 'balloon' ? balloonModel() : null;
      const mesh = new THREE.Mesh(part ? part.body : sledModel(color || COLORS[i % COLORS.length]), mat); mesh.castShadow = mesh.receiveShadow = true; mesh.rotation.order = 'YXZ'; scene.add(mesh);
      const v = { i, type, mesh, home: [x, z, yaw], rider: null, pos: new THREE.Vector3() };
      if (type === 'plane') { v.prop = new THREE.Mesh(part.prop, mat); v.prop.position.set(0, 1.05, -1.18); mesh.add(v.prop); }
      if (type === 'balloon') { v.flame = new THREE.Mesh(part.flame, mat); v.flame.position.set(0, 3.2, 0); mesh.add(v.flame); v.flame.scale.setScalar(.45); }
      this.park(v); return v;
    });
  }
  park(v) { const [x, z, yaw] = v.home; v.pos.set(x, ground(x, z), z); Object.assign(v, { yaw, speed: 0, vx: 0, vz: 0, vy: 0, gy: v.pos.y, grounded: true, pitch: 0, roll: 0, rider: null }); this.place(v); }
  free(p) { const d = v => Math.hypot(v.pos.x - p.x, v.pos.z - p.z); return this.list.filter(v => !v.rider && Math.abs(v.pos.y - p.y) < 1.6 && d(v) < (v.type === 'sled' ? 2.3 : 3.2)).sort((a, b) => d(a) - d(b))[0]; }
  place(v) {
    if (v.type !== 'sled') { v.mesh.position.copy(v.pos); v.mesh.rotation.set(v.type === 'plane' ? -(v.vy || 0) * .035 : 0, v.yaw, v.roll || 0); return; }
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), slope = Math.atan2(this.surface(v.pos.x + fx * .9, v.pos.z + fz * .9) - this.surface(v.pos.x - fx * .9, v.pos.z - fz * .9), 1.8);
    v.pitch += ((v.grounded ? -slope : Math.max(-.4, Math.min(.4, -v.vy * .03))) - v.pitch) * .25;
    v.mesh.position.copy(v.pos); v.mesh.rotation.set(v.pitch, v.yaw, v.roll);
  }
  // c: {gas, turn, boost, jump}
  drive(v, dt, c) {
    if (v.type !== 'sled') { const e = fly(v, dt, c, this.world, this.keepOut, this.near); this.place(v); return e; }
    const ev = [], p = v.pos, ice = v.grounded && onIce(p.x, p.z), top = c.top ?? (c.boost ? 25 : 16); // the race sets its own limits
    if (v.grounded && c.race) {
      // engine pull fades toward top speed, brakes bite, and a closed throttle coasts down on drag
      if (c.gas > .1) v.speed += v.speed < 0 ? 24 * dt : (c.boost ? 32 : 14) * Math.max(0, Math.min(1, (top - v.speed) / (top * .3))) * c.gas * dt;
      else if (c.gas < -.1) v.speed = v.speed > 0 ? Math.max(0, v.speed - (ice ? 9 : 21) * dt) : Math.max(-6, v.speed - 7 * dt);
      else v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), (2.2 + .006 * v.speed * v.speed) * dt);
      if (v.speed > top) v.speed -= (v.speed - top) * Math.min(1, dt * 2);
    } else if (v.grounded) {
      if (c.gas > .1) v.speed += (v.speed < 0 ? 30 : c.boost ? 20 : 13) * dt * c.gas; else if (c.gas < -.1) v.speed += (v.speed > 0 ? 28 : 8) * dt * c.gas; else v.speed -= v.speed * Math.min(1, dt * (ice ? .2 : .9));
      v.speed -= v.speed > top ? (v.speed - top) * Math.min(1, dt * 2) : 0; v.speed = Math.max(-6, v.speed);
    }
    v.yaw -= c.turn * (c.rate ?? 1.45) * dt * Math.max(-1, Math.min(1, v.speed / 5)) * (v.grounded ? 1 : .5);
    const grip = Math.min(1, dt * (!v.grounded ? .3 : ice ? 1.2 : c.grip ?? 7)); v.vx += (Math.sin(v.yaw) * v.speed - v.vx) * grip; v.vz += (Math.cos(v.yaw) * v.speed - v.vz) * grip;
    // anywhere you like, short of driving up a cliff
    const sp = Math.hypot(v.vx, v.vz);
    if (v.grounded && sp > .3) { const ux = v.vx / sp, uz = v.vz / sp; if (ground(p.x + ux * 3, p.z + uz * 3) - ground(p.x - ux * 3, p.z - uz * 3) > 6 * STEEP) { p.x -= ux * .25; p.z -= uz * .25; v.vx = v.vz = v.speed = 0; ev.push('bump'); } }
    p.x += v.vx * dt; p.z += v.vz * dt;
    const r = Math.hypot(p.x, p.z); if (r > BOUND) { p.x *= BOUND / r; p.z *= BOUND / r; v.speed *= .5; }
    // walls, trees, props and parked machines
    const w = this.world, l = w.near(p.x, p.y + 1, p.z, 2.5, this.near).filter(q => !q.soft), R = .75;
    for (const off of [.8, -.55]) {
      const x = p.x + Math.sin(v.yaw) * off, z = p.z + Math.cos(v.yaw) * off, y = p.y + 1, d = w.dist(l, x, y, z); if (d >= R || !w.hit) continue;
      let nx = w.dist(l, x + .05, y, z) - w.dist(l, x - .05, y, z), nz = w.dist(l, x, y, z + .05) - w.dist(l, x, y, z - .05); const n = Math.hypot(nx, nz); if (n < 1e-6) continue; nx /= n; nz /= n;
      this.bump(v, nx, nz, R - d, ev);
    }
    for (const q of this.list) if (q !== v) { const dx = p.x - q.pos.x, dz = p.z - q.pos.z, d = Math.hypot(dx, dz); if (d < 1.7 && d > .01 && Math.abs(p.y - q.pos.y) < 1) this.bump(v, dx / d, dz / d, 1.7 - d, ev); }
    const gy = this.surface(p.x, p.z), rate = Math.max(-20, Math.min(12, (gy - v.gy) / dt)); v.gy = gy;
    v.vy -= 22 * dt; const ny = p.y + v.vy * dt;
    if (ny <= gy + .02 || (v.grounded && ny - gy < .12)) { if (!v.grounded && v.vy < -7) ev.push('land'); p.y = gy; v.vy = rate; v.grounded = true; }
    else { p.y = ny; v.grounded = false; }
    if (c.jump && v.grounded) { v.vy = Math.max(0, rate) + (c.hop ?? 7.5); p.y += .15; v.grounded = false; ev.push('jump'); }
    v.roll += (c.turn * Math.min(1, Math.abs(v.speed) / 14) * .22 - v.roll) * Math.min(1, dt * 6);
    this.place(v); return ev;
  }
  // spinning propeller and burner flame
  animate(dt) { for (const v of this.list) { if (v.prop) v.prop.rotation.z += dt * (v.rider ? 38 : 0); if (v.flame) { const s = v.rider ? (v.burn ? 1.5 + Math.random() * .4 : .7) : .45; v.flame.scale.setScalar(v.flame.scale.x + (s - v.flame.scale.x) * Math.min(1, dt * 8)); } } }
  bump(v, nx, nz, depth, ev) {
    v.pos.x += nx * depth; v.pos.z += nz * depth; const into = v.vx * nx + v.vz * nz; if (into >= 0) return;
    v.vx -= nx * into * 1.3; v.vz -= nz * into * 1.3; v.speed = v.vx * Math.sin(v.yaw) + v.vz * Math.cos(v.yaw); if (into < -7) ev.push('hit');
  }
}
