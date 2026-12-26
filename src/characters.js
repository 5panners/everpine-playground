// Eight climbers, sculpted from the modelling kit, sharing one procedural rig.
import * as THREE from 'three';
import { Kit, PAT } from './kit.js';
import { C } from './level.js';
import { surface } from './materials.js';

const PI = Math.PI, F = (c, c2 = c, k = 1.6) => ({ c, c2, p: PAT.fur, k, r: .92, s: 0, nc: 1 }), S = (c, r = .5, m = 0) => ({ c, r, m, s: 0, nc: 1 }), KN = (c, c2 = '#ffffff') => ({ c, c2, p: PAT.knit, k: 2.4, r: .95, s: 0, nc: 1 }), FLUFF = { c: '#ffffff', c2: '#e8ecff', p: PAT.fur, k: 1.5, r: 1, s: 0, nc: 1 };
export const ACCENTS = ['#d61f3a', '#157a49', '#2f6fe0', '#ffb52e', '#8a4fe0', '#ff6fa5', '#17a5a5', '#f2f2f7'];

const eyes = (k, x, y, z, s = 1, c = '#17131c') => { for (const e of [-1, 1]) { k.sph(.062 * s, S(c, .08), [e * x, y, z], [0, 0, 0], [.85, 1.2, .6]); k.sph(.02 * s, { ...S('#ffffff'), e: .25 }, [e * x + .018, y + .03 * s, z + .034 * s]); k.sph(.011 * s, { ...S('#ffffff'), e: .2 }, [e * x - .016, y - .025 * s, z + .036 * s]); } };
const blush = (k, x, y, z, c = '#ff8d8d') => { for (const e of [-1, 1]) k.sph(.06, S(c, .9), [e * x, y, z], [0, e * .5, 0], [1, .62, .3]); };
const santaHat = (k, y, c, s = 1) => { k.push([0, y, -.02], [-.12, 0, .08]); k.tor(.25 * s, .072 * s, FLUFF, [0, 0, 0]); k.cyl(.25 * s, .2 * s, KNP(c), [0, .1 * s, 0]); k.cyl(.225 * s, .26 * s, { ...KNP(c), rt: .1 * s }, [.02, .29 * s, 0], [0, 0, -.22]); k.cyl(.105 * s, .22 * s, { ...KNP(c), rt: .045 * s }, [.13 * s, .42 * s, 0], [0, 0, -1.05]); k.sph(.085 * s, FLUFF, [.25 * s, .42 * s, 0]); k.pop(); };
const KNP = c => ({ c, c2: c, p: PAT.fur, k: 2, r: .95, s: 0, nc: 1 });
const beanie = (k, y, c, s = 1) => { k.push([0, y, -.02], [-.1, 0, 0]); k.sph(.33 * s, KN(c), [0, -.03, 0], [0, 0, 0], [1, .78, 1]); k.tor(.31 * s, .065 * s, KNP(c), [0, 0, 0]); k.sph(.1 * s, FLUFF, [0, .27 * s, 0]); k.pop(); };
const scarf = (k, y, r, c) => { k.tor(r, .078, KN(c), [0, y, 0]); k.tor(r * .97, .065, KN(c), [0, y - .06, .01], [.08, 0, 0]); k.box([.13, .3, .06], { ...KN(c), rad: .03 }, [.13, y - .2, r + .125], [-.12, 0, .16]); k.box([.12, .22, .06], { ...KN(c), rad: .03 }, [.03, y - .16, r + .135], [-.12, 0, -.1]); };
const limb = (k, r, l, o) => k.cap(r, l, o, [0, -l / 2, 0]);
const boots = (L, c, y = -.2) => { for (const k of L) { k.sph(.125, S(c, .55), [0, y, .045], [0, 0, 0], [.95, .75, 1.35]); k.tor(.09, .042, FLUFF, [0, y + .09, 0]); } };

