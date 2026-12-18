// ==UserScript==
// @name         YouTube - Whole video in one picture (search results)
// @namespace    xgx-youtube
// @version      3.0.1
// @description  Preview scenes, compare videos, search captions, hide unwanted content and find similar videos across YouTube.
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
    const host = dialog.open ? dialog : document.body;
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

  const selected = new Map();
  const button = (label, action) => {
    const b = el('button','wvp-btn',label);
    b.type = 'button';
    b.onclick = e => { e.preventDefault(); e.stopPropagation(); action(); };
    return b;
  };
  function details(r,id) {
    const title = r.querySelector('.xpl-t,#video-title,h3 a,h3, #video-title-link,a[href*="/shorts/"][title]');
    const channel = r.querySelector('#channel-name a,a[href^="/@"],a[href^="/channel/"],.xpl-s');
    return {id,title:title?.textContent.trim() || title?.title || r.querySelector('a[aria-label]')?.getAttribute('aria-label') || id,
      channel:channel?.textContent.trim().split(' · ')[0] || ''};
  }
  function actions(r,w,id) {
    const area = el('div','wvp-actions');
    const add = button('Compare', () => {
      if (selected.has(id)) selected.delete(id);
      else if (selected.size === 3) return research('Remove a video to compare another one.');
      else selected.set(id,details(r,id));
      sync();
    });
    add.dataset.pick = id;
    const similar = button('Similar ↗', () => {
      const {title} = details(r,id);
      const query = title.replace(/#[^\s]+/g,'').split(/\s+[|•]\s+/)[0].trim();
      window.open('/results?search_query=' + encodeURIComponent(query || title),'_blank','noopener');
    });
    similar.title = 'Search YouTube using this video title';
    area.append(add,similar,button('Hide', () => filters(details(r,id))));
    w.append(area);
    mark(add);
  }
  function mark(b) {
    const yes = selected.has(b.dataset.pick);
    b.textContent = yes ? '✓ Added' : 'Compare';
    b.classList.toggle('on',yes);
    b.setAttribute('aria-pressed',yes);
  }
  function sync() {
    document.querySelectorAll('[data-pick]').forEach(mark);
    researchBtn.textContent = 'Research' + (selected.size ? ' · ' + selected.size + '/3' : '');
    filterBtn.classList.toggle('on',!!(S.shorts || S.watched || S.recs || S.words || S.channels || S.blocked?.length));
  }
  const dialog = el('dialog','wvp-dialog');
  document.body.append(dialog);
  dialog.addEventListener('keydown',e => e.stopPropagation());
  dialog.onclose = () => { hidePop(true); if (pop) document.body.append(pop); dialog.replaceChildren(); };
  function openPanel(title,wide) {
    hidePop(true);
    if (pop) document.body.append(pop);
    dialog.replaceChildren();
    dialog.classList.toggle('wide',wide);
    const head = el('div','wvp-actions');
    head.append(el('strong','',title),button('Close',()=>dialog.close()));
    dialog.append(head);
    if (!dialog.open) dialog.showModal();
  }
  const split = value => (value || '').toLowerCase().split(/[,،\n]/).map(s=>s.trim()).filter(Boolean);
  function filters(video) {
    openPanel('Hide unwanted content',false);
    const draft = {...S,blocked:[...(S.blocked || [])]};
    const apply = () => { Object.assign(S,draft); save(); sync(); scan(); dialog.close(); };
    if (video) {
      dialog.append(el('p','',video.title),button('Hide this video',()=>{
        draft.blocked.push(video.id); apply();
      }));
      if (video.channel) dialog.append(button('Hide '+video.channel,()=>{
        draft.channels = [draft.channels,video.channel].filter(Boolean).join(', '); apply();
      }));
    }
    for (const [key,label] of [['shorts','Shorts'],['watched','Watched videos (90% or more)'],['recs','Watch page recommendations']]) {
      const row = el('label'), box = el('input');
      box.type = 'checkbox'; box.checked = !!draft[key];
      box.onchange = () => draft[key] = box.checked;
      row.append(box,' '+label); dialog.append(row);
    }
    for (const [key,label] of [['words','Title keywords'],['channels','Channel names']]) {
      const row = el('label','',label), field = el('input');
      field.type = 'text'; field.placeholder = 'Separate with commas'; field.value = draft[key] || '';
      field.oninput = () => draft[key] = field.value.trim();
      row.append(field); dialog.append(row);
    }
    const foot = el('div','wvp-actions');
    const saveBtn = button('Apply filters',apply);
    saveBtn.classList.add('on');
    foot.append(saveBtn,button('Reset all',()=>{
      Object.assign(draft,{shorts:false,watched:false,recs:false,words:'',channels:'',blocked:[]}); apply();
    }));
    if (draft.blocked.length) foot.append(button('Restore hidden videos ('+draft.blocked.length+')',()=>{
      draft.blocked=[]; apply();
    }));
    dialog.append(foot);
  }
  function hidden(r,id) {
    if (S.blocked?.includes(id)) return true;
    if (S.shorts && (r.matches('ytd-reel-item-renderer,ytm-shorts-lockup-view-model') || r.querySelector('a[href*="/shorts/"]'))) return true;
    if (S.recs && r.closest('#related,ytd-watch-next-secondary-results-renderer')) return true;
    if (S.watched) {
      const progress = r.querySelector('ytd-thumbnail-overlay-resume-playback-renderer #progress,[class*="ProgressBarHostWatchedProgressBarSegment"],.wp-fill');
      if (parseFloat(progress?.style.width)>=90 || r.querySelector('.wp-label')?.textContent.includes('✓')) return true;
    }
    if (!S.words && !S.channels) return false;
    const {title,channel} = details(r,id);
    return split(S.words).some(s=>title.toLowerCase().includes(s)) || split(S.channels).includes(channel.toLowerCase());
  }

  // Captions are requested only after the user searches, never sent to another service.
  const transcripts = new Map();
  async function captions(id) {
    if (transcripts.has(id)) return transcripts.get(id);
    const context = window.ytcfg?.data_?.INNERTUBE_CONTEXT;
    if (!context) throw Error();
    // Use the same timestamped transcript panel as the desktop watch page.
    let lines = [];
    try {
      if (!/^[\w-]{11}$/.test(id)) throw Error();
      const params = btoa('\xaa\x09\x0f\x0a\x0b' + id + '\x18\x04');
      const response = await fetch('/youtubei/v1/get_panel?prettyPrint=false', {
        method:'POST', headers:{'content-type':'application/json'},
        body:JSON.stringify({context, panelId:'PAmodern_transcript_view', params})
      });
      if (response.ok) {
        const visit = obj => {
          if (!obj || typeof obj !== 'object') return;
          const item = obj.timelineItemViewModel;
          if (item?.timestamp && Array.isArray(item.contentItems)) {
            const time = item.timestamp.split(':').reduce((n,x)=>60*n+Number(x),0);
            const text = item.contentItems.map(x=>x.transcriptSegmentViewModel?.simpleText).filter(Boolean).join(' ').trim();
            if (text && Number.isFinite(time)) lines.push({time,text});
            return;
          }
          Object.values(obj).forEach(visit);
        };
        visit(await response.json());
      }
    } catch { /* Older layouts may only expose player caption tracks. */ }
    if (!lines.length) lines = await playerCaptions(id,context);
    if (!lines.length) throw Error();
    if (transcripts.size >= 12) transcripts.delete(transcripts.keys().next().value);
    transcripts.set(id,lines);
    return lines;
  }
  async function playerCaptions(id,context) {
    const response = await fetch('/youtubei/v1/player?prettyPrint=false',{
      method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({context,videoId:id})
    });
    const tracks = (await response.json()).captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
    const track = tracks.find(t=>t.languageCode === document.documentElement.lang) || tracks[0];
    if (!track) throw Error();
    const url = new URL(track.baseUrl,location.origin);
    if (url.origin !== location.origin) throw Error();
    url.searchParams.set('fmt','json3');
    const data = await (await fetch(url)).json();
    return data.events.filter(e=>e.segs).map(e=>({time:e.tStartMs/1000,text:e.segs.map(s=>s.utf8).join('').trim()})).filter(e=>e.text);
  }
  async function matches(box,id,query) {
    const out = el('div','wvp-hits','Searching…');
    box.replaceChildren(out);
    try {
      const lines = await captions(id);
      out.textContent = '';
      for (let i=0; i<lines.length; i++) {
        const line = {...lines[i]};
        // A spoken phrase can span multiple adjacent caption cues.
        const first = line.text.length;
        for (let j=i+1; j<lines.length && j<i+5 && line.text.length < first+query.length; j++) {
          if (lines[j].time - lines[j-1].time > 8 || line.text.toLowerCase().includes(query)) break;
          line.text += ' ' + lines[j].text;
        }
        const start = line.text.toLowerCase().indexOf(query);
        if (start < 0 || start >= first) continue;
        const link = el('a','',fmt(line.time)+' · '+line.text);
        link.href = '/watch?v='+id+'&t='+Math.floor(line.time)+'s';
        link.target = '_blank'; link.rel = 'noopener';
        out.append(link);
      }
      if (!out.childElementCount) out.textContent = 'No matches';
    } catch { out.textContent = 'Captions unavailable'; }
  }
  function research(message) {
    openPanel('Visual Research Mode',true);
    if (message) dialog.append(el('p','',message));
    if (!selected.size) {
      dialog.append(el('p','','Choose Compare under up to three videos, then open Research here.'));
      return;
    }
    const controls = el('div','wvp-actions');
    const input = el('input');
    input.type = 'search'; input.placeholder = 'Search captions across these videos';
    input.setAttribute('aria-label',input.placeholder);
    const search = () => {
      const q = input.value.trim().toLowerCase();
      for (const box of dialog.querySelectorAll('[data-hits]')) {
        if (q) matches(box,box.dataset.hits,q);
        else box.replaceChildren();
      }
    };
    input.onkeydown = e => { if (e.key === 'Enter') search(); };
    controls.append(input,button('Search',search),button('Clear selection',()=>{
      selected.clear(); sync(); dialog.close();
    }));
    const options = el('div','wvp-actions');
    for (const b of bar.querySelectorAll('[data-n],[data-mode-wvp]')) {
      const copy = button(b.textContent,()=>{ b.click(); update(); });
      copy._source = b;
      options.append(copy);
    }
    function update() {
      for (const b of options.children) b.classList.toggle('on',b._source.classList.contains('on'));
    }
    update();
    const grid = el('div','wvp-columns');
    dialog.append(options,controls,grid);
    for (const v of selected.values()) {
      const col = el('section'), title = el('a','',v.title);
      title.href = '/watch?v='+v.id; title.target='_blank'; title.rel='noopener';
      const hits = el('div'); hits.dataset.hits = v.id;
      const head = el('div','wvp-actions');
      head.append(title,button('Remove',()=>{selected.delete(v.id); sync(); research();}));
      col.append(head,el('small','',v.channel + ' '),el('small','wvp-duration'),hits); grid.append(col);
      build(col,v.id,{},true,true);
    }
  }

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
    if (!fixed) actions(r,w,id);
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
  for (const [mode,label] of [['smart','Smart'],['unique','Unique only']]) {
    const b = button(label,()=>{
      S.mode = S.mode === mode ? '' : mode;
      bar.querySelector('[data-n="' + S.frames + '"]').click();
    });
    b.dataset.modeWvp = mode;
    b.title = mode === 'smart' ? 'Favor scene changes across the video. Click again for regular spacing.' : 'Skip similar pictures across the video. Click again for regular spacing.';
    bar.append(b);
  }
  const researchBtn = button('Research',()=>research());
  const filterBtn = button('Filters',()=>filters());
  bar.append(researchBtn,filterBtn,fold);
  sync();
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
    for (const b of bar.querySelectorAll('[data-mode-wvp]')) {
      b.hidden = !S.on || S.fold;
      b.classList.toggle('on',S.mode === b.dataset.modeWvp);
      b.setAttribute('aria-pressed',S.mode === b.dataset.modeWvp);
    }
    researchBtn.hidden = !S.on || S.fold;
    filterBtn.hidden = S.on && S.fold;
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
    document.documentElement.classList.toggle('wvp-hide-shorts',!!S.shorts);
    for (const r of document.querySelectorAll(cards)) {
      if (r.parentElement?.closest(cards) && !r.dataset.wvpId) continue;
      const w = r.querySelector(':scope > .wvp-wrap');
      const [video, params] = identify(r);
      const hide = !!hidden(r,video);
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
  window.addEventListener('yt-navigate-start', () => { if (dialog.open) dialog.close(); hidePop(true); tray.replaceChildren(); });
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
