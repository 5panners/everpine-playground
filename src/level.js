// The climb. Props are laid nose to tail along a spiral around the Everpine.
// Prop space: +x = direction of travel, +y up, +z away from the tree. Entry edge at x=0, top at y=0.
import * as THREE from 'three';
import { Kit, PAT, rigid, rng } from './kit.js';
import { ground } from './terrain.js';
import { C } from './palette.js';
import { FROST, MIDNIGHT } from './levels.js';

const { candy, wood, dots, stripes, plaid, knit, ice, mint, ginger, stone, light, pages, window: win, shingle, puff, flakes } = PAT;
const PI = Math.PI;
export { C };
const GOLD = { c: C.gold, m: 1, r: .24, s: 0 }, SILVER = { c: '#e6ecff', m: 1, r: .2, s: 0 }, WOOD = { c: C.wood, c2: C.dark, p: wood, r: .8 }, SNOW = { c: '#ffffff', p: puff, r: .95, s: 1 };
const CANDY = { c: C.white, c2: C.red, p: candy, r: .22, s: .35 }, GLOW = { c: '#ffd27a', e: .55, s: 0, r: .5 };
const nc = o => ({ ...o, nc: 1 });

// ---------- props ----------
const P = {};
const snowcap = (k, w, d, p) => { k.box([w + .1, .2, d + .1], { ...SNOW, rad: .1 }, [p[0], p[1] - .1, p[2]]); };
const bow = (k, p, c = C.gold, s = 1) => { const o = nc({ c, r: .35, m: .3, s: .4 }); k.push(p); k.tor(.28 * s, .1 * s, o, [-.27 * s, .1 * s, 0], [.5, 0, .4]); k.tor(.28 * s, .1 * s, o, [.27 * s, .1 * s, 0], [.5, 0, -.4]); k.sph(.16 * s, o, [0, .1 * s, 0]); k.pop(); };
const lantern = (k, p, h = 2.6) => { k.push(p); k.cyl(.07, h, { c: '#2b2f3f', m: .6, r: .4, rt: .05 }, [0, h / 2, 0]); k.box([.42, .5, .42], nc({ ...GLOW, e: .8 }), [0, h + .2, 0]); k.cyl(.36, .26, nc({ c: '#2b2f3f', rt: .05, seg: 4 }), [0, h + .57, 0], [0, PI / 4, 0]); k.pop(); (k.lamps ||= []).push(new THREE.Vector3(0, h + .2, 0).applyMatrix4(k.M.clone().multiply(rigid(p)))); };
export const pine = (k, p, h = 4, o = {}) => { k.push(p); k.cyl(h * .05, h * .3, nc({ ...WOOD }), [0, h * .15, 0]); for (let i = 0; i < 4; i++) { const t = i / 4; k.cyl(h * (.27 - t * .18), h * .36, nc({ c: '#1d6b4a', c2: '#0f4a36', p: PAT.needle, r: .9, rt: .01, s: 1, seg: 14, ...o }), [0, h * (.34 + t * .52), 0], [0, i, 0]); } k.pop(); };