export const CAST = [
  { id: 'pip', name: 'Pip', kind: 'Penguin', line: 'Has never flown. Will be doing a lot of falling.', accent: 0, make(p, a) {
    const n = F('#27304f', '#1a2038'), w = F('#ffffff', '#eaf1ff'), o = S('#ff9a2e', .5);
    p.body.sph(.34, n, [0, .08, 0], [0, 0, 0], [1, 1.12, .95]); p.body.sph(.3, w, [0, .04, .085], [0, 0, 0], [.9, 1.05, .9]); scarf(p.body, .33, .235, a);
    p.head.sph(.35, n, [0, .14, 0], [0, 0, 0], [1.04, .96, 1]); for (const e of [-1, 1]) p.head.sph(.2, w, [e * .115, .11, .19], [0, 0, 0], [.95, 1.1, .8]); p.head.cyl(.085, .16, { ...o, rt: .012 }, [0, .06, .39], [PI / 2, 0, 0]); eyes(p.eyes, .13, .17, .345); blush(p.head, .25, .075, .3); santaHat(p.head, .37, a);
    for (const [k, s] of [[p.armL, 1], [p.armR, -1]]) k.sph(.2, n, [s * .05, -.14, 0], [0, 0, s * .2], [.38, 1.05, .7]); for (const k of [p.legL, p.legR]) k.sph(.12, o, [0, -.2, .07], [0, 0, 0], [1, .42, 1.45]); p.tail.sph(.12, n, [0, 0, -.06], [.5, 0, 0], [.8, .5, 1.3]); } },
  { id: 'juni', name: 'Juniper', kind: 'Fox', line: 'Clever, quick, and entirely covered in snow.', accent: 1, make(p, a) {
    const f = F('#f07a2b', '#d95f18'), w = F('#fff6ea', '#ffe9d2'), d = F('#4a2618');
    p.body.sph(.29, f, [0, .06, 0], [0, 0, 0], [1, 1.12, .92]); p.body.sph(.22, w, [0, .05, .12], [0, 0, 0], [.9, 1.1, .8]); scarf(p.body, .32, .22, a);
    p.head.sph(.36, f, [0, .14, 0], [0, 0, 0], [1.1, .9, .95]); for (const e of [-1, 1]) { p.head.sph(.19, w, [e * .19, .04, .15], [0, 0, 0], [1, .75, .9]); p.head.cyl(.14, .3, { ...f, rt: .02 }, [e * .23, .47, -.02], [0, 0, -e * .28]); p.head.cyl(.09, .2, { ...d, rt: .01 }, [e * .225, .44, .045], [0, 0, -e * .28]); } p.head.sph(.14, w, [0, .03, .3], [0, 0, 0], [1, .72, 1.05]); p.head.sph(.045, S('#1c1216', .15), [0, .075, .44], [0, 0, 0], [1.2, .85, .8]); eyes(p.eyes, .155, .175, .315); blush(p.head, .27, .05, .24);
    for (const k of [p.armL, p.armR]) { limb(k, .08, .16, f); k.sph(.09, d, [0, -.22, 0]); } for (const k of [p.legL, p.legR]) { limb(k, .095, .1, f); k.sph(.11, d, [0, -.2, .04], [0, 0, 0], [1, .7, 1.35]); } p.tail.sph(.17, f, [0, .1, -.2], [.7, 0, 0], [1, 1, 2]); p.tail.sph(.14, w, [0, .3, -.42], [.8, 0, 0], [.95, .95, 1.45]); } },
  { id: 'crumb', name: 'Crumb', kind: 'Gingerbread', line: 'Fresh from the oven. Avoids cocoa.', accent: 5, make(p, a) {
    const g = { c: '#c27a3a', c2: '#9a5522', p: PAT.ginger, k: 1.6, r: .9, s: 0, nc: 1 }, i = S('#fffaf2', .5);
    p.body.sph(.3, g, [0, .06, 0], [0, 0, 0], [1, 1.1, .72]); for (let j = 0; j < 3; j++) p.body.sph(.045, S([a, '#ffbe3d', a][j], .15), [0, .24 - j * .14, .22 - Math.abs(j - 1) * .015]); p.body.tor(.24, .025, i, [0, -.14, 0]);
    p.head.sph(.38, g, [0, .15, 0], [0, 0, 0], [1.04, 1, .72]); p.head.tube([[-.13, .06, .275], [-.07, .01, .29], [0, -.005, .295], [.07, .01, .29], [.13, .06, .275]], .018, i, 16); eyes(p.eyes, .14, .19, .262, 1.05); blush(p.head, .25, .08, .225, '#ff8fa8'); for (let j = 0; j < 9; j++) { const t = (j / 8 - .5) * 2.1; p.head.sph(.045, i, [Math.sin(t) * .33, .15 + Math.cos(t) * .325, .1]); }
    p.body.push([0, .33, .2]); p.body.sph(.05, S(a, .5)); for (const e of [-1, 1]) p.body.sph(.09, S(a, .5), [e * .11, 0, 0], [0, 0, e * .3], [1.1, .75, .5]); p.body.pop();
    for (const k of [p.armL, p.armR]) { limb(k, .1, .16, g); k.tor(.1, .02, i, [0, -.17, 0]); } for (const k of [p.legL, p.legR]) { limb(k, .12, .1, g); k.tor(.12, .02, i, [0, -.12, 0]); } } },
  { id: 'flurry', name: 'Flurry', kind: 'Snowman', line: 'Built this morning. Already out of breath.', accent: 2, make(p, a) {
    const w = { c: '#ffffff', c2: '#dfeaff', p: PAT.puff, r: .95, s: 0, nc: 1 }, tw = { c: '#6b4327', c2: '#4a2c18', p: PAT.wood, r: .9, s: 0, nc: 1 };
    p.body.sph(.36, w, [0, .03, 0], [0, 0, 0], [1, .95, .98]); for (let j = 0; j < 2; j++) p.body.sph(.04, S('#1d1a24', .3), [0, .17 - j * .15, .32 + j * .025]); scarf(p.body, .32, .23, a);
    p.head.sph(.34, w, [0, .14, 0]); p.head.cyl(.055, .32, { ...S('#ff8a24', .6), rt: .008 }, [0, .12, .46], [PI / 2 + .06, 0, 0]); eyes(p.eyes, .125, .2, .292); blush(p.head, .21, .08, .26, '#ffb1c4'); p.head.push([.05, .44, -.02], [-.1, 0, -.14]); p.head.cyl(.3, .04, S('#23273a', .6)); p.head.cyl(.19, .27, { ...S('#23273a', .6), rt: .21 }, [0, .14, 0]); p.head.cyl(.2, .07, KNP(a), [0, .055, 0]); p.head.sph(.035, S(C.red, .2), [.08, .07, .19]); for (const e of [-1, 1]) p.head.sph(.05, S('#1b8a4f'), [.08 + e * .06, .08, .185], [0, 0, e * .5], [1.2, .5, .4]); p.head.pop();
    for (const [k, s] of [[p.armL, 1], [p.armR, -1]]) { k.cyl(.028, .3, tw, [0, -.13, 0]); k.sph(.085, KN(a, a), [0, -.28, 0]); k.sph(.04, KN(a, a), [-s * .06, -.24, .03]); } for (const k of [p.legL, p.legR]) k.sph(.13, w, [0, -.18, .05], [0, 0, 0], [1, .7, 1.25]); } },
  { id: 'rudi', name: 'Rudi', kind: 'Reindeer', line: 'The nose is a safety feature.', accent: 0, make(p, a) {
    const f = F('#a8703f', '#8a5630'), l = F('#e9c79a', '#ddb482'), h = F('#4f2f1d'), an = S('#ecd6ab', .7);
    p.body.sph(.29, f, [0, .06, 0], [0, 0, 0], [1, 1.12, .92]); p.body.sph(.21, l, [0, .03, .12], [0, 0, 0], [.9, 1.1, .8]); p.body.tor(.215, .045, S(a, .5), [0, .31, 0]); p.body.sph(.07, S('#ffbe3d', .2, 1), [0, .24, .235]);
    p.head.sph(.34, f, [0, .15, 0], [0, 0, 0], [1.02, .98, .95]); p.head.sph(.2, l, [0, .03, .24], [0, 0, 0], [1.1, .8, .9]); p.head.sph(.085, { ...S('#ff2b2b', .15), e: .55 }, [0, .1, .43]); eyes(p.eyes, .145, .21, .292); blush(p.head, .245, .08, .24);
    for (const e of [-1, 1]) { p.head.sph(.13, f, [e * .37, .22, -.02], [0, 0, e * .5], [1.25, .6, .5]); p.head.sph(.08, l, [e * .385, .222, .03], [0, 0, e * .5], [1.2, .5, .4]); p.head.tube([[e * .13, .42, -.02], [e * .2, .6, -.05], [e * .34, .7, -.03], [e * .37, .86, 0]], .032, an, 14); p.head.tube([[e * .22, .62, -.05], [e * .15, .76, -.02]], .027, an, 6); p.head.tube([[e * .33, .7, -.03], [e * .46, .74, 0]], .025, an, 6); }
    p.head.sph(.1, l, [0, .46, .06], [.4, 0, 0], [.8, .9, .8]); for (const k of [p.armL, p.armR]) { limb(k, .08, .16, f); k.sph(.088, h, [0, -.22, 0]); } for (const k of [p.legL, p.legR]) { limb(k, .092, .1, f); k.sph(.11, h, [0, -.2, .03], [0, 0, 0], [1, .75, 1.2]); } p.tail.sph(.1, l, [0, .03, -.05], [0, 0, 0], [.8, 1.1, .8]); } },
  { id: 'mochi', name: 'Mochi', kind: 'Polar bear', line: 'Seventy percent fluff, thirty percent nap.', accent: 6, make(p, a) {
    const w = F('#ffffff', '#e3ebfa'), t = F('#ffeef0'), n = S('#22202c', .2);
    p.body.sph(.34, w, [0, .05, 0], [0, 0, 0], [1.02, 1.05, .95]); scarf(p.body, .33, .25, a);
    p.head.sph(.38, w, [0, .15, 0], [0, 0, 0], [1.06, .9, .95]); p.head.sph(.17, t, [0, .04, .3], [0, 0, 0], [1.1, .8, .85]); p.head.sph(.055, n, [0, .1, .435], [0, 0, 0], [1.25, .85, .7]); eyes(p.eyes, .15, .19, .325, .95); blush(p.head, .27, .07, .245, '#ffb0bb'); for (const e of [-1, 1]) { p.head.sph(.13, w, [e * .29, .42, -.04], [0, 0, 0], [1, 1, .6]); p.head.sph(.08, S('#ffc4cd', .9), [e * .285, .42, .025], [0, 0, 0], [1, 1, .4]); } beanie(p.head, .39, a, .72);
    for (const k of [p.armL, p.armR]) { limb(k, .11, .14, w); k.sph(.115, w, [0, -.2, 0]); } for (const k of [p.legL, p.legR]) { limb(k, .125, .06, w); k.sph(.135, w, [0, -.18, .05], [0, 0, 0], [1, .72, 1.3]); } p.tail.sph(.1, w); } },
  { id: 'tinsel', name: 'Tinsel', kind: 'Elf', line: 'On an unauthorised break from the toyshop.', accent: 1, make(p, a) {
    const s = F('#ffd3b0', '#ffc59a', .5), h = F('#c4562a', '#a5421c');
    p.body.cyl(.33, .5, { ...KNP(a), rt: .19, rad: .1 }, [0, .05, 0]); p.body.tor(.32, .06, FLUFF, [0, -.18, 0]); p.body.tor(.275, .04, S('#3a2417', .5), [0, .02, 0]); p.body.box([.12, .1, .05], S('#ffbe3d', .2, 1), [0, .02, .295]); for (let i = 0; i < 8; i++) { const q = i / 8 * PI * 2; p.body.cyl(.1, .16, { ...S(i % 2 ? C.red : '#ffffff', .8), rt: .01 }, [Math.sin(q) * .19, .25, Math.cos(q) * .19], [-Math.cos(q) * 2.2, 0, Math.sin(q) * 2.2]); }
    p.head.sph(.34, s, [0, .14, 0], [0, 0, 0], [1.02, .96, .95]); p.head.sph(.045, F('#ffb58e'), [0, .1, .335]); eyes(p.eyes, .13, .17, .298, 1.1, '#1f3d2c'); blush(p.head, .22, .07, .25, '#ff8f86'); p.head.tube([[-.08, .015, .305], [0, -.02, .315], [.08, .015, .305]], .012, S('#a8483a'), 10); for (const e of [-1, 1]) { p.head.cyl(.095, .32, { ...s, rt: .01 }, [e * .42, .18, -.03], [0, 0, -e * 1.25]); for (let j = 0; j < 4; j++) p.head.sph(.13, h, [e * (.12 + j * .06), .36 - j * .09, .2 - j * .08]); } p.head.sph(.33, h, [0, .18, -.07], [0, 0, 0], [1.05, .95, .95]); santaHat(p.head, .39, a, 1.12);
    for (const k of [p.armL, p.armR]) { limb(k, .08, .14, KNP(a)); k.tor(.075, .035, FLUFF, [0, -.16, 0]); k.sph(.085, S(C.red, .8), [0, -.23, 0]); } for (const k of [p.legL, p.legR]) { limb(k, .08, .1, { c: '#fff', c2: C.red, p: PAT.candy, k: 7, r: .8, s: 0, nc: 1 }); k.sph(.11, S(a, .6), [0, -.21, .05], [0, 0, 0], [.95, .65, 1.5]); k.sph(.035, S('#ffbe3d', .2, 1), [0, -.15, .235]); } } },
  { id: 'grum', name: 'Grumble', kind: 'Yeti', line: 'Lives up there. Forgot the keys.', accent: 3, make(p, a) {
    const f = F('#9fd0f5', '#74b0e8', 1.2), s = F('#e9f6ff', '#d6ecfb'), hn = S('#f3e2bd', .5);
    p.body.sph(.36, f, [0, .06, 0], [0, 0, 0], [1.05, 1.06, .95]); p.body.sph(.24, s, [0, .02, .15], [0, 0, 0], [1, 1.05, .8]);
    p.head.sph(.39, f, [0, .13, 0], [0, 0, 0], [1.08, .95, .95]); p.head.sph(.28, s, [0, .08, .16], [0, 0, 0], [1.08, .85, .83]); eyes(p.eyes, .125, .15, .375); blush(p.head, .24, .04, .33, '#ff9fb4'); p.head.tube([[-.1, -.01, .385], [0, -.035, .395], [.1, -.01, .385]], .013, S('#40506e'), 10); for (const e of [-1, 1]) { p.head.cyl(.028, .07, { ...S('#fff', .3), rt: .004 }, [e * .06, .008, .395]); p.head.cyl(.075, .22, { ...hn, rt: .012 }, [e * .27, .48, 0], [0, 0, -e * .45]); } for (let i = 0; i < 5; i++) p.head.sph(.09, f, [(i - 2) * .075, .47 - Math.abs(i - 2) * .02, .08], [0, 0, (2 - i) * .35], [.6, 1.4, .6]);
    p.body.tor(.25, .05, S(a, .5), [0, .31, 0]); p.body.sph(.065, S('#ffbe3d', .2, 1), [0, .235, .3]);
    for (const k of [p.armL, p.armR]) { limb(k, .12, .2, f); k.sph(.13, f, [0, -.27, 0]); k.sph(.09, s, [0, -.3, .06]); } for (const k of [p.legL, p.legR]) { limb(k, .13, .05, f); k.sph(.15, f, [0, -.17, .05], [0, 0, 0], [1, .7, 1.3]); for (let i = -1; i < 2; i++) k.sph(.045, s, [i * .075, -.19, .22]); } } },
];

