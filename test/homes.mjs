// Every house can be walked into and its present opened; snowmobiles mount, drive, stop at walls and dismount.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } }), errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto(new URL('../dist/everpine-playground.html?manual&fixed&q=0', import.meta.url).href);
await p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
const r = await p.evaluate(() => {
  const g = window.__game, V = g.me.pos.constructor, out = [];
  g.run = n => { for (let i = 0; i < n; i++) g.step(.033); };
  g.toSelect(false); g.start(); g.run(5);
  const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  const bad = [];
  for (const [i, h] of g.S.homes.entries()) {
    g.me.reset(h.foot.clone().setY(h.foot.y + .1)); g.G.peak = g.me.pos.y; g.G.lookT = 1e9;
    g.cv.yaw = Math.atan2(h.present.x - h.foot.x, h.present.z - h.foot.z);
    key('KeyW', true); for (let n = 0; n < 240 && !g.presents.near(g.me.pos); n += 3) g.run(3); key('KeyW', false); g.run(5);
    const before = g.presents.count; g.interact(); g.run(2); if (g.presents.count !== before + 1) bad.push(i);
  }
  out.push(['walk into every house and unwrap', !bad.length, `${g.presents.count}/${g.S.homes.length} opened, failed: ${bad}`]);
  const stuck = [];
  for (const v of g.rides.list.filter(v => v.type === 'sled' && v.gp === undefined)) {
    g.me.reset(v.pos.clone().add(new V(1.4, .2, 0))); g.run(20); g.interact(); if (g.G.ride !== v) { stuck.push(v.i + ':nomount'); continue; }
    const from = v.pos.clone(); key('KeyW', true); g.run(100); key('KeyW', false);
    if (Math.hypot(v.pos.x - from.x, v.pos.z - from.z) < 4) stuck.push(v.i + ':short ' + v.pos.distanceTo(from).toFixed(1));
    g.interact(); g.run(30); if (g.G.ride || !g.me.grounded) stuck.push(v.i + ':dismount');
    g.rides.park(v);
  }
  out.push(['every roaming snowmobile mounts, drives and dismounts', !stuck.length, `${g.rides.list.filter(v => v.type === 'sled' && v.gp === undefined).length} sleds ${stuck}`]);
  // drive flat out into a house: must not pass through the back wall
  const h = g.S.homes[0], v = g.rides.list[0], c = Math.cos(h.ry), s = Math.sin(h.ry);
  v.pos.set(h.x - s * (h.d / 2 + 14), 0, h.z - c * (h.d / 2 + 14)); v.pos.y = g.ground?.(v.pos.x, v.pos.z) ?? h.floor; v.gy = v.pos.y; v.yaw = h.ry;
  g.me.reset(v.pos.clone().add(new V(1, .2, 0))); g.me.pos.y = v.pos.y; g.me.grounded = true; g.interact();
  let inside = 0, closest = 99; key('KeyW', true); for (let n = 0; n < 150; n++) { g.run(1); closest = Math.min(closest, Math.hypot(v.pos.x - h.x, v.pos.z - h.z)); const dx = v.pos.x - h.x, dz = v.pos.z - h.z; if (Math.abs(dx * c - dz * s) < h.w / 2 - .5 && Math.abs(dx * s + dz * c) < h.d / 2 - .5) inside++; } key('KeyW', false);
  out.push(['snowmobile bumps off house walls', g.G.ride === v && !inside && closest < h.d / 2 + 2.5, `frames inside: ${inside}, got within ${closest.toFixed(1)} m of the middle (back wall at ${(h.d / 2).toFixed(1)})`]);
  const snap = g.snap(); g.reset(); const cleared = g.presents.count; g.restore(snap);
  out.push(['reset rewraps, restore brings the run back', cleared === 0 && g.presents.count === g.S.homes.length, `${cleared} -> ${g.presents.count}`]);
  return out;
});
for (const [n, ok, d] of r) console.log(ok ? 'PASS' : 'FAIL', n, d);
console.log(errs.length ? 'FAIL errors ' + errs.join(' | ') : 'PASS no page errors');
await b.close();