P.gift = (k, { w = 3, h = 2.2, d = 3, c = C.red, c2 = C.white, p = dots, rb = C.gold, ry = 0 }) => {
  k.push([w / 2, -h / 2, 0], [0, ry, 0]); k.box([w, h, d], { c, c2, p, r: .38, s: .45, rad: .12 });
  const o = nc({ c: rb, r: .3, m: .35, s: .4 }); k.box([w + .07, h + .07, .42], o); k.box([.42, h + .07, d + .07], o); k.pop();
  bow(k, [w / 2, .02, -d / 2 + .5], rb, 1.25); return { L: w };
};
P.sled = (k, { c = C.red } = {}) => {
  for (const z of [-.7, 0, .7]) k.box([4.6, .16, .62], { c, c2: C.white, p: 0, r: .35 }, [2.3, -.08, z]);
  for (const x of [.8, 3.6]) k.box([.2, .5, 1.9], WOOD, [x, -.4, 0]);
  for (const z of [-.85, .85]) k.tube([[-.3, -.65, z], [2, -.72, z], [4.4, -.68, z], [5.2, -.35, z], [5.1, .15, z], [4.7, .15, z]], .08, nc(GOLD), 30);
  return { L: 4.6 };
};
P.logs = (k, { n = 3 } = {}) => { for (let i = 0; i < n; i++) k.cyl(.62, 3.4, { ...WOOD, c: '#a06a3e' }, [.62 + i * 1.26, -.62 - (i % 2) * .08, 0], [PI / 2, 0, 0]); k.cyl(.6, 3.2, WOOD, [1.25, -1.7, 0], [PI / 2, 0, 0]); return { L: n * 1.26 }; };
P.crates = (k, { dy = 1.5 } = {}) => {
  const cr = (x, y, s) => { k.box([s, s, s], { ...WOOD, c: '#a8713f' }, [x, y - s / 2, 0]); for (const sg of [-1, 1]) { k.box([s + .1, .18, s + .1], nc({ ...WOOD, c: '#7c4a28' }), [x, y - s / 2 + sg * (s / 2 - .1), 0]); } };
  cr(1.1, 0, 2.2); cr(3.4, dy, 2.2); return { L: 4.5, dy, w: [[1, 0, 0]] };
};
P.stall = (k, { c = C.red } = {}) => {
  for (const x of [.2, 3.8]) for (const z of [-1.4, 1.4]) k.box([.18, 2.6, .18], WOOD, [x, -1.5, z]);
  k.box([4, .9, 1.1], { ...WOOD }, [2, -2.5, .8]); for (let i = 0; i < 5; i++) k.sph(.2, nc({ c: [C.red, C.gold, C.green, C.orange, C.pink][i], r: .25 }), [.6 + i * .7, -1.95, .8]);
  k.box([4.6, .24, 3.6], { c, c2: C.white, p: stripes, k: 1.2, r: .7, s: .5 }, [2.15, -.12, 0]);
  for (let i = 0; i < 9; i++) k.cyl(.26, .1, nc({ c: i % 2 ? C.white : c, r: .7, s: 0 }), [-.05 + i * .55, -.3, 1.8], [PI / 2, 0, 0]);
  for (let i = 0; i < 9; i++) k.sph(.08, nc({ c: '#ffd98a', p: light, e: 1, s: 0 }), [-.05 + i * .55, -.62, 1.85]);
  return { L: 4.4 };
};
P.cottage = (k, { c = '#c98a55' } = {}) => {
  // awning over the door -> ridge. Nothing underneath to wedge yourself on.
  k.box([5, 3.2, 4], { ...WOOD, c, s: .3 }, [4.3, -.4, 0]);
  k.box([.1, 1.5, .9], nc({ c: C.red, r: .5, s: 0 }), [1.8, .1, 0]);
  for (const z of [-1, 1]) for (const s of [-1, 1]) k.box([1, .9, .1], nc({ c: '#ffca70', p: win, e: .7, s: 0, rad: .02 }), [4.3 + z * 1.2, .1, s * 2.02]);
  for (const s of [-1, 1]) k.box([5.9, .3, 3], { c: C.red, c2: '#9c1530', p: shingle, r: .7, s: .9 }, [4.3, 2.05, s * 1.12], [s * .62, 0, 0]);
  k.box([6, .3, .9], { ...SNOW }, [4.3, 2.78, 0]);
  k.box([.9, 1.7, .9], { c: '#9a4b3e', c2: '#c98b78', p: stone, r: .9 }, [6.4, 2.9, -.95]);
  for (let i = 0; i < 12; i++) k.sph(.09, nc({ c: [C.red, C.gold, C.green, C.blue][i % 4], p: light, e: 1, s: 0 }), [1.6 + i * .5, 1.18, 2.38]);
  k.box([1.6, .36, 2.4], { ...SNOW }, [.6, 1.32, 0]); k.box([1.5, .16, 2.3], WOOD, [.6, 1.1, 0]);
  return { L: 7.2, dy: 2.93, w: [[.6, 1.5, 0]] };
};
P.bridge = (k, { L = 6, c = C.wood } = {}) => {
  const n = Math.round(L / .62); for (let i = 0; i < n; i++) k.box([.52, .16, 2.1], { ...WOOD, c }, [(i + .5) * L / n, -.08 - Math.sin((i + .5) / n * PI) * .25, 0], [0, (i * 37 % 7 - 3) * .012, 0]);
  for (const z of [-1, 1]) { k.tube([[0, .9, z], [L / 2, .5, z], [L, .9, z]], .05, nc({ c: C.cream, p: candy, c2: C.red, k: 2 }), 20); for (const x of [0, L]) k.cyl(.09, 1.4, CANDY, [x, .3, z]); }
  return { L };
};
P.hat = (k) => { k.cyl(2.3, .22, { c: '#20222e', r: .6 }, [2.3, -1.6, 0]); k.cyl(1.35, 1.5, { c: '#262938', r: .6 }, [2.3, -.75, 0]); k.cyl(1.4, .4, nc({ c: C.red, r: .5, s: 0 }), [2.3, -1.28, 0]); return { L: 3.65, in: .95 }; };
P.letters = (k, { ch = 'NOEL', dy = 1.2 } = {}) => {
  const cs = [C.red, C.green, C.gold, C.blue, C.lilac, C.orange], G = { N: [[-.4, 0, .18, 1, 0], [.4, 0, .18, 1, 0], [0, 0, .18, 1.15, .62]], O: 'o', E: [[-.35, 0, .18, 1, 0], [.05, .41, .7, .18, 0], [.02, 0, .6, .18, 0], [.05, -.41, .7, .18, 0]], L: [[-.35, 0, .18, 1, 0], [.05, -.41, .7, .18, 0]], J: [[.25, .1, .18, .8, 0], [-.05, -.38, .6, .2, 0]], Y: [[0, -.25, .18, .55, 0], [-.22, .25, .18, .6, .6], [.22, .25, .18, .6, -.6]] };
  const w = [], S = 2; let x = 0, y = 0;
  [...ch].forEach((c, i) => {
    k.push([x + S / 2, y - S / 2, 0]); const col = cs[(i + ch.length) % 6]; k.box([S, S, S], { c: C.cream, c2: '#f0cf9c', p: wood, r: .5, rad: .16, s: .5 });
    for (const s of [-1, 1, 0]) { k.push(s ? [0, 0, s * (S / 2 + .01)] : [-S / 2 - .01, 0, 0], [0, s ? (s < 0 ? PI : 0) : -PI / 2, 0]); const o = nc({ c: col, r: .4, s: 0, rad: .03 }); if (G[c] === 'o') k.tor(.4, .1, o, [0, 0, 0], [PI / 2, 0, 0]); else G[c].forEach(q => k.box([q[2], q[3], .08], o, [q[0], q[1], 0], [0, 0, q[4]])); for (const e of [-1, 1]) { k.box([.12, S * .8, .05], o, [e * .82, 0, 0]); k.box([S * .8, .12, .05], o, [0, e * .82, 0]); } k.pop(); }
    k.pop(); w.push([x + 1, y, 0]); x += S + .1; y += dy;
  });
  return { L: x - .1, dy: y - dy, w: w.slice(0, -1) };
};
P.pencil = (k, { L = 7, c = C.gold } = {}) => { k.cyl(.62, L, { c, c2: '#e59b1f', p: stripes, k: .5, r: .4, seg: 6, s: .5 }, [L / 2, -.56, 0], [0, 0, -PI / 2]); k.cyl(.62, 1.4, { c: '#f1cfa0', p: wood, c2: '#d9a868', rt: .16, seg: 6 }, [L + .7, -.56, 0], [0, 0, -PI / 2]); k.cyl(.17, .4, nc({ c: C.red, rt: .01 }), [L + 1.55, -.56, 0], [0, 0, -PI / 2]); k.cyl(.68, .5, nc(GOLD), [.4, -.56, 0], [0, 0, -PI / 2]); k.cyl(.6, .7, { c: C.pink, r: .8 }, [-.2, -.56, 0], [0, 0, -PI / 2]); return { L: L + .4 }; };
P.books = (k, { n = 4, dy = .85 } = {}) => {
  const cs = [C.navy, C.red, C.green, '#7a2f7f', C.teal], w = []; let y = 0;
  for (let i = 0; i < n; i++) {
    const L = 2.1, H = dy + .35, x = i * 1.75; k.push([x + L / 2, y - H / 2, (i % 2 - .5) * .3], [0, (i % 3 - 1) * .1, 0]);
    k.box([L, H, 2.9], { c: C.cream, c2: '#d8c39a', p: pages, r: .8, s: .2 }, [0, 0, 0]); const o = { c: cs[i % 5], r: .5, rad: .05 };
    k.box([L + .16, .12, 3.05], o, [0, H / 2 - .06, 0]); k.box([L + .16, .12, 3.05], nc(o), [0, -H / 2 + .06, 0]); k.box([L + .16, H, .14], nc(o), [0, 0, 1.5]); k.box([.12, H * .9, .16], nc(GOLD), [-.5, 0, 1.52]); k.box([.12, H * .9, .16], nc(GOLD), [.5, 0, 1.52]);
    k.pop(); if (i < n - 1) w.push([x + .8, y, 0]); y += dy;
  }
  return { L: n * 1.75 + .3, dy: y - dy, w };
};
P.drum = (k, { b = 17, c = C.red, r = 1.5 } = {}) => {
  k.cyl(r, 1.5, { c, c2: C.gold, p: 0, r: .4, s: 0 }, [r, -.85, 0]); k.cyl(r * .95, .14, { c: C.cream, r: .6, b, s: 0 }, [r, -.07, 0]);
  for (const y of [-.12, -1.55]) k.tor(r, .11, nc(GOLD), [r, y, 0]); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; k.cyl(.04, 1.42, nc({ c: C.cream }), [r + Math.cos(a) * (r + .03), -.85, Math.sin(a) * (r + .03)], [i % 2 ? .28 * Math.cos(a) : -.28 * Math.cos(a), 0, 0]); }
  return { L: r * 2, b };
};
P.bricks = (k, { n = 3, dy = 1, c = [C.red, C.blue, C.gold, C.green] } = {}) => {
  const w = []; for (let i = 0; i < n; i++) { const o = { c: c[i % c.length], r: .28, s: .25, rad: .05 }; k.box([2.6, 1.2, 2.6], o, [1.3 + i * 2.2, i * dy - .6, 0]); for (const x of [-.65, .65]) for (const z of [-.65, .65]) k.cyl(.36, .16, nc(o), [1.3 + i * 2.2 + x, i * dy + .05, z]); if (i < n - 1) w.push([1 + i * 2.2, i * dy, 0]); }
  return { L: n * 2.2 + .4, dy: (n - 1) * dy, w };
};
P.xylo = (k, { n = 7, dy = .32 } = {}) => { const cs = [C.red, C.orange, C.gold, C.green, C.teal, C.blue, C.lilac]; for (let i = 0; i < n; i++) { const d = 3.6 - i * .26; k.box([.86, .2, d], { c: cs[i % 7], r: .25, m: .3, s: 0 }, [.45 + i, i * dy - .1, 0]); for (const s of [-1, 1]) k.sph(.08, nc(SILVER), [.45 + i, i * dy + .02, s * (d / 2 - .3)]); } for (const s of [-1, 1]) k.box([n * 1.05, .22, .22], nc(WOOD), [n / 2, (n - 1) * dy / 2 - .36, s * .9], [0, 0, Math.atan(dy)]); return { L: n, dy: (n - 1) * dy }; };
P.wagon = (k, { c = C.green, load = 1 } = {}) => {
  k.box([3.6, 1, 2.2], { c, r: .35, s: .4 }, [1.8, -.5, 0]); k.box([3.8, .16, 2.4], { ...GOLD }, [1.8, -.98, 0]); for (const x of [.8, 2.8]) for (const z of [-1.15, 1.15]) { k.cyl(.5, .2, nc({ c: C.red, c2: C.white, p: mint, r: .4, s: 0 }), [x, -1.2, z], [PI / 2, 0, 0]); k.sph(.13, nc(GOLD), [x, -1.2, z * 1.1]); }
  if (load) { k.box([.8, .8, .8], { c: C.gold, c2: C.red, p: stripes, r: .5 }, [2.6, .4, -.68]); } return { L: 3.6, w: [[1, 0, .4]], out: [2.7, 0, .45] };
};
P.loco = (k) => {
  k.box([5.4, .4, 2.2], { c: '#22283c', r: .5 }, [2.7, -.2, 0]); k.cyl(.85, 2.8, { c: C.red, r: .28, s: .5 }, [3.9, .95, 0], [0, 0, PI / 2]); for (const x of [2.8, 4, 5]) k.cyl(.89, .14, nc(GOLD), [x, .95, 0], [0, 0, PI / 2]);
  k.cyl(.24, 1, { c: '#22283c', rt: .36 }, [4.6, 2.1, -.55]); k.box([1.7, 1.9, 2.1], { c: C.green, r: .35 }, [1.6, .95, 0]); k.box([2.1, .24, 2.5], { c: C.red, r: .4 }, [1.6, 2.02, 0]);
  for (const z of [-1.07, 1.07]) k.box([.9, .8, .06], nc({ c: '#ffca70', p: win, e: .7, s: 0, rad: .02 }), [1.6, 1.2, z]); k.sph(.26, nc({ ...GLOW, e: 1 }), [5.4, 1.2, 0]);
  for (const x of [1, 2.5, 4]) for (const z of [-1.15, 1.15]) k.cyl(.6, .2, nc({ c: C.gold, c2: C.red, p: mint, r: .4, s: 0 }), [x, -.55, z], [PI / 2, 0, 0]);
  return { L: 5.4, dy: 1.8, w: [[1.4, 2.14, 0]], out: [4, 1.75, .25] };
};
P.nut = (k, { c = C.red } = {}) => {
  // a giant nutcracker: hop from its boots podium to its hat
  k.box([2.6, .5, 2.8], { ...WOOD }, [1.3, -.25, 0]); k.push([3.4, 0, 0]);
  k.cyl(.95, 2, { c, r: .35, s: 0 }, [0, -1.8, 0]); k.box([.4, 1.2, 1.9], nc(GOLD), [-.83, -1.8, 0]); k.cyl(.8, 1.1, { c: '#f4c9a4', r: .5, s: 0 }, [0, -.3, 0]);
  for (const z of [-.3, .3]) k.sph(.11, nc({ c: '#14141c', r: .1, s: 0 }), [-.75, -.1, z]); k.box([.12, .4, .9], nc({ c: C.white, r: .9, s: 0 }), [-.8, -.55, 0]);
  k.cyl(1, 1.3, { c: '#20253c', r: .4, rt: 1.1 }, [0, .9, 0]); k.tor(1.02, .09, nc(GOLD), [0, .32, 0]); k.star(.32, .15, .12, nc(GOLD), [-1.1, .95, 0], [0, -PI / 2, 0]); k.cyl(1.16, .14, { ...GOLD }, [0, 1.53, 0]); k.pop();
  return { L: 4.5, dy: 1.6, w: [[1.2, 0, 0]] };
};
P.top = (k, { w = .7, c = C.lilac } = {}) => {
  const g = k.mover({ type: 'spin', w }, [2, 0, 0]); g.cyl(2, .5, { c, c2: C.gold, p: mint, r: .3, s: 0 }, [0, -.25, 0]); g.cyl(.3, 1.5, { c, rt: 1.8, r: .3, s: 0 }, [0, -1.2, 0]); g.cyl(.05, .5, nc(GOLD), [0, -2.1, 0]); g.cyl(.12, .8, GOLD, [0, .4, 0]); g.sph(.2, GOLD, [0, .85, 0]);
  return { L: 4, wm: [g, [-1, 0, 0]] };
};
P.mint = (k, { r = 1.9, w = .5, c = C.red } = {}) => { const g = k.mover({ type: 'spin', w }, [r, 0, 0]); g.cyl(r, .5, { c: C.white, c2: c, p: mint, r: .2, s: 0, rad: .2 }, [0, -.25, 0]); return { L: r * 2, wm: [g, [-r * .4, 0, 0]] }; };
P.cane = (k, { L = 7, c = C.red } = {}) => { k.tube([[0, -.42, 0], [L * .5, -.42, 0], [L, -.42, 0], [L + .9, -.85, 0], [L + 1.1, -1.85, 0], [L + .6, -2.6, 0], [L - .2, -2.65, 0], [L - .65, -2.05, 0]], .42, { ...CANDY, c2: c, k: .8 }, 70); return { L: L - .2 }; };
P.canes = (k, { n = 3, dy = .9 } = {}) => { const w = []; for (let i = 0; i < n; i++) { const x = .75 + i * 2.6, y = i * dy; k.cyl(.26, 6, { ...CANDY, c2: [C.red, C.green, C.pink][i % 3], k: 1.3 }, [x, y - 3.2, 0]); k.cyl(.95, .36, { c: C.white, c2: [C.red, C.green, C.pink][i % 3], p: mint, r: .22, s: 0, rad: .15 }, [x, y - .18, 0]); if (i < n - 1) w.push([x, y, 0]); } return { L: (n - 1) * 2.6 + 1.5, dy: (n - 1) * dy, w }; };
P.gum = (k, { c = C.pink, r = 1.4 } = {}) => { k.sph(r, { c, c2: C.white, p: flakes, k: 3, r: .5, s: .2 }, [r, -r * .8, 0], [0, 0, 0], [1, .8, 1]); return { L: r * 2 }; };
P.marsh = (k, { b = 16, r = 1.35 } = {}) => { k.cyl(r, 1.5, { c: '#fff6fa', p: puff, r: .85, b, rad: .35, s: 0 }, [r, -.75, 0]); k.cyl(r * 1.3, .3, { c: C.choc, r: .3, s: 0, rad: .14 }, [r, -1.55, 0]); return { L: r * 2, b }; };
P.donut = (k, { c = C.pink } = {}) => { k.tor(1.5, .72, { c: '#d9964f', r: .7, s: 0 }, [2.2, -.75, 0]); k.tor(1.5, .7, { c, r: .22, s: 0 }, [2.2, -.68, 0]); for (let i = 0; i < 34; i++) { const a = i * 2.4, q = 1.5 + Math.sin(i * 7) * .4, h = Math.sqrt(Math.max(0, .5 - (q - 1.5) ** 2)); k.cap(.045, .16, nc({ c: [C.gold, C.mint, C.white, C.red, C.blue][i % 5], s: 0 }), [2.2 + Math.cos(a) * q, -.68 + h, Math.sin(a) * q], [PI / 2, 0, i]); } return { L: 4.4 }; };
P.choco = (k, { nx = 4, nz = 2 } = {}) => { const S = 1.25; k.box([nx * S, .4, nz * S + .1], { c: C.choc, r: .3, s: 0 }, [nx * S / 2, -.32, 0]); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) k.box([S * .9, .26, S * .9], { c: '#6b3521', r: .28, s: .2, rad: .1 }, [(i + .5) * S, -.13, (j - (nz - 1) / 2) * S]); k.box([nx * S * .5, .52, nz * S + .24], nc({ c: C.red, c2: C.gold, p: flakes, m: .7, r: .3, s: 0 }), [nx * S * .22, -.34, 0]); return { L: nx * S }; };
P.lolly = (k, { c = C.mint, c2 = C.pink } = {}) => { k.cyl(1.7, .45, { c, c2, p: mint, r: .18, s: 0, rad: .2 }, [1.7, -.22, 0]); k.cyl(.12, 5, { c: C.white, r: .5 }, [1.7, -2.9, 0]); bow(k, [1.7, -.9, .1], C.red, 1.4); return { L: 3.4 }; };
P.ginger = (k) => {
  const g = { c: C.ging, c2: '#8c4a1c', p: ginger, r: .85, s: .1, rad: .16 }, ic = nc({ c: C.white, r: .5, s: 0 });
  k.box([2.4, .5, 3.4], { ...SNOW }, [1.2, -.25, 0]); k.box([4.4, 3, 3.6], g, [4.4, -.2, 0]); k.box([.12, 1.4, .9], nc({ c: C.choc, r: .4, s: 0 }), [2.16, .6, 0]); k.tor(.42, .06, ic, [2.12, 1.3, 0], [0, 0, PI / 2]);
  k.box([1.3, .2, 2.4], { c: C.choc, r: .3, s: .5 }, [1.6, 1.55, 0]); for (const z of [-1, 1]) k.cyl(.1, 1.6, { ...CANDY, k: 2 }, [1.1, .75, z]);
  for (const s of [-1, 1]) { k.box([5.2, .3, 2.9], { ...g, c: '#a55a22' }, [4.4, 2.1, s * 1.0], [s * .66, 0, 0]); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) k.sph(.2, nc({ c: [C.red, C.green, C.gold, C.pink, C.blue][(i + j) % 5], r: .2, s: 0 }), [2.6 + i * .9, 2.55 - j * .85, s * (.75 + j * 1.08)]); k.tube([[1.85, .98, s * 2.2], [3.5, .9, s * 2.24], [5, 1, s * 2.24], [6.95, .95, s * 2.2]], .12, ic, 24); }
  k.box([5.3, .34, .95], { c: C.white, r: .5, s: 0, rad: .15 }, [4.4, 2.86, 0]); for (const s of [-1, 1]) for (const x of [3.4, 5.4]) k.box([.8, .8, .1], nc({ c: '#ffca70', p: win, e: .7, s: 0 }), [x, .4, s * 1.82]);
  return { L: 7, dy: 3.03, w: [[1.4, 1.65, 0]] };
};
P.macs = (k, { n = 3, dy = 1.05 } = {}) => { const w = [], cs = [C.pink, C.mint, C.lilac, C.gold]; for (let i = 0; i < n; i++) { const x = 1.05 + i * 2.35, y = i * dy, o = { c: cs[i % 4], r: .6, s: 0, rad: .22 }; k.cyl(1.1, .5, o, [x, y - .25, 0]); k.cyl(1.02, .3, { c: C.cream, r: .5, s: 0 }, [x, y - .62, 0]); k.cyl(1.1, .5, o, [x, y - 1, 0]); if (i < n - 1) w.push([x, y, 0]); } return { L: (n - 1) * 2.35 + 2.1, dy: (n - 1) * dy, w }; };
const ICE = { c: '#bfe8ff', c2: '#4fa6ea', p: ice, r: .1, s: .25, ice: 1 };
P.slab = (k, { L = 4.5, w = 3, h = .7, tilt = 0 } = {}) => { k.box([L, h, w], { ...ICE, rad: .12 }, [L / 2, -h / 2, 0], [tilt, 0, 0]); for (let i = 0; i < 5; i++) k.cyl(.02, .7 + (i * 13 % 5) * .22, nc({ ...ICE, rt: .17, seg: 7 }), [L * (.1 + i * .2), -h - .35, w * .4 * (i % 2 ? 1 : -1)]); return { L }; };
P.columns = (k, { n = 4, dy = .95, seed = 1 } = {}) => { const w = [], r = rng(seed); for (let i = 0; i < n; i++) { const x = 1 + i * 2.3, y = i * dy, z = (r() - .5) * 1; k.cyl(.55, 5 + r() * 3, { ...ICE, rt: 1.15, seg: 6, ice: 0, s: .9 }, [x, y - 3, z]); k.cols.pop(); k.cyl(1.05, 2, { ...ICE, nc: 0, seg: 6, ice: 0, s: .9 }, [x, y - 1, z]); k.cyl(.3, 2, nc({ ...ICE, rt: .55, seg: 6 }), [x + .9, y - 2.2, z + .8]); if (i < n - 1) w.push([x, y, z]); else w.z = z; } return { L: (n - 1) * 2.3 + 2, dy: (n - 1) * dy, w, z: w.z }; };
P.globe = (k) => {
  k.cyl(2.4, .9, { ...WOOD, c: '#7a3b2a', r: .4 }, [2.4, -.45, 0]); k.tor(2.35, .13, nc(GOLD), [2.4, -.5, 0]); k.cyl(1.55, .16, { ...SNOW }, [2.4, .08, 0]); k.push([2.4, .1, 0]); pine(k, [-.35, 0, -.2], 1.7); pine(k, [.5, 0, .4], 1.1); k.box([.5, .4, .5], nc({ c: C.red, r: .5 }), [.5, .2, -.5]); k.cyl(.45, .3, nc({ ...SNOW, rt: .02, seg: 4 }), [.5, .55, -.5], [0, PI / 4, 0]); k.pop();
  k.glass.push({ m: k.M.clone().multiply(rigid([2.4, 1.1, 0])), r: 1.55 }); k.col('sph', 1.55, 0, 0, {}, [2.4, 1.1, 0]);
  return { L: 4.8, w: [[.6, 0, 1], [2.4, 0, 2]], out: [4.2, 0, 1] };
};
P.igloo = (k) => { k.sph(2.6, { c: '#eaf6ff', c2: '#a9cfee', p: stone, k: 1.1, r: .7, s: .4 }, [2.6, -2.05, 0], [0, 0, 0], [1, .79, 1]); k.cyl(1, 1.6, { c: '#dff0ff', c2: '#a9cfee', p: stone, r: .7 }, [.2, -1.9, 0], [0, 0, PI / 2]); k.cyl(.75, 1.7, nc({ c: '#ffb95e', e: .35, s: 0 }), [.1, -1.95, 0], [0, 0, PI / 2]); return { L: 4, in: .9 }; };
P.arch = (k, { L = 9, rise = 1.6 } = {}) => { const n = 9; for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = t * rise + Math.sin(t * PI) * .5, sl = Math.atan((rise + Math.cos(t * PI) * .5 * PI) / L); k.box([L / n + .3, .6 + Math.abs(t - .5) * 1.6, 2.2], { ...ICE, rad: .1 }, [t * L, y - (.6 + Math.abs(t - .5) * 1.6) / 2, 0], [0, 0, sl]); } return { L, dy: rise }; };
P.skis = (k, { L = 7 } = {}) => { for (const z of [-.45, .45]) { k.box([L, .12, .7], { c: z < 0 ? C.teal : C.orange, c2: C.white, p: stripes, k: .5, r: .25, s: .3 }, [L / 2, -.06, z]); k.tube([[L - .1, -.06, z], [L + .5, .05, z], [L + 1, .45, z]], .1, nc({ c: z < 0 ? C.teal : C.orange, r: .25 }), 10); k.box([.8, .2, .5], nc({ c: '#22283c' }), [L * .45, .02, z * 1.0]); } return { L }; };
P.mug = (k, { c = C.red } = {}) => { k.cyl(1.8, 3, { c, c2: C.white, p: flakes, k: .8, r: .25, s: 0, rad: .2 }, [1.8, -1.75, 0]); k.tor(1.72, .16, { c: C.white, r: .25, s: 0 }, [1.8, -.22, 0]); k.cyl(1.6, .2, { c: '#6b3521', r: .15, s: 0 }, [1.8, -.3, 0]); k.tor(.8, .2, { c, r: .25, s: 0 }, [1.8, -1.7, 1.9], [0, 0, PI / 2]); for (const [x, z] of [[-.6, .4], [.5, -.5], [.4, .7]]) k.cyl(.45, .45, { c: '#fff6fa', p: puff, s: 0, rad: .15 }, [1.8 + x, -.15, z]); return { L: 3.6 }; };
P.pinetop = (k, { h = 7 } = {}) => { pine(k, [1.4, -h, 0], h); k.cyl(1.4, .3, { ...SNOW }, [1.4, -.15, 0]); k.cyl(1.2, 1, { c: '#1d6b4a', c2: '#0f4a36', p: PAT.needle, r: .9, rt: 1.3 }, [1.4, -.75, 0]); return { L: 2.8 }; };
// a closed cable car: nothing over your head, you jump onto its snowy roof and ride up there
P.gondola = (k, { d = [9, 3, 0], T = 11, ph = 0, c = C.red } = {}) => {
  const g = k.mover({ type: 'lin', d, T, ph }, [1.6, 0, 0]), dark = { c: '#2b3044', m: .4, r: .45, s: 0 };
  g.box([3.2, .3, 2.6], { c, r: .3, s: .2, rad: .1 }, [0, -.15, 0]); g.box([3, 2.1, 2.4], { c, r: .3, s: .2, rad: .14 }, [0, -1.3, 0]); g.box([3.2, .24, 2.6], nc(dark), [0, -2.4, 0]);
  g.box([2.9, .05, 2.3], nc({ ...SNOW }), [0, .005, 0]); g.box([3.08, .12, 2.48], nc(GOLD), [0, -.38, 0]);
  for (const z of [-1.21, 1.21]) for (const x of [-.72, .72]) g.box([1.1, .9, .06], nc({ c: '#ffca70', p: win, e: .7, s: 0, rad: .02 }), [x, -1.05, z]);
  for (const x of [-1.51, 1.51]) g.box([.06, .9, 1.7], nc({ c: '#ffca70', p: win, e: .7, s: 0, rad: .02 }), [x, -1.05, 0]);
  // the arm reaches up from one side, clear of anyone standing or jumping on the roof
  g.cyl(.08, 4.25, nc(dark), [0, 2.12, -1.3]); g.box([.16, .16, 1.38], nc(dark), [0, 4.25, -.65]); g.cyl(.22, .14, nc(GOLD), [0, 4.3, 0], [PI / 2, 0, 0]);
  const a = [1.6 - 3, 4.25 - d[1] * .33, 0], b = [1.6 + d[0] + 3, 4.25 + d[1] * 1.33, d[2]]; k.tube([a, [1.6, 4.25, 0], [1.6 + d[0], 4.25 + d[1], d[2]], b], .045, nc({ c: '#2b3044', m: .5, r: .4, s: 0 }), 12);
  return { L: d[0] + 3.2, dy: d[1], z: d[2], wm: [g, [0, 0, 0]] };
};
P.balloon = (k, { dy = 9, T = 14, c = C.red } = {}) => {
  const g = k.mover({ type: 'lin', d: [0, dy, 0], T }, [1.5, 0, 0]); g.box([3, .3, 2.6], { ...WOOD }, [0, -.15, 0]); for (const z of [-1.25, 1.25]) g.box([3, .7, .16], { ...WOOD, c: '#b98149' }, [0, .3, z]);
  for (const x of [-1.4, 1.4]) for (const z of [-1.2, 1.2]) g.tube([[x, .5, z], [x * 1.1, 3.2, z * 1.1]], .035, nc({ c: C.cream }), 2);
  g.sph(2.6, nc({ c, c2: C.cream, p: mint, k: .3, r: .5, s: .5 }), [0, 5.2, 0], [0, 0, 0], [1, 1.12, 1]); g.sph(.24, nc({ c: '#ffb14a', e: 1, s: 0 }), [0, 2.4, 0]); g.star(.7, .32, .2, nc(GOLD), [0, 5.2, 2.65]);
  return { L: 3, dy, wm: [g, [0, 0, 0]] };
};
P.bauble = (k, { c = C.red, r = 1.5, amp = 0, T = 5, ph = 0, p: pt = 0, c2 = C.gold } = {}) => {
  const g = amp ? k.mover({ type: 'bob', amp, T, ph }, [r, 0, 0]) : (k.push([r, 0, 0]), k);
  g.sph(r, { c, c2, p: pt, m: pt ? .3 : .85, r: .16, s: .12, k: .9 }, [0, -r - .1, 0]); g.cyl(.62, .32, { ...GOLD }, [0, -.16, 0]); g.tor(r * 1.0, .05, nc(GOLD), [0, -r - .1, 0]); g.cyl(.02, 9, nc({ c: C.gold, m: 1, s: 0 }), [0, 4.4, -.45]); if (!amp) k.pop();
  return { L: r * 2, wm: amp ? [g, [0, 0, 0]] : null };
};
P.bell = (k, { T = 5, amp = .3, ph = 0 } = {}) => {
  const g = k.mover({ type: 'swing', T, amp, ph, h: 9 }, [1.5, 0, 0]); g.cyl(1.55, .16, { ...GOLD }, [0, -.08, 0]); g.cyl(1.5, 1.7, { ...GOLD, rt: 1.2 }, [0, -1, 0]); g.tor(1.52, .12, nc(GOLD), [0, -1.85, 0]); g.sph(.34, nc(GOLD), [0, -2.05, 0]); for (const z of [-1.35, 1.35]) g.cyl(.05, 9, nc({ c: C.red, c2: C.white, p: candy, k: 2 }), [0, 4.4, z * .97], [z * .0, 0, 0]); g.box([.3, .3, 3], nc(WOOD), [0, 9, 0]); bow(g, [0, 8.8, 1.4], C.red, 1.3);
  return { L: 3, wm: [g, [0, 0, 0]] };
};
P.star = (k, { r = 2, c = C.gold } = {}) => { k.star(r, r * .55, .5, { c, m: .8, r: .25, e: .08, s: .15 }, [r * .9, -.25, 0], [-PI / 2, 0, PI / 10]); return { L: r * 1.75 }; };
P.garland = (k, { L = 8, sag = .7 } = {}) => { k.tube([[0, -.42, 0], [L * .25, -.42 - sag * .75, 0], [L * .5, -.42 - sag, 0], [L * .75, -.42 - sag * .75, 0], [L, -.42, 0]], .46, { c: '#1f7d4c', c2: '#0f4a30', p: PAT.needle, r: .9, s: 1 }, 40); for (let i = 0; i < 18; i++) { const t = (i + .5) / 18, a = i * 2.2; k.sph(.12, nc({ c: [C.red, C.gold, C.blue, C.pink, '#ffffff'][i % 5], p: light, e: 1, s: 0 }), [t * L, -.42 - sag * Math.sin(t * PI) + Math.sin(a) * .2 - .12, Math.cos(a) * .48]); } return { L }; };
P.wreath = (k) => { k.tor(1.9, .6, { c: '#1f7d4c', c2: '#0f4a30', p: PAT.needle, r: .9, s: 1 }, [2.5, -.6, 0]); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; k.sph(.18, nc({ c: i % 3 ? C.red : C.gold, r: .2, m: .4, s: 0 }), [2.5 + Math.cos(a) * (1.9 + (i % 2 - .5) * .7), -.14, Math.sin(a) * (1.9 + (i % 2 - .5) * .7)]); } bow(k, [2.5, -.1, 2.1], C.red, 1.6); return { L: 5, w: [[1, 0, .9], [2.5, 0, 1.9]], out: [4, 0, .9] }; };
P.stocking = (k, { c = C.red } = {}) => { const o = { c, c2: '#a81230', p: knit, r: .9, s: .5, rad: .5 }; k.box([2, 3.6, 1.7], o, [1.1, -2.1, 0]); k.box([3.4, 1.8, 1.7], { ...o, rad: .7 }, [2, -4, 0]); k.box([2.5, .9, 2.2], { c: C.white, p: puff, r: .95, rad: .3 }, [1.1, -.45, 0]); return { L: 2.3 }; };
// the deck covers all the greenery, so nothing that looks solid isn't
P.cone = (k, { r = 1.3 } = {}) => { const o = { c: '#7a4a2a', c2: '#4b2a17', p: wood, r: .85 }, top = r + .4; k.cyl(top, .5, { ...o, rt: top * 1.02 }, [r, -.25, 0]); for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { const a = (i + j * .5) / 9 * PI * 2, q = r * (1.02 - j * .19); k.sph(.36, nc(o), [r + Math.cos(a) * q, -.6 - j * .6, Math.sin(a) * q], [0, -a, .5], [1.2, .4, 1]); } k.cyl(.2, 2.6, nc({ ...o, rt: r }), [r, -1.7, 0]); return { L: r * 2 }; };
P.gear = (k, { r = 2.4, w = .35, c = C.gold } = {}) => { const g = k.mover({ type: 'spin', w }, [r, 0, 0]), o = { c, m: 1, r: .3, s: .2 }; g.cyl(r - .35, .45, o, [0, -.22, 0]); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; g.box([.65, .45, .55], o, [Math.cos(a) * (r - .15), -.22, Math.sin(a) * (r - .15)], [0, -a, 0]); } g.tor(r * .55, .06, nc({ ...SILVER }), [0, .0, 0]); g.cyl(.4, .5, nc({ c: C.red, m: .4, r: .3, s: 0 }), [0, -.2, 0]); k.cyl(.16, 4, nc(SILVER), [r, -2.4, 0]); return { L: r * 2, wm: [g, [-r * .45, 0, 0]] }; };
P.clock = (k) => { k.cyl(3, .6, { c: C.cream, r: .4, s: 0 }, [3, -.3, 0]); k.tor(3, .16, nc(GOLD), [3, -.08, 0]); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; k.box([i % 3 ? .3 : .6, .05, .14], nc({ c: C.navy, s: 0 }), [3 + Math.cos(a) * 2.45, .01, Math.sin(a) * 2.45], [0, -a, 0]); } const g = k.mover({ type: 'spin', w: -.6 }, [3, 0, 0]); g.box([2.6, .3, .26], { c: C.navy, m: .4, r: .3, s: 0 }, [1.2, .22, 0]); g.cyl(.3, .5, GOLD, [0, .25, 0]); k.cyl(2.6, 1.2, { ...WOOD, c: '#6d3324', r: .4 }, [3, -1.15, 0]); return { L: 6, w: [[1, 0, .5]], out: [5, 0, .6] }; };
P.piano = (k, { n = 8, dy = .38 } = {}) => { for (let i = 0; i < n; i++) { k.box([.98, .6, 3.4], { c: C.white, r: .15, s: 0, rad: .06 }, [.5 + i, i * dy - .3, 0]); if (i % 7 !== 2 && i % 7 !== 6 && i < n - 1) k.box([.55, .4, 1.6], { c: '#15161e', r: .15, s: 0, rad: .06 }, [1 + i, i * dy + .36, -1.0]); } return { L: n, dy: (n - 1) * dy }; };
P.candles = (k, { n = 3, dy = 1.2, c = [C.red, C.cream, C.green] } = {}) => { const w = []; for (let i = 0; i < n; i++) { const x = 1 + i * 2.7, y = i * dy; k.cyl(1, 4 + i, { c: c[i % 3], c2: '#ffb96b', r: .45, s: .1, rad: .16 }, [x, y - 2 - i / 2, 0]); for (let j = 0; j < 4; j++) k.cap(.13, .5 + j * .15, nc({ c: c[i % 3], r: .4, s: 0 }), [x + Math.cos(j * 1.7) * .96, y - .5 - j * .1, Math.sin(j * 1.7) * .96]); k.cyl(.04, .3, nc({ c: '#222' }), [x, y + .12, -.6]); k.sph(.16, nc({ c: '#ffc05a', e: 1, s: 0 }), [x, y + .45, -.6], [0, 0, 0], [.8, 1.6, .8]); if (i < n - 1) w.push([x, y, 0]); } return { L: (n - 1) * 2.7 + 2, dy: (n - 1) * dy, w }; };
P.pend = (k, { T = 6, amp = .42, ph = 0 } = {}) => { const g = k.mover({ type: 'swing', T, amp, ph, h: 10 }, [1.6, 0, 0]); g.cyl(1.6, .4, { ...GOLD }, [0, -.2, 0]); g.cyl(1.2, .08, nc({ c: C.red, m: .3, r: .3, s: 0 }), [0, .0, 0]); for (const z of [-1.3, 1.3]) g.cyl(.07, 10, nc(SILVER), [0, 4.9, z]); g.box([.4, .3, 3], nc(GOLD), [0, 10, 0]); return { L: 3.2, wm: [g, [0, 0, 0]] }; };
P.musicbox = (k) => { k.box([4.4, 2, 3.6], { c: '#7b1f3f', c2: '#a83a5f', p: plaid, r: .35, s: .1 }, [2.2, -1, 0]); k.box([4.5, .16, 3.7], nc(GOLD), [2.2, -.12, 0]); k.box([4.4, .3, 3.6], { c: '#7b1f3f', r: .35 }, [2.2, 1.7, -2.7], [1.35, 0, 0]); const g = k.mover({ type: 'spin', w: 1 }, [2.2, 0, -.9]); g.cyl(.6, .12, { ...GOLD }, [0, .06, 0]); g.cyl(.12, .7, nc({ c: C.pink, rt: .3 }), [0, 1.1, 0]); g.cyl(.75, .3, nc({ c: C.white, rt: .1, r: .5, s: 0 }), [0, .85, 0]); g.cyl(.05, .7, nc({ c: '#ffd9c2', s: 0 }), [0, .4, 0]); g.sph(.2, nc({ c: '#ffd9c2', s: 0 }), [0, 1.6, 0]); g.sph(.12, nc({ c: C.choc, s: 0 }), [0, 1.82, 0]); return { L: 4.4 }; };
P.flake = (k, { r = 2, w = .25 } = {}) => { const g = k.mover({ type: 'spin', w }, [r, 0, 0]), o = { c: '#d8f1ff', c2: '#7ec8ff', p: ice, r: .15, s: 0, e: .05 }; g.cyl(r * .5, .36, { ...o, seg: 6 }, [0, -.18, 0]); for (let i = 0; i < 6; i++) { const a = i * PI / 3; g.push([0, 0, 0], [0, a, 0]); g.box([r, .34, .5], o, [r * .55, -.18, 0]); for (const s of [-1, 1]) g.box([r * .42, .3, .32], o, [r * .72, -.18, s * .34], [0, -s * .85, 0]); g.pop(); } return { L: r * 2, wm: [g, [0, 0, 0]] }; };
P.cloud = (k, { b = 0, s = 1 } = {}) => { const o = { c: '#ffffff', c2: '#cdbcff', p: puff, r: 1, s: 0, b }; k.sph(1.6 * s, o, [2 * s, -.95 * s, 0], [0, 0, 0], [1.15, .59, 1.1]); k.sph(1.1 * s, nc(o), [.7 * s, -1 * s, .5], [0, 0, 0], [1, .75, 1]); k.sph(1.2 * s, nc(o), [3.3 * s, -1 * s, -.4], [0, 0, 0], [1, .72, 1]); k.sph(1 * s, nc(o), [2 * s, -1.1 * s, 1.3], [0, 0, 0], [1.2, .7, 1]); return { L: 3.9 * s, in: .5, b }; };
P.crystal = (k, { n = 3, dy = 1.3 } = {}) => { const w = [], cs = ['#ff9be0', '#9bb8ff', '#8ff0e0', '#c9a0ff']; for (let i = 0; i < n; i++) { const x = 1.1 + i * 2.7, y = i * dy, o = { c: cs[i % 4], c2: '#ffffff', p: ice, r: .08, s: 0, e: .12, seg: 6 }; k.cyl(1.15, .9, { ...o, rad: .2 }, [x, y - .45, 0]); k.cyl(.02, 2.2, nc({ ...o, rt: 1.05 }), [x, y - 1.95, 0]); if (i < n - 1) w.push([x, y, 0]); } return { L: (n - 1) * 2.7 + 2.2, dy: (n - 1) * dy, w }; };
P.moon = (k) => { k.tube([[0, -.5, 0], [1.6, -1.1, 0], [3.4, -1.3, 0], [5.2, -1, 0], [6.6, 0, 0], [7.3, 1.4, 0]], .5, { c: '#fff0b8', c2: '#ffd76a', p: puff, e: .16, r: .6, s: 0 }, 50); return { L: 6.4, dy: .35 }; };
P.sleigh = (k, { d = [10, 4, 0], T = 12, ph = 0 } = {}) => {
  const g = k.mover({ type: 'lin', d, T, ph }, [2, 0, 0]); g.box([3.8, .3, 2.4], { ...WOOD, c: '#a5202f', p: 0, r: .3 }, [0, -.15, 0]); for (const z of [-1.2, 1.2]) { g.box([3.4, .8, .16], { c: C.red, r: .25, s: .3 }, [-.2, .3, z]); g.tube([[-1.9, -.7, z], [0, -.75, z], [1.8, -.7, z], [2.6, -.2, z], [2.4, .4, z]], .08, nc(GOLD), 20); }
  for (let q = 0; q < 2; q++) reindeer(g, [4 + q * 2.2, -.3, 0], q === 1); g.tube([[1.8, .5, .4], [4, .8, .4], [6.2, .8, .4]], .03, nc({ c: C.choc }), 6); g.tube([[1.8, .5, -.4], [4, .8, -.4], [6.2, .8, -.4]], .03, nc({ c: C.choc }), 6);
  return { L: d[0] + 4, dy: d[1], z: d[2], wm: [g, [0, 0, 0]] };
};
export function reindeer(k, p, nose) { const b = nc({ c: '#a06a3f', c2: '#7d4e2b', p: PAT.fur, r: .9, s: .2 }); k.push(p); k.cap(.36, .8, b, [0, .8, 0], [0, 0, PI / 2]); k.cap(.18, .5, b, [.65, 1.3, 0], [0, 0, -.5]); k.sph(.27, b, [.95, 1.7, 0], [0, 0, 0], [1.3, 1, .9]); k.sph(.1, nc({ c: nose ? '#ff2a2a' : '#201513', e: nose ? 1 : 0, s: 0 }), [1.32, 1.68, 0]); for (const z of [-.2, .2]) { for (const x of [-.4, .4]) k.cyl(.07, .8, nc({ ...b, c: '#6d4326' }), [x, .3, z], [0, 0, x]); k.tube([[.85, 1.9, z * .6], [.75, 2.3, z * 1.6], [.95, 2.6, z * 2]], .035, nc({ c: '#e8d2a8', s: 0 }), 6); k.tube([[.78, 2.2, z * 1.5], [1.1, 2.35, z * 1.8]], .03, nc({ c: '#e8d2a8', s: 0 }), 4); } k.tor(.24, .05, nc({ c: C.red, s: 0 }), [.6, 1.2, 0], [0, 0, .9]); k.pop(); }
P.stars = (k, { n = 4, dy = 1.1 } = {}) => { const w = []; for (let i = 0; i < n; i++) { const x = 1 + i * 2.6, y = i * dy; k.star(1.3, .72, .4, { c: '#ffe6a0', e: .14, m: .4, r: .3, s: 0 }, [x, y - .2, 0], [-PI / 2, 0, i]); if (i < n - 1) w.push([x, y, 0]); } return { L: (n - 1) * 2.6 + 2.1, dy: (n - 1) * dy, w }; };
P.wind = (k, { dy = 9 } = {}) => { // an updraft: a grate, then a column of rising snow
  k.cyl(1.9, .5, { c: C.ice, c2: C.blue, p: ice, r: .2, s: 0 }, [1.9, -.25, 0]); k.tor(1.9, .14, nc(SILVER), [1.9, -.02, 0]); k.zones.push({ m: k.M.clone().multiply(rigid([1.9, 0, 0])), r: 1.8, h: dy + 2.2, v: 9 }); return { L: 3.8, dy, wind: dy };
};
P.rest = (k, { name, i = 0 } = {}) => {
  k.box([7.4, .5, 5.4], { ...WOOD }, [3.7, -.45, 0]); snowcap(k, 7.3, 5.3, [3.7, 0, 0]); for (const x of [.3, 7.1]) for (const z of [-2.5, 2.5]) k.cyl(.2, 1.1, { ...WOOD, c: '#6d4326' }, [x, -.1, z]);
  k.push([3.7, 0, -1.4]); for (let j = 0; j < 7; j++) k.sph(.2, nc({ c: '#8b8f9f', r: .9 }), [Math.cos(j * .9) * .62, .05, Math.sin(j * .9) * .62]); for (let j = 0; j < 3; j++) k.cyl(.09, .9, nc(WOOD), [0, .15, 0], [PI / 2 - .25, j * 1.05, 0]); k.sph(.3, nc({ c: '#ff9a3a', e: 1, s: 0 }), [0, .35, 0], [0, 0, 0], [.8, 1.5, .8]); k.sph(.18, nc({ c: '#ffe08a', e: 1, s: 0 }), [.1, .3, .1], [0, 0, 0], [.8, 1.6, .8]); k.pop();
  k.cyl(.3, 1.9, { ...WOOD }, [3.7, .28, -2.4], [0, 0, PI / 2]); lantern(k, [.7, 0, 2.2]); lantern(k, [6.7, 0, -2.2]); pine(k, [6.6, 0, 2], 2.4); pine(k, [.6, 0, -2.1], 1.8);
  const w0 = new THREE.Vector3(3.7, .5, -1.4).applyMatrix4(k.M); (k.fires ||= []).push(w0);
  return { L: 7.4, rest: 1 };
};

