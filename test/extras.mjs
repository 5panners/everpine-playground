// Microlight and balloon.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 480, height: 300 } }), errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto('file://' + process.cwd() + '/dist/everpine-playground.html?manual&fixed&q=0'); await p.waitForSelector('body[data-ready]', { timeout: 60000 });
const r = await p.evaluate(async () => {
  const g = window.__game, out = [], V = g.me.pos.constructor; g.run = (n, dt = .033) => { for (let i = 0; i < n; i++) g.step(dt); };
  const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  g.toSelect(false); g.start(); g.run(5);
  for (const v of g.rides.list.filter(v => v.type !== 'sled')) {
    const n = v.type; g.me.reset(v.pos.clone().add(new V(2, .2, 0))); g.run(20); g.interact();
    if (g.G.ride !== v) { out.push([n + ' boards', false, 'not mounted']); continue; }
    const from = v.pos.clone(); key('Space', true); key('KeyW', true); g.run(150); key('Space', false);
    const high = v.pos.y - from.y; out.push([n + ' takes off and climbs', high > 10 && !v.grounded, high.toFixed(1) + ' m up, ' + Math.hypot(v.pos.x - from.x, v.pos.z - from.z).toFixed(0) + ' m along']);
    g.interact(); out.push([n + ' keeps you aboard in the air', g.G.ride === v, '']);
    const d0 = g.presents.drops.length; g.dropPresent(); g.run(5); key('KeyW', false);
    key('ShiftLeft', true); g.run(500); key('ShiftLeft', false); g.run(120);
    const q = g.presents.drops.at(-1); out.push([n + ' drops a present that lands', g.presents.drops.length === d0 + 1 && !q.falling, q && 'at height ' + q.pos.y.toFixed(1)]);
    out.push([n + ' comes down to land', v.grounded, (v.pos.y).toFixed(1)]);
    g.interact(); g.run(30); out.push([n + ' lets you climb out', !g.G.ride && g.me.grounded, '']);
    if (q && !q.falling) { g.me.reset(q.pos.clone().add(new V(1, .2, 0))); g.run(30); g.interact(); g.run(5); out.push([n + ' present unwraps on foot', q.t >= 0, 'toy ' + q.toy]); }
    g.rides.park(v);
  }
  out.push(['flying never counts toward the climb', g.G.check === 0 && g.G.run === 0 && !g.G.done, 'no lantern, no timer']);
  return out;
});
for (const [n, ok, d] of r) console.log(ok ? 'PASS' : 'FAIL', n, d);
console.log(errs.length ? 'FAIL errors ' + errs.join(' | ') : 'PASS no page errors');
await b.close();
