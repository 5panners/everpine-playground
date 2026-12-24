// Ice fishing, the playground rides and the snowball balance game.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } }), errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto('file://' + process.cwd() + '/dist/everpine-playground.html?manual&fixed&q=0'); await p.waitForSelector('body[data-ready]', { timeout: 60000 });
const r = await p.evaluate(() => {
  const g = window.__game, out = [], V = g.me.pos.constructor; g.run = n => { for (let i = 0; i < n; i++) g.step(.033); };
  const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true })), tap = c => { key(c, true); g.run(2); key(c, false); g.run(1); };
  const stand = q => { g.me.reset(q.clone().add(new V(0, .3, 0))); g.run(25); };
  g.toSelect(false); g.start(); g.run(5);
  // fishing: cast, strike on the dip, reel while easing off the surges
  const F = g.fishing;
  for (const [i, h] of F.holes.entries()) { stand(h.seat); tap('KeyE'); out.push([`fishing hole ${i + 1}: sit down`, g.G.act?.fish === h, '']); tap('KeyE'); g.run(5); out.push([`fishing hole ${i + 1}: get up`, !g.G.act && g.me.grounded, '']); }
  stand(F.holes[0].seat); tap('KeyE'); let caught = 0, tries = 0;
  while (!caught && tries++ < 12) { tap('Space'); let n = 0; while (F.state === 'wait' && n++ < 300) g.run(1); if (F.state !== 'bite') continue; tap('Space'); n = 0; let held = false; while (F.state === 'reel' && n++ < 2000) { const want = F.tension < (F.pull ? .45 : .8); if (want !== held) { held = want; key('Space', want); } g.run(1); } key('Space', false); g.run(30); if (F.state === 'got') caught++; }
  out.push(['fishing: a catch can be landed', caught === 1, F.last ? `${F.last.name} ${F.last.cm} cm after ${tries} casts` : F.why]);
  tap('Space'); g.run(1); let n = 0; while (F.state !== 'bite' && n++ < 300) g.run(1); tap('Space'); F.kind = 6; key('Space', true); n = 0; // the big one: light catches never snap
  while (F.state === 'reel' && n++ < 600) g.run(1); key('Space', false);
  out.push(['fishing: hauling without a break snaps the line', F.state === 'lost', F.why]); g.endAct(); g.run(5);
  // playground
  for (const it of g.park.items) {
    stand(it.pos); tap('KeyE'); if (g.G.act?.play !== it) { out.push([`${it.type}: get on`, false, 'action did nothing']); continue; }
    let top = -99, low = 99, moved = 0; const from = g.me.pos.clone(); key('KeyW', true);
    for (let i = 0; i < 150 && g.G.act; i++) { g.run(1); top = Math.max(top, g.me.pos.y); low = Math.min(low, g.me.pos.y); moved = Math.max(moved, g.me.pos.distanceTo(from)); }
    key('KeyW', false); if (g.G.act) tap('KeyE'); g.run(40);
    out.push([`${it.type}: ride and get off`, moved > (it.type === 'seesaw' ? .5 : 1.2) && !g.G.act && g.me.grounded, `moved ${moved.toFixed(1)} m, height range ${(top - low).toFixed(1)}`]);
  }
  // snowball: walk up, jump on
  const R0 = .85, B = g.balance, aim = () => { const c = B.centre; const y = Math.atan2(c.x - g.me.pos.x, c.z - g.me.pos.z); g.cv.yaw = y; g.G.lookT = 1e9; };
  stand(new V(B.pos.x - 2.3, B.centre.y - .8, B.pos.z)); aim(); key('KeyW', true); g.run(4); tap('Space'); for (let i = 0; i < 30 && !B.riding; i++) g.run(1); key('KeyW', false);
  out.push(['snowball: jump on from the ground', B.riding, '']);
  const solo = (steer, frames) => { let i = 0; const held = {}; const hold = (k, on) => { if (!!held[k] !== on) { held[k] = on; key(k, on); } }; for (; i < frames && B.riding; i++) { if (steer) { const l = B.lean, v = B.leanV, x = l.x + v.x * .35, z = l.z + v.z * .35, s = Math.sin(g.cv.yaw), c = Math.cos(g.cv.yaw), right = -x * c + z * s, fwd = x * s + z * c; hold('KeyD', right > .05); hold('KeyA', right < -.05); hold('KeyW', fwd > .05); hold('KeyS', fwd < -.05); } g.run(1); } for (const k in held) hold(k, false); return i * .033; };
  const good = solo(true, 900); out.push(['snowball: steering into the wobble keeps you up', good > 25 && B.riding, `${good.toFixed(1)} s, ${B.stars} stars`]);
  if (B.riding) g.endAct(); g.run(10);
  B.reset(); g.me.reset(B.centre.add(new V(0, R0, 0))); g.mountBall(); const bad = solo(false, 900); g.run(30); out.push(['snowball: doing nothing tips you off', bad > 1 && bad < 20 && !g.G.act && g.me.grounded, `${bad.toFixed(1)} s`]);
  out.push(['none of it counts toward the climb', g.G.check === 0 && g.G.run < 1.5 || g.G.check === 0, `lantern ${g.G.check}`]);
  return out;
});
for (const [n, ok, d] of r) console.log(ok ? 'PASS' : 'FAIL', n, d);
console.log(errs.length ? 'FAIL errors ' + errs.join(' | ') : 'PASS no page errors');
await b.close();
