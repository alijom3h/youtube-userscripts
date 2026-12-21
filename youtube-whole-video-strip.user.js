// ==UserScript==
// @name         YouTube - Whole video in one picture (search results)
// @namespace    xgx-youtube
// @version      3.2.0
// @description  Smart and unique frame previews, storyboard zoom and frame color search across YouTube.
// @updateURL    https://raw.githubusercontent.com/alijom3h/youtube-userscripts/main/youtube-whole-video-strip.user.js
// @downloadURL  https://raw.githubusercontent.com/alijom3h/youtube-userscripts/main/youtube-whole-video-strip.user.js
// @match        https://www.youtube.com/*
// @grant        none
// @run-at       document-idle
// @noframes
// ==/UserScript==
try {
(function () {
  'use strict';
  if (window.top !== window.self || document.querySelector('.wvp-dock')) return;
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
[data-wvp-hidden],html.wvp-hide-shorts :is(ytd-reel-shelf-renderer,ytd-rich-shelf-renderer[is-shorts],ytd-rich-shelf-renderer:has(ytm-shorts-lockup-view-model),ytd-shelf-renderer:has(ytm-shorts-lockup-view-model)){display:none!important}
.wvp-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0;font:500 13px/18px Roboto,Arial,sans-serif;color:var(--yt-spec-text-primary,#222)}
.wvp-actions .wvp-btn{font-size:12px;padding:5px 10px;background:#8882}
.wvp-actions .wvp-btn:hover{background:#8884}
.wvp-actions .wvp-btn.on{background:#3ea6ff;color:#111}
.wvp-actions strong,.wvp-actions a{flex:1;min-width:120px}
.wvp-actions strong{font-size:18px}
.wvp-dialog{box-sizing:border-box;width:min(460px,94vw);max-width:96vw;max-height:88vh;overflow:auto;margin:auto;padding:20px;border:1px solid #8885;border-radius:18px;background:var(--yt-spec-base-background,#fff);color:var(--yt-spec-text-primary,#222);font:400 14px/1.5 Roboto,Arial,sans-serif}
html[dark] .wvp-dialog{background:#191919;color:#eee}
.wvp-dialog::backdrop{background:#0009}
.wvp-dialog.wide{width:94vw}
.wvp-dialog label{display:block;margin:14px 0}
.wvp-dialog input:not([type=checkbox]){background:#8881;color:inherit;border:1px solid #8887;border-radius:9px;padding:10px;display:block;width:100%;min-width:180px;flex:1;box-sizing:border-box}
.wvp-dialog input[type=checkbox]{accent-color:#3ea6ff;vertical-align:middle}
.wvp-columns{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(260px,1fr);gap:14px;overflow-x:auto;margin-top:14px}
.wvp-columns section{background:#8881;border-radius:12px;padding:10px;min-width:0}
.wvp-dialog a{color:inherit;text-decoration:none}
.wvp-dialog a:hover{text-decoration:underline}
.wvp-dialog .wvp-g{max-height:52vh}
.wvp-hits{max-height:18vh;overflow:auto;font-size:13px}
.wvp-hits a{display:block;padding:6px;border-bottom:1px solid #8884}
.wvp-note:empty{display:none}
.wvp-dock{width:max-content;max-width:min(820px,calc(100vw - 24px))}
#yt-search-sort-bar .wvp-dock{width:auto}



.wvp-dock{position:sticky;top:var(--frames-top,56px);z-index:90;align-self:start;box-sizing:border-box;width:100%;max-width:100%;padding:6px 0;background:var(--yt-spec-base-background,#fff);direction:ltr;color:var(--yt-spec-text-primary,#222);font:500 13px Roboto,Arial,sans-serif}
#yt-search-sort-bar > .wvp-dock{position:relative;inset:auto;z-index:auto;max-width:100%;color:inherit}
#yt-search-sort-bar .wvp-bar{margin:0;padding:0;gap:6px;border:0;box-shadow:none;background:transparent}
#yt-search-sort-bar .wvp-bar b{margin:0;min-width:44px}
#yt-search-sort-bar .wvp-bar button.on{background:#3ea6ff;color:#0f0f0f}
#yt-search-sort-bar .wvp-tray{position:absolute;top:100%;right:0;max-width:100%;box-sizing:border-box;z-index:1}
#yt-search-sort-bar .wvp-tools button{padding:0}
.wvp-bar,.wvp-tray{background:var(--yt-spec-base-background,#fff);border:1px solid #8885;border-radius:16px;box-shadow:0 3px 14px #0002;padding:5px}
.wvp-bar{display:flex;align-items:center;gap:3px;flex-wrap:wrap;width:fit-content;margin-left:auto;max-width:100%;box-sizing:border-box}

ytd-browse:has(.wvp-dock:not([hidden])),ytd-search:has(.wvp-dock:not([hidden])){overflow:clip!important}
#yt-search-sort-bar.wvp-stick{position:sticky!important;top:var(--ytd-masthead-height,56px);z-index:90}
.wvp-dock[hidden],body>.wvp-dock,html:has(:fullscreen) :is(.wvp-dock,.wvp-wrap,#wvp-pop),ytd-watch-flexy[fullscreen] .wvp-dock{display:none!important}
.wvp-dock .wvp-bar{margin:0;gap:5px;width:100%;padding:7px;box-shadow:none;border-radius:12px}
.wvp-dock .wvp-extras{display:flex;align-items:center;gap:5px;flex-wrap:wrap;flex:1 0 100%;min-width:0}
.wvp-extras:empty{display:none}
.wvp-extras .fs-launch{order:-1}
.wvp-dock.compact .wvp-extras,#yt-search-sort-bar .wvp-extras{flex:0 1 auto}
.wvp-dock .wvp-tray{max-width:100%;box-sizing:border-box}
.wvp-dock[data-page="watch"] .wvp-btn{font-size:12px;padding:6px 9px}
html[dark] .wvp-dock{background:#0f0f0f;color:#fafafa}
html[dark] .wvp-bar{background:#242424}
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
    const host = c.closest('dialog') || document.body;
    if (pop.parentNode !== host) host.append(pop);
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
  // Compare small RGB tiles locally. Smart favors cuts within time windows.
  // Unique compares each candidate against all previously retained pictures.
  const analyses = new Map();
  function distance(a, b) {
    let sum = 0;
    for (let i = 0; i < a.length; i += 4) {
      sum += Math.abs(a[i]-b[i]) + Math.abs(a[i+1]-b[i+1]) + Math.abs(a[i+2]-b[i+2]);
    }
    return sum / (a.length * .75);
  }
  async function analyze(M) {
    const L = M.small, count = Math.min(400, L.count);
    const canvas = el('canvas');
    canvas.width = 12; canvas.height = 8;
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    const frames = [];
    let img, previous;
    for (let k = 0; k < count; k++) {
      const idx = Math.round(k * (L.count-1) / Math.max(1,count-1));
      const url = M.bg(L,idx).url;
      if (url !== previous) {
        img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = url;
        await img.decode();
        previous = url;
      }
      const tile = idx % (L.cols * L.rows);
      ctx.drawImage(img, tile % L.cols * L.w, Math.floor(tile / L.cols) * L.h, L.w,L.h,0,0,12,8);
      const pixels = ctx.getImageData(0,0,12,8).data;
      const score = k ? distance(frames[k-1].pixels,pixels) : Infinity;
      frames.push({idx,pixels,score});
    }
    return frames;
  }
  function choose(frames, n, mode) {
    if (mode === 'unique') {
      const kept = [];
      for (const f of frames) {
        if (kept.every(other => distance(other.pixels,f.pixels) >= 16)) kept.push(f);
      }
      if (kept.length <= n) return kept.map(f => f.idx);
      return Array.from({length:n}, (_,k) => kept[Math.round(k*(kept.length-1)/(n-1))].idx);
    }
    const selected = [];
    n = Math.min(n,frames.length);
    for (let k=0; k<n; k++) {
      const group = frames.slice(Math.floor(k*frames.length/n),Math.floor((k+1)*frames.length/n));
      const best = group.reduce((a,b) => a.score >= b.score ? a : b);
      if (!selected.length || distance(selected.at(-1).pixels,best.pixels) >= 9) selected.push(best);
    }
    return selected.map(f => f.idx);
  }
  async function paint(w,n) {
    const token = w._paint = (w._paint || 0)+1;
    const mode = S.mode;
    w._status.textContent = '';
    if (!mode) return cells(w,n);
    w._status.textContent = 'Analyzing scenes…';
    const key = w.dataset.v + ':' + w._M.bg(w._M.small,0).url;
    if (!analyses.has(key)) {
      if (analyses.size >= 36) analyses.delete(analyses.keys().next().value);
      analyses.set(key,limit(() => analyze(w._M)));
    }
    const frames = await analyses.get(key);
    if (!w.isConnected || w._suspended || token !== w._paint) return;
    if (!frames) {
      w._status.textContent = 'Scene analysis unavailable · Evenly spaced frames';
      return cells(w,n);
    }
    const indices = choose(frames,n,mode);
    cells(w,indices.length,false,indices);
    w._status.textContent = indices.length + (mode === 'smart' ? ' scene picks' : ' distinct frames');
  }

  const button = (label, action) => {
    const b = el('button','wvp-btn',label);
    b.type = 'button';
    b.onclick = e => { e.preventDefault(); e.stopPropagation(); action(); };
    return b;
  };
  function cells(w, n, skeleton, indices) {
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
        const idx = indices?.[k] ?? Math.min(M.small.count - 1, Math.floor((k + 0.5) / n * M.small.count)), t = M.time(idx), b = M.bg(M.small, idx);
        c._idx = idx; c._t = t;
        c.href = watchUrl(w, t);
        c.style.backgroundImage = 'url("' + b.url + '")'; c.style.backgroundSize = b.size; c.style.backgroundPosition = b.pos;
        c.append(el('span', 'wvp-t', fmt(t)));
      }
      g.append(c);
    }
  }

  function note(w, text) { w._g.parentNode.remove(); w._status.textContent = text; w.style.margin = '2px 0 12px'; }

  function build(r, id, params, fixed = false, comparing = false) {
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
    if (!comparing) tools.append(pin);
    tools.append(more);
    row.append(g, tools); w.append(row); w._g = g; w._more = more; w._open = false;
    w._status = el('div','wvp-note');
    w.append(w._status);
    if (!fixed) bar.framesAPI.actions?.(r,w,id);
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
    paint(w, w._open ? available : S.frames);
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
    const duration = w.parentElement?.querySelector(':scope > .wvp-duration');
    if (duration && M.dur) duration.textContent = fmt(M.dur);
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
  dock.hidden=true;
  document.body.append(dock);
  const extras=el('div','wvp-extras');
  const pageType=()=> {
    const path=location.pathname;
    if(path==='/')return 'home';
    if(/^\/(?:@|channel\/|user\/|c\/)/.test(path))return 'channel';
    return path.split('/')[1];
  };
  S.folds ||= {};
  S.initialFold ??= !!S.fold;
  const initialFold=S.initialFold;
  function setPage(){
    const type=pageType();
    dock.dataset.page=type;
    S.fold=S.folds[type] ?? (type==='watch'||initialFold);
  }
  setPage();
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
  for (const [mode,label] of [['smart','Smart'],['unique','Unique only']]) {
    const b = button(label,()=>{
      S.mode = S.mode === mode ? '' : mode;
      bar.querySelector('[data-n="' + S.frames + '"]').click();
    });
    b.dataset.modeWvp = mode;
    b.title = mode === 'smart' ? 'Favor scene changes across the video. Click again for regular spacing.' : 'Skip similar pictures across the video. Click again for regular spacing.';
    bar.append(b);
  }

  bar.append(fold,extras);
  bar.framesAPI={extras,S,save,scan,build,hidePop,button};
  function draw() {
    dock.classList.toggle('compact',S.fold||!S.on);
    bar.firstElementChild.hidden=toggle.hidden=S.on&&S.fold;
    fold.setAttribute('aria-expanded',String(!S.fold));
    toggle.textContent = S.on ? 'On' : 'Off';
    toggle.title = 'Toggle video frames';
    toggle.classList.toggle('on', S.on);
    toggle.setAttribute('aria-pressed', S.on);
    for (const b of bar.querySelectorAll('[data-n]')) {
      b.hidden = !S.on || S.fold;
      b.classList.toggle('on', +b.dataset.n === S.frames);
      b.setAttribute('aria-pressed', +b.dataset.n === S.frames);
    }
    for (const b of bar.querySelectorAll('[data-mode-wvp]')) {
      b.hidden = !S.on || S.fold;
      b.classList.toggle('on',S.mode === b.dataset.modeWvp);
      b.setAttribute('aria-pressed',S.mode === b.dataset.modeWvp);
    }
    bar.framesAPI.draw?.();
    fold.hidden = !S.on;
    fold.textContent = S.fold ? S.frames + ' Frames ▾' : '▴';
    fold.title = S.fold ? 'Show frame counts' : 'Minimize controls';
    save();
  }
  fold.onclick = () => { S.folds[pageType()] = S.fold = !S.fold; draw(); };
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

  function placeDock(){
    const type=pageType();
    if(type!==dock.dataset.page){setPage();draw()}
    const root=document.querySelector(type==='watch'?'ytd-watch-flexy:not([hidden]) #related':type==='results'?'ytd-search:not([hidden])':'ytd-browse:not([hidden])');
    const card=root && Array.from(root.querySelectorAll(cards)).find(r=>!r.closest('[hidden],.wvp-dock') && identify(r)[0]);
    const panel=type==='results'&&document.getElementById('yt-search-sort-bar');
    if(panel&&getComputedStyle(panel).position==='static')panel.classList.add('wvp-stick');
    const grid=card?.closest('ytd-rich-grid-renderer');
    const list=card?.closest('ytd-playlist-video-list-renderer,yt-item-section-renderer,ytd-grid-renderer,ytd-section-list-renderer');
    const host=panel || (type==='watch'?root:grid||list||root?.querySelector('#primary'));
    dock.hidden=!host||!card;
    if(!host||!card){
      if(!dock.isConnected)document.body.append(dock);
      return;
    }
    const anchor=Array.from(host.children).find(c=>c!==dock&&c.contains(card));
    if(host!==dock.parentNode||(!panel&&anchor&&dock.nextElementSibling!==anchor)){
      host.insertBefore(dock,panel?null:anchor||null);
    }
    if(!panel){
      const mast=document.querySelector('#masthead-container')?.offsetHeight||56;
      const chips=root.querySelector('ytd-feed-filter-chip-bar-renderer');
      const tabs=type==='channel'&&root.querySelector('yt-tab-group-shape,#tabs-container');
      dock.style.setProperty('--frames-top',(mast+(chips?.offsetHeight||0)+(tabs?.offsetHeight||0))+'px');
    }
  }
  window.addEventListener('resize',later);
  function scan() {
    placeDock();
    document.documentElement.classList.toggle('wvp-hide-shorts',!!bar.framesAPI.hidden && !!S.shorts);
    for (const r of document.querySelectorAll(cards)) {
      if (r.parentElement?.closest(cards) && !r.dataset.wvpId) continue;
      const w = r.querySelector(':scope > .wvp-wrap');
      const [video, params] = identify(r);
      const hide = !!bar.framesAPI.hidden?.(r,video);
      r.toggleAttribute('data-wvp-hidden',hide);
      const id = S.on && !hide && video;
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
    if (S.watched && records.some(m => m.target.closest?.('.wp-label,ytd-thumbnail-overlay-resume-playback-renderer') ||
      [...m.addedNodes].some(n => n.nodeType === 1 && (n.matches('.wp-fill,.wp-label') || n.querySelector('.wp-fill,.wp-label'))))) later();
    if (records.some(m => !m.target.closest?.('.wvp-wrap,.wvp-dock,#wvp-pop') &&
      (m.type === 'attributes' || [...m.addedNodes, ...m.removedNodes].some(n =>
        n.nodeType === 1 && (n.matches(cards + ',a[href],#yt-search-sort-bar') || n.querySelector(cards + ',a[href],#yt-search-sort-bar')))))) later();
  }).observe(document.documentElement, {childList:true, subtree:true, attributes:true, attributeFilter:['href','data-wvp-id']});
  window.addEventListener('yt-navigate-start', () => { dock.hidden=true; hidePop(true); tray.replaceChildren(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (pinned) { e.stopPropagation(); unpin(); }
    else tray.replaceChildren();
  }, true);
  window.addEventListener('yt-navigate-finish', later);
  window.addEventListener('yt-page-data-updated', later);
  window.addEventListener('scroll', () => hidePop(), { passive: true });
  scan();
document.dispatchEvent(new Event('frames-ready'));
})();

(() => {
'use strict';
if (document.querySelector('yt-frame-view')) return;
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const btn=(text,action,cls)=>{const e=node('button',text,cls);e.type='button';e.onclick=ev=>{ev.preventDefault();ev.stopPropagation();action(ev)};return e};
const all=(s,r=document)=>Array.from(r.querySelectorAll(s));
const host=node('yt-frame-view'), root=host.attachShadow({mode:'open'}), dialog=node('dialog');
document.body.append(host);
const css=node('style'), page=node('style');
document.head.append(page);
root.append(css,dialog);
css.textContent=`
:host{color-scheme:dark;direction:ltr}
*{box-sizing:border-box}[hidden]{display:none!important}
dialog{scroll-padding-block:125px 85px;background:#12151a;color:#f5f7fa;border:1px solid #383e48;border-radius:20px;padding:0;width:min(510px,96vw);max-width:100vw;max-height:92dvh;font:14px/1.45 system-ui,sans-serif;box-shadow:0 16px 70px #0007;margin:auto;overscroll-behavior:contain}
dialog::backdrop{background:#06090dc4}
dialog.board{width:100vw;height:100dvh;max-height:100dvh;border:0;border-radius:0}
header,section,footer{padding:16px 22px}
header{position:sticky;top:0;background:#171b22;z-index:3;border-bottom:1px solid #313740}
.row,label,nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
label{justify-content:space-between;margin:13px 0}
strong{font-size:17px;flex:1;min-width:100px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
button,select,input{font:inherit;color:inherit;accent-color:#72d6cf}
button,select{cursor:pointer;background:#2a303a;border:1px solid transparent;border-radius:9px;padding:7px 12px;font-weight:550}
button:hover,select:hover{background:#3a424e}
button.active,button[aria-pressed=true]{background:#86e2d5;color:#092726}
button:disabled{opacity:.42;cursor:default}
:focus-visible{outline:3px solid #80d5ff;outline-offset:2px}
nav{margin-top:14px}
p,small,output{color:#b4bfce;font-size:13px}
p{margin:8px 0 14px}
h3{margin:18px 0 8px;font-size:14px}
input[type=range]{width:135px}
input[type=color]{height:34px;width:42px;border:0;background:transparent;cursor:pointer}
input[type=checkbox]{width:19px;height:19px}
footer{position:sticky;bottom:0;background:#171b22;border-top:1px solid #313740}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--tile,165px)),1fr));gap:7px}
.grid a{position:relative;background:#262a30 no-repeat;border-radius:7px;overflow:hidden;scroll-margin:230px 0 65px}
.grid a:hover{outline:2px solid #86e2d5}
time{position:absolute;bottom:4px;right:4px;padding:1px 5px;background:#000c;color:white;border-radius:4px;font:12px/18px system-ui;font-variant-numeric:tabular-nums}
.track{height:20px;position:relative;background:#343c48;border-radius:6px;touch-action:none;cursor:ew-resize;margin:12px 0 4px;overflow:hidden}
.track div{position:absolute;height:100%;background:#79d6c9;border-radius:5px}
article{border-top:1px solid #343943;padding:10px 0;overflow-wrap:anywhere}
article button{margin:4px}
@media(max-width:600px){header .row strong{flex-basis:100%}header nav{margin-top:8px}header,section,footer{padding:10px}button,select{padding:6px 8px}input[type=range]{width:96px}}@media(max-height:580px){dialog.board header,dialog.board footer{position:static}}
`;
let revision=0;
const fmt=t=>[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t)%60].slice(t>=3600?0:1).map((x,i)=>i?String(x).padStart(2,'0'):x).join(':');
function entry(w){
 const card=w.parentElement,id=w.dataset.v,M=w._M;
 const channel=card.querySelector('a[href^="/@"],a[href^="/channel/"],#channel-name a,.xpl-s');
 const name=channel?.textContent.trim().split(' · ')[0]||'';
 const title=card.querySelector('a#video-title,h3 a,.xpl-t,#video-title-link,h3')?.textContent.trim()||id;
 const meta=card.querySelector('#metadata-line,.yt-content-metadata-view-model,.xpl-s')?.textContent||'';
 const views=meta.match(/([\d.,]+)\s*([kmb]?)\s*views?/i);
 const age=meta.match(/([\d.,]+)\s*(second|minute|hour|day|week|month|year)s? ago/i);
 const dur=card.querySelector('ytd-thumbnail-overlay-time-status-renderer,.yt-badge-shape__text')?.textContent.trim();
 const rating=parseFloat(card.querySelector('.ylr-ratio')?.textContent);
 return {w,card,id,M,title,name,rating:Number.isFinite(rating)?rating:-1,channel:channel?.pathname?.toLowerCase()||name.toLowerCase(),views:views?Number(views[1].replaceAll(',',''))*({k:1e3,m:1e6,b:1e9}[views[2].toLowerCase()]||1):0,age:age?Number(age[1])*({second:1,minute:60,hour:3600,day:86400,week:604800,month:2592000,year:31536000}[age[2].toLowerCase()]):Infinity,dur:M?.dur||(/^\d+(:\d+)+$/.test(dur)?dur.split(':').reduce((n,x)=>n*60+Number(x),0):0)};
}
function collect(){
 return all('.wvp-wrap[data-v]').filter(w=>!w.closest('.wvp-dock,.wvp-panel,[hidden],[data-wvp-hidden],.wvp-tray') && w.parentElement.matches('ytd-rich-item-renderer,ytd-video-renderer,ytd-compact-video-renderer,yt-lockup-view-model,ytd-grid-video-renderer,ytd-playlist-video-renderer,ytd-playlist-panel-video-renderer,[data-wvp-id],ytd-reel-item-renderer,ytm-shorts-lockup-view-model,ytd-video-with-context-renderer,ytd-channel-video-player-renderer')).map(entry);
}

// Sample small RGB tiles locally. Skip inaccessible sheets rather than guessing.
const cache=new WeakMap();
async function pixels(M,i){
 let sheets=cache.get(M);
 if(!sheets)cache.set(M,sheets=new Map());
 const L=M.small,url=M.bg(L,i).url;
 if(!sheets.has(url)){
  const image=new Image();image.crossOrigin='anonymous';image.src=url;
  sheets.set(url,image.decode().then(()=>image));
  if(sheets.size>6)sheets.delete(sheets.keys().next().value);
 }
 const image=await sheets.get(url),tile=i%(L.cols*L.rows);
 const c=node('canvas');c.width=12;c.height=8;
 const ctx=c.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(image,tile%L.cols*L.w,Math.floor(tile/L.cols)*L.h,L.w,L.h,0,0,12,8);
 return ctx.getImageData(0,0,12,8).data;
}
let ownFullscreen=false;
function close(){if(ownFullscreen&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});ownFullscreen=false;revision++;dialog.onkeydown=null;dialog.close();dialog.replaceChildren()}
dialog.oncancel=e=>{e.preventDefault();close()};
dialog.onclick=e=>{if(e.target===dialog&&!dialog.classList.contains('board'))close()};
function open(title,wide=false){
 revision++;
 dialog.className=wide?'board':'';
 const header=node('header'),line=node('div',null,'row'),body=node('section'),footer=node('footer',null,'row');
 line.append(node('strong',title),btn('Close ×',close));
 header.append(line);dialog.replaceChildren(header,body,footer);
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
 return {header,body,footer,line};
}
function field(parent,text,input){
 const l=node('label',text);l.append(input);parent.append(l);return input;
}
function select(options,value,fn){
 const s=node('select');
 for(const v of options){const o=node('option',v);o.value=v;s.append(o)}
 s.value=value;s.onchange=()=>fn(s.value);return s;
}
function range(min,max,value,fn,step=1){
 const s=node('input');Object.assign(s,{type:'range',min,max,step,value});s.oninput=()=>fn(+s.value);return s;
}
function board(w,focus){
 if(!w._M)return;
 const current=entry(w),M=current.M,N=M.small.count;
 const {header,line,body,footer}=open(current.title,true);
 const tools=node('nav'),track=node('div',null,'track'),marker=node('div'),info=node('output'),grid=node('div',null,'grid'),status=node('output');
 const colors=node('div',null,'row'),color=node('input');
 let start=0,len=N,filtered=null,pan=false,tolerance=65,brightness=0,saturation=0,mode='Color',scope='This video',run=0;
 const token=revision;

 function url(e,i){
  const u=new URL('/watch',location.origin);u.searchParams.set('v',e.id);
  for(const key of ['list','index'])if(e.w.dataset[key])u.searchParams.set(key,e.w.dataset[key]);
  u.searchParams.set('t',Math.floor(e.M.time(i))+'s');return u.href;
 }
 function tile(e,i){
  const m=e.M,b=m.bg(m.small,i),a=node('a');
  a.href=url(e,i);a.dataset.idx=i;
  Object.assign(a.style,{aspectRatio:m.small.w+'/'+m.small.h,backgroundImage:'url("'+b.url+'")',backgroundSize:b.size,backgroundPosition:b.pos});
  a.title=e.title+' · '+fmt(m.time(i));a.append(node('time',fmt(m.time(i))));
  a.onwheel=ev=>{if(filtered||ev.ctrlKey||ev.altKey||!ev.deltaY)return;ev.preventDefault();zoom(ev.deltaY<0?2:.5,i)};
  return a;
 }
 function paint(){
  grid.replaceChildren();
  marker.style.left=100*start/N+'%';marker.style.width=100*len/N+'%';
  track.hidden=!!filtered;
  info.textContent=filtered?filtered.length+' matched frames':fmt(M.time(start))+' – '+fmt(M.time(start+len-1))+'  ·  '+len+' of '+N+' frames';
  if(filtered){
   let last;
   for(const [e,i] of filtered){
    if(last!==e.id){const heading=node('h3',e.title);heading.style.gridColumn='1/-1';grid.append(heading);last=e.id}
    grid.append(tile(e,i));
   }
   if(!filtered.length)grid.append(node('p','No matches. Try a wider tolerance or a different color.'));
  }else{
   const fragment=document.createDocumentFragment();
   for(let i=start;i<start+len;i++)fragment.append(tile(current,i));
   grid.append(fragment);
  }
  dialog.scrollTop=0;
 }
 function zoom(factor,center=start+Math.floor(len/2)){
  if(filtered)return;
  len=Math.min(N,Math.max(6,Math.round(len/factor)));
  start=Math.max(0,Math.min(N-len,center-Math.floor(len/2)));paint();
 }
 function reset(){run++;filtered=null;start=0;len=N;status.textContent='';scan.disabled=false;paint()}
 const minus=btn('−',()=>zoom(.5)),plus=btn('+',()=>zoom(2));
 minus.title='Zoom out';plus.title='Zoom in';
 const size=range(86,360,165,n=>grid.style.setProperty('--tile',n+'px'));
 const toggle=btn('Find color',()=>{colors.hidden=!colors.hidden;toggle.setAttribute('aria-pressed',!colors.hidden)});
 tools.append(minus,plus,btn('All frames',reset),info,toggle);
 field(tools,'Size',size);
 const pop=btn('New window',()=>{
  const win=window.open('','_blank','popup,width=1120,height=800');
  if(!win){status.textContent='Allow pop-ups to open a second window.';return}
  win.opener=null;win.document.title=current.title;
  const style=node('style',css.textContent+'body{background:#12151a;color:white;font:14px system-ui;padding:16px}');
  win.document.head.append(style);win.document.body.append(node('h2',current.title),grid.cloneNode(true));
 });
 line.insertBefore(pop,line.lastChild);
 line.insertBefore(btn('Full screen',async()=>{
  try{if(document.fullscreenElement){await document.exitFullscreen();ownFullscreen=false}else{await document.documentElement.requestFullscreen();ownFullscreen=true}}catch{status.textContent='Browser fullscreen unavailable. Use F11.'}
 }),line.lastChild);
 // The native modal fills the viewport. Only request fullscreen on the document.
 header.append(tools,colors,track);track.append(marker);
 track.title='Drag to move the visible time range';
 function move(ev){
  const rect=track.getBoundingClientRect();
  if(len===N&&N>6)len=Math.max(6,Math.round(N/4));
  start=Math.max(0,Math.min(N-len,Math.round(N*(ev.clientX-rect.left)/rect.width-len/2)));paint();
 }
 track.onpointerdown=ev=>{track.setPointerCapture(ev.pointerId);pan=true;move(ev)};
 track.onpointermove=ev=>{if(pan)move(ev)};track.onlostpointercapture=()=>pan=false;
 color.type='color';color.value='#e43636';color.title='Choose a color';
 colors.hidden=true;
 const scan=btn('Search',async()=>{
  const seq=++run,chosen=color.value.match(/[a-f0-9]{2}/gi).map(x=>parseInt(x,16));
  const videos=scope==='This video'?[current]:[...new Map([current,...collect().filter(e=>e.M)].map(e=>[e.id,e])).values()];
  const result=[];let failed=0,done=0;
  scan.disabled=true;
  const cancelled=()=>seq!==run||token!==revision;
  for(const e of videos){
   const count=e.M.small.count;status.textContent='Scanning '+(++done)+' of '+videos.length;
   try{
    for(let i=0;i<count;i++){
     if(cancelled())return;
     const data=await pixels(e.M,i);let hits=0;
     for(let j=0;j<data.length;j+=4){
      const r=data[j],g=data[j+1],b=data[j+2],light=(.2126*r+.7152*g+.0722*b)/2.55;
      const sat=100*(1-Math.min(r,g,b)/Math.max(1,r,g,b));
      if(light<brightness||sat<saturation)continue;
      if(mode==='Dark'?light<=30:mode==='Light'?light>=70:Math.hypot(r-chosen[0],g-chosen[1],b-chosen[2])<=tolerance)hits++;
     }
     if(hits>=8)result.push([e,i]);
     if(i%80===0)await new Promise(r=>setTimeout(r,0));
    }
   }catch{failed++}
  }
  if(cancelled())return;
  filtered=failed===videos.length?null:result;
  status.textContent=failed?failed+' videos could not be fully read. YouTube may restrict image access.':'Checked '+done+' videos';
  scan.disabled=false;paint();
 },'active');
 colors.append(select(['This video','Ready videos'],scope,v=>scope=v),select(['Color','Dark','Light'],mode,v=>{mode=v;color.disabled=v!=='Color'}),color);
 for(const [label,val,max,fn] of [['Tolerance',65,220,v=>tolerance=v],['Min light',0,100,v=>brightness=v],['Min saturation',0,100,v=>saturation=v]]){
  const l=field(colors,label+' '+val,range(0,max,val,v=>{fn(v);l.firstChild.textContent=label+' '+v}));
 }
 colors.append(scan,btn('Clear',reset));
 body.append(grid);footer.append(node('small','Wheel over a frame to zoom · Drag the timeline to pan · Click to play · Esc to close'),status);
 dialog.onkeydown=ev=>{
  if(ev.target.matches('input,select'))return;
  if(ev.key==='+'||ev.key==='=')zoom(2);
  if(ev.key==='-')zoom(.5);
  if(!ev.key.startsWith('Arrow'))return;
  const links=all('a',grid),cols=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  const i=links.indexOf(ev.target),delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:cols,ArrowUp:-cols}[ev.key];
  ev.preventDefault();links[i<0?0:Math.max(0,Math.min(links.length-1,i+delta))]?.focus();
 };
 if(focus!=null)zoom(4,focus);else paint();
}
function mount(){
 for(const w of all('.wvp-wrap[data-v]')){
  const tools=w.querySelector('.wvp-tools');
  if(!tools||tools.querySelector('.fs-view')||!w._M)continue;
  const view=btn('View',()=>board(w),'wvp-more fs-view');
  view.title='Open storyboard · Shift + wheel over a frame to zoom';
  tools.append(view);
  w._g?.addEventListener('wheel',ev=>{
   const a=ev.target.closest('.wvp-c');
   if(!a||!ev.shiftKey)return;
   ev.preventDefault();board(w,a._idx);
  },{passive:false});
 }


}
new MutationObserver(()=>{if(!pending)pending=setTimeout(()=>{pending=0;mount()},220)}).observe(document.body,{childList:true,subtree:true});
let pending;
window.addEventListener('yt-navigate-start',()=>{if(dialog.open)close()});
mount();
})();

} catch(error) {
 const notice=document.createElement('div');
 notice.style.cssText='position:fixed;top:80px;right:10px;background:#222;color:white;padding:10px;z-index:99999;font-size:14px';
 notice.textContent='Frames startup: '+error.message;
 document.body.append(notice);
}
