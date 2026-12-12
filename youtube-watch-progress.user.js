// ==UserScript==
// @name         YouTube Watch Progress
// @namespace    youtube-watch-progress
// @version      1.0
// @description  Shows a clear red progress bar and a % badge on every video you've watched: home, subscriptions, channel tabs (Home, Videos, Shorts), search and the watch-page sidebar. Also tracks Shorts, which YouTube doesn't.
// @match        https://www.youtube.com/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @run-at       document-idle
// ==/UserScript==

// Two sources are combined, and the higher one is shown:
// 1. YouTube's own thin red bar (your watch history, any device, regular videos only).
// 2. This script's own record of what you watch in this browser (works for Shorts too).

(function () {
  'use strict';

  // SETTINGS
  const MIN_PERCENT = 1;     // don't mark videos watched less than this
  const WATCHED_AT = 90;     // at or above this, show "✓ Watched"
  const BAR_HEIGHT = 6;      // px (YouTube's own bar is about 3px)
  const MAX_REMEMBERED = 5000;

  const CARD_SELECTOR = [
    'ytd-rich-item-renderer',        // home, subscriptions, channel Videos/Shorts tabs
    'ytd-video-renderer',            // search results
    'ytd-grid-video-renderer',       // older channel grids
    'ytd-compact-video-renderer',    // watch-page sidebar (old layout)
    'ytd-reel-item-renderer',        // older Shorts shelves
    'ytm-shorts-lockup-view-model',  // Shorts shelves in search / channel Home
    'ytm-shorts-lockup-view-model-v2',
    'yt-lockup-view-model',          // new layout cards (sidebar, channel Home)
  ].join(', ');

  const STORE_KEY = 'watchProgress';
  const OVERLAY_CLASS = 'yt-watch-progress';

  // ---------- stored progress: videoId -> [percent, lastUpdated] ----------

  let progress = GM_getValue(STORE_KEY, {});
  let saveTimer = null;

  function saveNow() {
    clearTimeout(saveTimer);
    saveTimer = null;
    let entries = Object.entries(progress);
    if (entries.length > MAX_REMEMBERED) {
      entries = entries.sort((a, b) => a[1][1] - b[1][1]).slice(-MAX_REMEMBERED);
      progress = Object.fromEntries(entries);
    }
    GM_setValue(STORE_KEY, progress);
  }

  function saveSoon() {
    if (!saveTimer) saveTimer = setTimeout(saveNow, 3000);
  }

  // Watching in another tab updates this one.
  GM_addValueChangeListener(STORE_KEY, (name, oldValue, newValue, remote) => {
    if (!remote || !newValue) return;
    for (const [id, entry] of Object.entries(newValue)) {
      if (!progress[id] || entry[0] > progress[id][0]) progress[id] = entry;
    }
    scanSoon();
  });

  // ---------- tracking what you watch ----------

  function pageVideoId() {
    if (location.pathname === '/watch') return new URLSearchParams(location.search).get('v');
    if (location.pathname.startsWith('/shorts/')) return location.pathname.split('/')[2] || null;
    return null;
  }

  // The real player on /watch and /shorts, not the hover previews on the home page.
  const isMainPlayer = (video) =>
    pageVideoId() !== null && !!video.closest('#movie_player, #shorts-player, ytd-reel-video-renderer');

  const isAdPlaying = (video) => {
    const player = video.closest('.html5-video-player');
    return !!player && player.classList.contains('ad-showing');
  };

  // Tag each player with the video it loaded, so a late update from the
  // previous video is never saved under the next video's ID.
  function tagVideo(video) {
    if (isMainPlayer(video)) video.dataset.wpVideoId = pageVideoId();
    else delete video.dataset.wpVideoId;
  }

  // Media events don't bubble, but capturing listeners on document still receive them.
  document.addEventListener('loadedmetadata', (e) => {
    if (e.target instanceof HTMLVideoElement) tagVideo(e.target);
  }, true);

  document.addEventListener('timeupdate', (e) => {
    const video = e.target;
    if (!(video instanceof HTMLVideoElement)) return;
    const videoId = video.dataset.wpVideoId;
    if (!videoId || videoId !== pageVideoId() || isAdPlaying(video)) return;
    if (!video.duration || !isFinite(video.duration)) return;

    const pct = Math.min(100, Math.round((video.currentTime / video.duration) * 100));
    const old = progress[videoId];
    // Keep the furthest point reached, so rewinding doesn't lower it.
    if (!old || pct > old[0]) {
      progress[videoId] = [pct, Date.now()];
      saveSoon();
    }
  }, true);

  // Players already loaded before this script started.
  document.querySelectorAll('video').forEach(tagVideo);

  window.addEventListener('pagehide', () => { if (saveTimer) saveNow(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && saveTimer) saveNow();
  });

  // ---------- showing progress on cards ----------

  function videoIdFromCard(card) {
    const link = card.querySelector('a[href*="/watch?v="], a[href*="/shorts/"]');
    if (!link) return null;
    const url = new URL(link.href, location.origin);
    if (url.pathname.startsWith('/shorts/')) return url.pathname.split('/')[2] || null;
    if (url.searchParams.has('list')) return null; // mixes and playlists
    return url.searchParams.get('v');
  }

  // Width of YouTube's own red bar on the card, in % (0 if none).
  function nativePercent(card) {
    const bar = card.querySelector(
      'ytd-thumbnail-overlay-resume-playback-renderer #progress, ' +
      '[class*="ProgressBarHostWatchedProgressBarSegment"]'
    );
    const width = bar ? parseFloat(bar.style.width) : NaN;
    return isFinite(width) ? width : 0;
  }

  function thumbnailBox(card) {
    const box = card.querySelector(
      'ytd-thumbnail, yt-thumbnail-view-model, [class*="shortsLockupViewModelHostThumbnail"]'
    );
    if (box) return box;
    const img = card.querySelector('img');
    return img ? img.parentElement : null;
  }

  function buildOverlay() {
    const overlay = document.createElement('div');
    overlay.className = OVERLAY_CLASS;
    overlay.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:3;';

    const track = document.createElement('div');
    track.style.cssText =
      `position:absolute;left:0;right:0;bottom:0;height:${BAR_HEIGHT}px;` +
      'background:rgba(255,255,255,.35);border-radius:0 0 12px 12px;overflow:hidden;';
    const fill = document.createElement('div');
    fill.className = 'wp-fill';
    fill.style.cssText = 'height:100%;background:#ff0033;';
    track.appendChild(fill);

    const label = document.createElement('div');
    label.className = 'wp-label';
    label.style.cssText =
      'position:absolute;top:6px;left:6px;padding:2px 6px;border-radius:4px;' +
      'background:#ff0033;color:#fff;font:600 12px Roboto,Arial,sans-serif;line-height:16px;';

    overlay.append(track, label);
    return overlay;
  }

  function scan() {
    for (const card of document.querySelectorAll(CARD_SELECTOR)) {
      // Some card types sit inside others; only handle the outermost one.
      if (card.parentElement && card.parentElement.closest(CARD_SELECTOR)) continue;

      const videoId = videoIdFromCard(card);
      const box = videoId ? thumbnailBox(card) : null;
      let overlay = card.querySelector(`.${OVERLAY_CLASS}`);

      const pct = videoId
        ? Math.round(Math.max(nativePercent(card), (progress[videoId] || [0])[0]))
        : 0;

      if (!box || pct < MIN_PERCENT) {
        if (overlay) overlay.remove();
        continue;
      }

      // YouTube reuses cards; move or rebuild the overlay if the thumbnail changed.
      if (overlay && overlay.parentElement !== box) {
        overlay.remove();
        overlay = null;
      }
      if (!overlay) {
        if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
        overlay = buildOverlay();
        box.appendChild(overlay);
      }

      const key = `${videoId}:${pct}`;
      if (overlay.dataset.key === key) continue; // nothing changed
      overlay.dataset.key = key;

      overlay.querySelector('.wp-fill').style.width = pct + '%';
      const label = overlay.querySelector('.wp-label');
      label.textContent = pct >= WATCHED_AT ? '✓ Watched' : pct + '%';
      overlay.title = `Watched ${pct}%`;
    }
  }

  let scanTimer = null;
  function scanSoon() {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(scan, 300);
  }

  new MutationObserver(scanSoon).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('yt-navigate-finish', scanSoon);
  scan();
})();
