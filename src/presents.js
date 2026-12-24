// One wrapped present in every house, each hiding a different surprise.
import * as THREE from 'three';
import { Kit, PAT, rng } from './kit.js';
import { C } from './level.js';

const PI = Math.PI, o = (c, r = .4, m = 0, e = 0) => ({ c, r, m, e, s: 0, nc: 1 }), gold = o(C.gold, .25, 1), fur = c => ({ c, c2: c, p: PAT.fur, r: .9, s: 0, nc: 1 });
const eyes = (k, x, y, z) => { for (const s of [-1, 1]) k.sph(.028, o('#14101a', .1), [s * x, y, z]); };
export const TOYS = [
  ['A teddy bear', 'Pre-hugged for your convenience.', k => { const f = fur('#b07a48'); k.sph(.22, f, [0, 0, 0], [0, 0, 0], [1, 1.1, .9]); k.sph(.19, f, [0, .34, 0]); for (const s of [-1, 1]) { k.sph(.08, f, [s * .15, .5, 0]); k.sph(.09, f, [s * .23, .04, .05]); k.sph(.11, f, [s * .13, -.22, .1]); } k.sph(.09, fur('#f2d9b5'), [0, .3, .16]); eyes(k, .07, .39, .17); k.tor(.14, .035, o(C.red), [0, .19, 0]); }],
  ['A toy train', 'Choo choo, et cetera.', k => { k.box([.62, .1, .3], o('#22283c'), [0, -.1, 0]); k.cyl(.14, .34, o(C.red), [.12, .09, 0], [0, 0, PI / 2]); k.box([.22, .34, .28], o(C.green), [-.2, .12, 0]); k.cyl(.05, .18, o('#22283c'), [.22, .28, 0]); for (const x of [-.2, .02, .24]) for (const z of [-.17, .17]) k.cyl(.09, .05, gold, [x, -.16, z], [PI / 2, 0, 0]); }],
  ['A rocket', 'Not flight certified.', k => { k.cyl(.17, .55, o(C.white), [0, .05, 0]); k.cyl(.17, .25, { ...o(C.red), rt: .01 }, [0, .45, 0]); k.sph(.07, o(C.blue, .1, .5), [0, .14, .15]); for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; k.box([.04, .24, .18], o(C.red), [Math.sin(a) * .2, -.2, Math.cos(a) * .2], [0, a, 0]); } k.sph(.09, o('#ffb14a', .5, 0, 1), [0, -.3, 0], [0, 0, 0], [1, 1.7, 1]); }],
  ['A drum', 'Your neighbours send their regards.', k => { k.cyl(.3, .3, o(C.red)); for (const y of [-.14, .14]) k.tor(.3, .03, gold, [0, y, 0]); k.cyl(.28, .03, o(C.cream), [0, .16, 0]); for (const s of [-1, 1]) { k.cyl(.018, .5, o(C.wood), [s * .12, .26, 0], [0, 0, s * 1.2]); k.sph(.045, o(C.wood), [s * .34, .35, 0]); } }],
  ['A rubber duck', 'Wrong season. Great duck.', k => { const y = o('#ffd21f', .25); k.sph(.24, y, [0, 0, 0], [0, 0, 0], [1, .8, 1.25]); k.sph(.16, y, [0, .25, .14]); k.sph(.07, o('#ff8a24'), [0, .22, .3], [0, 0, 0], [1.2, .5, 1]); eyes(k, .07, .3, .27); k.sph(.09, y, [0, .08, -.28], [.6, 0, 0], [.8, .5, 1.2]); }],
  ['A puppy', 'Assembly not required. Walkies are.', k => { const f = fur('#f4e6cf'), b = fur('#8a5630'); k.sph(.2, f, [0, -.04, -.05], [0, 0, 0], [1, .95, 1.2]); k.sph(.19, f, [0, .24, .14]); for (const s of [-1, 1]) { k.sph(.09, b, [s * .18, .25, .12], [0, 0, s * .3], [.6, 1.4, .8]); k.sph(.08, f, [s * .12, -.2, .14]); } k.sph(.035, o('#14101a', .1), [0, .21, .33]); eyes(k, .08, .29, .3); k.sph(.05, b, [0, .08, -.34], [-.7, 0, 0], [.7, 1.6, .7]); }],
  ['A ukulele', 'Three chords included.', k => { const w = { c: '#c68a4a', c2: C.dark, p: PAT.wood, r: .35, s: 0, nc: 1 }; k.sph(.2, w, [0, -.16, 0], [0, 0, 0], [1, 1, .35]); k.sph(.14, w, [0, .08, 0], [0, 0, 0], [1, 1, .4]); k.box([.07, .46, .05], o('#4a2a17'), [0, .38, 0]); k.box([.13, .12, .06], o('#4a2a17'), [0, .64, 0]); k.sph(.055, o('#1a0f0a'), [0, -.08, .07], [0, 0, 0], [1, 1, .2]); }],
  ['A lump of coal', 'Santa has been reading your history.', k => { for (let i = 0; i < 5; i++) k.sph(.16, o('#1d1c22', .55, .3), [Math.sin(i * 2.4) * .1, Math.cos(i * 1.7) * .07, Math.cos(i * 2.4) * .1], [i, i * 2, 0], [1, .8, .9]); }],
  ['A star wand', 'Grants exactly zero wishes.', k => { k.cyl(.03, .65, o(C.lilac), [0, -.15, 0]); k.star(.24, .11, .09, o('#ffe27a', .3, .3, .7), [0, .32, 0]); k.tor(.05, .025, o(C.pink), [0, .1, 0]); }],
  ['Extremely warm socks', 'Exactly what you asked for. Apparently.', k => { for (const s of [-1, 1]) { const q = { c: s < 0 ? C.red : C.green, c2: '#ffffff', p: PAT.knit, k: 2.4, r: .95, s: 0, nc: 1 }; k.box([.18, .42, .14], q, [s * .16, .05, 0]); k.box([.18, .15, .3], q, [s * .16, -.19, .08]); k.box([.2, .09, .16], o('#ffffff', .95), [s * .16, .29, 0]); } }],
  ['A golden bell', 'Ding. That is its whole thing.', k => { k.cyl(.26, .3, { ...gold, rt: .15 }, [0, 0, 0]); k.sph(.155, gold, [0, .15, 0]); k.tor(.27, .035, gold, [0, -.15, 0]); k.sph(.07, gold, [0, -.2, 0]); for (const s of [-1, 1]) k.sph(.1, o(C.red), [s * .1, .34, 0], [0, 0, s * .4], [1.2, .6, .4]); }],
  ['A snow globe', 'A tiny winter, for emergencies.', k => { k.cyl(.24, .16, { c: '#7a3b2a', c2: C.dark, p: PAT.wood, s: 0, nc: 1 }, [0, -.2, 0]); k.mesh(new THREE.ConeGeometry(.13, .3, 10), o('#1d7a50'), [0, .07, 0]); k.tor(.22, .025, o('#cfeaff', .1, .6), [0, .08, 0], [PI / 2, 0, 0]); k.tor(.22, .025, o('#cfeaff', .1, .6), [0, .08, 0], [PI / 2, PI / 2, 0]); for (let i = 0; i < 8; i++) k.sph(.022, o('#ffffff', .5, 0, .5), [Math.sin(i * 2.4) * .14, .02 + i * .03, Math.cos(i * 2.4) * .14]); }],
  ['A gingerbread friend', 'Please introduce yourself before snacking.', k => { const g = { c: '#c27a3a', c2: '#9a5522', p: PAT.ginger, r: .9, s: 0, nc: 1 }, i = o('#fffaf2'); k.sph(.19, g, [0, .28, 0], [0, 0, 0], [1, 1, .5]); k.sph(.18, g, [0, 0, 0], [0, 0, 0], [1, 1.2, .5]); for (const s of [-1, 1]) { k.cap(.07, .16, g, [s * .21, .06, 0], [0, 0, s * 1.1]); k.cap(.075, .14, g, [s * .1, -.24, 0], [0, 0, s * .3]); } eyes(k, .06, .31, .1); for (let j = 0; j < 2; j++) k.sph(.028, i, [0, .05 - j * .1, .1]); }],
  ['A spinning top', 'Already dizzy.', k => { k.cyl(.02, .28, { ...o(C.teal), rt: .3 }, [0, -.08, 0]); k.cyl(.3, .12, o(C.gold, .3, .6), [0, .11, 0]); k.cyl(.3, .08, { ...o(C.red), rt: .08 }, [0, .2, 0]); k.cyl(.035, .2, gold, [0, .32, 0]); }],
];

