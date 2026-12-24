// Picking, finishing and switching between the three climbs in the running game.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 700 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
const url = 'file://' + process.cwd() + '/dist/everpine-playground.html?manual&fixed&q=0';
await p.goto(url); await p.waitForSelector('body[data-ready]', { timeout: 90000 });
let fails = 0; const ok = (c, m, d = '') => { console.log(c ? 'PASS' : 'FAIL', m, d); if (!c) fails++; };
const S = (f, a) => p.evaluate(f, a), run = n => p.evaluate(n => { for (let i = 0; i < n; i++) window.__game.step(.033); }, n);
await p.click('#b-solo'); await run(20); await p.waitForTimeout(700);
for (const n of [2, 3]) { await p.click('#m-l' + n); ok(await S(() => window.__game.level) === n, `picks level ${n}`, await S(() => document.getElementById('levelline').textContent)); }
await run(5); await S(() => window.__game.render()); if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/select.png', timeout: 90000 });
await p.click('#m-l1'); await p.click('#go'); await run(10);
// stand on a given step of whichever climb is loaded and let it settle
const stand = i => S(i => { const g = window.__game, s = g.L.steps[i < 0 ? g.L.steps.length + i : i]; g.me.reset(s.enter.clone().setY(s.enter.y + .1)); for (let k = 0; k < 20; k++) g.step(.033); return { on: g.me.on?.step, want: s.i, grounded: g.me.grounded, dy: g.me.pos.y - s.enter.y }; }, i);
for (const n of [1, 2, 3]) {
  ok(await S(() => window.__game.level) === n, `climbing level ${n}`);
  let r = await stand(3); ok(r.grounded && Math.abs(r.dy) < .3, `level ${n}: its props are solid`, JSON.stringify(r));
  await S(n => { if (window.__game.level > 1) window.__game.cv.pitch = .5; }); await run(30); await S(() => window.__game.render()); if (process.argv[2]) await p.screenshot({ path: process.argv[2] + `/level${n}.png`, timeout: 90000 });
  await stand(-1); ok(await S(() => window.__game.G.done), `level ${n}: the star finishes it`);
  await S(() => { document.exitPointerLock(); document.getElementById('end').classList.add('on'); }); await p.waitForTimeout(600);
  if (n < 3) { ok(await p.isVisible('#e-next'), 'offers the next level', await p.textContent('#e-next')); await p.click('#e-next'); await run(10); ok(await S(() => !window.__game.G.done && window.__game.me.pos.y - window.__game.L.start.y < 1), 'next level starts at the bottom'); }
  else ok(!await p.isVisible('#e-next'), 'no next level after the last', await p.textContent('#e-title'));
}
const best = await S(() => ['', '.2', '.3'].map(s => Object.keys(localStorage).some(k => k.endsWith('best.cozy' + s)))); ok(best.every(Boolean), 'each level keeps its own best time', JSON.stringify(best));
// going back down to level 1: nothing of the harder ones is left behind
await S(() => { document.getElementById('end').classList.remove('on'); window.__game.setLevel(1); window.__game.reset(); }); let r = await stand(3); ok(r.grounded && r.on === r.want, 'switching back restores level 1', JSON.stringify(r));
await p.reload(); await p.waitForSelector('body[data-ready]', { timeout: 90000 }); ok(await S(() => window.__game.level) === 3, 'remembers the level you were on');
ok(!errs.length, 'no page errors', errs.join(' | '));
await b.close(); process.exit(fails ? 1 : 0);
