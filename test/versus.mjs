// split screen: the menu, two sets of controls, each competitive game through to a winner, and clean-up
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const file = 'file://' + path.join(path.dirname(fileURLToPath(import.meta.url)), '../dist/everpine-playground.html');
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errs = []; page.on('pageerror', e => errs.push(e.stack)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
await page.goto(file + '?manual&fixed&q=0'); await page.waitForFunction(() => window.__game, null, { timeout: 90000 });
let bad = 0; const ok = (name, v, extra = '') => { if (!v) bad++; console.log(v ? 'PASS' : 'FAIL', name, extra); };
const steps = n => page.evaluate(n => { for (let i = 0; i < n; i++) __game.step(.033); }, n);
const ev = f => page.evaluate(f);
const isOn = id => page.evaluate(id => document.getElementById(id).classList.contains('on'), id);

await steps(5);
await page.click('#b-split'); await steps(5);
ok('menu opens from the title', await isOn('vsmenu') && await ev(() => __game.G.st === 'vsmenu'));
const names = () => ev(() => [0, 1].map(i => document.getElementById('vs-c' + i).textContent.split(': ')[1]));
const before = await names(); await ev(() => document.getElementById('vs-c0').click()); const after = await names();
ok('each player picks a different character', before[0] !== after[0] && after[0] !== after[1], after.join(' / '));

const start = async id => { await page.evaluate(id => __game.vsStart(id), id); await steps(110); };
const moved = async (keys, read, n = 30) => { const a = await ev(read); for (const k of keys) await page.keyboard.down(k); await steps(n); for (const k of keys) await page.keyboard.up(k); const b = await ev(read); return b.map((v, i) => Math.hypot(v[0] - a[i][0], v[1] - a[i][1])); };

// Grand Prix
await start('race');
const sleds = () => __game.versus.players.map(p => [p.r.v.pos.x, p.r.v.pos.z]);
let d = await moved(['KeyW', 'ArrowUp'], sleds); ok('race: both sleds accelerate on keys', d[0] > 3 && d[1] > 3, d.map(x => x.toFixed(1)).join(' '));
// put each on autopilot and drive to the flag
const race = await ev(async () => {
  const gp = __game.gp, v = __game.versus, pts = __game.PTS, L = pts.length, keys = [['KeyA', 'KeyD'], ['ArrowLeft', 'ArrowRight']]; let n = 0, jumps = 0;
  dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })); dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp' }));
  while (!v.over && n++ < 9000) {
    v.players.forEach((p, i) => { const s = p.r.v; let best = 0, bd = 1e9; for (let j = 0; j < L; j++) { const q = Math.hypot(pts[j].x - s.pos.x, pts[j].z - s.pos.z); if (q < bd) { bd = q; best = j; } } const t = pts[(best + (i ? 11 : 14)) % L], e = Math.atan2(t.x - s.pos.x, t.z - s.pos.z) - s.yaw, a = Math.atan2(Math.sin(e), Math.cos(e));
      for (const [k, on] of [[keys[i][0], a > .08], [keys[i][1], a < -.08]]) dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k })); });
    __game.step(.033);
  }
  return { over: v.over, res: v.result, laps: [gp.me.lap, gp.duo.lap], t: [gp.me.done, gp.duo.done] };
});
ok('race: both run four laps and there is a winner', race.over && race.res && race.t.some(x => x > 0) && Math.max(...race.laps) >= 4, JSON.stringify(race));
ok('race: the end card shows', await isOn('vsend'), await ev(() => document.getElementById('vs-title').textContent));

// brakes, throttle and a power-up you can see
await start('race');
const spd = () => __game.versus.players.map(p => p.r.v.speed);
await steps(30); ok('race: no throttle, no go', (await ev(spd)).every(x => Math.abs(x) < 1));
await page.keyboard.down('KeyW'); await steps(45); await page.keyboard.up('KeyW'); const fast = (await ev(spd))[0];
await page.keyboard.down('KeyS'); await steps(15); await page.keyboard.up('KeyS'); const slow = (await ev(spd))[0];
ok('race: accelerates and brakes', fast > 10 && slow < fast - 7, `${fast.toFixed(1)} -> ${slow.toFixed(1)}`);
await ev(() => { const r = __game.gp.me; r.item = 'rocket'; __game.step(.033); });
ok('race: holding a power-up is shown with its button', await ev(() => { const b = document.querySelector('#vs0 .vs-item'); return !b.hidden && /Rocket/.test(b.textContent) && /Press E/.test(b.textContent) && document.querySelector('#vs1 .vs-item').hidden; }));
await ev(() => __game.render()); if (process.argv[2]) await page.screenshot({ path: process.argv[2] + '/item.png' });
await page.keyboard.press('KeyE'); await steps(3);
ok('race: using it is shown too', await ev(() => { const v = document.getElementById('vs0'); return v.querySelector('.vs-item').hidden && v.dataset.fx === 'rocket' && !v.querySelector('.vs-fx').hidden && /Rocket boost/.test(v.querySelector('.vs-say').textContent); }));
await ev(() => __game.render()); if (process.argv[2]) await page.screenshot({ path: process.argv[2] + '/used.png' });

