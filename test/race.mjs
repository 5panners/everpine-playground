// The Grand Prix: a lap race against the computer, drifting and items, then two friends over real WebRTC.
import { createRequire } from 'module'; import { relay } from './relay.mjs'; const { chromium } = createRequire(import.meta.url)('playwright');
const port = 7791, srv = relay(port); let fails = 0; const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) fails++; };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-features=WebRtcHideLocalIpsWithMdns', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const url = 'file://' + process.cwd() + `/dist/everpine-playground.html?manual&fixed&q=0&relay=ws://localhost:${port}`;
async function client(name) { const p = await (await b.newContext({ viewport: { width: 320, height: 180 } })).newPage(); p.on('pageerror', e => { console.log('PAGEERR', e.message); fails++; }); await p.goto(url); await p.waitForSelector('body[data-ready]', { timeout: 90000 }); if (name) await p.evaluate(async name => { const g = window.__game; g.toSelect(true); document.getElementById('name').value = name; document.getElementById('pw').value = 'gingerbread'; await g.start(); }, name); return p; }
// steer along the road, for as many frames as asked
const AUTO = `window.auto = frames => { const g = window.__game, R = g.gp, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); for (let i = 0; i < frames && R.me; i++) { const m = R.me, v = m.v, look = Math.round(9 + Math.abs(v.speed) * .3), q = g.PTS[(m.i + look + g.PTS.length) % g.PTS.length]; R.auto = Math.max(-1, Math.min(1, -wrap(Math.atan2(q.x - v.pos.x, q.z - v.pos.z) - v.yaw) * 2.4)); if (m.item) R.use(m); g.step(1 / 30); } }`;

