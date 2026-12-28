// node draw.mjs <list.json: [[code, slug, name], ...]> <out folder>: one 1200 x 630 picture for each. Beside this folder: enciende/ (the site, with night-plan.js) and pueblos/ (pack/)
import { chromium } from 'playwright'; import { createServer } from 'http'; import { readFile, mkdir, writeFile } from 'fs/promises'; import { dirname, join } from 'path'; import { fileURLToPath } from 'url'; import { readFileSync } from 'fs';
const here = dirname(fileURLToPath(import.meta.url)), up = join(here, '..'), [list, out] = process.argv.slice(2), L = JSON.parse(readFileSync(list, 'utf8')), type = { html: 'text/html', js: 'text/javascript', woff2: 'font/woff2' };
const s = createServer(async (q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); try { const b = await readFile(u === '/draw.html' ? join(here, 'draw.html') : join(up, u)); r.writeHead(200, { 'Content-Type': type[u.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } }).listen(8123);
await mkdir(out, { recursive: true }); const b = await chromium.launch(), bad = []; let p = null, k = 0, kB = 0, most = 0;
for (const [id, slug, name] of L) {
  if (k % 150 === 0) { if (p) { await p.close(); } p = await b.newPage(); await p.goto('http://localhost:8123/draw.html'); }   // a new page now and then: the memory of the canvases
  k++; try { const o = await Promise.race([new Promise((_, no) => setTimeout(() => no(new Error('over 40 s')), 40000)), p.evaluate(([i, n]) => make(i, n), [id, name])]), f = Buffer.from(o.jpg, 'base64'); if (f.length < 8000) { throw new Error('too small ' + f.length); } if (o.house < 0) { console.log('no house to light:', id, slug, o.n); } if (o.near) { console.log('nearer:', slug, o.near); } kB += f.length / 1024; most = Math.max(most, f.length); await writeFile(join(out, slug + '.jpg'), f); }
  catch (e) { bad.push(slug); console.log('FAIL', id, slug, e.message.split('\n')[0]); }
}
console.log(`${k - bad.length} of ${k} pictures, ${(kB / Math.max(1, k - bad.length)).toFixed(0)} kB each, the heaviest ${(most / 1024).toFixed(0)} kB`); await b.close(); s.close(); process.exit(bad.length ? 1 : 0);
