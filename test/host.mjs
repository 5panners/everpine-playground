// A big-screen host joins two climbers: it shows them, never takes a climber slot, and the camera orbits.
import { createRequire } from 'module'; import { relay } from './relay.mjs'; const { chromium } = createRequire(import.meta.url)('playwright');
const port = 7788, srv = relay(port); let fails = 0; const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) fails++; };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-features=WebRtcHideLocalIpsWithMdns', '--autoplay-policy=no-user-gesture-required'] });
const url = 'file://' + process.cwd() + `/dist/everpine-playground.html?manual&fixed&q=0&relay=ws://localhost:${port}`, CH = ['pip', 'juni'];
const open = async (w, h) => { const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => { console.log('PAGEERR', e.message); fails++; }); await p.goto(url); await p.waitForSelector('body[data-ready]', { timeout: 90000 }); return p; };
const until = async (f, ms = 25000) => { const e = Date.now() + ms; while (Date.now() < e) { if (await f()) return true; await new Promise(r => setTimeout(r, 300)); } return false; };
const cl = []; for (let i = 0; i < 2; i++) { const p = await open(320, 180); await p.evaluate(async ([i, ch]) => { const g = window.__game; g.toSelect(true); g.cfg.char = ch; document.getElementById('name').value = 'P' + i; document.getElementById('pw').value = 'hot cocoa'; await g.start(); setInterval(() => g.step(.033), 33); }, [i, CH[i]]); cl.push(p); }
const h = await open(1280, 720);
await h.evaluate(() => { document.getElementById('b-friends').click(); document.getElementById('hpw').value = 'Hot  Cocoa'; document.getElementById('hostform').requestSubmit(); setInterval(() => window.__game.step(.033), 33); });
ok(await until(() => h.evaluate(() => window.__game.remotes.size === 2)), 'host sees both climbers');
ok(await until(async () => (await Promise.all(cl.map(p => p.evaluate(() => window.__game.remotes.size)))).every(n => n === 1)), 'climbers see each other only, not the host');
await cl[0].evaluate(() => { const g = window.__game, s = g.L.steps[20]; g.me.reset(s.exit.clone().setY(s.exit.y + .1)); }); await new Promise(r => setTimeout(r, 3000));
ok(await h.evaluate(() => document.getElementById('hl').children.length === 2 && !document.getElementById('hw').offsetParent), 'leaderboard lists 2 climbers: ' + await h.evaluate(() => document.getElementById('hl').innerText.replace(/\n/g, ' | ')));
const tags = p => p.evaluate(() => [...document.querySelectorAll('.tag')].filter(t => t.offsetParent !== null || getComputedStyle(t).display !== 'none').map(t => t.textContent).sort());
ok(await until(async () => String(await tags(h)) === 'P0,P1', 8000), 'the big screen names every climber: ' + await tags(h));
await h.evaluate(() => { window.__game.step(.033); window.__game.render(); }); await h.screenshot({ path: process.argv[2] || '/tmp/host.png', timeout: 90000 });
await cl[1].evaluate(() => { const g = window.__game, q = g.me.pos.clone(); q.x += 2; g.me.reset(q); }); await new Promise(r => setTimeout(r, 1500));
ok((await Promise.all(cl.map(tags))).every(t => !t.length), 'climbers see no name tags: ' + JSON.stringify(await Promise.all(cl.map(tags))));
await cl[1].evaluate(() => { const g = window.__game; g.setLevel(2); g.reset(); const s = g.L.steps[9]; g.me.reset(s.exit.clone().setY(s.exit.y + .1)); });
ok(await until(async () => (await tags(h)).includes('P1 · level 2'), 12000), 'a climber on another level is still named: ' + await tags(h));
await h.evaluate(() => { const a = window.__game.audio, play = a.play.bind(a); window.__heard = []; a.play = (n, v) => { window.__heard.push(n); play(n, v); }; });
await cl[0].evaluate(() => { const g = window.__game; g.me.reset(g.L.start.clone().setY(g.L.start.y + 32)); });
const banner = () => h.evaluate(() => document.getElementById('hfall').hidden ? '' : document.getElementById('hfall').innerText.replace(/\n+/g, ' | '));
ok(await until(async () => /P0/.test(await banner()), 15000), 'the big screen announces a fall and how far: ' + await banner());
ok(/▼ (2|3)\d m/.test(await banner()) && await h.evaluate(() => window.__heard.includes('fall')), 'with a falling noise');
await h.evaluate(() => { window.__game.step(.033); window.__game.render(); }); await h.screenshot({ path: process.argv[3] || '/tmp/fall.png', timeout: 90000 });
// a climber goes snowboarding: the big screen shows them on a board, and it doesn't count as climbing
const before = await h.evaluate(() => [...window.__game.remotes.values()].map(r => r.o.best));
await cl[0].evaluate(() => { const g = window.__game; g.startBoard(); window.__ride = setInterval(() => g.step(.05), 50); });
ok(await until(() => h.evaluate(() => { window.__game.step(.05); return [...window.__game.remotes.values()].some(r => r.deck?.parent) && [...document.querySelectorAll('.tag')].some(t => /snowboarding/.test(t.textContent)); }), 20000), 'the big screen shows a snowboarder on their board');
ok(JSON.stringify(await h.evaluate(() => [...window.__game.remotes.values()].map(r => r.o.best))) === JSON.stringify(before), 'riding up the mountain does not count as height climbed');
await cl[0].evaluate(() => { clearInterval(window.__ride); window.__game.endAct(); window.__game.step(.1); });
ok(await until(() => h.evaluate(() => { window.__game.step(.05); return ![...window.__game.remotes.values()].some(r => r.deck?.parent); }), 20000), 'and the board goes when they take it off');
const p1 = await h.evaluate(() => window.__game.cam.position.toArray()); await new Promise(r => setTimeout(r, 4000)); const p2 = await h.evaluate(() => window.__game.cam.position.toArray());
ok(Math.hypot(p1[0] - p2[0], p1[2] - p2[2]) > .5, 'camera orbits ' + p1.map(Math.round) + ' -> ' + p2.map(Math.round));
const music = p => p.evaluate(() => { const a = window.__game.audio; return +a.m.gain.value.toFixed(3); });
ok(await until(async () => (await Promise.all(cl.map(music))).every(v => v < .01) && await music(h) > .1, 8000), 'music plays on the big screen only: climbers ' + await Promise.all(cl.map(music)) + ', screen ' + await music(h));
await cl[1].evaluate(() => { document.getElementById('p-quit').click(); });
ok(await until(async () => await music(cl[1]) > .1, 8000), 'and comes back on leaving the friends game: ' + await music(cl[1]));
// who joins and who watches
const state = p => p.evaluate(() => window.__game.G.st + (window.__game.G.multi ? ' multi' : ''));
const phone = await b.newContext({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true }), m = await phone.newPage(); m.on('pageerror', e => { console.log('PAGEERR', e.message); fails++; });
await m.goto(url); await m.waitForSelector('body[data-ready]', { timeout: 90000 }); await m.tap('#b-friends'); ok(await state(m) === 'select multi', 'on a phone, Play with friends joins as a climber: ' + await state(m));
await m.goto(url + '&join'); await m.waitForSelector('body[data-ready]', { timeout: 90000 }); ok(await state(m) === 'select multi' && await m.isVisible('#pw'), 'the QR link opens straight on the join screen');
const d = await open(1100, 700); await d.click('#b-friends'); await d.waitForSelector('#hpw', { state: 'visible', timeout: 20000 }).catch(() => { }); ok((await state(d)).startsWith('hostin') && await d.isVisible('#hpw'), 'on a big screen it becomes the host: ' + await state(d));
await d.click('#h-join'); ok(await state(d) === 'select multi', 'a computer can still join as a climber');
await b.close(); srv.close(); process.exit(fails ? 1 : 0);
