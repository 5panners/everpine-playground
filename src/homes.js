// Village houses you can walk into. Each is built round one level floor, with a ramp up to the door.
import * as THREE from 'three';
import { PAT } from './kit.js';
import { ground } from './terrain.js';
import { C } from './level.js';

const PI = Math.PI, nc = o => ({ ...o, nc: 1 }), DOOR = 1.7;

export function house(k, out, gl, x, z, ry, w, d, h, c, roof) {
  const cos = Math.cos(ry), sin = Math.sin(ry), wg = (lx, lz) => ground(x + lx * cos + lz * sin, z - lx * sin + lz * cos);
  let hi = -1e9, lo = 1e9; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 5; j++) { const g = wg(i / 8 * w, j <= 4 ? j / 8 * d : d / 2 + 1.5); hi = Math.max(hi, g); lo = Math.min(lo, g); }
  const floor = hi + .06, y = floor - .6; k.push([x, y, z], [0, ry, 0]);
  const wall = { c, c2: C.dark, p: PAT.wood, r: .8, s: .2, rad: .04 }, stone = { c: '#8f8794', c2: '#6c6573', p: PAT.stone, r: .9, s: 0 };
  const depth = .6 + floor - lo + .5; k.box([w + .3, depth, d + .3], stone, [0, .6 - depth / 2, 0]);
  k.box([w - .5, .05, d - .5], nc({ c: '#c08a55', c2: '#8a5a34', p: PAT.wood, r: .6, s: 0 }), [0, .605, 0]);
  // walls, with a doorway in the front one
  const side = (w - DOOR) / 2;
  for (const s of [-1, 1]) k.box([side, h, .3], wall, [s * (DOOR + side) / 2, h / 2 + .6, d / 2 - .15]);
  k.box([DOOR, h - 2.3, .3], wall, [0, .6 + 2.3 + (h - 2.3) / 2, d / 2 - .15]);
  k.box([w, h, .3], wall, [0, h / 2 + .6, -d / 2 + .15]);
  for (const s of [-1, 1]) k.box([.3, h, d - .6], wall, [s * (w / 2 - .15), h / 2 + .6, 0]);
  k.box([w - .2, .2, d - .2], { ...wall, s: 0 }, [0, h + .52, 0]);
  // ramp to the door
  const z0 = d / 2 + .15; let run = 1.6, gy = 0; for (let i = 0; i < 3; i++) { gy = wg(0, z0 + run) - y; run = Math.max(1.5, (.6 - gy) * 1.9); }
  const drop = .6 - (gy - .08), a = Math.atan2(drop, run);
  k.box([2.3, .3, Math.hypot(drop, run) + .1], { c: '#a9764a', c2: C.dark, p: PAT.wood, r: .8, s: .35, rad: .03 }, [0, .6 - drop / 2 - .15 * Math.cos(a), z0 + run / 2 - .15 * Math.sin(a)], [a, 0, 0]);
  const rh = w * .42, sl = Math.atan2(rh, w / 2 + .1), rl = Math.hypot(rh, w / 2) + .9;
  for (let i = 0; i < 5; i++) { const t = i / 5; k.box([w * (1 - t) - .15, rh / 5 + .03, d - .05], nc({ c, c2: C.dark, p: PAT.wood, r: .8, s: 0, rad: .02 }), [0, h + .6 + rh * (t + .1), 0]); }
  for (const s of [-1, 1]) { k.box([rl, .3, d + 1.5], { c: roof, c2: '#5e1f2a', p: PAT.shingle, r: .8, s: .6 }, [s * (w / 4 + .22), h + .6 + rh / 2 - .02, 0], [0, 0, -s * sl]); k.box([rl + .12, .42, d + 1.7], nc({ c: '#ffffff', p: PAT.puff, r: .95, rad: .2 }), [s * (w / 4 + .28), h + .92 + rh / 2, 0], [0, 0, -s * sl]); }
  k.box([.9, 2.6, .9], { c: '#9a5a4b', c2: '#c69a88', p: PAT.stone, r: .9 }, [w * .26, h + rh + .6, -d * .2]); out.chimneys.push(new THREE.Vector3(w * .26, h + rh + 2, -d * .2).applyMatrix4(k.M));
  const win = nc({ c: '#ffc36a', p: PAT.window, e: .62, s: 0, rad: .02 }), fr = nc({ c: '#f7ecd9', r: .7, s: .4, rad: .03 });
  const W = (px, py, pz, r, ww = .95, wh = 1.15) => { k.push([px, py, pz], [0, r, 0]); k.box([ww + .22, wh + .22, .1], fr); k.box([ww, wh, .14], win); for (const s of [-1, 1]) k.box([.34, wh + .15, .1], nc({ c: roof, r: .7, s: 0 }), [s * (ww / 2 + .32), 0, .02]); k.box([ww + .5, .16, .34], nc({ c: '#ffffff', p: PAT.puff, r: .95 }), [0, -wh / 2 - .15, .12]); k.pop(); gl(new THREE.Vector3(px + Math.sin(r) * .3, py, pz + Math.cos(r) * .3).applyMatrix4(k.M), '#ff9d45', 1.5, .1, .3); };
  for (const s of [-1, 1]) { W(s * w * .3, 2.1, d / 2 + .02, 0); if (h > 3.6) W(s * w * .27, 4.2, d / 2 + .02, 0); for (const t of [-.25, .25]) W(s * (w / 2 + .02), 2.1, d * t, s * PI / 2); } W(0, h + .6 + rh * .3, d / 2 + .02, 0, .8, .8);
  // open door, frame and wreath
  k.box([.1, 2.25, 1.5], nc({ c: roof, c2: C.dark, p: PAT.wood, r: .6, s: 0 }), [-DOOR / 2 + .06, 1.73, d / 2 - 1.05]);
  for (const s of [-1, 1]) k.box([.16, 2.4, .1], fr, [s * (DOOR / 2 + .06), 1.8, d / 2 + .04]);
  k.box([DOOR + .28, .16, .1], fr, [0, 2.98, d / 2 + .04]); k.tor(.26, .08, nc({ c: '#1f7d4c', c2: '#0f4a30', p: PAT.needle }), [0, 3.02, d / 2 + .16], [PI / 2, 0, 0]);
  if (h > 3.6) { k.box([w + .2, .16, 1.3], { c: C.wood, c2: C.dark, p: PAT.wood }, [0, 3.45, d / 2 + .6]); for (let i = 0; i <= 8; i++) k.box([.1, .7, .1], nc({ c: C.wood, s: .3 }), [(i / 8 - .5) * w, 3.85, d / 2 + 1.15]); k.box([w + .1, .1, .14], nc({ c: C.wood }), [0, 4.2, d / 2 + 1.15]); }
  const n = Math.round(w * 1.6); for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, p = new THREE.Vector3(t * (w / 2 + .5), h + .42 + rh * (1 - Math.abs(t)) - .12, d / 2 + .82).applyMatrix4(k.M); gl(p, ['#ff5a4a', '#ffd06a', '#63e08a', '#6aa8ff'][i % 4], .17, 1, 1.3); }

  // ---- inside
  const iw = w / 2 - .3, hd = d / 2 - .3, F = .63, wd = (col, r = .6) => ({ c: col, c2: C.dark, p: PAT.wood, r, s: 0 }), flat = (col, r = .7) => ({ c: col, r, s: 0 });
  k.cyl(1.15, .03, nc({ c: C.red, c2: C.cream, p: PAT.mint, r: .95, s: 0 }), [0, F, .1]);
  const fx = Math.min(iw - 1, w * .24), fz = -hd + .28;
  k.box([1.7, 1.35, .55], { c: '#9a5a4b', c2: '#c69a88', p: PAT.stone, r: .9, s: 0 }, [fx, F + .67, fz]); k.box([.95, .8, .1], nc(flat('#160b0a', 1)), [fx, F + .45, fz + .28]); k.box([2, .14, .7], nc(wd(C.wood)), [fx, F + 1.42, fz + .04]);
  for (const [dx, s, col] of [[-.18, 1, '#ff8a2a'], [.14, .8, '#ffb03a'], [0, .55, '#ffe08a']]) k.sph(.17 * s, nc({ c: col, e: 1, s: 0 }), [fx + dx, F + .22 + .1 * s, fz + .36], [0, 0, 0], [.8, 1.6, .5]);
  for (const [j, col] of [C.red, C.green, C.blue].entries()) { k.box([.16, .34, .08], nc({ c: col, c2: '#fff', p: PAT.knit, s: 0 }), [fx - .6 + j * .6, F + 1.14, fz + .4]); k.box([.24, .12, .08], nc({ c: col, c2: '#fff', p: PAT.knit, s: 0 }), [fx - .56 + j * .6, F + .94, fz + .4]); k.box([.18, .08, .1], nc(flat('#ffffff', 1)), [fx - .6 + j * .6, F + 1.32, fz + .4]); }
  const tx = -iw + .75, tz = -hd + .75; k.cyl(.12, .35, nc(wd('#6d4326')), [tx, F + .17, tz]);
  for (let i = 0; i < 3; i++) k.mesh(new THREE.ConeGeometry(.68 - i * .17, .8, 14), nc({ c: '#2f9a66', c2: '#0b4a35', p: PAT.needle, r: .95, s: 0 }), [tx, F + .65 + i * .45, tz]);
  k.star(.18, .08, .08, nc({ c: C.gold, e: .8, s: 0 }), [tx, F + 2.05, tz]); for (let i = 0; i < 9; i++) { const q = i * 2.4, yy = .5 + i * .14, r = .58 - i * .055; k.sph(.065, nc({ c: [C.red, C.gold, C.blue][i % 3], p: PAT.light, e: .8, s: 0 }), [tx + Math.sin(q) * r, F + yy, tz + Math.cos(q) * r]); }
  k.col('cyl', .55, .55, .8, {}, [tx, F + .8, tz]);
  const bx = iw - .75, bz = hd - 1.9; k.box([1.3, .45, 2.1], wd(C.wood), [bx, F + .22, bz]); k.box([1.24, .2, 1.45], nc({ c: C.red, c2: C.green, p: PAT.plaid, r: .95, s: 0, rad: .09 }), [bx, F + .5, bz + .28]); k.box([1, .2, .45], nc(flat('#fff8ee', .95)), [bx, F + .54, bz - .72]); k.box([1.36, .95, .12], nc(wd('#7c4a28')), [bx, F + .48, bz - 1.08]);
  const px = -iw + .7, pz = .6; k.cyl(.55, .08, wd('#a8713f'), [px, F + .72, pz]); k.cyl(.09, .7, nc(wd(C.wood)), [px, F + .35, pz]);
  for (const [mx, mz, col] of [[-.18, .12, C.red], [.2, -.14, C.green]]) k.cyl(.09, .18, nc(flat(col, .3)), [px + mx, F + .85, pz + mz]); k.cyl(.17, .05, nc(flat(C.ging)), [px + .12, F + .79, pz + .22]);
  for (const s of [-1, 1]) { k.push([s * (iw - .02), F + 1.55, -d * .12], [0, -s * PI / 2, 0]); k.box([1.2, 1.1, .06], nc(flat('#f7ecd9'))); k.box([1.04, .94, .08], nc({ c: '#9fb8ff', p: PAT.window, e: .35, s: 0, rad: .02 })); k.pop(); }
  for (let i = 0; i <= 10; i++) gl(new THREE.Vector3((i / 10 - .5) * (w - 1), F + Math.min(h - .25, 2.75) - Math.sin(i / 10 * PI * 2) ** 2 * .2, -hd + .12).applyMatrix4(k.M), ['#ff5a4a', '#ffd06a', '#63e08a', '#6aa8ff'][i % 4], .14, 1, 1.2);
  const at = (lx, ly, lz) => new THREE.Vector3(lx, ly, lz).applyMatrix4(k.M);
  const lamp = at(0, 2.45, .4); lamp.indoor = true; out.lampPos.push(lamp);
  out.homes.push({ x, z, ry, w, d, h, floor, present: at(0, F, -hd + 1.55), foot: at(0, gy, z0 + run), door: at(0, .6, z0) });
  k.pop();
}

export function insideHome(homes, p, pad = .1) {
  return homes.find(q => { const dx = p.x - q.x, dz = p.z - q.z, c = Math.cos(q.ry), s = Math.sin(q.ry); return Math.abs(dx * c - dz * s) < q.w / 2 - pad && Math.abs(dx * s + dz * c) < q.d / 2 - pad && p.y > q.floor - .5 && p.y < q.floor + q.h; });
}
