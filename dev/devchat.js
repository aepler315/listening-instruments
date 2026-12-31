// In-game developer chat. DEV ONLY: injected by dev/devserver.mjs, never referenced by game files
// and excluded from the Pages deploy. Loaded first in <head>, before any game script.
//   F1    capture the game frame, pause the game, open the note window
//   Enter send (Shift+Enter = newline)    Esc close and resume
(() => {
  'use strict';
  if (window.__devchat) return;
  window.__devchat = true;

  // ---------------------------------------------------------------- recent errors
  const errors = [];
  const safe = x => { if (x && x.stack) return x.stack; if (typeof x === 'object') { try { return JSON.stringify(x); } catch { return String(x); } } return String(x); };
  const pushErr = (kind, msg) => { errors.push({ t: new Date().toISOString(), kind, msg: String(msg).slice(0, 2000) }); if (errors.length > 30) errors.shift(); };
  addEventListener('error', e => {
    if (e.target && e.target !== window && (e.target.src || e.target.href)) pushErr('resource', `failed to load ${e.target.src || e.target.href}`);
    else pushErr('error', (e.error && e.error.stack) || `${e.message} @ ${e.filename}:${e.lineno}:${e.colno}`);
  }, true);
  addEventListener('unhandledrejection', e => pushErr('unhandledrejection', safe(e.reason)));
  const origError = console.error;
  console.error = function (...a) { pushErr('console.error', a.map(safe).join(' ')); return origError.apply(this, a); };

  // ---------------------------------------------------------------- pause hooks (frames + audio)
  let open = false, busy = false;
  const held = [];
  const rawRAF = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => { if (open) { held.push(cb); return 0; } return rawRAF(cb); };
  const audioCtxs = new Set();
  for (const k of ['AudioContext', 'webkitAudioContext']) {
    const C = window[k]; if (!C || C.__devWrapped) continue;
    const Wrapped = class extends C { constructor(...a) { super(...a); audioCtxs.add(this); } };
    Wrapped.__devWrapped = true; window[k] = Wrapped;
  }
  let suspended = [];
  function pauseGame() { suspended = [...audioCtxs].filter(c => c.state === 'running'); suspended.forEach(c => c.suspend()); }
  function resumeGame() {
    suspended.forEach(c => c.resume()); suspended = [];
    const cbs = held.splice(0); cbs.forEach(cb => rawRAF(cb));
  }

  // ---------------------------------------------------------------- screenshot (canvas layers only, chat not yet in the DOM)
  function captureFrame() {
    const dpr = Math.min(2, devicePixelRatio || 1), Wd = innerWidth, Hd = innerHeight;
    const s = Math.min(dpr, 1920 / Wd);
    const out = document.createElement('canvas'); out.width = Math.round(Wd * s); out.height = Math.round(Hd * s);
    const x = out.getContext('2d');
    x.fillStyle = getComputedStyle(document.body || document.documentElement).backgroundColor || '#000';
    if (x.fillStyle === 'rgba(0, 0, 0, 0)') x.fillStyle = '#000';
    x.fillRect(0, 0, out.width, out.height);
    let layers = 0;
    for (const c of document.querySelectorAll('canvas')) {
      const r = c.getBoundingClientRect(), cs = getComputedStyle(c);
      if (r.width < 2 || r.height < 2 || cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
      let hidden = false; for (let p = c.parentElement; p; p = p.parentElement) { const ps = getComputedStyle(p); if (ps.display === 'none' || ps.visibility === 'hidden') { hidden = true; break; } }
      if (hidden) continue;
      try { x.globalAlpha = +cs.opacity || 1; x.drawImage(c, r.left * s, r.top * s, r.width * s, r.height * s); layers++; } catch (e) { pushErr('devchat', 'could not capture a canvas: ' + e.message); }
    }
    x.globalAlpha = 1;
    return { png: out.toDataURL('image/png'), layers };
  }

  // ---------------------------------------------------------------- game state probes (lexical globals via indirect eval)
  const probe = expr => { try { const v = (0, eval)(expr); return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); } catch { return undefined; } };
  const r1 = n => Math.round(n * 10) / 10;
  function gameState() {
    const st = {
      track: probe('typeof trackName!=="undefined"?trackName:undefined'),
      playing: probe('typeof playing!=="undefined"?playing:undefined'),
      time_s: probe('typeof now==="function"?Math.round(now()*100)/100:typeof curTime==="function"?Math.round(curTime()*100)/100:undefined'),
      duration_s: probe('typeof buffer!=="undefined"&&buffer?Math.round(buffer.duration*100)/100:undefined'),
      time_display: document.getElementById('time')?.textContent?.trim(),
    };
    // fault-landscape: the closest thing to "player position" is where the two characters stand
    const rigs = probe('typeof rigs!=="undefined"?rigs.map(r=>({name:r.name,root_x:Math.round(r.R),ground_y:Math.round(groundY(r.R)),head:{x:Math.round(r.p.head.x),y:Math.round(r.p.head.y)},points:r.voices().map(v=>VOICES[v].name+"="+r.jointOf(v)),six_point:r.six}))' + ':undefined');
    if (rigs) st.characters = rigs;
    const extra = probe('typeof CAP_MODES!=="undefined"?{exposure:CAP_MODES[capMode].label,captures:captures.length,labels:showLabels}:undefined');
    if (extra) st.fault_landscape = extra;
    for (const k of Object.keys(st)) if (st[k] === undefined) delete st[k];
    return st;
  }
  function domText() {
    const parts = [];
    for (const el of document.body ? document.body.children : []) {
      if (el === host || el.tagName === 'SCRIPT' || el.tagName === 'CANVAS' || el.tagName === 'STYLE') continue;
      const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) continue;
      const t = (el.innerText || '').trim(); if (t) parts.push(`[#${el.id || el.tagName.toLowerCase()}] ${t.replace(/\s+\n/g, '\n')}`);
    }
    return parts.join('\n').slice(0, 4000);
  }
  const sceneName = () => location.pathname.split('/').filter(Boolean)[0] || 'hub';

  // ---------------------------------------------------------------- UI (shadow DOM, isolated from game CSS)
  let host, root, ui = {}, shot = null, toastTimer = 0;
  function buildUI() {
    host = document.createElement('div'); host.id = '__devchat';
    host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:none';
    root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>
      :host{all:initial}
      .back{position:fixed;inset:0;background:rgba(0,0,0,.35)}
      .win{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,92vw);background:#12141c;color:#e6e2d6;border:1px solid #3a3f52;border-radius:8px;box-shadow:0 12px 40px rgba(0,0,0,.6);font:13px system-ui,sans-serif;padding:12px}
      .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;opacity:.7}
      .msg{display:flex;gap:10px;align-items:flex-start}
      img{width:128px;border:1px solid #3a3f52;border-radius:4px;flex:none;background:#000}
      textarea{flex:1;min-height:84px;resize:vertical;background:#0b0c12;color:#eee;border:1px solid #3a3f52;border-radius:4px;padding:6px;font:13px system-ui,sans-serif}
      textarea:focus{outline:1px solid #7b8bd0}
      .ft{display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:8px}
      .st{font-size:11px;opacity:.65;flex:1}
      .st.err{color:#ff9a8a;opacity:1}
      button{background:#2b3350;color:#fff;border:1px solid #4a5684;border-radius:4px;padding:5px 14px;font:inherit;cursor:pointer}
      button:disabled{opacity:.5;cursor:default}
      .toast{position:fixed;left:50%;bottom:64px;transform:translateX(-50%);background:#12141cee;color:#e6e2d6;border:1px solid #3a3f52;border-radius:6px;padding:6px 12px;font:12px system-ui,sans-serif;pointer-events:none}
    </style>
    <div class="back"></div>
    <div class="win" role="dialog" aria-label="Developer note">
      <div class="hd"><span>Dev note · <b class="scene"></b></span><span>Enter send · Esc close</span></div>
      <div class="msg"><img alt="screenshot"><textarea placeholder="What's wrong here?"></textarea></div>
      <div class="ft"><span class="st"></span><button class="send">Send</button></div>
    </div>`;
    ui = { back: root.querySelector('.back'), win: root.querySelector('.win'), img: root.querySelector('img'), ta: root.querySelector('textarea'),
      st: root.querySelector('.st'), send: root.querySelector('.send'), scene: root.querySelector('.scene') };
    ui.send.addEventListener('click', sendNote);
    ui.back.addEventListener('mousedown', e => { e.preventDefault(); ui.ta.focus(); }); // clicking outside keeps typing in the note
    // keep pointer events inside the chat from bubbling to game listeners on window/document
    for (const t of ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'mousemove', 'click', 'dblclick', 'wheel', 'contextmenu'])
      host.addEventListener(t, e => e.stopPropagation());
    document.documentElement.appendChild(host);
  }
  function toast(text, ms = 2500) {
    if (!host) buildUI();
    let t = root.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; root.appendChild(t); }
    t.textContent = text; host.style.display = 'block'; host.style.pointerEvents = open ? '' : 'none'; // a toast alone never blocks the page
    ui.back.style.display = ui.win.style.display = open ? '' : 'none';
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.remove(); if (!open) host.style.display = 'none'; }, ms);
  }

  function openChat() {
    if (open || busy) return;
    busy = true;
    // capture inside a frame callback queued after the game's own: the drawing buffer of a WebGL
    // canvas is only readable in the same frame it was drawn (no preserveDrawingBuffer)
    rawRAF(() => {
      try {
        const cap = captureFrame();
        shot = { png: cap.png, layers: cap.layers, state: gameState(), dom_text: domText(), errors: errors.slice(),
          viewport: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio } };
      } catch (e) { shot = null; pushErr('devchat', 'capture failed: ' + e.message); }
      open = true; pauseGame();
      if (!host) buildUI();
      root.querySelector('.toast')?.remove();
      host.style.display = 'block'; host.style.pointerEvents = ''; ui.back.style.display = ui.win.style.display = '';
      ui.img.src = shot ? shot.png : ''; ui.scene.textContent = sceneName();
      ui.st.className = 'st'; ui.st.textContent = shot ? `screenshot attached (${shot.layers} canvas layer${shot.layers === 1 ? '' : 's'})` : 'screenshot failed';
      ui.ta.value = ''; ui.send.disabled = false;
      setTimeout(() => ui.ta.focus(), 0);
      busy = false;
    });
  }
  function closeChat() {
    if (!open) return;
    open = false; host.style.display = 'none'; ui.ta.blur();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    resumeGame();
  }
  async function sendNote() {
    if (ui.send.disabled) return; // already saving
    const note = ui.ta.value.trim();
    if (!note) { ui.st.className = 'st err'; ui.st.textContent = 'type a note first'; ui.ta.focus(); return; }
    if (!shot) { ui.st.className = 'st err'; ui.st.textContent = 'no screenshot; press Esc and F1 again'; return; }
    ui.send.disabled = true; ui.st.className = 'st'; ui.st.textContent = 'saving…';
    try {
      const res = await fetch('/__dev/note', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        note, png: shot.png,
        meta: { scene: sceneName(), title: document.title, url: location.href, state: shot.state, errors: shot.errors, dom_text: shot.dom_text, viewport: shot.viewport, userAgent: navigator.userAgent } }) });
      if (!res.ok) throw new Error(await res.text());
      const { id } = await res.json();
      closeChat(); toast(`note saved · .devnotes/${id}.json`);
    } catch (e) {
      ui.send.disabled = false; ui.st.className = 'st err'; ui.st.textContent = 'save failed: ' + e.message;
    }
  }

  // ---------------------------------------------------------------- input guard (registered before any game listener)
  function onKey(e) {
    if (e.key === 'F1') { e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'keydown' && !e.repeat) openChat(); return; } // also blocks Chrome's F1 help
    if (!open) return;
    e.stopImmediatePropagation(); // no game handler sees any key while the chat is open; typing still works (default action)
    if (e.type !== 'keydown') return;
    if (e.key === 'Escape') { e.preventDefault(); closeChat(); }
    else if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendNote(); }
  }
  for (const t of ['keydown', 'keyup', 'keypress']) window.addEventListener(t, onKey, true);
  const POINTER = ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'mousemove', 'click', 'dblclick', 'wheel', 'contextmenu', 'touchstart', 'touchmove', 'touchend', 'dragover', 'drop'];
  for (const t of POINTER) window.addEventListener(t, e => {
    if (!open || e.target === host) return; // events inside the chat are retargeted to host; handled there
    e.stopImmediatePropagation(); if (e.cancelable && !/move$/.test(t)) e.preventDefault();
  }, { capture: true, passive: false });

  addEventListener('DOMContentLoaded', () => toast('dev build · F1 = developer note', 3000));
})();
