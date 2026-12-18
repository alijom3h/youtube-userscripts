// ==UserScript==
// @name         YouTube - Whole video in one picture (search results)
// @namespace    xgx-youtube
// @version      2.0.1
// @description  Browse video frames across YouTube. Pin a strip, hover to preview, click to hold or double-click to play.
// @updateURL    https://raw.githubusercontent.com/alijom3h/youtube-userscripts/main/youtube-whole-video-strip.user.js
// @downloadURL  https://raw.githubusercontent.com/alijom3h/youtube-userscripts/main/youtube-whole-video-strip.user.js
// @match        https://www.youtube.com/*
// @grant        none
// @run-at       document-idle
// @noframes
// ==/UserScript==
(function () {
  'use strict';
  if (window.top !== window.self || window.__wvpLoaded) return;
  window.__wvpLoaded = true;

  /* ---------- settings ---------- */
  const KEY = 'wvpSettings';
  const S = { on: true, frames: 10 };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  const counts = [10, 20, 30, 50, 100, 200];
  if (!counts.includes(S.frames)) S.frames = 10;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const FULL = 200;          // frames shown when one strip is expanded
  const PER_ROW = 10;

  /* ---------- small helpers ---------- */
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const fmt = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
  const imgOk = url => new Promise(res => { const i = new Image(); i.onload = () => res(true); i.onerror = () => res(false); i.src = url; });

  const css = el('style');
  css.textContent = `

.wvp-dock{position:fixed;top:calc(var(--ytd-masthead-height,56px) + 6px);right:12px;z-index:2000;max-width:calc(100vw - 24px);direction:ltr;color:var(--yt-spec-text-primary,#222);font:500 13px Roboto,Arial,sans-serif}
#yt-search-sort-bar > .wvp-dock{position:relative;inset:auto;z-index:auto;max-width:100%;color:inherit}
#yt-search-sort-bar .wvp-bar{margin:0;padding:0;gap:6px;border:0;box-shadow:none;background:transparent}
#yt-search-sort-bar .wvp-bar b{margin:0;min-width:44px}
#yt-search-sort-bar .wvp-bar button.on{background:#3ea6ff;color:#0f0f0f}
#yt-search-sort-bar .wvp-tray{position:absolute;top:100%;right:0;max-width:100%;box-sizing:border-box;z-index:1}
#yt-search-sort-bar .wvp-tools button{padding:0}
.wvp-bar,.wvp-tray{background:var(--yt-spec-base-background,#fff);border:1px solid #8885;border-radius:16px;box-shadow:0 3px 14px #0002;padding:5px}
.wvp-bar{display:flex;align-items:center;gap:3px;flex-wrap:wrap;width:fit-content;margin-left:auto;max-width:100%;box-sizing:border-box}
.wvp-bar b{margin:0 5px}
.wvp-tray{margin-top:5px;width:min(760px,calc(100vw - 46px));padding:8px}
.wvp-tray:empty,.wvp-dock [hidden],:fullscreen .wvp-dock{display:none!important}
.wvp-tray .wvp-wrap{margin:0}
.wvp-tools{display:flex;flex-direction:column;gap:4px}
.wvp-tools button{flex:1;min-height:26px;font-size:12px;padding:0}
.wvp-g{grid-template-columns:repeat(auto-fit,minmax(min(100%,74px),1fr));align-content:start;max-height:min(32vh,280px);overflow-y:auto!important;scrollbar-width:thin}
.wvp-tray .wvp-g{max-height:38vh}
.wvp-c:focus-visible{outline:2px solid #3ea6ff;outline-offset:-2px}
:where(ytd-playlist-video-renderer,ytd-compact-video-renderer,ytd-playlist-panel-video-renderer,ytd-grid-video-renderer,yt-lockup-view-model,ytd-rich-item-renderer):has(> .wvp-wrap){flex-wrap:wrap!important;height:auto!important}
.wvp-wrap{flex:0 0 100%;min-width:0;grid-column:1/-1}
@media(max-width:520px){.wvp-bar .wvp-btn{padding:6px}.wvp-bar b{display:none}}
.wvp-btn{cursor:pointer;border:0;border-radius:16px;padding:5px 12px;font:500 12px Roboto,Arial,sans-serif;background:rgba(128,128,128,.25);color:inherit}
.wvp-btn:hover{background:rgba(128,128,128,.4)}
.wvp-btn.on{background:#3ea6ff;color:#0f0f0f}
.wvp-wrap{display:block;width:100%;box-sizing:border-box;margin:8px 0 18px;direction:ltr}
.wvp{display:flex;gap:6px;align-items:stretch}
.wvp-g{flex:1;min-width:0;display:grid;gap:2px;border-radius:8px;overflow:hidden}
.wvp-c{position:relative;display:block;background-color:rgba(128,128,128,.18);background-repeat:no-repeat;cursor:pointer;text-decoration:none}
.wvp-c:hover{outline:2px solid #3ea6ff;outline-offset:-2px}
.wvp-t{position:absolute;left:2px;bottom:2px;padding:0 4px;border-radius:3px;background:rgba(0,0,0,.75);color:#fff;font:500 10px/14px Roboto,Arial,sans-serif;pointer-events:none}
.wvp-more{flex:none;width:34px;cursor:pointer;border:0;border-radius:8px;background:rgba(128,128,128,.2);color:var(--yt-spec-text-primary,#f1f1f1);font:700 18px Roboto,Arial,sans-serif}
.wvp-more:hover{background:rgba(128,128,128,.4)}
.wvp-note{font:400 12px Roboto,Arial,sans-serif;color:var(--yt-spec-text-secondary,#aaa)}
#wvp-pop{position:fixed;left:0;z-index:99999;pointer-events:none;display:none;box-sizing:border-box;border-radius:0 12px 12px 0;overflow:hidden;border:2px solid #fff;border-left:0;box-shadow:0 10px 40px rgba(0,0,0,.7);background-color:#000;background-repeat:no-repeat}
#wvp-pop.pin{pointer-events:auto;cursor:zoom-out;border-color:#3ea6ff}
#wvp-pop canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:none}
#wvp-pop span{position:absolute;left:10px;bottom:10px;padding:2px 10px;border-radius:6px;background:rgba(0,0,0,.8);color:#fff;font:700 18px/26px Roboto,Arial,sans-serif}
#wvp-pop em{position:absolute;left:10px;top:10px;padding:1px 8px;border-radius:6px;background:rgba(0,0,0,.8);color:#fff;font:500 12px/20px Roboto,Arial,sans-serif;font-style:normal}
#wvp-pop i{display:none;position:absolute;right:10px;bottom:10px;padding:2px 8px;border-radius:6px;background:rgba(0,0,0,.8);color:#fff;font:400 12px/20px Roboto,Arial,sans-serif;font-style:normal}
#wvp-pop .wvp-x{display:none;position:absolute;right:8px;top:8px;width:34px;height:34px;padding:0;border:0;border-radius:50%;cursor:pointer;background:rgba(0,0,0,.8);color:#fff;font:400 26px/34px Roboto,Arial,sans-serif}
#wvp-pop .wvp-x:hover{background:#cc0000}
#wvp-pop.pin i,#wvp-pop.pin .wvp-x{display:block}
`;
  document.head.append(css);

  /* ---------- getting the frame data (3 ways, fastest first) ---------- */
  const METHODS = ['same-origin', 'omit', 'html'];
  let pref = 0;                       // the way that worked last time is tried first
  const mem = new Map();              // video id -> Promise
  const SS = 'wvp:';

  async function tryMethod(id, m) {
    if (m === 'html') {
      const t = await (await fetch('/watch?v=' + id, { credentials: 'same-origin' })).text();
      const a = t.match(/"playerStoryboardSpecRenderer":\{"spec":"((?:[^"\\]|\\.)+)"/);
      if (!a) return /"playerLiveStoryboardSpecRenderer"/.test(t) ? { live: true } : null;
      const d = t.match(/"lengthSeconds":"(\d+)"/);
      return { spec: JSON.parse('"' + a[1] + '"'), dur: d ? +d[1] : 0 };
    }
    const ctx = window.ytcfg && window.ytcfg.data_ && window.ytcfg.data_.INNERTUBE_CONTEXT;
    if (!ctx) return null;
    const r = await fetch('/youtubei/v1/player?prettyPrint=false', {
      method: 'POST', credentials: m, headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ context: ctx, videoId: id })
    });
    if (!r.ok) return null;
    const j = await r.json();
    if (j.playabilityStatus?.status === 'LOGIN_REQUIRED') return { login: true };
    const sb = j.storyboards || {}, vd = j.videoDetails || {};
    if (sb.playerStoryboardSpecRenderer && sb.playerStoryboardSpecRenderer.spec) return { spec: sb.playerStoryboardSpecRenderer.spec, dur: +vd.lengthSeconds || 0 };
    if (sb.playerLiveStoryboardSpecRenderer || vd.isLive) return { live: true };
    return null;
  }

  let calls = 0;
  async function fetchInfo(id) {
    if (++calls % 12 === 0) pref = 0;   // now and then go back to the fastest way
    let login = false;
    for (let k = 0; k < METHODS.length; k++) {
      const i = (pref + k) % METHODS.length;
      try { const r = await tryMethod(id, METHODS[i]); if (r?.login) { login = true; continue; } if (r) { if (r.spec) pref = i; return r; } } catch (e) {}
    }
    return login ? {login:true} : null;
  }

  // at most 4 requests at a time; the result seen most recently goes first
  let active = 0; const queue = [];
  const pump = () => { while (active < 4 && queue.length) { const job = queue.pop(); active++; job().finally(() => { active--; pump(); }); } };
  const limit = fn => new Promise(res => { queue.push(() => fn().then(res, () => res(null))); pump(); });

  function getInfo(id, fresh) {
    if (!fresh && mem.has(id)) return mem.get(id);
    const p = (async () => {
      if (!fresh) { try { const c = JSON.parse(sessionStorage.getItem(SS + id)); if (c && c.spec) return Object.assign(c, { cached: true }); } catch (e) {} }
      const r = await limit(() => fetchInfo(id));
      if (r && r.spec) { try { sessionStorage.setItem(SS + id, JSON.stringify(r)); } catch (e) {} }
      if (!r) setTimeout(() => mem.delete(id), 60000);
      return r;
    })();
    mem.set(id, p);
    return p;
  }

  /* ---------- turning the data into frames ---------- */
  function model(info) {
    const p = info.spec.split('|'), base = p[0], lv = [];
    for (let i = 1; i < p.length; i++) {
      const f = p[i].split('#');
      const L = { i: i - 1, w: +f[0], h: +f[1], count: +f[2], cols: +f[3], rows: +f[4], ms: +f[5], name: f[6], sigh: f[7] };
      if (L.w > 0 && L.h > 0 && L.count > 0 && L.cols > 0 && L.rows > 0 && L.name && L.sigh) lv.push(L);
    }
    if (!lv.length) return null;
    const timed = lv.filter(L => L.ms > 0), pool = timed.length ? timed : lv;
    const small = pool.find(L => L.w >= 120) || pool[pool.length - 1];
    const big = pool[pool.length - 1];
    const dur = info.dur || (small.ms ? small.count * small.ms / 1000 : 0);
    const time = idx => { const t = small.ms ? idx * small.ms / 1000 : idx / small.count * dur; return dur ? Math.min(t, Math.max(0, dur - 1)) : t; };
    const bg = (L, idx) => {
      const per = L.cols * L.rows, sheet = Math.floor(idx / per), k = idx % per;
      const rows = Math.ceil(Math.min(per, L.count - sheet * per) / L.cols);
      const cx = k % L.cols, cy = Math.floor(k / L.cols);
      return {
        url: base.replace('$L', L.i).replace('$N', L.name.replace('$M', sheet)) + '&sigh=' + L.sigh,
        size: (L.cols * 100) + '% ' + (rows * 100) + '%',
        pos: (L.cols > 1 ? cx / (L.cols - 1) * 100 : 0) + '% ' + (rows > 1 ? cy / (rows - 1) * 100 : 0) + '%'
      };
    };
    const bigIdx = idx => big === small ? idx : Math.min(big.count - 1, big.ms ? Math.round(time(idx) * 1000 / big.ms) : Math.round(idx / small.count * big.count));
    return { small, big, dur, time, bg, bigIdx };
  }

  /* ---------- the big picture: left half of the screen, full quality ---------- */
  // hover = it follows the mouse; click = it stays (pinned) until you click the picture, press × or Esc
  const sleep = ms => new Promise(res => setTimeout(res, ms));
  const QUALITY = ['hd1080', 'hd720', 'large', 'medium'];          // 1080p, then 720p, 480p, 360p (never 1440p or 4K)
  const MIN_PIX = { hd1080: 1200000, hd720: 600000, large: 200000, medium: 0 };
  const PREVIEW = 'YAHIAQE%3D';                                    // YouTube's own "hover preview" mode: no ads, muted
  let pop, popCv, popTime, popBadge, popHint, popCell = null, pinned = false, hdTok = 0, boot = null, ourId = null;
  const stopOurs = () => {                                        // pause the preview player when it is still showing our video
    const p = document.getElementById('inline-preview-player');
    try { if (p && ourId && p.getVideoData().video_id === ourId) p.pauseVideo(); } catch (e) {}
  };
  const fire = (node, types, o) => { for (const t of types) node.dispatchEvent(new MouseEvent(t, Object.assign({ bubbles: true, cancelable: true, view: window }, o || {}))); };

  // The frame comes from YouTube's hover-preview player, loaded with any video and any moment.
  // YouTube creates that player the first time a result thumbnail is hovered. If it does not exist yet,
  // a hover is sent once to a thumbnail that is off screen (so no preview flashes on the page).
  const okPlayer = p => p && typeof p.loadVideoByPlayerVars === 'function' ? p : null;
  function starterThumb() {
    const all = [...document.querySelectorAll('ytd-video-renderer ytd-thumbnail, ytd-rich-item-renderer ytd-thumbnail')].filter(th => !th.matches(':hover'));
    const off = all.find(th => { const r = th.getBoundingClientRect(); return r.height > 0 && (r.bottom < 0 || r.top > window.innerHeight); });
    return off || all[0] || null;
  }
  function getPlayer() {
    const p = okPlayer(document.getElementById('inline-preview-player'));
    if (p) return Promise.resolve(p);
    if (!boot) {
      const th = starterThumb();
      if (!th) return Promise.resolve(null);
      boot = (async () => {
        const b = th.getBoundingClientRect();
        fire(th, ['mouseenter', 'mouseover', 'mousemove'], { clientX: b.left + b.width / 2, clientY: b.top + b.height / 2 });
        let q = null;
        for (let i = 0; i < 60 && !q; i++) { await sleep(100); q = okPlayer(document.getElementById('inline-preview-player')); }
        fire(th, ['mouseout', 'mouseleave']);
        return q;
      })().finally(() => { boot = null; });
    }
    return boot;
  }

  async function loadHD(id, t, tok) {
    popBadge.textContent = 'Loading full quality…';
    const p = await getPlayer();
    if (tok !== hdTok) return;
    if (!p) { popBadge.textContent = 'Preview quality (full quality not available)'; return; }
    const vid = () => { try { return p.getVideoData().video_id; } catch (e) { return null; } };
    const start = () => {
      try { p.mute(); } catch (e) {}
      if (vid() === id && p.getPlayerState() > 0) { try { p.playVideo(); p.seekTo(t, true); } catch (e) {} }
      else { try { p.loadVideoByPlayerVars({ video_id: id, start: Math.floor(t), params: PREVIEW }); } catch (e) {} }
    };
    ourId = id; start();
    const t0 = performance.now(); let want = null, wantAt = 0, again = performance.now(), reloads = 0;
    while (tok === hdTok && performance.now() - t0 < 12000) {
      await sleep(100);
      if (tok !== hdTok) return;
      if (p.classList.contains('ad-showing')) { if (reloads++ < 1) { start(); continue; } break; }
      const v = p.querySelector('video');
      if (vid() !== id || !v) continue;
      if (!want) {
        let lv = [];
        try { lv = p.getAvailableQualityLevels() || []; } catch (e) {}
        if (!lv.length) continue;
        want = QUALITY.find(q => lv.includes(q)) || 'auto';
        if (want !== 'auto') { try { p.setPlaybackQualityRange(want, want); } catch (e) {} }
        wantAt = performance.now();
      }
      const st = p.getPlayerState();                              // re-seek only once the video has loaded (never while it is still loading)
      if (!v.seeking && v.readyState >= 2 && (st === 1 || st === 2) && Math.abs(v.currentTime - t) > 3 && performance.now() - again > 2000) { again = performance.now(); try { p.playVideo(); p.seekTo(t, true); } catch (e) {} }
      if (v.seeking || v.readyState < 2 || !v.videoWidth || Math.abs(v.currentTime - t) > 3) continue;
      if (v.videoWidth * v.videoHeight < (MIN_PIX[want] || 0) && performance.now() - wantAt < 3000) continue;
      try {
        p.pauseVideo();
        popCv.width = v.videoWidth; popCv.height = v.videoHeight;
        popCv.getContext('2d').drawImage(v, 0, 0);
        popCv.style.display = 'block';
        const res = Math.min(v.videoWidth, v.videoHeight);
        popBadge.textContent = (res >= 1080 ? 'Full quality · ' : 'Best available · ') + res + 'p';
      } catch (e) { popBadge.textContent = 'Preview quality'; }
      return;
    }
    if (tok === hdTok) { try { p.pauseVideo(); } catch (e) {} popBadge.textContent = 'Preview quality (full quality not available for this video)'; }
  }

  function makePop() {
    pop = el('div'); pop.id = 'wvp-pop';
    popCv = el('canvas'); popTime = el('span'); popBadge = el('em'); popHint = el('i', '', 'Click the picture or × to close');
    const x = el('button', 'wvp-x', '×'); x.title = 'Close (Esc)';
    pop.append(popCv, popTime, popBadge, popHint, x);
    pop.addEventListener('click', e => { if (!pinned) return; e.preventDefault(); e.stopPropagation(); unpin(); });
    document.body.append(pop);
  }

  function showPop(c, w, pin) {
    if (pinned && !pin) return;                                    // a pinned picture stays until it is closed
    if (!pop) makePop();
    const same = popCell === c && pop.style.display === 'block';
    popCell = c;
    if (pin) { pinned = true; pop.classList.add('pin'); }
    if (same) return;                                              // already showing (or loading) this frame
    const M = w._M, a = M.small.w / M.small.h, vw = window.innerWidth, vh = window.innerHeight, top = 110;
    let pw = vw / 2, ph = pw / a;
    if (ph > vh - top - 8) { ph = vh - top - 8; pw = ph * a; }
    const r = c.getBoundingClientRect(), above = r.top - top - 10, below = vh - r.bottom - 18;
    const side = above >= ph ? 'a' : below >= ph ? 'b' : above >= below ? 'a' : 'b';
    const room = side === 'a' ? above : below;
    const fit = pin ? Math.max(Math.min(ph, room), Math.min(ph, 160)) : Math.max(Math.min(ph, room), ph * 0.6);
    pw = pw * fit / ph; ph = fit;
    const y = Math.max(top, Math.min(side === 'a' ? r.top - 10 - ph : r.bottom + 10, vh - ph - 8));
    const s = M.bg(M.small, c._idx), b = M.bg(M.big, M.bigIdx(c._idx));
    pop.style.width = Math.round(pw) + 'px'; pop.style.height = Math.round(ph) + 'px'; pop.style.top = Math.round(y) + 'px';
    pop.style.backgroundImage = 'url("' + b.url + '"),url("' + s.url + '")';
    pop.style.backgroundSize = b.size + ',' + s.size;
    pop.style.backgroundPosition = b.pos + ',' + s.pos;
    popCv.style.display = 'none';
    popTime.textContent = fmt(c._t) + (M.dur ? ' / ' + fmt(M.dur) : '');
    pop.style.display = 'block';
    loadHD(w.dataset.v, c._t, ++hdTok);
  }
  function hidePop(force) {
    if (pinned && force !== true) return;
    pinned = false; hdTok++; popCell = null; stopOurs();
    if (pop) { pop.classList.remove('pin'); pop.style.display = 'none'; }
  }
  const unpin = () => hidePop(true);

  /* ---------- opening the video at the clicked moment ---------- */
  const watchUrl = (w, t) => { const sec = Math.floor(t); return '/watch?v=' + w.dataset.v + (w.dataset.list ? '&list=' + w.dataset.list + (w.dataset.index ? '&index=' + w.dataset.index : '') : '') + (sec > 0 ? '&t=' + sec + 's' : ''); };
  function go(ev, w, t) {
    if (ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;   // new tab etc: leave it to the browser
    ev.preventDefault(); ev.stopPropagation(); hidePop(true);
    const before = location.href;
    const id = w.dataset.v, sec = Math.floor(t), url = watchUrl(w, t);
    try {
      const we = { videoId: id, startTimeSeconds: sec };
      if (w.dataset.list) { we.playlistId = w.dataset.list; we.index = (+w.dataset.index || 1) - 1; }
      const ep = { commandMetadata: { webCommandMetadata: { url, webPageType: 'WEB_PAGE_TYPE_WATCH', rootVe: 3832 } }, watchEndpoint: we };
      document.querySelector('ytd-app').dispatchEvent(new CustomEvent('yt-navigate', { detail: { endpoint: ep }, bubbles: true, composed: true }));
    } catch (e) {}
    setTimeout(() => { if (location.href === before) location.href = url; }, 800);
  }

  /* ---------- one strip under one result ---------- */
  function cells(w, n, skeleton) {
    const g = w._g, M = w._M;
    g.textContent = '';
    if (M) n = Math.min(n, M.small.count);
    const cols = Math.min(n, PER_ROW), a = M ? M.small.w / M.small.h : 16 / 9;
    g.style.gridTemplateColumns = 'repeat(auto-fit,minmax(min(100%,max(72px,calc((100% - 18px)/10))),1fr))';
    g.scrollTop = 0;
    g.style.maxWidth = a < 1 ? Math.round(cols * 110 * a + (cols - 1) * 2) + 'px' : '';
    for (let k = 0; k < n; k++) {
      const c = el('a', 'wvp-c');
      c.style.aspectRatio = M ? M.small.w + ' / ' + M.small.h : '16 / 9';
      if (!skeleton && M) {
        const idx = Math.min(M.small.count - 1, Math.floor((k + 0.5) / n * M.small.count)), t = M.time(idx), b = M.bg(M.small, idx);
        c._idx = idx; c._t = t;
        c.href = watchUrl(w, t);
        c.style.backgroundImage = 'url("' + b.url + '")'; c.style.backgroundSize = b.size; c.style.backgroundPosition = b.pos;
        c.append(el('span', 'wvp-t', fmt(t)));
      }
      g.append(c);
    }
  }

  function note(w, text) { w.textContent = ''; w.append(el('div', 'wvp-note', text)); w.style.margin = '2px 0 12px'; }

  function build(r, id, params, fixed = false) {
    const w = el('div', 'wvp-wrap'); w.dataset.v = id;
    Object.assign(w.dataset, params);
    w.addEventListener('click', e => e.stopPropagation());
    w.addEventListener('pointerdown', e => e.stopPropagation());
    const row = el('div', 'wvp'), g = el('div', 'wvp-g'), more = el('button', 'wvp-more', '+');
    more.hidden = true;
    const tools = el('div', 'wvp-tools');
    const pin = el('button', 'wvp-more', fixed ? '×' : 'Pin');
    pin.title = fixed ? 'Unpin frames' : 'Keep these frames at the top while scrolling';
    pin.setAttribute('aria-label', pin.title);
    pin.onclick = e => {
      e.preventDefault(); hidePop(true);
      tray.replaceChildren();
      if (!fixed) {
        const copy = build(tray, id, params, true);
        copy._open = w._open;
        refresh(copy);
      }
    };
    tools.append(pin, more);
    row.append(g, tools); w.append(row); w._g = g; w._more = more; w._open = false;
    cells(w, 4, true);
    const cell = e => { const c = e.target.closest('.wvp-c'); return c && w._M && c._idx != null ? c : null; };
    g.addEventListener('scroll', () => hidePop());
    g.addEventListener('keydown', e => { const c = cell(e); if (c && e.key === 'Enter') go(e, w, c._t); });
    g.addEventListener('mouseover', e => { const c = cell(e); if (c) showPop(c, w); });
    g.addEventListener('mouseleave', () => hidePop());
    g.addEventListener('click', e => {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;   // new tab etc: leave it to the browser
      e.preventDefault(); e.stopPropagation();
      const c = cell(e); if (c) showPop(c, w, true);              // click = keep this picture open
    });
    g.addEventListener('dblclick', e => { const c = cell(e); if (c) go(e, w, c._t); else e.preventDefault(); });
    more.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation(); if (!w._M) return;
      w._open = !w._open;
      refresh(w);
    });
    r.append(w);
    io.observe(w);
    return w;
  }

  function refresh(w) {
    if (!w._M || w._suspended) return;
    const available = Math.min(FULL, w._M.small.count);
    const more = w._more;
    more.hidden = available <= S.frames;
    more.textContent = w._open ? '−' : '+';
    more.title = w._open ? 'Restore selected count' : 'Show ' + available + ' frames';
    more.setAttribute('aria-label', more.title);
    cells(w, w._open ? available : S.frames);
  }

  async function fillStrip(w, fresh) {
    const id = w.dataset.v, info = await getInfo(id, fresh);
    if (!w.isConnected || w.dataset.v !== id) return;
    if (info?.login) return note(w, 'YouTube requires sign-in for this preview');
    if (!info || !info.spec) return note(w, info && info.live ? '🎞 Live video — frame pictures appear after the stream ends' : '🎞 No frame pictures available for this video');
    const M = model(info);
    if (!M) return note(w, '🎞 No frame pictures available for this video');
    if (!(await imgOk(M.bg(M.small, 0).url))) {          // saved links can expire: ask again once
      if (info.cached && !fresh) { try { sessionStorage.removeItem(SS + id); } catch (e) {} mem.delete(id); return fillStrip(w, true); }
      return note(w, '🎞 No frame pictures available for this video');
    }
    if (!w.isConnected || w.dataset.v !== id) return;
    w._M = M;
    w._g.title = 'Hover to preview · Click to hold · Double-click to play';
    refresh(w);
  }

  // Keep the measured height when recycling a long grid outside the viewport.
  const io = new IntersectionObserver(entries => {
    for (const {target:w, isIntersecting} of entries) {
      if (!w.isConnected) continue;
      if (isIntersecting) {
        if (w._suspended) {
          w._suspended = false;
          w.style.height = '';
          refresh(w);
        } else if (!w._loading) {
          w._loading = true;
          fillStrip(w);
        }
      } else if (w._M && !w._suspended && w._g.childElementCount > 30 && w.offsetHeight) {
        w.style.height = w.offsetHeight + 'px';
        w._suspended = true;
        w._g.replaceChildren();
      }
    }
  }, { rootMargin: '350px 0px' });

  const dock = el('div', 'wvp-dock'), bar = el('div', 'wvp-bar'), tray = el('div', 'wvp-tray');
  const toggle = el('button', 'wvp-btn'), fold = el('button', 'wvp-btn');
  dock.append(bar, tray);
  document.body.append(dock);
  bar.append(el('b', '', 'Frames'), toggle);
  for (const n of counts) {
    const b = el('button', 'wvp-btn', String(n));
    b.dataset.n = n;
    b.title = 'Up to ' + n + ' frames per video';
    b.setAttribute('aria-label', b.title);
    b.onclick = () => {
      S.frames = n;
      hidePop(true);
      draw();
      document.querySelectorAll('.wvp-wrap').forEach(w => { w._open = false; refresh(w); });
    };
    bar.append(b);
  }
  bar.append(fold);
  function draw() {
    toggle.textContent = S.on ? 'On' : 'Off';
    toggle.title = 'Toggle video frames';
    toggle.classList.toggle('on', S.on);
    toggle.setAttribute('aria-pressed', S.on);
    for (const b of bar.querySelectorAll('[data-n]')) {
      b.hidden = !S.on || S.fold;
      b.classList.toggle('on', +b.dataset.n === S.frames);
      b.setAttribute('aria-pressed', +b.dataset.n === S.frames);
    }
    fold.hidden = !S.on;
    fold.textContent = S.fold ? S.frames + ' ▾' : '▴';
    fold.title = S.fold ? 'Show frame counts' : 'Minimize controls';
    save();
  }
  fold.onclick = () => { S.fold = !S.fold; draw(); };
  toggle.onclick = () => { S.on = !S.on; hidePop(true); tray.replaceChildren(); draw(); scan(); };
  draw();

  const cards = [
    '[data-wvp-id]', 'ytd-video-renderer', 'ytd-grid-video-renderer',
    'ytd-compact-video-renderer', 'ytd-playlist-video-renderer',
    'ytd-playlist-panel-video-renderer', 'ytd-rich-item-renderer',
    'yt-lockup-view-model', 'ytd-reel-item-renderer', 'ytm-shorts-lockup-view-model',
    'ytd-video-with-context-renderer', 'ytd-channel-video-player-renderer'
  ].join(',');
  function identify(r) {
    if (r.dataset.wvpId) return [r.dataset.wvpId, {list:r.dataset.wvpList || '', index:r.dataset.wvpIndex || '1'}];
    if (r.querySelector('a[href*="/playlist?list="]') && r.matches('yt-lockup-view-model,ytd-rich-item-renderer')) return [];
    const a = r.querySelector('a[href*="/watch?"],a[href*="/shorts/"],a[href*="/live/"]');
    if (!a || a.closest('.wvp-wrap,.xpl-box')) return [];
    const u = new URL(a.href, location.origin);
    const id = u.searchParams.get('v') || u.pathname.split('/')[2];
    return [id, {list:u.searchParams.get('list') || '', index:u.searchParams.get('index') || ''}];
  }
  function scan() {
    // The sort panel already handles sticky positioning for all its rows.
    const panel = location.pathname === '/results' && document.getElementById('yt-search-sort-bar');
    const host = panel || document.body;
    if (dock.parentNode !== host) host.append(dock);
    for (const r of document.querySelectorAll(cards)) {
      if (r.parentElement?.closest(cards) && !r.dataset.wvpId) continue;
      const w = r.querySelector(':scope > .wvp-wrap');
      const [id, params] = S.on ? identify(r) : [];
      if (w && id && w.dataset.v === id && w.dataset.list === params.list && w.dataset.index === params.index) continue;
      if (w) { io.unobserve(w); w.remove(); }
      if (id && /^[\w-]{11}$/.test(id)) build(r, id, params);
    }
  }
  let timer;
  function later() {
    if (!timer) timer = setTimeout(() => { timer = null; scan(); }, 180);
  }
  new MutationObserver(records => {
    if (records.some(m => !m.target.closest?.('.wvp-wrap,.wvp-dock,#wvp-pop') &&
      (m.type === 'attributes' || [...m.addedNodes, ...m.removedNodes].some(n =>
        n.nodeType === 1 && (n.matches(cards + ',a[href],#yt-search-sort-bar') || n.querySelector(cards + ',a[href],#yt-search-sort-bar')))))) later();
  }).observe(document.documentElement, {childList:true, subtree:true, attributes:true, attributeFilter:['href','data-wvp-id']});
  window.addEventListener('yt-navigate-start', () => { hidePop(true); tray.replaceChildren(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (pinned) { e.stopPropagation(); unpin(); }
    else tray.replaceChildren();
  }, true);
  window.addEventListener('yt-navigate-finish', later);
  window.addEventListener('yt-page-data-updated', later);
  window.addEventListener('scroll', () => hidePop(), { passive: true });
  scan();
})();
