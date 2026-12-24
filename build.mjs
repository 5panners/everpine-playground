// Bundles src/ into one self-contained file: dist/everpine-playground.html
import { createHash } from 'crypto'; import { build } from 'esbuild'; import { readFileSync as rd, writeFileSync, mkdirSync, readdirSync } from 'fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, legalComments: 'none' });
// The build number goes up by one whenever the source or its packages have changed since the last build.
const source = createHash('sha256'); for (const f of [...readdirSync('src').sort().map(f => 'src/' + f), 'package-lock.json']) source.update(f).update(rd(f));
const hash = source.digest('hex').slice(0, 16); let stamp = { build: 0 }; try { stamp = JSON.parse(rd('build.json')); } catch { /* first build */ }
if (stamp.source !== hash) writeFileSync('build.json', JSON.stringify(stamp = { build: stamp.build + 1, source: hash }) + '\n');
const b64 = p => rd('node_modules/' + p).toString('base64');
const fonts = `@font-face{font-family:"Lilita One";src:url(data:font/woff2;base64,${b64('@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2')}) format("woff2")}@font-face{font-family:"Fredoka Variable";font-weight:300 700;src:url(data:font/woff2;base64,${b64('@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2')}) format("woff2")}`;
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
mkdirSync('dist', { recursive: true }); const out = rd('src/index.html', 'utf8').replace('/*FONTS*/', () => fonts).replace('/*GAME*/', () => js).replaceAll('__BUILD__', stamp.build); writeFileSync('dist/everpine-playground.html', out); writeFileSync('index.html', out); // index.html is what GitHub Pages serves
console.log('dist/everpine-playground.html', (out.length / 1024).toFixed(0) + ' KB, build ' + stamp.build);
