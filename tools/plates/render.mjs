// node render.mjs <outDir> <size> <spp> [scene...]   Renders the project art plates to PNG.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn } from 'node:child_process';
const [out, size = '480', spp = '48', ...only] = process.argv.slice(2);
const all = ['voice', 'bookmarks', 'finance', 'devpulse', 'cinebook', 'upscaler', 'tasks', 'singularity'];
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const html = fs.readFileSync(new URL('./plates.html', import.meta.url)); fs.mkdirSync(out, { recursive: true });
let finish;
const srv = http.createServer((q, r) => { if (q.method !== 'POST') return r.end(html); const b = []; q.on('data', (d) => b.push(d)); q.on('end', () => { r.end(); const d = Buffer.concat(b); if (q.url === '/log') console.log(String(d)); else finish(q.url, d); }); }).listen(0, '127.0.0.1');
await new Promise((r) => srv.once('listening', r));
for (const s of only.length ? only : all) {
  const t = Date.now(), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'plates-'));
  const child = spawn(chrome, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', `--user-data-dir=${prof}`, `http://127.0.0.1:${srv.address().port}/?scene=${s}&size=${size}&spp=${spp}`], { stdio: 'ignore' });
  const [kind, data] = await new Promise((r) => { finish = (k, d) => r([k, d]); setTimeout(() => r(['/fail', 'timeout']), 25 * 60e3).unref(); });
  if (kind === '/done') { fs.writeFileSync(path.join(out, s + '.png'), data); console.log(s, 'ok', ((Date.now() - t) / 1000).toFixed(0) + 's'); } else console.log(s, 'FAILED', String(data).slice(0, 900));
  const gone = new Promise((r) => child.once('exit', r)); child.kill(); await Promise.race([gone, new Promise((r) => setTimeout(r, 3000))]);
  try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {}
}
srv.close(); process.exit();
