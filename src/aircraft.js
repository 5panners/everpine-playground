// The Christmas microlight and the hot air balloon: easy, forgiving flight that can't stall or crash.
import * as THREE from 'three';
import { Kit, PAT } from './kit.js';
import { ground, BOUND } from './terrain.js';
import { C } from './level.js';

const PI = Math.PI, o = (c, r = .35, m = 0, e = 0) => ({ c, r, m, e, s: 0, nc: 1 }), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function planeModel() {
  const k = new Kit(), metal = o('#c9d2ea', .3, .8), dark = o('#1b1b24', .8), red = o(C.red, .25, .1);
  // pod with open seat, nose first along +z
  k.sph(.55, red, [0, .55, .55], [0, 0, 0], [.95, .75, 1.6]); k.box([.7, .18, 1.1], red, [0, .45, -.25]); k.box([.6, .7, .16], red, [0, .85, -.7], [-.15, 0, 0]); k.sph(.13, o('#ff3b4a', .3, 0, .8), [0, .58, 1.47]);
  // wheels
  for (const [x, z] of [[0, 1.05], [-.8, -.5], [.8, -.5]]) { k.cyl(.2, .14, dark, [x, .2, z], [0, 0, PI / 2]); k.cyl(.035, Math.hypot(x, .35), metal, [x / 2, .36, z], [0, 0, x ? (x > 0 ? 1 : -1) * 1.2 : 0]); }
  // mast, struts and the candy-striped wing
  k.cyl(.05, 1.75, metal, [0, 1.5, -.55]); for (const s of [-1, 1]) { k.cyl(.035, 2.1, metal, [s * .95, 1.6, -.2], [0, 0, -s * 1.02]); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = s * (.3 + i * .55); k.box([.56, .09, 1.5 - i * .12], o(i % 2 ? C.white : C.red, .5), [x, 2.4 + i * .05, -.15 - i * .17], [0, s * .26, s * .06]); }
  k.box([.12, .1, 1.7], metal, [0, 2.42, -.2]); k.star(.2, .09, .08, o('#ffd35e', .3, .4, .7), [0, 2.7, .35]);
  // pusher engine, tail boom and fin
  k.cyl(.22, .4, dark, [0, 1.05, -.95], [PI / 2, 0, 0]); k.cyl(.04, 1.6, metal, [0, .7, -1.5], [PI / 2, 0, 0]); k.box([.08, .65, .45], o(C.green, .4), [0, .98, -2.25]); k.box([1.2, .07, .38], o(C.green, .4), [0, .72, -2.25]);
  for (const s of [-1, 1]) k.box([.3, .26, .3], o(s > 0 ? C.green : C.gold, .4), [s * .55, .62, -.45]); // the cargo
  const prop = new Kit(); prop.box([1.5, .11, .05], o('#3a2417', .5)); prop.box([.11, 1.5, .05], o('#3a2417', .5)); prop.sph(.09, o('#ffc24a', .3, .8));
  return { body: k.geometry(), prop: prop.geometry() };
}
export function balloonModel() {
  const k = new Kit(), wick = { c: '#b98149', c2: '#7a4a28', p: PAT.knit, r: .95, s: 0, nc: 1, k: 1.6 };
  for (const [w, d, x, z] of [[1.7, .14, 0, .8], [1.7, .14, 0, -.8], [.14, 1.5, .8, 0], [.14, 1.5, -.8, 0]]) { k.box([w, .8, d], wick, [x, .5, z]); k.box([w + .06, .12, d + .06], o('#6d422b', .7), [x, .92, z]); }
  k.box([1.6, .12, 1.6], o('#7a4a28', .8), [0, .12, 0]);
  for (const x of [-.75, .75]) for (const z of [-.75, .75]) k.cyl(.025, 2.9, o('#3a2417', .8), [x * 1.16, 2.3, z * 1.16], [-z * .14, 0, x * .14]);
  k.cyl(.3, .22, o('#8d95ad', .3, .9), [0, 3.1, 0]);
  // envelope in gores
  const prof = [[.95, 3.7], [1.5, 4.3], [2.55, 5.4], [3.15, 6.7], [3.2, 7.8], [2.8, 8.9], [1.9, 9.8], [.9, 10.3], [.02, 10.45]].map(([x, y]) => new THREE.Vector2(x, y));
  const cols = [C.red, C.cream, C.green, C.cream];
  for (let i = 0; i < 16; i++) { const g = new THREE.LatheGeometry(prof, 3, i / 16 * PI * 2, PI / 8); k.mesh(g, { c: cols[i % 4], r: .55, s: .5, e: .06, nc: 1 }); }
  k.tor(3.19, .14, o(C.gold, .3, .7), [0, 7.25, 0], [PI / 2, 0, 0]); k.tor(.97, .1, o(C.gold, .3, .7), [0, 3.72, 0], [PI / 2, 0, 0]); k.star(.45, .2, .16, o('#ffd35e', .3, .4, .7), [0, 10.95, 0]);
  const flame = new Kit(); flame.sph(.2, o('#ff8a2a', .6, 0, 1), [0, .25, 0], [0, 0, 0], [.9, 2, .9]); flame.sph(.11, o('#ffe08a', .6, 0, 1), [0, .15, 0], [0, 0, 0], [1, 1.7, 1]);
  return { body: k.geometry(), flame: flame.geometry() };
}

