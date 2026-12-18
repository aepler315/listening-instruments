// Development server for Listening Instruments. Never deployed (see .github/workflows/pages.yml).
//   node dev/devserver.mjs            -> http://localhost:5173/
// Serves the project, injects the in-game developer chat (dev/devchat.js) into every HTML
// page it serves, and stores notes sent from the chat in .devnotes/ (PNG + JSON, same name).
// The game files themselves contain no dev code. Opened from GitHub Pages or file://, there is no chat.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NOTES = path.join(ROOT, '.devnotes');
const CHAT = path.join(ROOT, 'dev', 'devchat.js');
const PORT = Number(process.env.PORT) || 5173;
const MAX_BODY = 40 * 1024 * 1024;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.flac': 'audio/flac', '.ogg': 'audio/ogg', '.md': 'text/plain; charset=utf-8' };
const INJECT = '<script src="/__dev/devchat.js"></script>';

const send = (res, code, body, type = 'text/plain; charset=utf-8') => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(body); };
const stamp = () => { const d = new Date(), p = (n, w = 2) => String(n).padStart(w, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}-${p(d.getMilliseconds(), 3)}`; };
const slug = s => String(s || 'unknown').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'unknown';

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > MAX_BODY) { reject(new Error('body too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function saveNote(req, res) {
  let data;
  try { data = JSON.parse(await readBody(req)); } catch (e) { return send(res, 400, 'bad JSON: ' + e.message); }
  const note = String(data.note || '').trim();
  if (!note) return send(res, 400, 'empty note');
  const m = /^data:image\/png;base64,(.+)$/.exec(data.png || '');
  if (!m) return send(res, 400, 'missing PNG screenshot');
  await fs.mkdir(NOTES, { recursive: true });
  const id = `${stamp()}_${slug(data.meta?.scene)}`;
  const json = {
    id, status: 'new', created: new Date().toISOString(),
    note,
    scene: data.meta?.scene ?? null,          // instrument folder = level
    title: data.meta?.title ?? null,
    url: data.meta?.url ?? null,
    screenshot: `${id}.png`,
    state: data.meta?.state ?? {},            // song, playback time, character positions...
    errors: data.meta?.errors ?? [],          // recent window errors / rejections / console.error
    dom_text: data.meta?.dom_text ?? '',      // visible HUD text (canvas screenshot does not include DOM panels)
    viewport: data.meta?.viewport ?? null,
    user_agent: data.meta?.userAgent ?? null,
    fix_summary: null, files_changed: [], commit: null, processed_at: null,
  };
  await fs.writeFile(path.join(NOTES, `${id}.png`), Buffer.from(m[1], 'base64'));
  await fs.writeFile(path.join(NOTES, `${id}.json`), JSON.stringify(json, null, 2) + '\n');
  console.log(`[devnotes] ${id}: ${note.slice(0, 80)}`);
  send(res, 200, JSON.stringify({ id }), 'application/json');
}

async function serveStatic(req, res, urlPath) {
  let rel;
  try { rel = decodeURIComponent(urlPath); } catch { return send(res, 400, 'bad path'); }
  const file = path.resolve(ROOT, '.' + rel);
  if (!file.startsWith(ROOT + path.sep) && file !== ROOT) return send(res, 403, 'forbidden');
  if (path.relative(ROOT, file).split(path.sep).some(p => p.startsWith('.'))) return send(res, 403, 'forbidden'); // .git, .devnotes, ...
  let target = file, st;
  try { st = await fs.stat(target); } catch { return send(res, 404, 'not found: ' + rel); }
  if (st.isDirectory()) {
    if (!urlPath.endsWith('/')) { res.writeHead(301, { Location: urlPath + '/' }); return res.end(); } // keep relative links working
    target = path.join(target, 'index.html');
    try { await fs.stat(target); } catch { return send(res, 404, 'no index.html in ' + rel); }
  }
  const ext = path.extname(target).toLowerCase();
  let body = await fs.readFile(target);
  if (ext === '.html') {
    let html = body.toString('utf8');
    // first thing in <head>, so the chat's error hooks, input guard and pause hooks exist before the game script runs
    html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, m => m + INJECT) : INJECT + html;
    body = Buffer.from(html, 'utf8');
  }
  send(res, 200, body, TYPES[ext] || 'application/octet-stream');
}

http.createServer(async (req, res) => {
  try {
    const urlPath = new URL(req.url, 'http://x').pathname;
    if (req.method === 'POST' && urlPath === '/__dev/note') return await saveNote(req, res);
    if (req.method === 'GET' && urlPath === '/__dev/devchat.js') return send(res, 200, await fs.readFile(CHAT), TYPES['.js']);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'method not allowed');
    await serveStatic(req, res, urlPath);
  } catch (e) { console.error(e); send(res, 500, String(e)); }
}).listen(PORT, '127.0.0.1', () => console.log(`Listening Instruments dev server: http://localhost:${PORT}/  (F1 in-game = developer note -> .devnotes/)`));