// ---------- route ----------
// [prop, options, gap before, rise before, sideways drift]
export const REGIONS = [
  { name: 'Gift Hill', sub: 'Mind the ribbons', route: [
    ['gift', { w: 3.4, h: 1.6, d: 3.6, c: C.green, c2: C.gold }, 0, 0], ['gift', { w: 3, h: 3, c: C.red, p: stripes }, .3, 1.35], ['logs', {}, 1.6, 1.1], ['sled', {}, 1.8, 1], ['crates', {}, 1.8, .8], ['gift', { w: 2.6, h: 2.4, d: 2.6, c: C.navy, c2: C.ice, p: flakes, rb: C.white }, 1.9, 1.2, 1], ['bridge', { L: 6 }, 1.4, .7], ['stall', {}, 1.9, 1.2, -1], ['cottage', {}, 2, .4], ['hat', {}, 2, 1.1], ['gift', { w: 2.4, h: 2, d: 2.4, c: C.lilac, c2: C.white, rb: C.pink }, 1.8, 1.3], ['sled', { c: C.green }, 2, 1, 1], ['logs', { n: 4 }, 2.1, 1.2], ['gift', { w: 3.6, h: 2.6, d: 3, c: C.gold, c2: C.red, p: plaid, rb: C.red }, 2.2, 1.4]] },
  { name: 'Toyshop Tumble', sub: 'Some assembly required', route: [
    ['letters', { ch: 'NOEL' }, 1.8, 1], ['pencil', {}, 1.8, .9], ['books', {}, 1.7, .7], ['drum', {}, 1.5, .2], ['bricks', {}, 2, 4], ['wagon', {}, 1.9, 1], ['wagon', { c: C.blue, load: 0 }, 1.2, .9], ['loco', {}, 1.2, .8], ['top', {}, 1.8, .9], ['xylo', {}, 1.7, .7], ['nut', {}, 1.8, .8], ['books', { n: 3, dy: 1.1 }, 1.8, .9], ['bricks', { n: 4, dy: 1.25, c: [C.orange, C.teal, C.pink, C.lilac] }, 2, 1], ['pencil', { c: C.teal, L: 5.5 }, 2.1, 1.1, 1], ['letters', { ch: 'JOY', dy: 1.4 }, 2.2, .8]] },
  { name: 'Candy Cornice', sub: 'Please do not lick the route', route: [
    ['gum', {}, 1.8, 1], ['cane', {}, 1.5, .8], ['mint', {}, 1.5, 1.1], ['marsh', {}, 1.6, .2], ['ginger', {}, 1.9, 2.9], ['choco', {}, 2, 1], ['canes', {}, 1.8, .9], ['donut', {}, 2, 1], ['lolly', {}, 1.7, 1.3, 1], ['macs', {}, 2, 1], ['mint', { w: -.9, c: C.green, r: 1.7 }, 2, 1.2], ['gum', { c: C.mint, r: 1.2 }, 2.2, 1.3], ['lolly', { c: C.gold, c2: C.red }, 2.2, 1.2, -1], ['marsh', { b: 18 }, 1.6, .3], ['choco', { nx: 3 }, 1.8, 4.6], ['canes', { n: 4, dy: 1.2 }, 2, 1]] },
  { name: 'Frozen Falls', sub: 'Traction sold separately', route: [
    ['slab', {}, 1.8, .9], ['columns', {}, 1.8, .8], ['globe', {}, 1.8, .8], ['skis', {}, 1.9, .9], ['arch', {}, 1.6, .7], ['igloo', {}, 1.8, .9], ['slab', { L: 3.6, w: 2.4 }, 2, 1.3, 1], ['slab', { L: 3.2, w: 2.2 }, 2.2, 1.2, -1], ['wind', { dy: 8 }, 1.6, .6], ['columns', { n: 4, dy: 1.25, seed: 5 }, .8, .2], ['logs', { n: 3 }, 2.1, 1.2], ['arch', { L: 8, rise: 2.2 }, 1.8, .9], ['slab', { L: 3, w: 2 }, 2.3, 1.3], ['columns', { n: 3, dy: 1.4, seed: 9 }, 2, 1]] },
  { name: 'Skylift Pass', sub: 'Please remain standing', route: [
    ['mug', {}, 1.9, 1], ['gondola', {}, .8, .2], ['pinetop', {}, 1.2, .6], ['skis', { L: 6 }, 1.8, 1], ['pinetop', { h: 5 }, 1.9, 1.2], ['balloon', {}, .9, .3], ['bridge', { L: 7 }, 1.1, .3], ['mug', { c: C.teal }, 1.9, 1.2, 1], ['gondola', { d: [10, 4, 1.5], T: 12, ph: .3, c: C.teal }, .8, .2], ['pinetop', { h: 6 }, 1.2, .7], ['stall', { c: C.green }, 2, 1.3], ['sled', { c: C.blue }, 2.2, 1.2], ['pinetop', { h: 8 }, 2.2, 1.3, -1]] },
  { name: 'Bauble Heights', sub: 'Shiny. Round. Unhelpful.', route: [
    ['bauble', { r: 1.7 }, 1.7, 1], ['garland', {}, 1.4, .8], ['bauble', { c: C.blue, c2: C.white, p: flakes, r: 1.5 }, 1.8, 1.1], ['star', {}, 1.8, 1.1], ['bell', {}, 1.2, .6], ['cone', {}, 1.4, .8], ['stocking', {}, 2, 1.2, 1], ['wreath', {}, 1.8, 1], ['bauble', { c: C.green, amp: .7 }, 1.6, 1], ['bauble', { c: C.gold, amp: .7, ph: 2, r: 1.4 }, 1.8, 1.1], ['garland', { L: 9, sag: 1 }, 1.5, .8], ['bell', { T: 4.4, amp: .34, ph: .4 }, 1.3, .6], ['star', { r: 1.7, c: C.red }, 1.5, .9], ['cone', { r: 1.15 }, 2.1, 1.3], ['bauble', { c: C.lilac, r: 1.3 }, 2.1, 1.3, -1], ['stocking', { c: C.green }, 2.1, 1.3]] },
  { name: 'Clockwork Eaves', sub: 'Every second counts', route: [
    ['gear', {}, 1.7, 1], ['piano', {}, 1.6, .8], ['candles', {}, 1.9, 1], ['gear', { w: -.6, r: 2 }, 1.9, 1.1], ['clock', {}, 1.8, 1], ['pend', {}, 1, .5], ['musicbox', {}, 1.2, .8], ['candles', { n: 4, dy: 1.35 }, 2, 1.1], ['gear', { w: .8, r: 1.9, c: '#e59a7a' }, 2, 1.2], ['drum', { b: 18, c: C.green }, 1.5, .2], ['piano', { n: 7, dy: .45 }, 2, 4.8], ['pend', { T: 5, amp: .46, ph: .3 }, 1, .5], ['books', { n: 4, dy: 1.3 }, 1.3, .8], ['gear', { w: -1, r: 1.8 }, 2.1, 1.2]] },
  { name: 'Aurora Stair', sub: 'Nearly there. Do not look down.', route: [
    ['cloud', {}, 1.8, 1], ['crystal', {}, 1.7, 1], ['flake', {}, 1.7, 1], ['moon', {}, 1.7, .9], ['stars', {}, 1.8, 1], ['cloud', { b: 18 }, 1.2, .2], ['flake', { w: -.5, r: 1.8 }, 1.8, 4.6], ['sleigh', {}, .8, .3], ['crystal', { n: 4, dy: 1.45 }, 1.3, .8], ['wind', { dy: 10 }, 1.6, .5], ['cloud', { s: .9 }, .7, .2], ['stars', { n: 4, dy: 1.45 }, 1.9, 1.1], ['flake', { w: .8, r: 1.6 }, 2, 1.2], ['crystal', { n: 3, dy: 1.6 }, 2, 1.2]] },
];

