// Proves every hop is possible: searches jump delay / sprint / start time for each link using the real physics.
import * as THREE from 'three';
import { buildLevel, treeColliders } from '../src/level.js';
import { World, Player, moverMatrix } from '../src/physics.js';
import { ground } from '../src/terrain.js';
let failed = 0;
for (const n of (process.argv[2] ? [+process.argv[2]] : [1, 2, 3])) {
const L = buildLevel(n), w = new World([...L.cols, ...treeColliders(L.HT)], L.movers, ground, L.zones);
console.log('LEVEL', n, 'lanterns', L.checks.length - 1, 'steps', L.steps.length, 'top', L.topY.toFixed(1), 'cols', L.cols.length, 'movers', L.movers.length, 'bells', L.bells.length);
const DT = 1 / 60, p = new Player(), m = new THREE.Matrix4();
const tgt = (s, t, k = 'enter') => s.mv ? s.mvLocal.clone().applyMatrix4(moverMatrix(s.mv, t, m)) : s[k].clone();
const stepOf = pl => pl.on ? pl.on.step : -1;
// walk from entry to exit over intermediate waypoints, hopping when blocked
function traverse(pts, sprint, t, want) {
  let k = 0, stuck = 0, last = 1e9;
  for (let f = 0; f < 60 * 14 && k < pts.length; f++, t += DT) {
    const q = pts[k], dx = q.x - p.pos.x, dz = q.z - p.pos.z, d = Math.hypot(dx, dz);
    if (d < .45 && Math.abs(q.y - p.pos.y) < .5 && p.grounded) { k++; stuck = 0; last = 1e9; continue; }
    if (d > last - .01) stuck++; else stuck = Math.max(0, stuck - 1); last = d;
    const up = q.y - p.pos.y > .2 && d < 2.4; w.tick(t);
    p.update(DT, { x: d > .1 ? dx / Math.max(d, .5) : 0, z: d > .1 ? dz / Math.max(d, .5) : 0, jump: (up || stuck > 8) && p.grounded, held: true, sprint }, w); p.events.length = 0;
    if (p.pos.y < pts[0].y - 5) return null;
  }
  return k >= pts.length ? t : null;
}
let bad = [], hard = [];
for (let i = 0; i < L.steps.length; i++) {
  const a = i ? L.steps[i - 1] : null, b = L.steps[i]; let ok = null, tries = 0;
  const from0 = a ? null : L.start;
  outer: for (const t0 of (a?.mv?.a.type === 'lin' || a?.mv?.a.type === 'swing' || b.mv ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] : [0])) for (const sprint of [false, true]) for (const wait of [0, .1, .2, .3, .4, .55, .7, .9]) for (const back of [0, .9]) {
    tries++; let t = 50 + t0; w.tick(t - DT); w.tick(t);
    const s = a ? tgt(a, t, 'exit') : from0.clone();
    const e0 = tgt(b, t), dir = e0.clone().sub(s).setY(0).normalize(); s.addScaledVector(dir, -back);
    p.reset(s.clone().add(new THREE.Vector3(0, .05, 0)));
    if (a?.bounce) { p.pos.y += .5; }
    let j = false, fly = 0; const y0 = s.y;
    for (let f = 0; f < 60 * 6; f++, t += DT) {
      const e = tgt(b, t); let q = e, wnd = a?.zone;
      if (wnd && p.pos.y < b.top + .6 && f < 200 && !j) q = new THREE.Vector3(wnd.x, 0, wnd.z); else if (wnd) j = true;
      let dx = q.x - p.pos.x, dz = q.z - p.pos.z; const d = Math.hypot(dx, dz); const g = Math.max(d, .6);
      const jump = !a?.bounce && !wnd && f * DT >= wait && p.grounded && !j; if (jump) j = true;
      const still = a?.bounce && p.pos.y < e.y - .3 && p.vel.y > 0 && d < 2.6;
      const damp = p.grounded || d > 1 ? 0 : .0;
      w.tick(t); p.update(DT, { x: still ? 0 : dx / g - p.vel.x * damp, z: still ? 0 : dz / g, jump, held: true, sprint: sprint && d > 1.2 }, w); const bo = p.events.includes('bounce') && !a?.bounce; p.events.length = 0;
      if (bo && b.bounce && d < 1.8) { ok = { t0, sprint, wait, back, t }; break outer; }
      if (p.grounded && (stepOf(p) === b.i) && p.pos.y > b.top - .9) { ok = { t0, sprint, wait, back, t }; break outer; }
      if (p.pos.y < y0 - 4) break;
    }
  }
  if (!ok) { bad.push(`${i} ${a?.name}->${b.name}`); continue; }
  if (tries > 24) hard.push(`${i} ${a?.name}->${b.name} (${tries})`);
  // now cross the prop itself
  if (!b.mv && !b.bounce && !b.wind && b.name !== 'summit') { let t = ok.t, done = null; for (const sp of [false, true]) { p.reset(b.enter.clone().add(new THREE.Vector3(0, .05, 0))); done = traverse([...b.way.slice(b.way.length ? 1 : 0), b.exit], sp, t); if (done) break; } if (!done) bad.push(`${i} cross ${b.name} stuck at ${p.pos.clone().sub(b.enter).toArray().map(v => v.toFixed(1))}`); }
}
console.log('UNREACHABLE', bad); console.log('fiddly', hard); failed += bad.length;
}
process.exit(failed ? 1 : 0);
