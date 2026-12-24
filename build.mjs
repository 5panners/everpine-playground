// Bundles src/ into one self-contained file: dist/everpine-playground.html
import { build } from 'esbuild'; import { readFileSync as rd, writeFileSync, mkdirSync } from 'fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, legalComments: 'none' });
const b64 = p => rd('node_modules/' + p).toString('base64');
const fonts = `@font-face{font-family:"Lilita One";src:url(data:font/woff2;base64,${b64('@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2')}) format("woff2")}@font-face{font-family:"Fredoka Variable";font-weight:300 700;src:url(data:font/woff2;base64,${b64('@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2')}) format("woff2")}`;
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
mkdirSync('dist', { recursive: true }); const out = rd('src/index.html', 'utf8').replace('/*FONTS*/', () => fonts).replace('/*GAME*/', () => js); writeFileSync('dist/everpine-playground.html', out); writeFileSync('index.html', out); // index.html is what GitHub Pages serves console.log('dist/everpine-playground.html', (out.length / 1024).toFixed(0) + ' KB');