// c: {gas (-1..1), turn, up, down}
export function fly(v, dt, c, world, keepOut, near) {
  const ev = [], p = v.pos, balloon = v.type === 'balloon', floor = ground(p.x, p.z), ceil = 285;
  const h = p.y - floor, air = !v.grounded;
  const climb = (c.up ? 1 : 0) - (c.down ? 1 : 0);
  if (balloon) {
    v.vy += (climb * 7 - v.vy) * Math.min(1, dt * 1.6); v.yaw -= c.turn * .9 * dt;
    v.speed += ((air ? c.gas * 9 : 0) - v.speed) * Math.min(1, dt * .8);
  } else {
    const want = air ? (c.gas > .1 ? 24 : c.gas < -.1 ? 9 : 15) : (c.gas > .1 || c.up ? 16 : 0);
    v.speed += (want - v.speed) * Math.min(1, dt * (air ? 1 : 1.3));
    const lift = air || v.speed > 8;
    v.vy += ((lift ? climb * 9 : 0) - v.vy) * Math.min(1, dt * 3);
    v.yaw -= c.turn * 1.25 * dt * (air ? 1 : clamp(v.speed / 8, 0, 1));
  }
  v.roll += ((balloon ? 0 : c.turn * (air ? .45 : 0)) - v.roll) * Math.min(1, dt * 4);
  p.x += Math.sin(v.yaw) * v.speed * dt; p.z += Math.cos(v.yaw) * v.speed * dt; p.y += v.vy * dt;
  // stay over the valley, under the ceiling, and outside the great tree
  const r = Math.hypot(p.x, p.z); if (r > BOUND) { p.x *= BOUND / r; p.z *= BOUND / r; }
  if (p.y > ceil) { p.y = ceil; v.vy = 0; }
  const R = keepOut(p.y) + (balloon ? 4 : 3.5), rr = Math.hypot(p.x, p.z); if (rr < R && rr > .01) { p.x *= R / rr; p.z *= R / rr; }
  // nudge off houses, props and tall trees
  const mid = balloon ? 1.2 : 1, rad = balloon ? 1.6 : 1.3, l = world.near(p.x, p.y + mid, p.z, 3.5, near).filter(q => !q.soft), d = world.dist(l, p.x, p.y + mid, p.z);
  if (d < rad && world.hit) {
    const e = .05, g = (x, y, z) => world.dist(l, x, y + mid, z); let nx = g(p.x + e, p.y, p.z) - g(p.x - e, p.y, p.z), ny = g(p.x, p.y + e, p.z) - g(p.x, p.y - e, p.z), nz = g(p.x, p.y, p.z + e) - g(p.x, p.y, p.z - e); const n = Math.hypot(nx, ny, nz);
    if (n > 1e-6) { const push = rad - d; p.x += nx / n * push; p.y += ny / n * push; p.z += nz / n * push; if (push > .15) { v.speed *= .9; ev.push('bump'); } }
  }
  const g2 = ground(p.x, p.z);
  if (p.y <= g2 + .02 || (!air && climb <= 0 && (balloon || v.speed <= 8))) { if (air && v.vy < -3) ev.push('land'); p.y = g2; v.vy = Math.max(0, climb > 0 ? v.vy : 0); v.grounded = true; if (balloon) v.speed *= Math.max(0, 1 - dt * 5); }
  if (p.y > g2 + .15) v.grounded = false;
  void h; return ev;
}
