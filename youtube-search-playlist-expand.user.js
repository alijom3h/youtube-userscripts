// ==UserScript==
// @name         YouTube - Expand playlists in search results
// @namespace    xgx-youtube
// @version      1.1.0
// @description  Expand playlists in search results, channels and other YouTube feeds.
// @updateURL    https://raw.githubusercontent.com/alijom3h/youtube-userscripts/main/youtube-search-playlist-expand.user.js
// @downloadURL  https://raw.githubusercontent.com/alijom3h/youtube-userscripts/main/youtube-search-playlist-expand.user.js
// @match        https://www.youtube.com/*
// @grant        none
// @run-at       document-idle
// @noframes
// ==/UserScript==
(function () {
  'use strict';
  if (window.top !== window.self || window.__xplLoaded) return;
  window.__xplLoaded = true;

  /* ---------- small helpers ---------- */
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const walk = (o, k, acc = []) => { if (o && typeof o === 'object') for (const x in o) { if (x === k) acc.push(o[x]); else walk(o[x], k, acc); } return acc; };
  const txt = t => !t ? '' : t.simpleText || t.content || (t.runs ? t.runs.map(r => r.text).join('') : '');
  const OPEN_KEY = 'xplOpen';
  const openSet = new Set((() => { try { return JSON.parse(sessionStorage.getItem(OPEN_KEY)) || []; } catch (e) { return []; } })());
  const saveOpen = () => { try { sessionStorage.setItem(OPEN_KEY, JSON.stringify([...openSet].slice(-50))); } catch (e) {} };

  const css = el('style');
  css.textContent = `
.xpl-h{display:flex!important;align-items:flex-start;gap:10px}
.xpl-h > :not(.xpl-tg){flex:1;min-width:0}
.xpl-tg{flex:none;width:28px;height:28px;margin:0;padding:0;border:0;border-radius:50%;cursor:pointer;background:#3ea6ff;color:#0f0f0f;font:700 20px/28px Roboto,Arial,sans-serif;text-align:center;position:relative;z-index:2}
.xpl-tg:hover{filter:brightness(1.15)}
.xpl-tg.open{background:rgba(128,128,128,.35);color:var(--yt-spec-text-primary,#f1f1f1)}
.xpl-tg.busy{opacity:.6;cursor:progress}
.xpl-box{display:block;box-sizing:border-box;width:100%;min-width:0;grid-column:1/-1;flex:0 0 100%;margin:-4px 0 22px;padding:10px 0 6px 14px;border-left:3px solid #3ea6ff;color:var(--yt-spec-text-primary,#f1f1f1);font-family:Roboto,Arial,sans-serif}
.xpl-head,.xpl-foot{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px;color:var(--yt-spec-text-secondary,#aaa);margin:0 0 10px}
.xpl-foot{margin:4px 0 2px}
.xpl-btn{cursor:pointer;border:0;border-radius:16px;padding:6px 14px;font:500 13px Roboto,Arial,sans-serif;background:rgba(128,128,128,.25);color:var(--yt-spec-text-primary,#f1f1f1)}
.xpl-btn:hover{background:rgba(128,128,128,.4)}
.xpl-item{display:block;margin:0 0 6px}
.xpl-row{display:flex;gap:12px;align-items:flex-start}
.xpl-n{flex:none;width:28px;padding-top:30px;text-align:center;font-size:13px;color:var(--yt-spec-text-secondary,#aaa)}
.xpl-th{flex:none;position:relative;display:block;width:168px;height:94px;border-radius:8px;overflow:hidden;background:rgba(128,128,128,.2)}
.xpl-th img{width:100%;height:100%;object-fit:cover;display:block}
.xpl-th b{position:absolute;right:4px;bottom:4px;padding:1px 4px;border-radius:4px;background:rgba(0,0,0,.8);color:#fff;font:500 12px/16px Roboto,Arial,sans-serif}
.xpl-meta{min-width:0;flex:1}
.xpl-t{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:var(--yt-spec-text-primary,#f1f1f1);font:500 15px/21px Roboto,Arial,sans-serif;text-decoration:none}
.xpl-t:hover{text-decoration:underline}
.xpl-s{margin-top:4px;font-size:12px;color:var(--yt-spec-text-secondary,#aaa)}
.xpl-msg{font-size:13px;color:var(--yt-spec-text-secondary,#aaa);margin:2px 0 8px}
`;
  document.head.append(css);

  /* ---------- reading a playlist's videos ---------- */
  async function post(ep, body) {
    const ctx = window.ytcfg && window.ytcfg.data_ && window.ytcfg.data_.INNERTUBE_CONTEXT;
    if (!ctx) throw new Error('no context');
    for (const cred of ['same-origin', 'omit']) {
      try {
        const r = await fetch('/youtubei/v1/' + ep + '?prettyPrint=false', { method: 'POST', credentials: cred, headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ context: ctx }, body)) });
        if (r.ok) return await r.json();
      } catch (e) {}
    }
    throw new Error('request failed');
  }

  function fromBrowse(j) {
    const items = [];
    for (const l of walk(j, 'lockupViewModel')) {
      const id = l.contentId;
      if (!id || !/^[\w-]{11}$/.test(id) || (l.contentType && l.contentType !== 'LOCKUP_CONTENT_TYPE_VIDEO')) continue;
      const m = (l.metadata && l.metadata.lockupMetadataViewModel) || {};
      const rows = (m.metadata && m.metadata.contentMetadataViewModel && m.metadata.contentMetadataViewModel.metadataRows) || [];
      const channel = [], info = [];
      for (const r of rows) {                                       // one line is the channel, the other is views and age
        const parts = (r.metadataParts || []).map(p => txt(p.text)).filter(Boolean);
        (parts.some(isStat) ? info : channel).push(...parts);
      }
      if (info[0] && /^[\d.,]+\s*[KMB]?$/i.test(info[0])) info[0] += ' views';
      const badge = walk(l.contentImage, 'thumbnailBadgeViewModel').map(b => b.text).filter(Boolean);
      items.push({ id, title: txt(m.title), channel: channel.join(', '), info: info.join(' · '), len: badge.find(b => /\d:\d\d/.test(b)) || badge[0] || '' });
    }
    return { items, next: nextToken(j) };
  }
  const isStat = s => /^[\d.,]+\s*[KMB]?(\s*views?)?$/i.test(s) || /\bago\b|\bviews?\b|^Streamed|^Premiered|watching/i.test(s);

  // the "more videos" link sits in the same list as the videos (other links on the page are for other sections)
  function nextToken(j) {
    let tok = null;
    (function find(o) {
      if (tok || !o || typeof o !== 'object') return;
      if (Array.isArray(o) && o.some(x => x && x.lockupViewModel)) {
        const c = o.find(x => x && (x.continuationItemViewModel || x.continuationItemRenderer));
        if (c) { tok = walk(c, 'token').find(s => typeof s === 'string' && s.length > 30) || null; if (tok) return; }
      }
      for (const k in o) find(o[k]);
    })(j);
    return tok;
  }

  function fromNext(j) {
    const items = walk(j, 'playlistPanelVideoRenderer').filter(v => v.videoId).map(v => ({
      id: v.videoId, title: txt(v.title), channel: txt(v.shortBylineText) || txt(v.longBylineText), info: '', len: txt(v.lengthText)
    }));
    return { items, next: null };
  }

  async function fetchPage(list, token) {
    if (/^RD/.test(list)) return fromNext(await post('next', { playlistId: list }));   // mixes only open through the player
    let r = null;
    try { r = fromBrowse(await post('browse', token ? { continuation: token } : { browseId: 'VL' + list })); } catch (e) {}
    if (!token && (!r || !r.items.length)) r = fromNext(await post('next', { playlistId: list }));
    return r || { items: [], next: null };
  }

  /* ---------- opening a video of the playlist ---------- */
  function openVideo(ev, id, list, n) {
    if (ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;   // new tab etc: leave it to the browser
    ev.preventDefault(); ev.stopPropagation();
    const before = location.href;
    const url = '/watch?v=' + id + '&list=' + list + '&index=' + n;
    try {
      const ep = { commandMetadata: { webCommandMetadata: { url, webPageType: 'WEB_PAGE_TYPE_WATCH', rootVe: 3832 } }, watchEndpoint: { videoId: id, playlistId: list, index: n - 1 } };
      document.querySelector('ytd-app').dispatchEvent(new CustomEvent('yt-navigate', { detail: { endpoint: ep }, bubbles: true, composed: true }));
    } catch (e) {}
    setTimeout(() => { if (location.href === before) location.href = url; }, 800);
  }

  /* ---------- one expanded playlist ---------- */
  const cache = new Map();   // list id -> { items, next }

  function itemEl(v, n, list) {
    const it = el('div', 'xpl-item');
    it.dataset.wvpId = v.id; it.dataset.wvpList = list; it.dataset.wvpIndex = n;   // "Whole video in one picture" adds its strip here
    const href = '/watch?v=' + v.id + '&list=' + list + '&index=' + n;
    const row = el('div', 'xpl-row');
    const th = el('a', 'xpl-th'); th.href = href;
    const img = el('img'); img.loading = 'lazy'; img.alt = ''; img.src = 'https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg';
    th.append(img); if (v.len) th.append(el('b', '', v.len));
    const meta = el('div', 'xpl-meta');
    const t = el('a', 'xpl-t', v.title || v.id); t.href = href; t.title = v.title || '';
    meta.append(t, el('div', 'xpl-s', [v.channel, v.info].filter(Boolean).join(' · ')));
    row.append(el('span', 'xpl-n', String(n)), th, meta);
    for (const a of [th, t]) a.addEventListener('click', e => openVideo(e, v.id, list, n));
    it.append(row);
    return it;
  }

  function renderBox(box) {
    const list = box.dataset.list, d = cache.get(list);
    const listEl = box._list, have = listEl.children.length;
    for (let i = have; i < d.items.length; i++) listEl.append(itemEl(d.items[i], i + 1, list));
    const count = d.items.length + (d.next ? '+' : '') + ' video' + (d.items.length === 1 ? '' : 's');
    box._count.textContent = d.items.length ? 'Showing ' + count + ' from this playlist' : '';
    box._more.style.display = d.next ? '' : 'none';
    box._more.textContent = 'Load ' + 100 + ' more';
    box._msg.textContent = d.items.length ? '' : 'No videos could be loaded for this playlist.';
  }

  async function loadMore(box) {
    const list = box.dataset.list, d = cache.get(list);
    if (!d || !d.next || box._busy) return;
    box._busy = true; box._more.textContent = 'Loading\u2026';
    try { const r = await fetchPage(list, d.next); d.items.push(...r.items); d.next = r.items.length ? r.next : null; }
    catch (e) { box._msg.textContent = 'Could not load more videos. Try again.'; }
    box._busy = false;
    if (box.isConnected) renderBox(box);
  }

  function makeBox(list) {
    const box = el('div', 'xpl-box'); box.dataset.list = list;
    const head = el('div', 'xpl-head'), count = el('span'), hide1 = el('button', 'xpl-btn', '\u2212 Hide videos');
    head.append(count, hide1);
    const msg = el('div', 'xpl-msg'), listEl = el('div', 'xpl-list');
    const foot = el('div', 'xpl-foot'), more = el('button', 'xpl-btn', 'Load more'), hide2 = el('button', 'xpl-btn', '\u2212 Hide videos');
    foot.append(more, hide2);
    box.append(head, msg, listEl, foot);
    Object.assign(box, { _count: count, _msg: msg, _list: listEl, _more: more });
    for (const b of [hide1, hide2]) b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); collapse(list, b === hide2); });
    more.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); loadMore(box); });
    return box;
  }

  const lockups = () => [...document.querySelectorAll('yt-lockup-view-model, ytd-playlist-renderer, ytd-grid-playlist-renderer, ytd-radio-renderer')];
  function listOf(lk) {
    if (lk.closest('ytd-playlist-video-renderer, ytd-playlist-panel-video-renderer')) return null;
    if (lk.matches('yt-lockup-view-model') && !lk.closest('ytd-search') &&
        !lk.querySelector('a[href*="/playlist?"], yt-collection-thumbnail-view-model, yt-collections-stack, .ytCollectionThumbnailViewModelHost')) return null;
    for (const a of lk.querySelectorAll('a[href*="list="]')) {
      if (a.closest('.wvp-wrap,.xpl-box')) continue;
      try { const l = new URL(a.href, location.origin).searchParams.get('list'); if (l) return l; } catch (e) {}
    }
    return null;
  }
  const findLockup = list => lockups().find(lk => listOf(lk) === list);

  async function expand(lk, list) {
    const btn = lk.querySelector('.xpl-tg');
    openSet.add(list); saveOpen();
    let box = lk.nextElementSibling;
    if (!(box && box.classList.contains('xpl-box') && box.dataset.list === list)) { box = makeBox(list); lk.after(box); }
    if (btn) { btn.textContent = '\u2212'; btn.title = 'Hide the videos of this playlist'; btn.classList.add('open'); }
    if (!cache.has(list)) {
      if (btn) btn.classList.add('busy');
      box._msg.textContent = 'Loading videos\u2026'; box._more.style.display = 'none';
      try { cache.set(list, await fetchPage(list)); }
      catch (e) { if (box.isConnected) box._msg.textContent = 'Could not load this playlist. Press \u2212 then + to try again.'; if (btn) btn.classList.remove('busy'); return; }
      if (btn) btn.classList.remove('busy');
      if (!openSet.has(list) || !box.isConnected) return;
    }
    renderBox(box);
  }

  function collapse(list, keepInView) {
    openSet.delete(list); saveOpen();
    const lk = findLockup(list);
    document.querySelectorAll('.xpl-box').forEach(b => { if (b.dataset.list === list) b.remove(); });
    if (lk) {
      const btn = lk.querySelector('.xpl-tg');
      if (btn) { btn.textContent = '+'; btn.title = 'Show the videos of this playlist'; btn.classList.remove('open'); }
      if (keepInView && lk.getBoundingClientRect().top < 60) lk.scrollIntoView({ block: 'start' });
    }
  }

  /* ---------- adding the + / − buttons ---------- */
  function scan() {
    const seen = new Set();
    for (const lk of lockups()) {
      const list = listOf(lk);
      if (!list) {
        lk.querySelector('.xpl-tg')?.remove();
        continue;
      }
      seen.add(lk);
      let btn = lk.querySelector('.xpl-tg');
      if (btn && btn.dataset.list !== list) { btn.remove(); btn = null; }
      if (!btn) {
        const h = lk.querySelector('h3, #meta, #details');
        if (!h) continue;
        btn = el('button', 'xpl-tg', '+'); btn.type = 'button'; btn.dataset.list = list; btn.title = 'Show the videos of this playlist';
        const stop = e => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); };
        for (const t of ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend']) btn.addEventListener(t, e => { e.stopPropagation(); });
        btn.addEventListener('click', e => { stop(e); if (btn.classList.contains('busy')) return; if (openSet.has(btn.dataset.list)) collapse(btn.dataset.list); else expand(lk, btn.dataset.list); });
        h.classList.add('xpl-h'); h.prepend(btn);
      }
      const box = lk.nextElementSibling, hasBox = box && box.classList.contains('xpl-box');
      if (hasBox && box.dataset.list !== list) box.remove();
      if (openSet.has(list) && !(hasBox && box.dataset.list === list)) expand(lk, list);
      else if (!openSet.has(list) && btn.classList.contains('open')) { btn.textContent = '+'; btn.classList.remove('open'); }
    }
    document.querySelectorAll('.xpl-box').forEach(b => { const p = b.previousElementSibling; if (!p || !seen.has(p) || listOf(p) !== b.dataset.list) b.remove(); });
  }

  let timer;
  const later = () => { clearTimeout(timer); timer = setTimeout(scan, 200); };
  new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('yt-navigate-finish', () => { scan(); later(); });
  scan();
})();
