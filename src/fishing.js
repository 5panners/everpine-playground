// Ice fishing on the frozen lake: cast, wait for the dip, strike, then reel without snapping the line.
import * as THREE from 'three';
import { Kit, PAT } from './kit.js';
import { ground, LAKE } from './terrain.js';
import { glows } from './materials.js';
import { C } from './level.js';

const PI = Math.PI, o = (c, r = .5, m = 0, e = 0) => ({ c, r, m, e, s: 0, nc: 1 });
// name, line, how hard it fights, how common, length in cm, colours
export const CATCHES = [
  ['A tinsel minnow', 'Small, shiny, very pleased with itself.', .7, 26, [8, 14], '#cfd8ee', '#8fb4ff'],
  ['A snowflake perch', 'No two are alike. This one is fairly alike.', 1, 22, [18, 32], '#7fc9e8', '#ffffff'],
  ['A candy cane trout', 'Minty. Do not check.', 1.2, 18, [30, 52], '#e2304a', '#ffffff'],
  ['A holly pike', 'Grumpy, green and festive against its will.', 1.55, 11, [55, 90], '#2f8a57', '#ffd35e'],
  ['A lost mitten', 'Someone will want this back.', .5, 9, null, C.red],
  ['A frozen fruitcake', 'Still perfectly edible, which is the worrying part.', .8, 7, null, '#8a4a22'],
  ['The Great Christmas Carp', 'The old-timers said it was a story.', 2.1, 4, [110, 160], '#ffc22e', '#ff5a3c'],
];
function fishModel(a, b) { const k = new Kit(); k.sph(.3, o(a, .25, .35), [0, 0, 0], [0, 0, 0], [1.7, .8, .55]); k.sph(.17, o(b, .3, .2), [0, -.08, 0], [0, 0, 0], [2.2, .7, .9]); for (const s of [-1, 1]) { k.box([.26, .1, .05], o(b, .3), [-.57, s * .1, 0], [0, 0, -s * .7]); k.sph(.035, o('#14101a', .1), [.34, .06, s * .14]); } k.box([.22, .17, .04], o(b, .3), [-.02, .25, 0], [0, 0, .5]); return k.geometry(); }
function oddModel(i, a) { const k = new Kit(); if (i === 4) { k.box([.34, .46, .18], { c: a, c2: '#ffffff', p: PAT.knit, k: 2.4, r: .95, s: 0, nc: 1 }); k.sph(.11, o(a, .95), [.2, .02, 0]); k.box([.38, .12, .22], o('#ffffff', .95), [0, -.27, 0]); } else { k.cyl(.3, .26, o(a, .8)); k.cyl(.31, .05, o('#fff3e0', .6), [0, .15, 0]); for (let j = 0; j < 6; j++) k.sph(.05, o(j % 2 ? C.red : C.green, .3), [Math.sin(j) * .18, .2, Math.cos(j) * .18]); } return k.geometry(); }

