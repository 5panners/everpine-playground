// Microlight, balloon and the avalanche run; and the climb must be exactly where it was left afterwards.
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
  // leave the climb half done, race the avalanche, come back
  const s = g.L.steps.find(s => s.rest); g.me.reset(s.enter.clone().setY(s.enter.y + .1)); g.run(30);
  const at = g.me.pos.clone(), time = g.G.run, got = g.presents.count;
  g.startAva(); g.run(2);
  // autopilot down the clean line
  const { line, LENGTH } = g.avaLib; let steps = 0, held = {}; const hold = (k, on) => { if (!!held[k] !== on) { held[k] = on; key(k, on); } };
  while (g.ava.state !== 'won' && g.ava.state !== 'lost' && steps < 4000) { const a = g.ava, want = Math.atan2(line(a.z + 18) - a.x, 18), e = want - a.yaw; hold('KeyD', e < -.05); hold('KeyA', e > .05); hold('KeyW', true); g.run(1); steps++; }
  for (const k in held) hold(k, false);
  out.push(['avalanche run can be won', g.ava.state === 'won', `${g.ava.state} at ${g.ava.z.toFixed(0)}/${LENGTH} in ${g.ava.t.toFixed(1)}s, ${g.ava.score} bells`]);
  g.startAva(); g.run(3); key('KeyS', true); steps = 0; while (g.ava.state !== 'won' && g.ava.state !== 'lost' && steps < 3000) { g.run(1); steps++; } key('KeyS', false);
  out.push(['dawdling gets you buried', g.ava.state === 'lost', `${g.ava.state} at ${g.ava.z.toFixed(0)} m after ${g.ava.t.toFixed(1)}s`]);
  g.leaveAva(); g.run(5);
  out.push(['climb is exactly where you left it', g.G.st === 'play' && g.me.pos.distanceTo(at) < .2 && g.G.run === time && g.presents.count === got, `moved ${g.me.pos.distanceTo(at).toFixed(2)} m`]);
  // drive a snowmobile through the gate in the village
  const v = g.rides.list[1]; g.me.reset(g.L.start.clone()); g.run(10);
  const D = g.D; v.pos.copy(g.gatePos).addScaledVector(D, -7); v.gy = v.pos.y; v.yaw = g.L.startYaw; g.me.reset(v.pos.clone().add(new V(1, .2, 0))); g.run(10); g.interact(); out.push(['board the sled facing the gate', g.G.ride === v, '']);
  await new Promise(r => setTimeout(r, 500)); g.G.paused = false; document.getElementById('pause').classList.remove('on'); g.run(2); key('KeyW', true); for (let i = 0; i < 90 && g.G.st === 'play'; i++) { g.run(1); await new Promise(r => setTimeout(r, 0)); } key('KeyW', false);
  out.push(['riding through the gate starts a run', g.G.st === 'ava', g.G.st + ' rel ' + v.pos.clone().sub(g.gatePos).toArray().map(x => x.toFixed(1)) + ' speed ' + v.speed.toFixed(1) + ' paused ' + g.G.paused + ' ride ' + g.G.ride?.i]); g.leaveAva(); g.run(5);
  out.push(['and returns you to the village', g.G.st === 'play' && !g.G.ride && g.me.pos.distanceTo(g.gatePos) < 9, g.me.pos.distanceTo(g.gatePos).toFixed(1) + ' m from the gate']);
  return out;
});
for (const [n, ok, d] of r) console.log(ok ? 'PASS' : 'FAIL', n, d);
console.log(errs.length ? 'FAIL errors ' + errs.join(' | ') : 'PASS no page errors');
await b.close();