// Tree climb
await start('climb');
const bodies = () => __game.versus.players.map(p => [p.body.pos.x, p.body.pos.z]);
d = await moved(['KeyW'], bodies, 20); ok('climb: WASD moves player one only', d[0] > 1 && d[1] < .3, d.map(x => x.toFixed(1)).join(' '));
d = await moved(['ArrowUp'], bodies, 20); ok('climb: arrows move player two only', d[1] > 1 && d[0] < .3, d.map(x => x.toFixed(1)).join(' '));
await ev(() => { const v = __game.versus, p = v.players[0], b = v.h.L().bells[0]; p.body.reset(b.clone().setY(b.y - .65), 0); });
await steps(1);
ok('climb: a bell is collected once, by whoever gets there', await ev(() => { const v = __game.versus, [a, q] = v.players, b = v.h.L().bells[0]; const first = a.bells; q.body.reset(b.clone().setY(b.y - .65), 0); __game.step(.033); return first === 1 && q.bells === 0 && /1 bell/.test(document.querySelector('#vs0 .vs-sub').textContent); }));
await ev(() => { const v = __game.versus, p = v.players[1], L = v.h.L(), s = L.steps.at(-1); p.body.reset(s.enter.clone().setY(s.enter.y + .5), 0); });
await steps(150);
ok('climb: reaching the star wins', await ev(() => __game.versus.result?.i === 1), await ev(() => JSON.stringify(__game.versus.result)));

await start('climb');
const sunk = await ev(() => { const v = __game.versus, L = v.h.L(), bad = [];
  for (const s of L.steps) { if (s.mv || s.bounce || s.wind) continue; v.players.forEach(p => p.body.reset(s.enter.clone().setY(s.enter.y + .6), 0)); for (let i = 0; i < 24; i++) __game.step(.033); if (v.players.some(p => p.body.pos.y < s.enter.y - .8)) bad.push(`${s.i} ${s.name}`); v.result = null; v.over = false; }
  return bad; });
ok('climb: both players can stand on every fixed platform, bottom to top', !sunk.length, sunk.join(', '));

// Snowboarding
await start('board');
const riders = () => __game.versus.players.map(p => [p.rider.pos.x, p.rider.pos.z]);
d = await moved(['KeyW', 'ArrowUp'], riders, 60); ok('board: both ride downhill', d[0] > 8 && d[1] > 8, d.map(x => x.toFixed(1)).join(' '));
await page.keyboard.down('ArrowUp'); await steps(360);
ok('board: the bottom of a run leads straight into the next', await ev(() => { const v = __game.versus, q = v.players[1]; return q.leg >= 1 && !v.result && /Run [2-4]\/4/.test(document.querySelector('#vs1 .vs-sub').textContent); }));
await steps(2000); await page.keyboard.up('ArrowUp');
console.log('board race time', await ev(() => __game.versus.players[1].end.toFixed(1)));
ok('board: first to finish all four runs wins, whatever the trick score', await ev(() => __game.versus.result?.i === 1 && __game.versus.over), await ev(() => document.getElementById('vs-why').textContent));

// Ice fishing: a bot for each, fishing through real key events
await start('fishing');
const fish = await ev(async () => {
  const v = __game.versus, code = ['Space', 'Enter'], down = [false, false]; let n = 0;
  while (!v.over && n++ < 4000) {
    v.players.forEach((p, i) => { const f = p.fish; const want = f.state === 'reel' ? !f.pull && f.tension < .7 : f.state !== 'wait' ? !down[i] : false; if (want !== down[i]) { down[i] = want; dispatchEvent(new KeyboardEvent(want ? 'keydown' : 'keyup', { code: code[i] })); } });
    __game.step(.033);
  }
  return { over: v.over, cm: v.players.map(p => p.cm), n: v.players.map(p => p.n), res: v.result };
});
ok('fishing: both land fish and the match is decided', fish.over && fish.n[0] > 0 && fish.n[1] > 0, JSON.stringify(fish));

