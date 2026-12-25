// Every menu and dialog, driven only by a (simulated) game controller, then only by the keyboard.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 960, height: 600 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__pad = { axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) }; navigator.getGamepads = () => [window.__pad]; });
await p.goto('file://' + process.cwd() + '/dist/everpine-playground.html?manual&fixed&q=0'); await p.waitForSelector('body[data-ready]', { timeout: 60000 });
let fails = 0; const ok = (c, m, d = '') => { console.log(c ? 'PASS' : 'FAIL', m, d); if (!c) fails++; };
const S = f => p.evaluate(f), run = (n = 2) => p.evaluate(n => { for (let i = 0; i < n; i++) window.__game.step(.033); }, n), rest = () => p.waitForTimeout(350);
const btn = (i, v) => p.evaluate(([i, v]) => window.__pad.buttons[i].pressed = v, [i, v]);
const press = async i => { await btn(i, true); await run(); await btn(i, false); await run(); await rest(); await run(); }; // the real game steps every frame
const A = 0, B = 1, X = 2, START = 9, RB = 5, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;
const at = () => S(() => { const e = document.activeElement; return e === document.body ? '' : e.id || e.getAttribute('aria-label') || e.dataset.q && 'q' + e.dataset.q || e.textContent.trim(); });
// walk the whole layer with directions only and make sure nothing is out of reach
const reach = async (name, move) => {
  const total = await S(() => { const m = window.__game.menus; return m.items(m.top).length; });
  const seen = await p.evaluate(async move => { const m = window.__game.menus, root = m.top, all = m.items(root), seen = new Set(), queue = [document.activeElement];
    while (queue.length) { const e = queue.shift(); if (seen.has(e) || !all.includes(e)) continue; seen.add(e);
      for (const d of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { if (d[0] && (e.type === 'range' || e.id === 'prev' || e.id === 'next')) continue; e.focus(); m.move(root, d); queue.push(document.activeElement); } }
    queue.length = 0; all[0].focus(); return { n: seen.size, miss: all.filter(e => !seen.has(e)).map(e => e.id || e.textContent) }; });
  ok(seen.n === total, `${name}: all ${total} controls reachable`, seen.miss.join(','));
};
// hunt for a control the way a player would: along each row, then on to the next
const hunt = async (id, go, [up, down, left, right]) => { const is = async () => await at() === id;
  for (const d of [up, down]) for (let row = 0; row < 12; row++) { if (await is()) return true; for (const side of [left, right]) { let prev; for (let i = 0; i < 10 && prev !== await at(); i++) { prev = await at(); if (await is()) return true; if (prev === 'prev' || prev === 'next' || prev.startsWith('r-')) break; await go(side); } } await go(d); }
  return is(); };
const goTo = id => hunt(id, press, [UP, DOWN, LEFT, RIGHT]);
// ---- controller
await press(DOWN); ok(await at() !== '', 'title: a first press puts a highlight on screen', await at());
await reach('title'); ok(await goTo('b-set'), 'title: can move to Settings'); await press(A); ok(await S(() => document.getElementById('settings').classList.contains('on')), 'A opens settings');
await reach('settings'); ok(await goTo('r-music'), 'settings: reach the music slider'); const v0 = await S(() => +document.getElementById('r-music').value); await press(LEFT); ok(await S(() => +document.getElementById('r-music').value) < v0, 'left and right move a slider');
await press(B); ok(!await S(() => document.getElementById('settings').classList.contains('on')), 'B closes settings');
ok(await goTo('b-solo'), 'title: back to Climb solo'); await press(A); ok(await S(() => window.__game.G.st) === 'select', 'A starts character select'); ok(await at() === 'go', 'select: highlight starts on Start climbing', await at());
await reach('select'); const c0 = await S(() => document.getElementById('cname').textContent); await press(RB); ok(await S(() => document.getElementById('cname').textContent) !== c0, 'RB changes character');
ok(await goTo('Outfit colour 3'), 'select: reach an outfit colour'); await press(A); ok(await at() === 'Outfit colour 3', 'choosing a colour keeps the highlight', await at());
ok(await goTo('name'), 'select: reach the name field'); await press(A); ok(await S(() => document.getElementById('osk').classList.contains('on')), 'A opens the on-screen keyboard'); await reach('keyboard');
await S(() => { document.getElementById('name').value = ''; document.getElementById('osk-text').textContent = ''; document.querySelector('#osk-keys button').focus(); });
ok(await goTo('j'), 'keyboard: move to a letter'); await press(A); ok(await goTo('o'), 'move to another'); await press(A); await press(A); await press(X); ok(await S(() => document.getElementById('name').value) === 'Jo', 'typed a name with the pad, X deletes', await S(() => document.getElementById('name').value));
await press(START); ok(!await S(() => document.getElementById('osk').classList.contains('on')) && await at() === 'name', 'Start closes the keyboard');
ok(await goTo('go'), 'select: back to Start climbing'); await btn(A, true); await run(); await rest(); await run(4); ok(await S(() => window.__game.G.st === 'play' && window.__game.me.vel.y <= 0.1), 'A starts the climb without also jumping'); await btn(A, false); await run(20);
await press(A); ok(await S(() => window.__game.me.pos.y - window.__game.L.start.y) > .2, 'A jumps in the game'); await run(40);
await press(START); ok(await S(() => window.__game.G.paused), 'Start pauses'); ok(await at() === 'p-go', 'pause: highlight starts on Keep climbing', await at()); await reach('pause');
ok(await goTo('p-set'), 'pause: reach Settings'); await press(A); await press(B); ok(await S(() => window.__game.G.paused), 'B leaves settings but stays paused'); await press(B); ok(!await S(() => window.__game.G.paused), 'B resumes');
await press(START); await press(START); ok(!await S(() => window.__game.G.paused), 'Start resumes too');
// fishing and flying need A held down
await S(() => { const g = window.__game, h = g.fishing.holes[1]; g.me.reset(h.seat.clone().setY(h.seat.y + .3)); }); await run(25); await press(4); ok(await S(() => !!window.__game.G.act?.fish), 'LB sits down to fish');
await press(A); ok(await S(() => window.__game.fishing.state) === 'wait', 'A casts'); await S(() => { const f = window.__game.fishing; f.set('reel'); f.kind = 1; f.progress = .3; f.tension = 0; f.next = 9; f.pull = 0; }); await btn(A, true); await run(10); ok(await S(() => window.__game.fishing.progress) > .35, 'holding A reels'); await btn(A, false); await run(); await press(B); ok(await S(() => !window.__game.G.act), 'B stops fishing');
await run(10); await S(() => { const g = window.__game, v = g.rides.list.find(v => v.type === 'balloon'); g.me.reset(v.pos.clone().add(new g.me.pos.constructor(2, .2, 0))); }); await run(20); await press(4); ok(await S(() => window.__game.G.ride?.type) === 'balloon', 'LB boards the balloon');
await btn(A, true); await run(90); await btn(A, false); const up = await S(() => window.__game.G.ride.pos.y - window.__game.G.ride.home[1] * 0); ok(await S(() => !window.__game.G.ride.grounded), 'holding A takes off', up.toFixed(1)); await press(X); ok(await S(() => window.__game.presents.drops.length) === 1, 'X drops a present'); await btn(7, true); await run(300); await btn(7, false); ok(await S(() => window.__game.G.ride.grounded), 'RT comes down'); await press(4); ok(await S(() => !window.__game.G.ride), 'LB climbs out');
// avalanche dialog, end screen, leaving
await press(START); await goTo('p-quit'); await press(A); ok(await S(() => window.__game.G.st) === 'title', 'leave the valley from the pause menu');
ok(await goTo('b-ava'), 'title: reach Avalanche run'); await press(A); ok(await S(() => window.__game.G.st) === 'ava', 'A starts the run'); await run(30); await press(START); ok(await at() === 'av-go', 'run: Start pauses', await at()); await reach('run dialog'); await press(B); ok(await S(() => !window.__game.G.paused), 'B carries on'); await press(START); await goTo('av-back'); await press(A); ok(await S(() => window.__game.G.st) === 'title', 'Back leaves the run');
await goTo('b-solo'); await press(A); await press(A); await run(10); await S(() => { document.getElementById('e-next').hidden = false; document.getElementById('end').classList.add('on'); }); await run(); await rest(); await run(); ok(await at() === 'e-next', 'end screen takes the highlight', await S(() => { const m = window.__game.menus; return [m.top?.id, document.activeElement.id, window.__game.G.st, m.mode, m.wantFocus].join(); })); await reach('end screen'); await press(B); ok(!await S(() => document.getElementById('end').classList.contains('on')), 'B closes it');

// big-screen password with the controller
await press(START); await goTo('p-quit'); await press(A); await goTo('b-friends'); await press(A); ok(await S(() => window.__game.G.st) === 'hostin', 'A on Play with friends opens the big screen setup'); await reach('big screen setup'); ok(await goTo('hpw'), 'reach the password box'); await press(A); ok(await S(() => document.getElementById('osk-label').textContent) === 'Shared password', 'on-screen keyboard for the password'); await press(B); await press(B); ok(await S(() => window.__game.G.st) === 'title', 'B goes back to the title');
await goTo('b-solo'); await press(A); await press(A); await run(10); // back into a climb for the keyboard checks

// ---- keyboard only
const key = async c => { await p.keyboard.press(c); await run(); await rest(); await run(); };
await key('Escape'); ok(await S(() => window.__game.G.paused), 'keys: Esc pauses'); await key('ArrowDown'); ok(await at() !== '', 'keys: arrows move the highlight', await at()); ok(await goKey('p-set'), 'keys: reach Settings'); await key('Enter'); ok(await S(() => document.getElementById('settings').classList.contains('on')), 'keys: Enter chooses'); await key('Escape'); ok(await S(() => window.__game.G.paused), 'keys: Esc goes back one step');
ok(await goKey('p-quit'), 'keys: reach Leave'); await key('Space'); ok(await S(() => window.__game.G.st) === 'title', 'keys: Space chooses');
await key('ArrowDown'); ok(await goKey('b-friends'), 'keys: reach Climb with friends'); await key('Enter'); ok(await S(() => window.__game.G.st) === 'hostin', 'keys: into the big-screen password'); await S(() => document.activeElement.blur()); ok(await goKey('h-join'), 'keys: reach Join as a climber'); await key('Enter'); ok(await S(() => window.__game.G.st) === 'select', 'keys: into character select');
await S(() => document.getElementById('pw').focus()); await p.keyboard.type('hot cocoa'); ok(await S(() => document.getElementById('pw').value) === 'hot cocoa', 'keys: typing still works in the password field'); await key('ArrowUp'); ok(await at() === 'name', 'keys: up and down leave a text field', await at());
ok(await goKey('prev'), 'keys: reach the character arrows'); const n0 = await S(() => document.getElementById('cname').textContent); await key('ArrowRight'); ok(await S(() => document.getElementById('cname').textContent) !== n0, 'keys: left and right pick a character'); await key('Escape'); ok(await S(() => window.__game.G.st) === 'title', 'keys: Esc goes back');
function goKey(id) { return hunt(id, key, ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']); }
ok(!errs.length, 'no page errors', errs.join(' | '));
await b.close(); process.exit(fails ? 1 : 0);
