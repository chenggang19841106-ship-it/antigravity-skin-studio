#!/usr/bin/env node
'use strict';

/**
 * Antigravity Skin Studio — Standalone Zero-Dependency Injector & Local Asset Host
 * 100% original code (MIT). Connects to Antigravity via local CDP port and serves
 * wallpapers + persisted UI config over an authenticated loopback HTTP bridge.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const args = process.argv.slice(2);
function getArg(flag, fallback) {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
}

const CDP_PORT = Number(getArg('--port', '58321'));
const POLL_MS = Number(getArg('--poll', '3000'));
const PKG_ROOT = path.resolve(__dirname, '..');
const BUILTIN_WP_DIR = path.join(PKG_ROOT, 'assets', 'wallpapers');
const SCRIPT_PATH = path.join(PKG_ROOT, 'src', 'skin-studio.js');
const STATE_DIR = path.join(os.homedir(), '.antigravity-skin-studio');
const USER_WP_DIR = path.join(STATE_DIR, 'wallpapers');
const CONFIG_PATH = path.join(STATE_DIR, 'config.json');

fs.mkdirSync(path.join(USER_WP_DIR, 'thumbs'), { recursive: true });

const API_TOKEN = crypto.randomBytes(24).toString('hex');
let bridgePort = 0;

function safeId(raw) {
  return String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '');
}

function readWallpaperFile(id, isThumb = false) {
  const dirs = [
    isThumb ? path.join(USER_WP_DIR, 'thumbs') : USER_WP_DIR,
    isThumb ? path.join(BUILTIN_WP_DIR, 'thumbs') : BUILTIN_WP_DIR
  ];
  for (const dir of dirs) {
    for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
      const p = path.join(dir, `${id}.${ext}`);
      if (fs.existsSync(p)) {
        const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
        return `data:${mime};base64,${fs.readFileSync(p).toString('base64')}`;
      }
    }
  }
  return null;
}

function listAvailableWallpapers() {
  const available = new Set();
  const thumbs = {};
  for (const dir of [BUILTIN_WP_DIR, USER_WP_DIR]) {
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      if (!/\.(jpg|jpeg|png|webp)$/i.test(f)) continue;
      const id = f.replace(/\.(jpg|jpeg|png|webp)$/i, '');
      available.add(id);
    }
  }
  for (const id of available) {
    const t = readWallpaperFile(id, true) || readWallpaperFile(id, false);
    if (t) thumbs[id] = t;
  }
  return { available: Array.from(available), thumbs };
}

function startBridgeServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const origin = String(req.headers.origin || '');
      const isLoopback = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(origin);
      if (isLoopback) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Private-Network', 'true');
        res.setHeader('Vary', 'Origin');
      }
      if (req.method === 'OPTIONS') {
        res.setHeader('Access-Control-Allow-Methods', 'POST');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type,X-Skin-Studio-Token');
        res.writeHead(204);
        res.end();
        return;
      }
      if (!isLoopback || req.method !== 'POST' || req.headers['x-skin-studio-token'] !== API_TOKEN) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'forbidden' }));
        return;
      }

      const maxBytes = req.url === '/wallpaper-upload' ? 12 * 1024 * 1024 : 512 * 1024;
      let body = '';
      let bytes = 0;
      let over = false;
      req.on('data', (chunk) => {
        bytes += chunk.length;
        if (bytes > maxBytes) {
          over = true;
          res.writeHead(413, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'payload_too_large' }));
          req.destroy();
          return;
        }
        body += chunk;
      });
      req.on('end', () => {
        if (over) return;
        try {
          const payload = JSON.parse(body || '{}');
          res.setHeader('Content-Type', 'application/json');

          if (req.url === '/config-get') {
            const config = fs.existsSync(CONFIG_PATH) ? JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')) : null;
            res.end(JSON.stringify({ ok: true, config }));
            return;
          }
          if (req.url === '/config-save') {
            const tmp = CONFIG_PATH + '.tmp';
            fs.writeFileSync(tmp, JSON.stringify(payload.config || {}, null, 2), 'utf8');
            fs.renameSync(tmp, CONFIG_PATH);
            res.end(JSON.stringify({ ok: true }));
            return;
          }
          if (req.url === '/wallpaper-list') {
            res.end(JSON.stringify({ ok: true, ...listAvailableWallpapers() }));
            return;
          }
          if (req.url === '/wallpaper-get') {
            const id = safeId(payload.id);
            const dataUrl = id ? readWallpaperFile(id, false) : null;
            res.end(JSON.stringify(dataUrl ? { ok: true, id, dataUrl } : { ok: false, error: 'not_found' }));
            return;
          }
          if (req.url === '/wallpaper-upload') {
            const m = String(payload.dataUrl || '').match(/^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/i);
            if (!m) {
              res.end(JSON.stringify({ ok: false, error: 'invalid_image' }));
              return;
            }
            const ext = m[1].toLowerCase() === 'png' ? 'png' : m[1].toLowerCase() === 'webp' ? 'webp' : 'jpg';
            for (const old of ['jpg', 'jpeg', 'png', 'webp']) {
              const f1 = path.join(USER_WP_DIR, `custom.${old}`);
              const f2 = path.join(USER_WP_DIR, 'thumbs', `custom.${old}`);
              if (fs.existsSync(f1)) fs.unlinkSync(f1);
              if (fs.existsSync(f2)) fs.unlinkSync(f2);
            }
            fs.writeFileSync(path.join(USER_WP_DIR, `custom.${ext}`), Buffer.from(m[2], 'base64'));
            const tm = String(payload.thumbDataUrl || '').match(/^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/i);
            if (tm) {
              fs.writeFileSync(path.join(USER_WP_DIR, 'thumbs', 'custom.jpg'), Buffer.from(tm[2], 'base64'));
            }
            res.end(JSON.stringify({ ok: true, id: 'custom' }));
            return;
          }
          res.writeHead(404);
          res.end(JSON.stringify({ ok: false, error: 'not_found' }));
        } catch (err) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: err?.message || 'internal_error' }));
        }
      });
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      bridgePort = server.address().port;
      resolve(server);
    });
  });
}

async function injectIntoTarget(target) {
  const scriptSrc = fs.readFileSync(SCRIPT_PATH, 'utf8');
  const bootstrap = `window.__AG_SKIN_STUDIO_BRIDGE__ = ${JSON.stringify({
    url: `http://127.0.0.1:${bridgePort}`,
    token: API_TOKEN
  })};\n${scriptSrc}`;

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let seq = 0;
  const send = (method, params = {}) => new Promise((res, rej) => {
    const id = ++seq;
    const onMsg = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id === id) {
        ws.removeEventListener('message', onMsg);
        msg.error ? rej(msg.error) : res(msg.result);
      }
    };
    ws.addEventListener('message', onMsg);
    ws.send(JSON.stringify({ id, method, params }));
  });

  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });

  try {
    const already = await send('Runtime.evaluate', {
      expression: 'Boolean(window.__AG_SKIN_STUDIO_MOUNTED__)',
      returnByValue: true
    });
    if (!already?.result?.value) {
      await send('Runtime.evaluate', { expression: bootstrap });
      console.log(`[antigravity-skin-studio] Injected into ${target.title || target.url}`);
    }
  } finally {
    ws.close();
  }
}

async function pollLoop() {
  try {
    const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json`);
    if (res.ok) {
      const targets = await res.json();
      for (const t of targets) {
        if (t.type === 'page' && t.webSocketDebuggerUrl && /^https?:\/\/(127\.0\.0\.1|localhost)/i.test(t.url || '')) {
          await injectIntoTarget(t).catch(() => {});
        }
      }
    }
  } catch {
    // Antigravity not running on CDP_PORT yet; retry on next poll
  }
}

(async () => {
  await startBridgeServer();
  console.log(`[antigravity-skin-studio] Bridge listening on http://127.0.0.1:${bridgePort}`);
  console.log(`[antigravity-skin-studio] Watching Antigravity CDP on port ${CDP_PORT} (state: ${STATE_DIR})`);
  await pollLoop();
  setInterval(pollLoop, POLL_MS);
})();