const p = await client(); await p.evaluate(AUTO);
await p.click('#b-gp'); await p.evaluate(() => window.__game.start()); await p.evaluate(() => { for (let i = 0; i < 20; i++) window.__game.step(1 / 30); });
const s = await p.evaluate(() => { const g = window.__game, sleds = g.rides.list.filter(v => v.type === 'sled'); return { roam: sleds.filter(v => v.gp === undefined).length, race: sleds.filter(v => v.gp !== undefined).length, phase: g.gp.phase, act: g.action()?.label }; });
ok(s.roam === 2 && s.race === 2, `two race sleds and two for roaming: ${s.race} + ${s.roam}`); ok(s.phase === 'grid' && /Rusty/.test(s.act), 'the title button lands you on the grid: ' + s.act);
await p.keyboard.press('KeyE'); const c = await p.evaluate(() => { const g = window.__game, a = g.gp.me.v.pos.clone(); window.auto(60); return { still: a.distanceTo(g.gp.me.v.pos), phase: g.gp.phase, rival: g.gp.rival?.name }; });
ok(c.phase === 'count' && c.still < .1 && /Rusty/.test(c.rival), 'countdown holds both sleds on the line');
// drift: hold it through a turn, let go, get a shove
const d = await p.evaluate(() => { const g = window.__game, R = g.gp; window.auto(75); const m = R.me; R.auto = .9; m.v.speed = 22; dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); g.step(1 / 30); R.auto = -.3; for (let i = 0; i < 29; i++) g.step(1 / 30); const drift = m.drift, charge = m.charge; m.boost = 0; dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' })); g.step(1 / 30); return { drift, charge, boost: m.boost }; });
ok(d.drift === 1 && d.charge > .75 && d.boost > .5, `drifting charges (${d.charge.toFixed(2)}) and releases a boost (${d.boost.toFixed(1)} s)`);
const r = await p.evaluate(() => { const g = window.__game, R = g.gp; let got = false, air = false, boosted = 0; R.me.total = -5; R.me.i = 11; R.me.v.pos.copy(g.gp.me.v.pos); R.phase = 'idle'; R.phase = 'done'; R.start(); for (let i = 0; i < 6000 && R.phase !== 'done'; i++) { window.auto(1); const m = R.me; got ||= !!m.item; air ||= !m.v.grounded; boosted = Math.max(boosted, Math.abs(m.v.speed)); } return { phase: R.phase, time: R.me.done, lap: R.me.lap, got, air, boosted, rec: R.record.race }; });
ok(r.phase === 'done' && r.lap === 2 && r.time > 60 && r.time < 200, `both laps finished in ${r.time.toFixed(1)} s`); ok(r.got && r.air && r.boosted > 24, `picked up an item, took a jump, boosted to ${r.boosted.toFixed(0)}`); ok(r.rec === r.time, 'best time is kept');
// the new pickups: each does what it says, to the right driver
const pw = await p.evaluate(() => {
  const g = window.__game, R = g.gp, out = {}, run = n => { for (let i = 0; i < n; i++) g.step(.033); };
  R.start(); run(200); const m = R.me, c = R.cpu, use = w => { m.item = w; R.use(m); };
  c.star = 0; use('freeze'); out.freeze = c.frozen > 2.5; use('blizzard'); out.blizzard = c.blind > 3;
  c.star = 3; c.frozen = 0; use('freeze'); out.blocked = c.frozen === 0;
  run(30); use('leap'); let top = 0; const y = m.v.pos.y; for (let i = 0; i < 40; i++) { run(1); top = Math.max(top, m.v.pos.y - window.__ground(m.v.pos.x, m.v.pos.z)); } out.leap = top;
  use('coal'); const q = R.coals.at(-1).mesh.position; out.dropped = R.coals.length === 1; run(30); c.star = 0; c.spin = 0; c.v.pos.copy(q); R.hazards(.03); out.coal = R.coals.length === 0 && /coal/.test(c.note);
  out.kinds = new Set(Array.from({ length: 600 }, (_, i) => R.roll(i % 2 === 0))).size;
  return out;
});
ok(pw.freeze && pw.blizzard && pw.blocked, 'freeze and blizzard reach the rival, and a star blocks them'); ok(pw.leap > 2, `reindeer leap goes ${pw.leap.toFixed(1)} m up`); ok(pw.dropped && pw.coal, 'a dropped lump of coal catches the next driver'); ok(pw.kinds === 7, `seven different pickups come up (${pw.kinds})`);
await p.keyboard.press('KeyR'); const l = await p.evaluate(() => { const g = window.__game; g.step(1 / 30); const v = g.rides.list.filter(v => v.gp !== undefined); return { ride: !!g.G.ride, phase: g.gp.phase, home: v.every(v => !v.rider && Math.hypot(v.pos.x - v.home[0], v.pos.z - v.home[1]) < .1), hud: document.getElementById('gp').classList.contains('on') }; });
ok(!l.ride && l.phase === 'off' && l.home && !l.hud, 'R leaves the race and both sleds go back to the line');

// two friends
const a = await client('Ann'), z = await client('Ben'); for (const q of [a, z]) await q.evaluate(AUTO);
const run = () => Promise.all([a, z].map(q => q.evaluate(() => setInterval(() => window.auto && (window.__game.gp.me ? window.auto(1) : window.__game.step(1 / 30)), 33))));
await run(); const until = async (f, ms = 30000) => { const e = Date.now() + ms; while (Date.now() < e) { if (await f()) return true; await new Promise(r => setTimeout(r, 250)); } return false; };
ok(await until(async () => await a.evaluate(() => window.__game.remotes.size) === 1), 'two friends connected');
await a.evaluate(() => window.__game.toTrack()); await new Promise(r => setTimeout(r, 2000)); await z.evaluate(() => window.__game.toTrack());
ok(await until(async () => /Ben/.test(await a.evaluate(() => window.__game.action()?.label || ''))) , 'the first racer is offered a race against the friend on the other sled');
await a.evaluate(() => window.__game.interact());
ok(await until(async () => (await Promise.all([a, z].map(q => q.evaluate(() => window.__game.gp.phase === 'run' && !window.__game.gp.cpu && !!window.__game.gp.rival?.remote)))).every(Boolean)), 'one press starts both, with no computer rival');
await new Promise(r => setTimeout(r, 5000)); const seen = await a.evaluate(() => { const R = window.__game.gp; return { rival: R.rival.total, me: R.me.total }; }); ok(seen.rival > 20 && seen.me > 20, `each sees the other moving round the lap (${seen.me} and ${seen.rival})`);
ok(await until(async () => (await Promise.all([a, z].map(q => q.evaluate(() => window.__game.gp.phase === 'done' && window.__game.gp.rival?.done > 0)))).every(Boolean), 240000), 'both finish and hear the other time');
const w = await Promise.all([a, z].map(q => q.evaluate(() => window.__game.gp.won))); ok(w[0] !== w[1], 'exactly one of them wins: ' + w);
await b.close(); srv.close?.(); process.exit(fails ? 1 : 0);