export const START_ANGLE = -1.27;
export const treeR = (y, HT) => 3 + 44 * Math.pow(Math.max(0, 1 - y / HT), .95);

export const LEVELS = [
  { name: 'Everpine', blurb: 'The first climb.', regions: REGIONS },
  { name: 'Frostbite', blurb: 'Longer jumps, smaller ledges, quicker rides.', regions: FROST },
  { name: 'Midnight', blurb: 'For experts. Tiny ledges and very fast rides.', regions: MIDNIGHT },
];

// The tree is sized by the first climb. The others are stretched to finish at the same star.
// The tree is very tall for a route with long jumps, so lengthen each section with more of its own ordinary
// footholds. Bounces, updrafts and rides come in set pieces, which are left alone.
const plain = s => s[3] > .65 && s[3] < 2.5 && s[2] >= 1.8 && !s[1].b;
const stretch = (route, every) => route.map(rg => { const spare = rg.route.filter(plain); let n = 0; return { ...rg, route: rg.route.flatMap(s => plain(s) && ++n % every === 0 ? [s, spare[(n + (spare.length >> 1)) % spare.length].slice(0, 4)] : [s]) }; });

let first;
export function buildLevel(n = 1) {
  if (!first) { let HT = 300; for (let pass = 0; pass < 3; pass++) { first = lay(HT, REGIONS); HT = first.topY + 9; } }
  if (n === 1) return first;
  const regions = stretch(LEVELS[n - 1].regions, n === 2 ? 2 : 2); let k = 1, out;
  for (let pass = 0; pass < 3; pass++) { out = lay(first.HT, regions, k); k += (first.topY - out.topY) / out.scalable; }
  out.start = first.start; out.startYaw = first.startYaw; out.checks[0] = first.checks[0];
  return out;
}

