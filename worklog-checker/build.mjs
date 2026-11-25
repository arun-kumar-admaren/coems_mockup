// Bundles the app into ONE html file you can open by double-click: dist/Worklog-Checker.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const worker = readFileSync('node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs', 'utf8');
const js = await build({
  entryPoints: ['src/app.js'],
  bundle: true, minify: true, write: false, format: 'esm', platform: 'browser', target: 'es2022', legalComments: 'none',
  define: { __PDF_WORKER_SRC__: JSON.stringify(worker) },
  logLevel: 'warning',
});
const css = readFileSync('src/style.css', 'utf8');
const safe = (s) => s.replace(/<\/(script|style)/gi, '<\\/$1'); // nothing inside may close the tag early
const icon = `data:image/png;base64,${readFileSync('assets/icon.png').toString('base64')}`; // the tab icon, inside the file
const html = readFileSync('src/index.template.html', 'utf8')
  .replace('/*__ICON__*/', () => icon)
  .replace('/*__CSS__*/', () => safe(css))
  .replace('/*__JS__*/', () => safe(js.outputFiles[0].text));
mkdirSync('dist', { recursive: true });
writeFileSync('dist/Worklog-Checker.html', html);
console.log(`dist/Worklog-Checker.html  ${(html.length / 1048576).toFixed(2)} MB`);
