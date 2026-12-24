import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
// usage: node shot.mjs out.png WxH "query" "js to run before the shot"
const [, , out, size = '1280x720', q = '', js = ''] = process.argv, [w, h] = size.split('x').map(Number);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: w, height: h } });
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text().slice(0, 700)); }); p.on('pageerror', e => console.log('PAGEERR', e.stack.slice(0, 600)));
const t0 = Date.now(); await p.goto('file://' + process.cwd() + '/dist/everpine-playground.html?manual&fixed' + (q ? '&' + q : '')); await p.waitForSelector('body[data-ready]', { timeout: 60000 }); console.log('ready', Date.now() - t0); await p.waitForTimeout(900);
const r = await p.evaluate(async js => { const g = window.__game; g.run = (n, dt = .033) => { for (let i = 0; i < n; i++) g.step(dt); }; const v = js ? await (new (Object.getPrototypeOf(async function () { }).constructor)('g', js))(g) : g.run(3); g.renderer.info.reset(); g.render(); return JSON.stringify({ v, tri: g.renderer.info.render.triangles, calls: g.renderer.info.render.calls }); }, js); console.log(r);
await p.addStyleTag({ content: '*{transition:none!important}' }); await p.waitForTimeout(200); await p.screenshot({ path: out, timeout: 120000 }); await b.close();