function lay(HT, route, upK = 1) {
  const cols = [], movers = [], steps = [], chunks = [], bells = [], checks = [], zones = [], glass = [], regions = [], lamps = [], fires = [], R = rng(77);
  let th = START_ANGLE, y = 0, side = 0, idx = 0, x0 = 0, scalable = 0;
  const pathR = yy => treeR(yy, HT) + 7.5;
  y = ground(Math.cos(th) * pathR(0), Math.sin(th) * pathR(0)) + 1.5;
  const place = (name, opt, gap, up, drift, region) => {
    const k = new Kit(); k.step = idx; k.glass = []; k.zones = [];
    // measure first (build at the origin), then place using the middle of the prop as the tangent point
    const dummy = new Kit(); dummy.glass = []; dummy.zones = []; dummy.mover = () => { const d = new Kit(); d.mover = dummy.mover; return d; };
    if (typeof opt?.p === 'string') opt = { ...opt, p: PAT[opt.p] };
    const info = P[name](dummy, opt || {});
    side = side * .6 + (drift || 0) * 1.6; y += up || 0;
    const r = pathR(y) + side, L = info.L;
    th -= (gap + L / 2) / r;
    const t = [Math.sin(th), -Math.cos(th)], o = [Math.cos(th), Math.sin(th)];
    const base = new THREE.Matrix4().makeBasis(new THREE.Vector3(t[0], 0, t[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(o[0], 0, o[1]));
    base.setPosition(o[0] * r - t[0] * L / 2, y, o[1] * r - t[1] * L / 2);
    k.M.copy(base);
    const mine = [];
    k.mover = (a, pos) => { const g = new Kit(); g.step = idx; g.mv = { base: k.M.clone().multiply(rigid(pos)), a, cols: g.cols, kit: g }; movers.push(g.mv); mine.push(g.mv); return g; };
    const res = P[name](k, opt || {}), W = p => new THREE.Vector3(...p).applyMatrix4(base);
    th -= (L / 2) / r; const dy = res.dy || 0;
    const mv = res.wm && res.wm[0].mv, enter = res.w?.[0] || [Math.min(1, L / 2) + (res.in || 0), 0, 0];
    const st = { i: idx, name, region, mv, L, base, enter: W(enter), exit: W(res.out || [L - Math.min(1, L * .3) - (res.in || 0) * .6, dy, res.z || 0]), mvLocal: res.wm ? new THREE.Vector3(...res.wm[1]) : null, bounce: res.b || 0, wind: res.wind || 0, way: (res.w || []).map(W), rest: !!res.rest, top: y };
    steps.push(st); cols.push(...k.cols); glass.push(...k.glass); if (k.lamps) lamps.push(...k.lamps); if (k.fires) fires.push(...k.fires);
    for (const z of k.zones) { const e = z.m.elements; zones.push({ x: e[12], y: e[13], z: e[14], r: z.r, h: z.h, v: z.v }); st.zone = zones.at(-1); }
    if (!chunks.length || chunks.at(-1).n >= 4) chunks.push({ n: 0, kits: [] }); chunks.at(-1).kits.push(k); chunks.at(-1).n++;
    y += dy; side += res.z || 0;
    if (res.rest) checks.push({ pos: W([1.6, .05, .6]), region, step: idx });
    else if (idx % 3 === 1) { // golden bells hang in the jump arc or over the middle of a prop
      const m = mv || res.wind || res.b ? null : W([-(gap || 1) / 2, .9 - (up || 0) * .3, 0]); if (m) bells.push(m);
    } else if (idx % 7 === 3 && !mv && L > 4) bells.push(W([L * .5, dy + 1.1, .9]));
    idx++;
  };
  route.forEach((rg, i) => {
    // the first climb has a lantern deck at every region; the others only where the route says
    const y0 = y; if (i > 0 && (route === REGIONS || rg.rest)) place('rest', { name: rg.name, i }, 1.9, 1, 0, i);
    rg.route.forEach(s => { let up = s[3]; if (up > .65 && up < 2.5) { scalable += up; up *= upK; } place(s[0], s[1], s[2], up, s[4], i); });
    regions.push({ name: rg.name, sub: rg.sub, y0: i ? y0 : -9, i });
  });
  // summit: a ring deck around the tip of the tree
  y += 1.4; const topY = y, k = new Kit(); k.step = idx; const r = pathR(y) + side; th -= 1.9 / r;
  const rr = r - .2; k.cyl(rr, .7, { ...SNOW, seg: 48, rad: .3 }, [0, y - .35, 0]); k.cyl(rr + .1, .4, { c: C.gold, m: 1, r: .28, s: 0, seg: 48 }, [0, y - .78, 0]); k.cyl(1.6, 5.4, { c: C.red, c2: '#8c1029', p: mint, k: .22, r: .6, s: 0, seg: 40, rt: rr - .5, nc: 1 }, [0, y - 3.6, 0]); k.tor(rr * .62, .12, nc(GOLD), [0, y - 3.3, 0]); (k.lamps ||= []); for (let j = 0; j < 40; j++) k.sph(.17, nc({ c: j % 3 ? '#ffd98a' : '#ff6a5a', p: light, e: 1, s: 0 }), [Math.cos(j / 40 * PI * 2) * (rr + .16), y - .78, Math.sin(j / 40 * PI * 2) * (rr + .16)]);
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, d = Math.atan2(Math.sin(a - th), Math.cos(a - th)); if (Math.abs(d) < .35) continue; k.cyl(.12, 1, { ...CANDY, k: 2 }, [Math.cos(a) * (rr - .4), y + .5, Math.sin(a) * (rr - .4)]); k.sph(.2, nc({ c: i % 2 ? '#ffd27a' : '#ff8fa8', e: .9, s: 0 }), [Math.cos(a) * (rr - .4), y + 1.1, Math.sin(a) * (rr - .4)]); }
  steps.push({ i: idx, name: 'summit', region: route.length - 1, enter: new THREE.Vector3(Math.cos(th - .1) * (rr - 1.4), y, Math.sin(th - .1) * (rr - 1.4)), exit: new THREE.Vector3(0, y, 0), way: [], top: y, L: 4 });
  cols.push(...k.cols); chunks.push({ n: 1, kits: [k] });
  for (const c of checks) if (c.region === 0) c.pos.y += .1;
  const s0 = steps[0]; const start = s0.enter.clone(), dir = new THREE.Vector3().setFromMatrixColumn(s0.base, 0);
  start.addScaledVector(dir, -9); start.y = ground(start.x, start.z);
  checks.unshift({ pos: start, region: 0, step: -1 });
  return { cols, movers, steps, chunks, bells, checks, zones, glass, regions, lamps, fires, topY, HT, scalable, start, startYaw: Math.atan2(dir.x, dir.z), treeColliders: null };
}

// The tree itself: solid cones per tier so nobody walks through it.
export function treeColliders(HT) {
  const c = []; for (let y = 10; y < HT - 6; y += 9) { const a = treeR(y, HT) - 1.2, b = treeR(y + 9, HT) - 1.2; c.push({ t: 'cone', a: Math.max(a, .6), b: Math.max(b, .5), c: 4.6, m: rigid([0, y + 4.5, 0]), step: -2, bounce: 0, ice: false }); }
  c.push({ t: 'cyl', a: 7.5, b: 0, c: 8, m: rigid([0, 5, 0]), step: -2, bounce: 0, ice: false }); return c;
}
