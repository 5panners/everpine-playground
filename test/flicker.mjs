// The game changes resolution to hold its frame rate. No frame may reach the screen blank when it does.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 480, height: 300 } });
await p.addInitScript(() => {
  let blank = false; window.__n = { frames: 0, resizes: 0, blank: 0 };
  // setting a canvas size wipes it; drawing to the screen fills it again
  for (const k of ['width', 'height']) { const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, k); Object.defineProperty(HTMLCanvasElement.prototype, k, { ...d, set(v) { d.set.call(this, v); if (this.isConnected && this.id !== 'logo') { blank = true; window.__n.resizes++; } } }); }
  const G = WebGL2RenderingContext.prototype;
  for (const k of ['drawArrays', 'drawElements']) { const f = G[k]; G[k] = function (...a) { if (!this.getParameter(this.FRAMEBUFFER_BINDING)) blank = false; return f.apply(this, a); }; }
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = f => raf(t => { f(t); window.__n.frames++; if (blank) window.__n.blank++; });
});
await p.goto('file://' + process.cwd() + '/dist/everpine-playground.html?q=0'); await p.waitForSelector('body[data-ready]', { timeout: 90000 });
await p.evaluate(() => Object.assign(window.__n, { frames: 0, resizes: 0, blank: 0 }));
await p.waitForFunction(() => window.__n.frames >= 130, null, { timeout: 500000, polling: 1000 });
const n = await p.evaluate(() => window.__n); console.log(n.resizes && !n.blank ? 'PASS' : 'FAIL', 'resolution changes without a blank frame', JSON.stringify(n));
await b.close(); process.exit(n.resizes && !n.blank ? 0 : 1);
