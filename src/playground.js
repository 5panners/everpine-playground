// The village playground: swings, a slide, a seesaw and a roundabout.
import * as THREE from 'three';
import { Kit, PAT } from './kit.js';
import { ground } from './terrain.js';
import { C } from './level.js';

const PI = Math.PI, o = (c, r = .45, m = 0, e = 0) => ({ c, r, m, e, s: .3, nc: 1 }), candy = a => ({ c: a, c2: '#ffffff', p: PAT.candy, r: .3, s: .3, nc: 1 }), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const wood = { c: '#b98149', c2: '#6d422b', p: PAT.wood, r: .7, s: .2, nc: 1 };
const SEAT = .32; // how far the climber's feet sit below a seat

export class Playground {
  constructor(scene, mat, [x, z, yaw]) {
    this.cos = Math.cos(yaw); this.sin = Math.sin(yaw); this.x = x; this.z = z; this.yaw = yaw; this.items = [];
    const mesh = f => { const k = new Kit(); f(k); const m = new THREE.Mesh(k.geometry(), mat); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
    const fixed = (lx, lz, f) => { const m = mesh(f); m.position.copy(this.at(lx, lz)); m.rotation.y = yaw; return m; };
    const spot = (type, lx, lz, label, extra) => { const it = { type, label, pos: this.at(lx, lz), base: null, ...extra }; this.items.push(it); return it; };
    // ---- three swings
    fixed(-5.5, 3, k => { for (const x of [-3, 3]) for (const s of [-1, 1]) k.cyl(.11, 3.75, candy(C.red), [x, 1.75, s * .65], [-s * .36, 0, 0]); k.cyl(.12, 6.3, candy(C.green), [0, 3.45, 0], [0, 0, PI / 2]); });
    for (const [i, dx] of [-1.8, 0, 1.8].entries()) {
      const col = [C.red, C.blue, C.gold][i], m = mesh(k => { for (const s of [-.38, .38]) k.cyl(.025, 2.6, o('#c9d2ea', .3, .8), [s, -1.3, 0]); k.box([.9, .1, .4], o(col, .35), [0, -2.62, 0]); });
      const piv = this.at(-5.5 + dx, 3); piv.y = this.at(-5.5, 3).y + 3.4; m.position.copy(piv); m.rotation.order = 'YXZ'; m.rotation.y = yaw;
      spot('swing', -5.5 + dx, 2.2, 'Sit on the swing', { mesh: m, piv, a: 0, w: 0, phase: i * 2 });
    }
    // ---- slide: ladder at the back, chute to the front
    const chute = [[0, 2.6, -1], [0, 2.45, -.2], [0, 1.5, 1.1], [0, .65, 2.4], [0, .5, 3.3]];
    fixed(5.5, 2, k => {
      for (const s of [-.62, .62]) { for (const z of [-2.1, -1]) k.cyl(.09, 3.6, candy(C.red), [s, 1.8, z]); k.cyl(.05, 3.1, o(C.gold, .3, .8), [s * .8, 1.45, -2.7], [.42, 0, 0]); k.tube(chute.map(([x, y, z]) => [s * .85, y + .2, z]), .09, o(C.red, .25), 24); }
      for (let i = 1; i < 9; i++) k.box([1, .08, .18], wood, [0, i * .3, -3.35 + i * .14]); k.box([1.3, .14, 1.2], wood, [0, 2.5, -1.55]);
      k.cyl(1.05, .9, { ...o(C.green), rt: .02, seg: 4 }, [0, 4.1, -1.55], [0, PI / 4, 0]); k.star(.22, .1, .1, o('#ffd35e', .3, .5, .6), [0, 4.8, -1.55]);
      for (let i = 0; i < chute.length - 1; i++) { const a = chute[i], b = chute[i + 1], dy = b[1] - a[1], dz = b[2] - a[2]; k.box([1, .1, Math.hypot(dy, dz) + .08], o('#d9e6ff', .1, .7), [0, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [-Math.atan2(dy, dz), 0, 0]); }
    });
    { const c = this.at(5.5, 2), w = ([x, y, z]) => { const q = this.at(5.5 + x, 2 + z); q.y = c.y + y; return q; };
      spot('slide', 5.5, -1.8, 'Go down the slide', { bottom: w([0, 0, -3.4]), top: w([0, 2.57, -1.5]), curve: new THREE.CatmullRomCurve3(chute.map(([x, y, z]) => w([x, y + .08, z]))), end: this.at(5.5, 6.2) }); }
    // ---- seesaw, with a snowman who never gets off
    fixed(-4.5, -4, k => { k.cyl(.5, .7, o(C.green), [0, .35, 0], [0, 0, PI / 2]); });
    { const m = mesh(k => { k.box([5, .16, .6], wood); for (const s of [-1, 1]) { k.box([.14, .5, .14], o(C.red), [s * 1.7, .3, 0]); k.box([.1, .1, .6], o(C.gold, .3, .8), [s * 1.7, .55, 0]); }
        const sno = { c: '#ffffff', p: PAT.puff, r: .95, s: 0, nc: 1 }; k.sph(.42, sno, [2.2, .45, 0]); k.sph(.3, sno, [2.2, 1.05, 0]); k.cyl(.05, .3, { ...o(C.orange), rt: .01 }, [1.82, 1.05, 0], [0, 0, PI / 2]); for (const s of [-1, 1]) k.sph(.04, o('#15151d', .2), [1.93, 1.14, s * .1]); k.tor(.26, .07, { c: C.red, c2: '#fff', p: PAT.knit, s: 0, nc: 1 }, [2.2, .82, 0]); });
      m.position.copy(this.at(-4.5, -4)); m.position.y += .78; m.rotation.order = 'YXZ'; m.rotation.y = yaw; spot('seesaw', -7, -4, 'Get on the seesaw', { mesh: m, a: -.23, w: 0 }); }
    // ---- roundabout
    { const m = mesh(k => { k.cyl(1.9, .22, { c: C.red, c2: C.white, p: PAT.mint, r: .35, s: .3, nc: 1 }, [0, .3, 0]); k.cyl(.12, 1.5, candy(C.green), [0, 1.1, 0]); k.sph(.2, o(C.gold, .25, 1), [0, 1.95, 0]); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; k.cyl(.04, .7, o(C.gold, .25, 1), [Math.sin(a) * 1.7, .75, Math.cos(a) * 1.7]); } k.tor(1.7, .05, o(C.gold, .25, 1), [0, 1.1, 0], [PI / 2, 0, 0]); });
      m.position.copy(this.at(4.5, -4.5)); const it = spot('roundabout', 4.5, -4.5, 'Ride the roundabout', { mesh: m, a: 0, w: .25, reach: 2.9 }); it.center = m.position; }
    // ---- entrance
    fixed(0, 8, k => { for (const s of [-1, 1]) { k.cyl(.16, 3.2, candy(C.red), [s * 2.2, 1.6, 0]); k.sph(.24, o(C.gold, .25, 1), [s * 2.2, 3.3, 0]); } for (let i = 0; i < 9; i++) k.sph(.14, o([C.red, C.gold, C.green, C.blue][i % 4], .3, 0, .7), [-1.8 + i * .45, 3.05 - Math.sin(i / 8 * PI) * .35, 0]);
      for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { k.cyl(.07, .8, candy(i % 2 ? C.green : C.red), [s * (2.9 + i * 1.05), .4, 0]); } for (const s of [-1, 1]) k.box([6.4, .08, .08], wood, [s * 6.05, .62, 0]); });
  }
  at(lx, lz) { const x = this.x + lx * this.cos + lz * this.sin, z = this.z - lx * this.sin + lz * this.cos; return V(x, ground(x, z), z); }
  near(p) { return this.items.find(i => !i.busy && Math.hypot(i.pos.x - p.x, i.pos.z - p.z) < (i.reach || 1.3) && Math.abs(i.pos.y - p.y) < 1.2); }
  start(it) { it.busy = true; it.t = 0; if (it.type === 'swing') { it.a = .35; it.w = 0; } if (it.type === 'seesaw') it.w = 1.4; if (it.type === 'slide') it.u = 0; if (it.type === 'roundabout') { it.seat = it.a; it.w = Math.max(it.w, 1.2); } }
  stop(it) { it.busy = false; }
  // everything keeps moving, ridden or not
  update(dt) {
    const T = performance.now() / 1000;
    for (const i of this.items) {
      if (i.type === 'swing') { if (!i.busy) { i.a += (Math.sin(T * 1.9 + i.phase) * .07 - i.a) * Math.min(1, dt * .8); i.w *= .9; } i.mesh.rotation.x = -i.a; }
      else if (i.type === 'seesaw') { if (!i.busy) i.a += (-.23 - i.a) * Math.min(1, dt * 2); i.mesh.rotation.z = i.a; }
      else if (i.type === 'roundabout') { i.a += i.w * dt; if (!i.busy) i.w += (.25 - i.w) * Math.min(1, dt * .5); i.mesh.rotation.y = i.a; }
    }
  }
  // input: {pump (holding forward), jump (pressed)}. Returns where the climber is, and whether the turn is over.
  ride(it, dt, input) {
    it.t += dt;
    if (it.type === 'swing') {
      it.w += -9 / 2.6 * Math.sin(it.a) * dt; it.w *= Math.exp(-(input.pump ? .02 : .12) * dt); if (input.pump && Math.abs(it.a) < .7) it.w += (Math.sign(it.w) || 1) * 1.5 * dt; it.a = Math.max(-1.3, Math.min(1.3, it.a + it.w * dt));
      const s = Math.sin(it.a), c = Math.cos(it.a), pos = V(it.piv.x + this.sin * s * 2.6, it.piv.y - c * 2.6 - SEAT, it.piv.z + this.cos * s * 2.6);
      // jumping off flings you the way you were going
      if (input.jump) { const v = it.w * 2.6; return { pos, yaw: this.yaw, pitch: -it.a, done: true, fling: V(this.sin * c * v, Math.max(3.5, s * v + 3.5), this.cos * c * v) }; }
      return { pos, yaw: this.yaw, pitch: -it.a };
    }
    if (it.type === 'slide') {
      if (it.t < 1.3) { const u = it.t / 1.3; return { pos: it.bottom.clone().lerp(it.top, u).add(V(0, Math.abs(Math.sin(u * 16)) * .08, 0)), yaw: this.yaw, pitch: 0, stand: true, walk: true }; }
      if (it.t < 1.75) return { pos: it.top.clone().lerp(it.curve.getPoint(0), (it.t - 1.3) / .45), yaw: this.yaw, pitch: 0 };
      it.u = Math.min(1, it.u + dt * (.25 + (it.t - 1.75) * 1.4)); const pos = it.curve.getPoint(it.u), d = it.curve.getTangent(it.u);
      return { pos: pos.add(V(0, -SEAT + .1, 0)), yaw: this.yaw, pitch: Math.atan2(-d.y, Math.hypot(d.x, d.z)) * .8, done: it.u >= 1, exit: it.end, sliding: true, cheer: it.u >= 1 };
    }
    if (it.type === 'seesaw') {
      it.w += -5 * dt; let bump = false; it.a += it.w * dt * .5;
      // our end is at -x; a positive angle lifts the snowman and drops us
      if (it.a > .23) { it.a = .23; it.w = -Math.abs(it.w) * .2; }
      if (it.a < -.23) { it.a = -.23; it.w = 0; }
      if (it.a <= -.22 && !it.wait) { bump = it.t > .3; it.w = 0; it.t = 0; it.wait = true; }
      if (it.wait && it.t > (input.jump ? 0 : .5)) { it.w = input.jump ? 4.2 : 2.8; it.wait = false; it.a = -.219; }
      const l = -1.7, c = Math.cos(it.a), pos = V(it.mesh.position.x + this.cos * l * c, it.mesh.position.y + Math.sin(it.a) * l + .1 - SEAT + .1, it.mesh.position.z - this.sin * l * c);
      return { pos, yaw: this.yaw + PI / 2, pitch: -it.a * .6, bump };
    }
    // roundabout
    if (input.pump) it.w = Math.min(4.2, it.w + 1.8 * dt); else it.w += (1 - it.w) * Math.min(1, dt * .15);
    const a = it.a + 1, c = it.center; const done = input.jump;
    return { pos: V(c.x + Math.sin(a) * 1.3, c.y + .42 - SEAT + .12, c.z + Math.cos(a) * 1.3), yaw: a, pitch: 0, roll: 0, done, fling: done ? V(Math.cos(a) * it.w * 1.3 + Math.sin(a) * 3, 6, -Math.sin(a) * it.w * 1.3 + Math.cos(a) * 3) : null };
  }
}