const WRAPS = [[C.red, C.white, PAT.dots, C.gold], [C.green, C.gold, PAT.stripes, C.red], [C.navy, C.ice, PAT.flakes, C.white], [C.lilac, C.white, PAT.plaid, C.pink]];
export class Presents {
  constructor(scene, mat, homes) {
    const geo = f => { const k = new Kit(); f(k); return k.geometry(); };
    const wraps = WRAPS.map(([c, c2, p, rb]) => { const w = { c, c2, p, k: 1.5, r: .4, s: 0, nc: 1, rad: .05 }, r = o(rb, .3, .4); return { base: geo(k => { k.box([.8, .6, .8], w, [0, .3, 0]); k.box([.83, .62, .14], r, [0, .3, 0]); k.box([.14, .62, .83], r, [0, .3, 0]); }), lid: geo(k => { k.box([.9, .18, .9], w); k.box([.93, .2, .15], r); k.box([.15, .2, .93], r); for (const s of [-1, 1]) k.tor(.13, .05, r, [s * .12, .15, 0], [.5, 0, -s * .4]); k.sph(.08, r, [0, .13, 0]); }) }; });
    const R = rng((Math.random() * 1e9) | 0), order = TOYS.map((_, i) => i).sort(() => R() - .5);
    this.mat = mat; this.scene = scene; this.toys = new Map(); this.drops = [];
    this.wraps = wraps; this.list = homes.map((h, i) => { const g = new THREE.Group(); g.position.copy(h.present); g.rotation.y = h.ry + (i % 5 - 2) * .2; const w = wraps[i % 4], base = new THREE.Mesh(w.base, mat), lid = new THREE.Mesh(w.lid, mat); lid.position.y = .69; base.castShadow = lid.castShadow = true; g.add(base, lid); scene.add(g); return { i, home: h, pos: h.present, group: g, lid, toy: order[i % order.length], mesh: null, t: -1 }; });
  }
  get count() { return this.list.filter(p => p.t >= 0).length; }
  // a present tossed from the air: it floats down on a little canopy and can be opened where it lands
  drop(pos, vel, ground, toy) {
    if (this.drops.length >= 24) this.scene.remove(this.drops.shift().group);
    this.chute ||= (() => { const k = new Kit(); k.mesh(new THREE.SphereGeometry(.95, 16, 8, 0, PI * 2, 0, PI * .42), o(C.red, .6), [0, 1.3, 0]); for (const [x, z] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) k.cyl(.012, 1.45, o('#ffffff', .8), [x * .43, 1.23, z * .43], [-z * .6, 0, x * .6]); return k.geometry(); })();
    const w = this.wraps[toy % this.wraps.length], g = new THREE.Group(), base = new THREE.Mesh(w.base, this.mat), lid = new THREE.Mesh(w.lid, this.mat), chute = new THREE.Mesh(this.chute, this.mat); lid.position.y = .69; base.castShadow = lid.castShadow = chute.castShadow = true; chute.material.side = THREE.FrontSide; g.add(base, lid, chute); g.position.copy(pos); this.scene.add(g);
    const p = { pos: g.position, group: g, lid, chute, toy: toy % TOYS.length, mesh: null, t: -1, falling: true, vel: vel.clone(), ground, dropped: true }; this.drops.push(p); return p;
  }
  near(pos) { return [...this.list, ...this.drops].find(p => p.t < 0 && !p.falling && Math.abs(p.pos.y - pos.y) < 1 && Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z) < 1.8); }
  open(p, instant) {
    if (p.t >= 0) return null; p.t = instant ? 3 : 0;
    let g = this.toys.get(p.toy); if (!g) { const k = new Kit(); TOYS[p.toy][2](k); this.toys.set(p.toy, g = k.geometry()); }
    p.mesh = new THREE.Mesh(g, this.mat); p.group.add(p.mesh); this.pose(p); return TOYS[p.toy];
  }
  pose(p) {
    const t = p.t, u = Math.min(1, t / .9), rise = 1 - (1 - u) ** 3; p.mesh.position.y = .3 + rise * .85 + Math.sin(t * 2.2) * .05 * u; p.mesh.scale.setScalar(.2 + rise * 1.05); p.mesh.rotation.y = t * 1.1;
    const f = Math.min(1, t / .7); p.lid.position.set(f * .75, .69 + Math.sin(f * PI) * 1.1 - f * .6, f * .35); p.lid.rotation.set(f * 1.2, 0, -f * 2.9);
  }
  update(dt) {
    for (const p of [...this.list, ...this.drops]) {
      if (p.t >= 0) { p.t += dt; this.pose(p); }
      if (!p.falling) continue;
      p.vel.x *= Math.exp(-.7 * dt); p.vel.z *= Math.exp(-.7 * dt); p.vel.y += (-5.5 - p.vel.y) * Math.min(1, dt * 2.5); p.pos.addScaledVector(p.vel, dt); p.group.rotation.y += dt * .7; p.group.rotation.z = Math.sin(p.pos.y * .8) * .12;
      const floor = p.ground(p.pos); if (p.pos.y <= floor) { p.pos.y = floor; p.falling = false; p.landed = true; p.chute.visible = false; p.group.rotation.z = 0; }
    }
  }
  reset() { for (const p of this.drops) this.scene.remove(p.group); this.drops.length = 0; for (const p of this.list) { if (p.mesh) p.group.remove(p.mesh); p.mesh = null; p.t = -1; p.lid.position.set(0, .69, 0); p.lid.rotation.set(0, 0, 0); } }
}
