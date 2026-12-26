// Snowboarding: get a board at the stand, ride a run, jump, grind, fall over, take the lift.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1100, height: 700 } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
let fails = 0; const ok = (c, n, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n, x); if (!c) fails++; };
await p.goto(new URL('../dist/everpine-playground.html', import.meta.url).href + '?manual&fixed&q=1'); await p.waitForSelector('body[data-ready]', { timeout: 120000 });
const S = (f, a) => p.evaluate(f, a), shot = async n => { await S(() => window.__game.render()); if (process.argv[2]) await p.screenshot({ path: `${process.argv[2]}/${n}.png`, timeout: 120000 }); };
await S(async () => { const g = window.__game; g.toSelect(false); await g.start(); for (let i = 0; i < 20; i++) g.step(.033); });
await S(() => { const g = window.__game; g.me.reset(g.stand.clone().setY(g.stand.y + .2)); for (let i = 0; i < 10; i++) g.step(.033); });
ok(await S(() => window.__game.action()?.label) === 'Go snowboarding', 'the stand offers a board');
await shot('stand');
await p.keyboard.press('e'); ok(await S(() => window.__game.G.act?.board === true), 'E puts it on');
const top = await S(() => window.__game.rider.pos.toArray()); ok(Math.hypot(top[0], top[2]) > 390 && top[1] > 25, 'dropped at the top of a run', `height ${top[1].toFixed(0)} m`);
const step = n => S(n => { for (let i = 0; i < n; i++) window.__game.step(.033); }, n);
await step(30); await shot('top');
const run = await S(() => { const g = window.__game, r = g.rider; let vmax = 0, air = 0, tricks = 0, wipes = 0, i = 0, grinds = 0; for (; i < 1500 && Math.hypot(r.pos.x, r.pos.z) > 180; i++) { g.step(.033); vmax = Math.max(vmax, r.speed); if (!r.grounded && !r.rail) air++; if (r.rail) grinds++; if (r.down > 0) wipes++; if (i % 100 === 0 && !Number.isFinite(r.pos.y)) break; } return { s: i * .033, vmax, air: air * .033, wipes, score: r.score, r: Math.hypot(r.pos.x, r.pos.z) }; });
ok(run.r <= 181, 'gravity carries you to the bottom hands-free', JSON.stringify(run)); ok(run.vmax > 10 && run.vmax < 40, 'at a sensible speed', run.vmax.toFixed(1)); ok(run.air > .6 && run.score > 0, 'the kickers give air and points', `${run.air.toFixed(1)} s, ${run.score.toFixed(0)}`); ok(!run.wipes, 'no crash just riding straight');
ok(await S(() => window.__game.action()?.label) === 'Ride the chairlift up', 'chairlift offered at the bottom');
const r0 = await S(() => window.__game.rider.run); await p.keyboard.press('e'); ok(await S(() => window.__game.rider.run) !== r0, 'the lift goes to another run');
// carve
await step(30); const y0 = await S(() => window.__game.rider.yaw); await p.keyboard.down('d'); await step(12); await shot('carve'); await p.keyboard.up('d'); ok(Math.abs(await S(() => window.__game.rider.yaw) - y0) > .4, 'steering carves');
// jump and spin, then land it
await S(() => window.__game.liftUp()); await step(45);
await p.keyboard.press('Space'); await step(2); ok(await S(() => !window.__game.rider.grounded), 'Space jumps');
await p.keyboard.down('a'); await step(6); await shot('air'); await p.keyboard.up('a'); await step(60);
ok(await S(() => window.__game.rider.grounded && window.__game.rider.down <= 0), 'lets go of the spin and lands it');
// land upside down
await S(() => { const r = window.__game.rider; r.grounded = false; r.vy = 2; r.pos.y += .6; r.air = 1; r.flip = Math.PI; }); await S(() => { const g = window.__game, r = g.rider; for (let i = 0; i < 90 && !r.grounded; i++) { r.flip = Math.PI; g.step(.033); } });
ok(await S(() => window.__game.rider.down > 0), 'landing upside down is a wipeout'); await step(45); ok(await S(() => window.__game.rider.down <= 0), 'and you get back up');
await p.keyboard.press('r'); await step(3); ok(await S(() => Math.hypot(window.__game.rider.pos.x, window.__game.rider.pos.z) > 390), 'R goes back to the top of the run');
await S(() => window.__game.endAct()); await step(10); const me = await S(() => window.__game.me.pos.toArray()); ok(await S(() => !window.__game.G.act) && Math.hypot(me[0], me[2]) > 390, 'take the board off up the mountain and you can walk from there');
ok(!errs.length, 'no page errors', errs.join(' | '));
await b.close(); process.exit(fails ? 1 : 0);
