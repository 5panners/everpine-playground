// Walking and driving anywhere, and the time-of-day settings.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1000, height: 650 } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
let fails = 0; const ok = (c, n, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n, x); if (!c) fails++; };
await p.goto(new URL('../dist/everpine-playground.html', import.meta.url).href + '?manual&fixed&q=1'); await p.waitForSelector('body[data-ready]', { timeout: 120000 });
const S = (f, a) => p.evaluate(f, a), shot = async n => { await S(() => window.__game.render()); if (process.argv[2]) await p.screenshot({ path: `${process.argv[2]}/${n}.png`, timeout: 120000 }); };
await S(async () => { const g = window.__game; g.toSelect(false); await g.start(); for (let i = 0; i < 20; i++) g.step(.033); });
for (const a of [5.45, .3, 1.15, 4.62]) {
  // drive a snowmobile from the valley floor to the top of this run
  const d = await S(a => { const g = window.__game, gy = window.__ground, v = g.rides.list.find(v => v.type === 'sled'), dx = Math.cos(a), dz = Math.sin(a); v.rider = 'me'; v.pos.set(dx * 172, gy(dx * 172, dz * 172), dz * 172); v.gy = v.pos.y; v.yaw = Math.atan2(dx, dz); v.speed = v.vx = v.vz = v.vy = 0; v.grounded = true;
    let top = 0; for (let i = 0; i < 1500 && top < 405; i++) { const r = Math.hypot(v.pos.x, v.pos.z); let dy = Math.atan2(dx * (r + 12) - v.pos.x, dz * (r + 12) - v.pos.z) - v.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); g.rides.drive(v, .033, { gas: 1, turn: Math.max(-1, Math.min(1, -dy * 2)), boost: false, jump: false }); top = Math.max(top, r); }
    const out = { top, y: v.pos.y }; v.rider = null; g.rides.park(v); return out; }, a);
  ok(d.top >= 400, `a snowmobile drives up the run at ${a}`, `${d.top.toFixed(0)} m out, ${d.y.toFixed(0)} m up`);
}
// walk up a hill with the real keys
await S(() => { const g = window.__game, gy = window.__ground, a = .3, x = Math.cos(a) * 260, z = Math.sin(a) * 260; g.me.reset(g.me.pos.clone().set(x, gy(x, z) + .1, z)); g.cv.yaw = Math.atan2(Math.cos(a), Math.sin(a)); for (let i = 0; i < 10; i++) g.step(.033); });
const walk = async (key, n) => { await p.keyboard.down(key); await p.keyboard.down('Shift'); await S(n => { for (let i = 0; i < n; i++) window.__game.step(.033); }, n); await p.keyboard.up('Shift'); await p.keyboard.up(key); };
const where = () => S(() => { const g = window.__game; return { r: Math.hypot(g.me.pos.x, g.me.pos.z), y: g.me.pos.y, best: g.G.best, falls: g.G.falls, cam: g.cam.position.distanceTo(g.me.pos), under: g.cam.position.y - window.__ground(g.cam.position.x, g.cam.position.z) }; });
const w0 = await where(); await walk('w', 260); const w1 = await where(); await shot('hill');
ok(w1.r > 290 && w1.y > w0.y + 5, 'the climber walks out past the old edge and up the hill', `${w0.r.toFixed(0)} to ${w1.r.toFixed(0)} m out, up ${(w1.y - w0.y).toFixed(0)} m`);
ok(w1.best < 2, 'a hill does not count as climbing the tree', w1.best.toFixed(1));
await walk('s', 200); await shot('down'); await p.keyboard.press('Space'); await S(() => { for (let i = 0; i < 60; i++) window.__game.step(.033); });
const w2 = await where(); ok(w2.falls === 0, 'walking down and hopping is not a fall', `down ${(w1.y - w2.y).toFixed(0)} m`);
ok(w2.cam > 3 && w2.under > .5, 'the camera stays clear of the slope', `${w2.cam.toFixed(1)} away, ${w2.under.toFixed(1)} above`);
// time of day
const night = () => S(() => { const g = window.__game; for (let i = 0; i < 120; i++) g.step(.05); return g.G.day; });
const openSet = async () => { await p.keyboard.press('Escape'); await S(() => window.__game.step(.033)); await p.click('#p-set'); };
await openSet(); await p.click('[data-sky="night"]'); ok(await night() > .8, 'Night'); await shot('night');
await p.click('[data-sky="day"]'); ok(await night() < -.4, 'Day'); await shot('day');
await p.click('[data-sky="cycle"]'); ok(await p.isVisible('#lenrow'), 'Cycle offers day lengths'); await p.click('[data-len="2"]'); await shot('settings');
const seen = await S(() => { const g = window.__game, out = [], real = performance.now.bind(performance); let t = 0; performance.now = () => real() + t; for (let i = 0; i < 24; i++) { t += 5000; for (let j = 0; j < 40; j++) g.step(.05); out.push(g.G.day); } performance.now = real; return out; });
ok(Math.min(...seen) < -.4 && Math.max(...seen) > .8, 'the cycle goes from day to night', `${Math.min(...seen).toFixed(2)} to ${Math.max(...seen).toFixed(2)}`);
await p.reload(); await p.waitForSelector('body[data-ready]', { timeout: 120000 }); ok(await S(() => document.querySelector('[data-sky="cycle"]').getAttribute('aria-pressed') === 'true' && document.querySelector('[data-len="2"]').getAttribute('aria-pressed') === 'true'), 'the choice is remembered');
ok(!errs.length, 'no page errors', errs.join(' | '));
await b.close(); process.exit(fails ? 1 : 0);