const cacheG = new Map(); let charMat;
const PIV = { body: [0, .42, 0], head: [0, .78, 0], armL: [.29, .68, 0], armR: [-.29, .68, 0], legL: [.14, .26, 0], legR: [-.14, .26, 0], tail: [0, .32, -.27] };
export class Character {
  constructor(id, accent) {
    const d = CAST.find(c => c.id === id) || CAST[0], a = ACCENTS[accent ?? d.accent] || ACCENTS[0], key = d.id + a; charMat ||= surface({ fur: 1, env: .8 });
    let gs = cacheG.get(key);
    if (!gs) { const p = {}; for (const n of [...Object.keys(PIV), 'eyes']) p[n] = new Kit(); d.make(p, a); gs = {}; for (const n in p) if (p[n].idx.length) gs[n] = p[n].geometry(); cacheG.set(key, gs); }
    this.def = d; this.root = new THREE.Group(); this.sq = new THREE.Group(); this.lean = new THREE.Group(); this.root.add(this.sq); this.sq.add(this.lean); this.p = {};
    for (const n in PIV) { const g = this.p[n] = new THREE.Group(); g.position.set(...PIV[n]); if (gs[n]) { const m = new THREE.Mesh(gs[n], charMat); m.castShadow = m.receiveShadow = true; g.add(m); } }
    this.lean.add(this.p.body, this.p.legL, this.p.legR); const b = this.p.body; for (const n of ['head', 'armL', 'armR', 'tail']) { this.p[n].position.sub(b.position); b.add(this.p[n]); }
    this.eyes = new THREE.Group(); this.eyes.position.y = .18; const em = new THREE.Mesh(gs.eyes, charMat); em.position.y = -.18; this.eyes.add(em); this.p.head.add(this.eyes);
    this.ph = Math.random() * 6; this.t = Math.random() * 9; this.s = 1; this.sv = 0; this.k = {}; this.blink = 2; this.emote = 0; this.emT = 0; this.air = 0; this.yaw = 0; this.turn = 0;
  }
  squash(v) { this.sv += v; }
  play(e) { this.emote = e; this.emT = 0; }
  // s: {speed, grounded, vy, mantle, yaw, wind}
  update(dt, s) {
    const p = this.p, K = (n, v, r = 14) => (this.k[n] = (this.k[n] ?? v) + (v - (this.k[n] ?? v)) * (1 - Math.exp(-r * dt))); this.t += dt; const t = this.t;
    let dy = s.yaw - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const st = dy * (1 - Math.exp(-15 * dt)); this.yaw += st; this.turn += ((dt > 0 ? st / dt : 0) - this.turn) * Math.min(1, dt * 8); this.root.rotation.y = this.yaw;
    const a = -(this.s - 1) * 260 - this.sv * 17; this.sv += a * dt; this.s += this.sv * dt; const q = Math.min(1.35, Math.max(.6, this.s + (!s.grounded ? Math.min(.12, Math.abs(s.vy || 0) * .008) : 0))); this.sq.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q));
    const run = K('run', s.grounded ? Math.min(1, s.speed / 5.8) : 0, 12), fast = K('fast', s.grounded ? Math.max(0, (s.speed - 6) / 2.4) : 0), air = K('air', s.grounded || s.mantle ? 0 : 1, 16), fall = K('fall', !s.grounded && s.vy < -13 ? 1 : 0, 7), man = K('man', s.mantle ? 1 : 0, 22), wind = K('wind', s.wind ? 1 : 0, 8);
    const pp = this.ph; this.ph += dt * (4 + s.speed * 1.75) * (s.grounded && s.speed > .3 ? 1 : 0); this.stepped = Math.floor(pp / PI) !== Math.floor(this.ph / PI) && s.grounded && s.speed > .8;
    const c = Math.sin(this.ph), c2 = Math.abs(Math.cos(this.ph)), idle = Math.sin(t * 2.1), idl = 1 - Math.max(run, air);
    this.lean.rotation.set(run * .1 + fast * .16 + air * .05 - fall * .2, 0, -this.turn * .035 * run + c * .07 * run); this.lean.position.y = c2 * .075 * run + idle * .008 * idl;
    p.legL.rotation.x = c * .95 * run + air * -.5 + fall * Math.sin(t * 17) * .6; p.legR.rotation.x = -c * .95 * run + air * .45 - fall * Math.sin(t * 17) * .6;
    p.legL.position.y = PIV.legL[1] + Math.max(0, -Math.cos(this.ph)) * .1 * run; p.legR.position.y = PIV.legR[1] + Math.max(0, Math.cos(this.ph)) * .1 * run;
    const flap = Math.sin(t * 26) * fall * .5; let al = .28 + run * .25 + air * 1.5 + fall * .9 + flap + wind * .4, ar = al + (fall ? -2 * flap : 0), xl = -c * 1.0 * run - man * 2.9, xr = c * 1.0 * run - man * 2.9; if (man > .3) al = ar = .15;
    let hx = -run * .06 + idle * .025 * idl + fall * .35 - air * .06, hy = Math.sin(t * .7) * .14 * idl, hz = Math.sin(t * .9 + 1) * .05 * idl, by = 0, bz = 0;
    if (this.emote) { this.emT += dt; const e = this.emT, f = Math.min(1, e * 6) * Math.min(1, Math.max(0, (2.4 - e) * 5));
      if (this.emote === 1) { ar += (2.5 + Math.sin(e * 13) * .4 - ar) * f; hz += .16 * f; } // wave
      else if (this.emote === 2) { const b = Math.sin(e * 11); al += (2.3 + b * .5 - al) * f; ar += (2.3 - b * .5 - ar) * f; bz = b * .22 * f; by = Math.sin(e * 5.5) * .6 * f; this.lean.position.y += Math.abs(b) * .12 * f; } // dance
      else if (this.emote === 3) { al += (2.7 - al) * f; ar += (2.7 - ar) * f; this.lean.position.y += Math.abs(Math.sin(e * 8)) * .32 * f; hx -= .2 * f; } // cheer
      else if (this.emote === 4) { const g = Math.min(1, e * 5); xr += (g < .5 ? -2.4 : -.6) * f; if (e > .4) this.emote = 0; } // throw
      if (e > 2.4) this.emote = 0; }
    const ride = K('ride', s.ride ? 1 : 0, 14); if (ride > .01) { const mix = (a, b) => a + (b - a) * ride; xl = mix(xl, -1.15); xr = mix(xr, -1.15); al = mix(al, .22); ar = mix(ar, .22); p.legL.rotation.x = mix(p.legL.rotation.x, -1.45); p.legR.rotation.x = mix(p.legR.rotation.x, -1.45); this.lean.rotation.x = mix(this.lean.rotation.x, .16); }
    // snowboard stance: side on, knees soft, arms out, looking where it's going
    const bd = K('board', s.board ? 1 : 0, 10); if (bd > .01) { const mix = (a, b) => a + (b - a) * bd, g = s.grab ? 1 : 0, lean = s.lean || 0; this.lean.rotation.set(mix(this.lean.rotation.x, .1 + g * .35), mix(0, 1.25), mix(this.lean.rotation.z, lean * -.3)); this.lean.position.y -= (.05 + g * .12 + Math.abs(lean) * .08) * bd; xl = mix(xl, g ? -1.3 : -.15); xr = mix(xr, .1); al = mix(al, g ? .5 : 1.25 + lean * .4); ar = mix(ar, g ? 1.9 : 1.25 - lean * .4); p.legL.rotation.x = mix(p.legL.rotation.x, -g * .9); p.legR.rotation.x = mix(p.legR.rotation.x, -g * .9); hy = mix(hy, -1.05); } else this.lean.rotation.y = 0;
    p.armL.rotation.set(xl, 0, al); p.armR.rotation.set(xr, 0, -ar); p.head.rotation.set(hx, hy, hz); p.body.rotation.set(0, by - c * .12 * run, bz); p.tail.rotation.set(-air * .5 + Math.sin(t * 3) * .08, Math.sin(t * 4.5 + this.ph) * .3, 0);
    this.blink -= dt; if (this.blink < 0) this.blink = 1.6 + Math.random() * 3.6; const bl = this.blink < .13 ? Math.abs(this.blink - .065) / .065 : 1; this.eyes.scale.y = Math.max(.08, bl * (1 + fall * .3));
  }
}
