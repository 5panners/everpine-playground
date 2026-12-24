// Phone emulation: the checkpoint button returns the climber in Cozy and is hidden in Classic.
import { createRequire } from 'module'; const { chromium, devices } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ ...devices['iPhone 13 landscape'], defaultBrowserType: undefined })).newPage(); let f = 0; const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) f++; };
p.on('pageerror', e => { console.log('PAGEERR', e.message); f++; });
await p.goto('file://' + process.cwd() + '/dist/everpine-playground.html?q=0'); await p.waitForSelector('body[data-ready]'); await p.waitForTimeout(1200); const S = e => p.evaluate(e);
const play = async mode => { await p.tap('#b-solo'); await p.waitForTimeout(700); await p.tap('#m-' + mode); await p.tap('#go'); await p.waitForTimeout(1000); };
await play('cozy'); ok(await p.isVisible('#t-check') && await p.locator('#t-throw').count() === 0, 'checkpoint button replaces throw');
await S('(()=>{const g=__game,s=g.L.steps.find(s=>s.rest);g.me.reset(s.enter.clone().setY(s.enter.y+.1))})()'); await p.waitForTimeout(1500);
await S('__game.me.reset(__game.L.start.clone())'); await p.waitForTimeout(900); await p.tap('#t-check'); await p.waitForTimeout(800); ok(await S('__game.me.pos.y') > 15, 'tap returns to the lantern');
await p.screenshot({ path: process.argv[2] });
await S('(()=>{const g=__game,v=g.rides.list[0];g.me.reset(v.pos.clone().add(new v.pos.constructor(1.2,.1,0)))})()'); await p.waitForTimeout(1500); ok(await p.isVisible('#act'), 'ride button shows by a snowmobile'); await p.tap('#act'); await p.waitForTimeout(900); ok(await S('!!__game.G.ride'), 'tap mounts');
await p.screenshot({ path: process.argv[2].replace('.png', '_ride.png') }); await p.tap('#act'); await p.waitForTimeout(900); ok(await S('!__game.G.ride'), 'tap hops off');
await S('(()=>{const g=__game,v=g.rides.list.find(v=>v.type==="plane");g.me.reset(v.pos.clone().add(new v.pos.constructor(2,.2,0)))})()'); await p.waitForTimeout(1500); await p.tap('#act'); await p.waitForTimeout(500); await p.locator('#t-jump').dispatchEvent('pointerdown'); await p.waitForTimeout(3500); ok(await p.isVisible('#t-drop') && await p.isVisible('#t-boost') && !await S('__game.G.ride.grounded'), 'phone: Up takes off and shows Down and drop buttons'); await p.screenshot({ path: process.argv[2].replace('.png', '_fly.png') }); await p.locator('#t-jump').dispatchEvent('pointerup'); await p.tap('#t-drop'); await p.waitForTimeout(400); ok(await S('__game.presents.drops.length') === 1, 'phone: drop button drops a present');
await S('__game.startAva()'); await p.waitForTimeout(5000); ok(await p.isVisible('#t-boost') && !await p.isVisible('#t-drop') && await p.isVisible('#avhud'), 'phone: run shows its own controls'); await p.screenshot({ path: process.argv[2].replace('.png', '_ava.png') });
await p.tap('#t-pause'); await p.waitForTimeout(500); await p.tap('#av-back'); await p.waitForTimeout(700); ok(await S('__game.G.st') === 'play', 'phone: back from the run');
await p.tap('#t-pause'); await p.waitForTimeout(400); await p.tap('#p-quit'); await p.waitForTimeout(700); await play('classic'); ok(!await p.isVisible('#t-check'), 'hidden in Classic');
await b.close(); process.exit(f ? 1 : 0);