export class Fishing {
  constructor(scene, mat, opts = {}) {
    this.mat = mat; this.models = new Map(); this.total = 0; this.best = null;
    // holes sit on the side of the lake that faces the village
    const to = Math.atan2(-LAKE.z, -LAKE.x), k = new Kit(), lights = [];
    this.holes = [-.5, 0, .5].map(d => {
      const a = to + d, x = LAKE.x + Math.cos(a) * LAKE.r * .55, z = LAKE.z + Math.sin(a) * LAKE.r * .55, y = ground(x, z), yaw = Math.atan2(LAKE.x - x, LAKE.z - z), f = [Math.sin(yaw), Math.cos(yaw)];
      const hx = x + f[0] * 1.5, hz = z + f[1] * 1.5;
      k.cyl(.62, .05, o('#04121f', .05, .4), [hx, y + .02, hz]); k.tor(.68, .11, { c: '#ffffff', p: PAT.puff, r: .95, nc: 1 }, [hx, y + .05, hz], [PI / 2, 0, 0]);
      k.cyl(.34, .12, o('#b98149', .8), [x, y + .48, z]); for (let i = 0; i < 3; i++) k.cyl(.05, .45, o('#6d422b', .8), [x + Math.sin(i * 2.1) * .2, y + .22, z + Math.cos(i * 2.1) * .2]);
      k.cyl(.22, .34, o('#3e6fb0', .35, .6), [x - f[1] * .9, y + .18, z + f[0] * .9]); // bucket
      const lx = x + f[1] * 1.3, lz = z - f[0] * 1.3; k.cyl(.05, 1.7, o('#2b2f45', .4, .5), [lx, y + .85, lz]); k.sph(.14, o('#ffd27a', .3, 0, 1), [lx, y + 1.8, lz]); lights.push({ p: new THREE.Vector3(lx, y + 1.8, lz), c: new THREE.Color('#ffb45a'), s: 1.4 });
      return { seat: new THREE.Vector3(x, y, z), water: new THREE.Vector3(hx, y + .06, hz), yaw };
    });
    if (opts.still !== false) { const still = new THREE.Mesh(k.geometry(), mat); still.castShadow = still.receiveShadow = true; scene.add(still, glows(lights)); }
    const rk = new Kit(); rk.cyl(.035, 1.8, o('#6d422b', .6), [0, .9, 0]); rk.cyl(.1, .09, o('#c9d2ea', .3, .9), [0, .3, .06], [PI / 2, 0, 0]);
    this.rod = new THREE.Mesh(rk.geometry(), mat); this.rod.rotation.order = 'YXZ';
    const bk = new Kit(); bk.sph(.11, o('#e2304a', .3)); bk.sph(.085, o('#ffffff', .3), [0, -.07, 0]); bk.cyl(.012, .14, o('#14101a'), [0, .14, 0]);
    this.bob = new THREE.Mesh(bk.geometry(), mat);
    this.line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3)), new THREE.LineBasicMaterial({ color: '#e8f0ff' })); this.line.frustumCulled = false;
    this.fish = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    for (const m of [this.rod, this.bob, this.line, this.fish]) { m.visible = false; scene.add(m); }
    this.hole = null;
  }
  near(p) { return this.holes.find(h => Math.hypot(h.seat.x - p.x, h.seat.z - p.z) < 2.6 && Math.abs(h.seat.y - p.y) < 1.2); }
  start(h) { this.hole = h; this.rod.visible = this.bob.visible = this.line.visible = true; this.fish.visible = false; this.set('ready'); this.pose(0); }
  stop() { this.hole = null; this.rod.visible = this.bob.visible = this.line.visible = this.fish.visible = false; }
  set(s) { this.state = s; this.t = 0; }
  roll() { const sum = CATCHES.reduce((a, c) => a + c[3], 0); let r = Math.random() * sum; return CATCHES.findIndex(c => (r -= c[3]) < 0); }
  // pressed: the button went down this frame; held: it is down now
  update(dt, pressed, held) {
    const ev = []; this.t += dt;
    if (this.state === 'ready' || this.state === 'got' || this.state === 'lost') {
      if (pressed && (this.state === 'ready' || this.t > .7)) { this.set('wait'); this.wait = 1.8 + Math.random() * 4.5; this.fish.visible = false; this.bob.visible = this.line.visible = true; ev.push('cast'); }
    } else if (this.state === 'wait') {
      if (pressed && this.t > .4) { this.set('ready'); ev.push('early'); } else if (this.t > this.wait) { this.set('bite'); ev.push('bite'); }
    } else if (this.state === 'bite') {
      if (pressed) { this.set('reel'); this.kind = this.roll(); this.progress = .3; this.tension = .25; this.pull = 0; this.next = .6; ev.push('hook'); } else if (this.t > 1.1) { this.set('lost'); this.why = 'Too slow. It took the bait and left.'; ev.push('away'); }
    } else if (this.state === 'reel') {
      const [, , fight] = CATCHES[this.kind]; this.next -= dt; if (this.next <= 0) { this.pull = this.pull ? 0 : 1; this.next = this.pull ? .5 + Math.random() * .7 : .7 + Math.random(); if (this.pull) ev.push('surge'); }
      if (held) { this.progress += dt * (this.pull ? .08 : .34) / Math.sqrt(fight); this.tension += dt * (.16 + this.pull * .55) * fight; }
      else { this.tension -= dt * .85; this.progress -= dt * (this.pull ? .1 : .025) * fight; }
      this.tension = Math.max(0, this.tension);
      if (this.tension >= 1) { this.set('lost'); this.why = 'Snap! Ease off when it pulls.'; ev.push('snap'); }
      else if (this.progress <= 0) { this.set('lost'); this.why = 'It slipped the hook. Keep reeling.'; ev.push('away'); }
      else if (this.progress >= 1) this.land(ev);
    }
    this.pose(dt); return ev;
  }
  land(ev) {
    this.set('got'); const [name, line, , , size, a, b] = CATCHES[this.kind]; const cm = size ? Math.round(size[0] + Math.random() * Math.random() * (size[1] - size[0])) : 0; this.total++;
    if (cm && (!this.best || cm > this.best.cm)) this.best = { name, cm };
    this.last = { name, line, cm }; let g = this.models.get(this.kind); if (!g) this.models.set(this.kind, g = size ? fishModel(a, b) : oddModel(this.kind, a));
    this.fish.geometry = g; this.fish.scale.setScalar(cm ? .7 + cm / 110 : 1.2); this.fish.visible = true; this.bob.visible = this.line.visible = false; ev.push('catch');
  }
  pose(dt) {
    const h = this.hole, T = performance.now() / 1000, s = this.state, f = [Math.sin(h.yaw), Math.cos(h.yaw)], reel = s === 'reel';
    const bend = reel ? this.tension : 0, lean = s === 'got' ? .35 : .95 + bend * .45 + (s === 'bite' ? Math.sin(T * 30) * .05 : 0);
    const hand = this.rod.position.set(h.seat.x + f[0] * .45 + f[1] * .2, h.seat.y + .75, h.seat.z + f[1] * .45 - f[0] * .2); this.rod.rotation.set(lean, h.yaw, 0);
    const tip = new THREE.Vector3(0, 1.8, 0).applyEuler(this.rod.rotation).add(hand);
    const w = h.water, dip = s === 'bite' ? -.14 + Math.sin(T * 22) * .06 : reel ? -.1 : s === 'wait' ? Math.sin(T * 2.4) * .025 + (this.wait - this.t < 1 && this.wait - this.t > .6 ? -.05 : 0) : .02;
    this.bob.position.set(w.x + (reel ? Math.sin(T * (this.pull ? 13 : 4)) * .3 : 0), w.y + dip, w.z + (reel ? Math.cos(T * (this.pull ? 9 : 3)) * .3 : 0));
    const p = this.line.geometry.attributes.position; p.setXYZ(0, tip.x, tip.y, tip.z); p.setXYZ(1, this.bob.position.x, this.bob.position.y + .1, this.bob.position.z); p.needsUpdate = true;
    if (s === 'got') { const u = Math.min(1, this.t / .7); this.fish.position.set(w.x, w.y + .2 + u * 1.3 + Math.sin(T * 3) * .05, w.z); this.fish.rotation.set(0, h.yaw + Math.sin(this.t * 1.3) * .5, Math.sin(this.t * 14) * .25 * Math.max(0, 1 - this.t / 2.5)); }
  }
}
