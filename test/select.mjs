// Character selection: on wide screens all eight stay clear of the panel.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let fails = 0; const ok = (c, n, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n, x); if (!c) fails++; };
for (const [w, h] of [[1280, 720], [1024, 768], [844, 390], [1920, 800]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto(new URL('../dist/everpine-playground.html', import.meta.url).href + '?manual&fixed&q=0'); await p.waitForSelector('body[data-ready]', { timeout: 120000 });
  for (const who of [0, 7]) {
    const r = await p.evaluate(async who => { const g = window.__game; g.toSelect(true); for (let i = 0; i < who; i++) document.getElementById('next').click(); for (let i = 0; i < 120; i++) g.step(.05); const xs = g.line.map(c => { const v = c.root.position.clone(); v.y += .7; v.project(g.cam); return (v.x * .5 + .5) * innerWidth; }); return { min: Math.min(...xs), max: Math.max(...xs), panel: document.getElementById('panel').getBoundingClientRect().left }; }, who);
    ok(r.min > 20 && r.max < r.panel - 15, `${w}x${h}, character ${who + 1} chosen: all eight are left of the panel`, `${r.min.toFixed(0)} to ${r.max.toFixed(0)}, panel at ${r.panel.toFixed(0)}`);
  }
  await p.close();
}
await b.close(); process.exit(fails ? 1 : 0);
