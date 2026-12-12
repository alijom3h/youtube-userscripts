// ==UserScript==
// @name         YouTube Like Ratio
// @namespace    youtube-like-ratio
// @version      2.0.1
// @description  Shows likes, dislikes and likes-as-%-of-views under every video card: home, subscriptions, channel tabs (Home, Videos, Shorts), search and the watch-page sidebar. Works signed in or signed out.
// @match        https://www.youtube.com/*
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        unsafeWindow
// @connect      returnyoutubedislikeapi.com
// @run-at       document-idle
// ==/UserScript==

// Where the numbers come from:
// 1. Return YouTube Dislike (public API): likes, dislikes (estimated) and views.
// 2. If it has no data yet for a video, or can't be reached, YouTube itself is asked
//    for likes and views (signed-out request, so it works either way). No dislikes then.

(function () {
  'use strict';

  // SETTINGS
  const GOOD = 4;            // ratio chip green at or above this % of views
  const OK = 2;              // yellow at or above this %, grey below
  const SHOW_DISLIKES = true;
  const SHOW_BAR = true;     // green/red bar: likes vs dislikes
  const CACHE_HOURS = 6;     // how long fetched numbers are reused
  const MAX_CACHED = 3000;
  const MAX_PARALLEL = 4;

  const CARD_SELECTOR = [
    'ytd-rich-item-renderer',        // home, subscriptions, channel Videos/Shorts tabs
    'ytd-video-renderer',            // search results
    'ytd-grid-video-renderer',       // older channel grids
    'ytd-compact-video-renderer',    // watch-page sidebar (old layout)
    'ytd-reel-item-renderer',        // older Shorts shelves
    'ytm-shorts-lockup-view-model',  // Shorts shelves in search / channel Home
    'ytm-shorts-lockup-view-model-v2',
    'yt-lockup-view-model',          // new layout cards (search, sidebar, channel Home)
  ].join(', ');

  const CACHE_KEY = 'likeRatioCacheV2';
  const BADGE = 'yt-like-ratio';

  // ---------- styles (follow YouTube's light/dark theme) ----------

  const style = document.createElement('style');
  style.textContent = `
    .${BADGE} {
      display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
      width: fit-content; max-width: 100%; box-sizing: border-box;
      margin: 8px 0 14px; padding: 7px 12px 8px;
      border-radius: 12px; border: 1px solid rgba(0,0,0,.08);
      background: #f2f2f2; color: #0f0f0f;
      font: 500 14px/20px Roboto, Arial, sans-serif;
    }
    html[dark] .${BADGE} { background: #272727; color: #f1f1f1; border-color: rgba(255,255,255,.08); }
    .${BADGE} .ylr-item { display: inline-flex; align-items: center; gap: 5px; font-weight: 700; }
    .${BADGE} .ylr-icon { width: 19px; height: 19px; flex: none; }
    .${BADGE} .ylr-likes .ylr-icon { fill: #2ba640; }
    .${BADGE} .ylr-dislikes .ylr-icon { fill: #ff4e45; }
    .${BADGE} .ylr-dislikes { padding-left: 8px; border-left: 1px solid rgba(128,128,128,.35); }
    .${BADGE} .ylr-ratio {
      padding: 1px 9px; border-radius: 999px;
      font-weight: 700; font-size: 13px; color: #fff; background: #909090;
    }
    .${BADGE} .ylr-ratio.good { background: #2ba640; }
    .${BADGE} .ylr-ratio.ok { background: #f2b600; color: #0f0f0f; }
    .${BADGE} .ylr-bar {
      flex-basis: 100%; height: 4px; border-radius: 2px; overflow: hidden;
      background: #ff4e45;
    }
    .${BADGE} .ylr-bar > i { display: block; height: 100%; width: 0; background: #2ba640; transition: width .3s; }
    .${BADGE}[data-state="loading"] .ylr-num,
    .${BADGE}[data-state="loading"] .ylr-ratio { opacity: .45; }
    .${BADGE}[data-state="loading"] .ylr-bar,
    .${BADGE}[data-state="na"] .ylr-bar { background: rgba(128,128,128,.3); }
    .${BADGE} [hidden] { display: none !important; }
  `;
  document.head.appendChild(style);

  // ---------- cache ----------

  const cache = new Map(Object.entries(GM_getValue(CACHE_KEY, {})));
  let saveTimer = null;

  function saveCacheSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const kept = [...cache.entries()].sort((a, b) => a[1].t - b[1].t).slice(-MAX_CACHED);
      GM_setValue(CACHE_KEY, Object.fromEntries(kept));
    }, 2000);
  }

  const isFresh = (entry) => entry && Date.now() - entry.t < CACHE_HOURS * 3600e3;

  // ---------- fetching ----------

  function fromReturnYouTubeDislike(videoId) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url: 'https://returnyoutubedislikeapi.com/votes?videoId=' + encodeURIComponent(videoId),
        timeout: 10000,
        onload: (r) => {
          if (r.status === 200) {
            try { resolve(JSON.parse(r.responseText)); } catch (e) { reject(new Error('bad data')); }
          } else {
            const err = new Error('HTTP ' + r.status);
            err.status = r.status;
            reject(err);
          }
        },
        onerror: () => reject(new Error('network error')),
        ontimeout: () => reject(new Error('timeout')),
      });
    });
  }

  // Signed-out request in English, so the like count can be read the same way for everyone.
  async function fromYouTube(videoId) {
    const cfg = unsafeWindow.ytcfg;
    const version = (cfg && cfg.get && cfg.get('INNERTUBE_CLIENT_VERSION')) || '2.20251101.00.00';
    const res = await fetch('/youtubei/v1/next?prettyPrint=false', {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        context: { client: { clientName: 'WEB', clientVersion: version, hl: 'en', gl: 'US' } },
        videoId,
      }),
    });
    if (!res.ok) throw new Error('YouTube HTTP ' + res.status);
    const text = await res.text();

    const num = (m) => (m ? Number(m[1].replace(/,/g, '')) : null);
    // "originalViewCount" is sometimes "0", so the "1,234 views" text is read first.
    const views =
      num(/"viewCount":\{"simpleText":"([\d,]+) views?"/.exec(text)) ||
      num(/"originalViewCount":"(\d+)"/.exec(text));
    const likes = num(
      /"accessibilityText":"like this video along with ([\d,]+) other/.exec(text) ||
      /"accessibilityText":"([\d,]+) likes?"/.exec(text)
    ); // null when the creator hides likes
    return { likes, views: views || null };
  }

  async function fetchCounts(videoId) {
    try {
      const d = await fromReturnYouTubeDislike(videoId);
      if (d.viewCount > 0) return { l: d.likes, d: d.dislikes, v: d.viewCount };
      // Zero views means the service hasn't collected this video yet.
    } catch (err) {
      if (err.status === 429) throw err; // too many requests: handled by the queue
      // Unreachable or unknown video: fall through to YouTube.
    }
    const y = await fromYouTube(videoId);
    return { l: y.likes, d: null, v: y.views };
  }

  const queue = [];
  const queued = new Set();
  const failedAt = new Map(); // videoId -> time of last failure
  let active = 0;
  let pausedUntil = 0;

  function request(videoId) {
    if (queued.has(videoId)) return;
    if (Date.now() - (failedAt.get(videoId) || 0) < 60000) return; // retry failures after a minute
    queued.add(videoId);
    queue.push(videoId);
    pump();
  }

  function pump() {
    if (Date.now() < pausedUntil) return;
    while (active < MAX_PARALLEL && queue.length) {
      const videoId = queue.shift();
      active++;
      fetchCounts(videoId)
        .then((counts) => {
          cache.set(videoId, { ...counts, t: Date.now() });
          saveCacheSoon();
        })
        .catch((err) => {
          if (err.status === 429) {
            queue.unshift(videoId); // try again after a pause
            pausedUntil = Date.now() + 15000;
            setTimeout(pump, 15000);
            return 'retry';
          }
          failedAt.set(videoId, Date.now());
        })
        .then((result) => {
          active--;
          if (result !== 'retry') queued.delete(videoId);
          renderAllFor(videoId);
          pump();
        });
    }
  }

  // ---------- badge ----------

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const THUMB_UP = 'M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z';
  const THUMB_DOWN = 'M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm4 0v12h4V3h-4z';

  function el(tag, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function icon(path) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'ylr-icon');
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', path);
    svg.appendChild(p);
    return svg;
  }

  // Built with DOM calls, not innerHTML: YouTube blocks innerHTML strings (Trusted Types).
  function buildBadge() {
    const badge = el('div', BADGE);
    const likes = el('span', 'ylr-item ylr-likes');
    likes.append(icon(THUMB_UP), el('span', 'ylr-num'));
    const dislikes = el('span', 'ylr-item ylr-dislikes');
    dislikes.append(icon(THUMB_DOWN), el('span', 'ylr-num'));
    const ratio = el('span', 'ylr-ratio');
    const bar = el('div', 'ylr-bar');
    bar.appendChild(el('i'));
    badge.append(likes, dislikes, ratio, bar);
    return badge;
  }

  const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
  const full = (n) => n.toLocaleString('en');

  function setText(node, text) {
    if (node.textContent !== text) node.textContent = text;
  }

  function render(badge) {
    const e = cache.get(badge.dataset.videoId);
    const likesNum = badge.querySelector('.ylr-likes .ylr-num');
    const dislikesBox = badge.querySelector('.ylr-dislikes');
    const dislikesNum = dislikesBox.querySelector('.ylr-num');
    const ratio = badge.querySelector('.ylr-ratio');
    const bar = badge.querySelector('.ylr-bar');
    const fill = bar.firstChild;

    // A failed fetch shows "n/a" instead of loading forever (retried after a minute).
    if (!e && failedAt.has(badge.dataset.videoId)) {
      badge.dataset.state = 'na';
      setText(likesNum, 'n/a');
      dislikesBox.hidden = true;
      setText(ratio, 'n/a');
      if (ratio.className !== 'ylr-ratio') ratio.className = 'ylr-ratio';
      bar.hidden = true;
      if (badge.title !== 'Could not load the numbers. Trying again soon.') badge.title = 'Could not load the numbers. Trying again soon.';
      return;
    }

    const hasLikes = e && e.l != null;
    const hasDislikes = e && e.d != null;
    badge.dataset.state = !e ? 'loading' : hasLikes ? 'ok' : 'na';

    setText(likesNum, !e ? '…' : hasLikes ? compact.format(e.l) : 'hidden');
    setText(dislikesNum, hasDislikes ? compact.format(e.d) : '…');
    dislikesBox.hidden = !SHOW_DISLIKES || (e && !hasDislikes);

    let ratioText = '…', ratioClass = 'ylr-ratio';
    if (e) {
      if (hasLikes && e.v) {
        const pct = (e.l / e.v) * 100;
        ratioText = `${pct.toFixed(pct < 1 ? 2 : 1)}%`;
        if (pct >= GOOD) ratioClass += ' good';
        else if (pct >= OK) ratioClass += ' ok';
      } else {
        ratioText = 'n/a';
      }
    }
    setText(ratio, ratioText);
    if (ratio.className !== ratioClass) ratio.className = ratioClass;

    bar.hidden = !SHOW_BAR || (e && !(hasLikes && hasDislikes));
    const total = hasLikes && hasDislikes ? e.l + e.d : 0;
    fill.style.width = total ? `${(e.l / total) * 100}%` : '0';

    const lines = [];
    if (hasLikes) lines.push(`Likes: ${full(e.l)}`);
    if (hasDislikes) lines.push(`Dislikes: ${full(e.d)} (estimated by Return YouTube Dislike)`);
    if (e && e.v) lines.push(`Views: ${full(e.v)}`);
    if (hasLikes && e.v) lines.push(`Likes are ${ratioText} of views`);
    if (e && !hasLikes) lines.push('Like count hidden or unavailable');
    const title = lines.join('\n') || 'Loading…';
    if (badge.title !== title) badge.title = title;
  }

  function renderAllFor(videoId) {
    document.querySelectorAll(`.${BADGE}[data-video-id="${CSS.escape(videoId)}"]`).forEach(render);
  }

  function videoIdFromCard(card) {
    const link = card.querySelector('a[href*="/watch?v="], a[href*="/shorts/"]');
    if (!link) return null;
    const url = new URL(link.href, location.origin);
    if (url.pathname.startsWith('/shorts/')) return url.pathname.split('/')[2] || null;
    if (url.searchParams.has('list')) return null; // mixes and playlists, not single videos
    return url.searchParams.get('v');
  }

  // Only fetch for cards that are on (or close to) the screen.
  function isNearScreen(card) {
    const r = card.getBoundingClientRect();
    return r.height > 0 && r.bottom > -400 && r.top < window.innerHeight + 400;
  }

  function scan() {
    for (const card of document.querySelectorAll(CARD_SELECTOR)) {
      // Some card types sit inside others; only handle the outermost one.
      if (card.parentElement && card.parentElement.closest(CARD_SELECTOR)) continue;

      const videoId = videoIdFromCard(card);
      let badge = card.querySelector(`:scope > .${BADGE}`);
      if (!videoId) {
        if (badge) badge.remove();
        continue;
      }
      if (!badge) {
        badge = buildBadge();
        card.appendChild(badge);
      }
      // YouTube reuses cards for different videos, so the badge must follow the card's video.
      if (badge.dataset.videoId !== videoId) badge.dataset.videoId = videoId;
      render(badge);
      if (!isFresh(cache.get(videoId)) && isNearScreen(card)) request(videoId);
    }
  }

  let scanTimer = null;
  function scanSoon() {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(scan, 300);
  }

  new MutationObserver(scanSoon).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('yt-navigate-finish', scanSoon);
  window.addEventListener('scroll', scanSoon, { passive: true });
  scan();
})();