// Snowball balance
await start('balance');
ok('balance: a ball each', await ev(() => { const [a, b] = __game.versus.players; return a.ball !== b.ball && a.ball.riding && b.ball.riding && a.ball.pos.distanceTo(b.ball.pos) > 4; }));
await page.keyboard.down('KeyW'); await steps(150); await page.keyboard.up('KeyW');
ok('balance: whoever falls first loses', await ev(() => __game.versus.result?.i === 1), await ev(() => JSON.stringify(__game.versus.result)));

// pause, restart, controllers, quit
await start('climb'); await page.keyboard.press('Escape'); await steps(3);
ok('pause stops the clock', await isOn('vspause') && await ev(() => { const t = __game.versus.t; for (let i = 0; i < 20; i++) __game.step(.033); return __game.versus.t === t; }));
await ev(() => document.getElementById('vs-go').click()); await steps(3); ok('keep playing', !await isOn('vspause'));
await ev(() => { window.pads = [0, 1].map(() => ({ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) })); navigator.getGamepads = () => window.pads; });
await steps(3);
let a = await ev(bodies); await ev(() => window.pads[1].axes[1] = -1); await steps(20); await ev(() => window.pads[1].axes[1] = 0); let b = await ev(bodies);
ok('second controller drives player two', Math.hypot(b[1][0] - a[1][0], b[1][1] - a[1][1]) > 1 && Math.hypot(b[0][0] - a[0][0], b[0][1] - a[0][1]) < .3);
await start('race'); await ev(() => { __game.versus.players.forEach(p => p.r.item = 'star'); }); await steps(3);
const prompts = () => [0, 1].map(i => [document.querySelector(`#vs${i} .vs-item kbd`).textContent, document.querySelector(`#vs${i} .vs-help`).textContent]);
let pr = await ev(prompts); ok('two controllers: both halves name controller buttons', pr.every(x => x[0] === 'Press X' && /RT accelerates/.test(x[1])), pr.map(x => x[0]).join(' / '));
await ev(() => window.pads.shift()); await steps(3); pr = await ev(prompts);
ok('one controller: player two sees its buttons, player one the keys', pr[0][0] === 'Press E' && pr[1][0] === 'Press X', pr.map(x => x[0]).join(' / '));
await ev(() => __game.vsMenu()); await steps(3); ok('one controller: the menu asks for the second', await ev(() => /second controller/.test(document.getElementById('vs-note').textContent)));
await ev(() => { window.pads.push(JSON.parse(JSON.stringify(window.pads[0]))); window.dispatchEvent(new Event('gamepadconnected')); }); await steps(20);
ok('two controllers: the menu says both are ready', await ev(() => /^2 controllers ready/.test(document.getElementById('vs-note').textContent)));
const press = async (pad, b) => { await page.evaluate(([p, b]) => window.pads[p].buttons[b].pressed = true, [pad, b]); await steps(3); await page.evaluate(([p, b]) => window.pads[p].buttons[b].pressed = false, [pad, b]); await steps(3); };
for (const i of [0, 1]) { const was = await names(); await press(i, 5); const now = await names(); ok(`controller ${i + 1} picks player ${i + 1}'s character`, now[i] !== was[i] && now[1 - i] === was[1 - i], now.join(' / ')); }
const focus = () => document.activeElement?.id; const f0 = await ev(focus); await press(1, 13); ok('the second controller moves round the menu', (await ev(focus)) !== f0, `${f0} -> ${await ev(focus)}`);
await ev(() => __game.vsStart('climb')); await steps(110);
await ev(() => navigator.getGamepads = () => []);
await ev(() => __game.render());
await page.setViewportSize({ width: 600, height: 800 }); await steps(3); await ev(() => __game.render());
ok('a tall window stacks the halves', await ev(() => document.getElementById('vs').classList.contains('tall') && __game.versus.players[0].cam.aspect > 1));
await page.setViewportSize({ width: 960, height: 540 });
await ev(() => __game.vsQuit()); await steps(10);
ok('quit returns to the title and tidies up', await ev(() => __game.G.st === 'title' && !__game.versus.game && __game.gp.phase === 'off' && !document.getElementById('vs').classList.contains('on')));
ok('no errors', !errs.length, errs.slice(0, 3).join('\n'));
await browser.close(); process.exit(bad ? 1 : 0);
