// ==UserScript==
// @name         YouTube Search Sort
// @namespace    youtube-search-sort
// @version      2.5.2
// @description  Adds a bar to YouTube search results: search by upload dates (any range or year, across all of YouTube), step older/newer, and sort loaded results Newest/Oldest. Also sorts and filters Home recommendations. Works signed in or signed out.
// @updateURL    https://raw.githubusercontent.com/alijom3h/youtube-userscripts/main/youtube-search-sort.user.js
// @downloadURL  https://raw.githubusercontent.com/alijom3h/youtube-userscripts/main/youtube-search-sort.user.js
// @match        https://www.youtube.com/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

// Dates: YouTube search still understands "after:YYYY-MM-DD" and "before:YYYY-MM-DD",
// so the date range is filtered by YouTube itself, over all of YouTube.
// Sorting: YouTube removed "sort by upload date", so loaded results are sorted on the page
// using the age YouTube shows ("3 years ago", "8d ago"). Same ages keep YouTube's order.

(function () {
  'use strict';

  // SETTINGS
  const LOAD_MORE = 100;          // how many extra videos "Load more" fetches
  const REMEMBER_CHOICE = false;  // true = keep your last sort choice for the next search

  const MODE_KEY = 'ytSearchSortMode';
  const BAR_ID = 'yt-search-sort-bar';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const isSearchPage = () => location.pathname === '/results';

  // ---------- reading a video's age ----------

  const MIN = 60, HOUR = 3600, DAY = 86400, WEEK = 7 * DAY, MONTH = 30 * DAY, YEAR = 365 * DAY;

  const EN_UNITS = {
    y: YEAR, yr: YEAR, yrs: YEAR, year: YEAR, years: YEAR,
    mo: MONTH, month: MONTH, months: MONTH,
    w: WEEK, wk: WEEK, wks: WEEK, week: WEEK, weeks: WEEK,
    d: DAY, day: DAY, days: DAY,
    h: HOUR, hr: HOUR, hrs: HOUR, hour: HOUR, hours: HOUR,
    m: MIN, min: MIN, mins: MIN, minute: MIN, minutes: MIN,
    s: 1, sec: 1, secs: 1, second: 1, seconds: 1,
  };
  const EN_AGE = /(\d+(?:[.,]\d+)?)\s*(years?|yrs?|y|months?|mo|weeks?|wks?|w|days?|d|hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)\s+ago\b/i;

  // Arabic: dual forms ("سنتين" = 2 years) are checked before the singular/plural ones.
  const AR_UNITS = [
    [/سنتين|سنتان|عامين|عامان/, YEAR, 2], [/سنة|سنوات|عام|أعوام|اعوام/, YEAR],
    [/شهرين|شهران/, MONTH, 2], [/شهر|أشهر|اشهر|شهور/, MONTH],
    [/أسبوعين|اسبوعين|أسبوعان|اسبوعان/, WEEK, 2], [/أسبوع|اسبوع|أسابيع|اسابيع/, WEEK],
    [/يومين|يومان/, DAY, 2], [/يوم|أيام|ايام/, DAY],
    [/ساعتين|ساعتان/, HOUR, 2], [/ساعة|ساعات/, HOUR],
    [/دقيقتين|دقيقتان/, MIN, 2], [/دقيقة|دقائق/, MIN],
    [/ثانيتين|ثانيتان/, 1, 2], [/ثانية|ثوان/, 1],
  ];

  // Returns the age in seconds, 0 for live/upcoming, or null if no age is shown.
  function parseAge(rawText) {
    const text = rawText.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660));
    const en = EN_AGE.exec(text);
    if (en) return parseFloat(en[1].replace(',', '.')) * EN_UNITS[en[2].toLowerCase()];
    if (/قبل|منذ/.test(text)) {
      const num = /(\d+)/.exec(text);
      for (const [re, unit, fixed] of AR_UNITS) {
        if (re.test(text)) return (fixed || (num ? Number(num[1]) : 1)) * unit;
      }
    }
    if (/watching|premieres?|scheduled|waiting|يشاهد|العرض الأول|مجدول/i.test(text)) return 0;
    return null;
  }

  function ageOf(card) {
    const parts = card.querySelectorAll(
      '#metadata-line span, .yt-content-metadata-view-model__metadata-text, ' +
      '[class*="ContentMetadataViewModelMetadataText"]'
    );
    for (const part of parts) {
      const age = parseAge(part.textContent);
      if (age !== null) return age;
    }
    const line = card.querySelector('#metadata-line, yt-content-metadata-view-model');
    return line ? parseAge(line.textContent) : null;
  }

  // ---------- finding the result cards ----------

  const searchRoot = () => document.querySelector('ytd-search ytd-section-list-renderer');

  // Single videos in the main result list (not the ones inside shelves like "People also watched").
  function videoCards() {
    const root = searchRoot();
    if (!root) return [];
    return [...root.querySelectorAll(
      'ytd-item-section-renderer #contents > ytd-video-renderer, ' +
      'ytd-item-section-renderer #contents > yt-lockup-view-model'
    )].filter((card) => {
      const link = card.querySelector('a[href*="/watch?v="]');
      return link && !/[?&]list=/.test(link.getAttribute('href'));
    });
  }

  // ---------- sorting ----------

  let mode = (REMEMBER_CHOICE && localStorage.getItem(MODE_KEY)) || 'relevance';
  let nextOrder = 0;            // YouTube's original position for each card
  let homes = new WeakMap();    // card -> marker at its original place (to undo sorting)
  let topMarker = null;         // sorted videos are placed just before this marker
  let sortedCount = 0;
  let loading = false;

  function rememberOriginalOrder(cards) {
    for (const card of cards) {
      if (!card.dataset.qsOrder) card.dataset.qsOrder = String(nextOrder++);
    }
  }

  function applySort() {
    const cards = videoCards();
    rememberOriginalOrder(cards);

    if (mode === 'relevance') {
      for (const card of cards) {
        const home = homes.get(card);
        if (home && home.isConnected) home.parentNode.insertBefore(card, home);
      }
      sortedCount = cards.length;
      updateBar();
      return;
    }

    const firstList = searchRoot()?.querySelector('ytd-item-section-renderer #contents');
    if (!firstList || !cards.length) return;
    if (!topMarker || topMarker.parentNode !== firstList) {
      topMarker = document.createComment('search-sort-top');
      firstList.insertBefore(topMarker, firstList.firstChild);
    }

    for (const card of cards) {
      if (!homes.has(card)) {
        const home = document.createComment('search-sort-home');
        card.parentNode.insertBefore(home, card);
        homes.set(card, home);
      }
    }

    const items = cards.map((card) => ({ card, age: ageOf(card), order: Number(card.dataset.qsOrder) }));
    items.sort((a, b) => {
      if (a.age === null || b.age === null) {
        if (a.age === b.age) return a.order - b.order;
        return a.age === null ? 1 : -1; // videos without an age go last
      }
      const diff = mode === 'newest' ? a.age - b.age : b.age - a.age;
      return diff || a.order - b.order;
    });

    // Only move cards when the order actually changed, to avoid needless page work.
    const current = [...firstList.children].filter((el) => cards.includes(el));
    const alreadySorted =
      current.length === items.length && items.every((item, i) => current[i] === item.card) &&
      topMarker.nextSibling === items[0].card;
    if (!alreadySorted) {
      for (const item of items) firstList.insertBefore(item.card, topMarker);
      firstList.insertBefore(topMarker, items[0].card); // keep the marker just above the list
    }
    sortedCount = cards.length;
    updateBar();
  }

  function setMode(newMode) {
    mode = newMode;
    if (REMEMBER_CHOICE) localStorage.setItem(MODE_KEY, mode);
    applySort();
    // Jump to the top of the results, just below the sticky bar.
    const bar = document.getElementById(BAR_ID);
    const first = topMarker && topMarker.isConnected ? topMarker.nextElementSibling : videoCards()[0];
    if (bar && first) {
      const offset = bar.getBoundingClientRect().bottom + 8;
      window.scrollTo({ top: window.scrollY + first.getBoundingClientRect().top - offset });
    }
  }

  // Scrolls YouTube's "loading more" spinner into view until enough new results arrive.
  async function loadMore() {
    if (loading) return;
    loading = true;
    updateBar();
    const startY = window.scrollY;
    const goal = videoCards().length + LOAD_MORE;
    let lastCount = -1, stuck = 0;
    while (videoCards().length < goal && stuck < 8) {
      const spinner = searchRoot()?.querySelector('ytd-continuation-item-renderer');
      if (!spinner) break; // no more results
      spinner.scrollIntoView({ block: 'end' });
      await sleep(800);
      const count = videoCards().length;
      stuck = count === lastCount ? stuck + 1 : 0;
      lastCount = count;
      updateBar(`Loading… ${count} videos`);
    }
    loading = false;
    applySort();
    window.scrollTo(0, startY);
  }

  // ---------- the bar ----------

  const style = document.createElement('style');
  style.textContent = `
    #${BAR_ID} {
      display: flex; flex-direction: column; gap: 6px; box-sizing: border-box;
      margin: 2px 0 12px; padding: 7px 12px; border-radius: 12px;
      background: #f2f2f2; color: #0f0f0f; font: 500 13px/18px Roboto, Arial, sans-serif;
      box-shadow: 0 4px 10px rgba(0,0,0,.18);
    }
    html[dark] #${BAR_ID} { background: #272727; color: #f1f1f1; box-shadow: 0 4px 12px rgba(0,0,0,.5); }
    /* Pinned under YouTube's top bar while you scroll (position set by the script). */
    #${BAR_ID}.qs-stuck { position: fixed; z-index: 1000; margin: 0; border-radius: 0 0 12px 12px; }
    #${BAR_ID} .qs-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    #${BAR_ID} .qs-label { font-weight: 700; min-width: 44px; }
    #${BAR_ID} .qs-dim { opacity: .7; }
    #${BAR_ID} .qs-sep { width: 1px; height: 22px; margin: 0 4px; background: rgba(128,128,128,.35); }
    #${BAR_ID} input, #${BAR_ID} select {
      padding: 3px 6px; border-radius: 8px; border: 1px solid rgba(128,128,128,.4);
      background: transparent; color: inherit; font: 500 13px Roboto, Arial, sans-serif;
      color-scheme: light;
    }
    html[dark] #${BAR_ID} input, html[dark] #${BAR_ID} select { color-scheme: dark; }
    html[dark] #${BAR_ID} select option { background: #272727; }
    #${BAR_ID} button {
      padding: 4px 11px; border: 0; border-radius: 8px; cursor: pointer;
      font: 600 13px/18px Roboto, Arial, sans-serif;
      background: rgba(0,0,0,.06); color: inherit;
    }
    html[dark] #${BAR_ID} button { background: rgba(255,255,255,.1); }
    #${BAR_ID} button:hover { background: rgba(0,0,0,.12); }
    html[dark] #${BAR_ID} button:hover { background: rgba(255,255,255,.2); }
    #${BAR_ID} button.qs-active { background: #0f0f0f; color: #fff; }
    html[dark] #${BAR_ID} button.qs-active { background: #f1f1f1; color: #0f0f0f; }
    #${BAR_ID} .qs-apply, #${BAR_ID} button.qs-more { background: #3ea6ff; color: #0f0f0f; }
    #${BAR_ID} button:disabled { opacity: .4; cursor: default; }
    /* "◀ Day ▶" stepper: one pill with arrows on both sides */
    #${BAR_ID} .qs-step {
      display: inline-flex; align-items: center; border-radius: 8px;
      background: rgba(0,0,0,.06); font-weight: 700;
    }
    html[dark] #${BAR_ID} .qs-step { background: rgba(255,255,255,.1); }
    #${BAR_ID} .qs-step button { background: transparent; padding: 4px 9px; }
    #${BAR_ID} .qs-step span { padding: 0 2px; }
    #${BAR_ID} .qs-google { margin-left: auto; }
    #${BAR_ID} .qs-status {
      flex: 1 1 200px; min-width: 0; margin-left: 6px; font-size: 12px; opacity: .7;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
  `;
  document.head.appendChild(style);

  // ---------- date range (filtered by YouTube itself, across all of YouTube) ----------

  // YouTube search understands "after:YYYY-MM-DD" and "before:YYYY-MM-DD" in the query.
  const currentQuery = () => new URLSearchParams(location.search).get('search_query') || '';

  function addDays(iso, n) {
    const d = new Date(iso + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }

  // "To" is shown inclusive (31 Dec), YouTube's "before:" is exclusive (before 1 Jan).
  function readRange(query) {
    const after = /(?:^|\s)after:(\d{4}-\d{2}-\d{2})/i.exec(query);
    const before = /(?:^|\s)before:(\d{4}-\d{2}-\d{2})/i.exec(query);
    return { from: after ? after[1] : '', to: before ? addDays(before[1], -1) : '' };
  }

  const stripRange = (query) =>
    query.replace(/(?:^|\s)(?:after|before):\S+/gi, ' ').replace(/\s+/g, ' ').trim();

  function searchWithRange(from, to) {
    const words = stripRange(currentQuery());
    if (!words) return;
    let query = words;
    if (from) query += ` after:${from}`;
    if (to) query += ` before:${addDays(to, 1)}`;
    const params = new URLSearchParams(location.search);
    params.set('search_query', query);
    location.assign('/results?' + params.toString());
  }

  function today() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // Day by day: shows one single day, the day before (or after) what is shown now.
  // On one day D: Previous -> D-1, Next -> D+1. On a range: the day just outside it. No dates: today.
  function stepDay(direction) {
    const { from, to } = readRange(currentQuery());
    let day;
    if (!from && !to) day = today();
    else if (direction < 0) day = addDays(from || to, -1);
    else day = addDays(to || from, 1);
    if (day > today()) day = today();
    searchWithRange(day, day);
  }

  // First and last day of a month (month 0 or 13 roll over into the next/previous year).
  function monthRange(year, month) {
    const first = new Date(Date.UTC(year, month - 1, 1));
    const last = new Date(Date.UTC(year, month, 0));
    return [first.toISOString().slice(0, 10), last.toISOString().slice(0, 10)];
  }

  const isWholeMonth = (from, to) =>
    !!from && from.endsWith('-01') && to === monthRange(Number(from.slice(0, 4)), Number(from.slice(5, 7)))[1];

  // Month by month: shows one whole month, the month before (or after) what is shown now.
  // On Feb 2010 (or any day in it): Previous -> Jan 2010, Next -> Mar 2010. No dates: this month.
  function stepMonth(direction) {
    const { from, to } = readRange(currentQuery());
    let base = !from && !to ? today() : direction < 0 ? from || to : to || from;
    const month = Number(base.slice(5, 7)) + (from || to ? direction : 0);
    const [first, last] = monthRange(Number(base.slice(0, 4)), month);
    if (first > today()) return;
    searchWithRange(first, last);
  }

  // Same search on Google, limited to youtube.com and the chosen dates.
  function openGoogle(from, to) {
    const words = stripRange(currentQuery());
    if (!words) return;
    const mdy = (iso) => { const [y, m, d] = iso.split('-'); return `${Number(m)}/${Number(d)}/${y}`; };
    let url = 'https://www.google.com/search?q=' + encodeURIComponent(`${words} site:youtube.com`);
    if (from || to) {
      url += '&tbs=' + encodeURIComponent(`cdr:1,cd_min:${from ? mdy(from) : ''},cd_max:${to ? mdy(to) : ''}`);
    }
    window.open(url, '_blank', 'noopener');
  }

  // ---------- the bar ----------

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function button(text, onClick, className) {
    const b = el('button', className, text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }

  function buildBar(home = false) {
    const bar = el('div');
    bar.id = home ? HOME_BAR_ID : BAR_ID;
    // Keep YouTube's keyboard shortcuts from catching what you type in the date boxes.
    bar.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' && e.target.matches('input')) applyDates();
    });

    // Row 1: dates
    const dates = el('div', 'qs-row');
    dates.appendChild(el('span', 'qs-label', 'Dates:'));
    const from = el('input', 'qs-from');
    from.type = 'date';
    from.title = 'From (uploaded on or after)';
    const to = el('input', 'qs-to');
    to.type = 'date';
    to.title = 'To (uploaded on or before)';
    const setRange = home ? setHomeRange : searchWithRange;
    const applyDates = () => setRange(from.value, to.value);
    dates.append(from, el('span', 'qs-dim', 'to'), to,
      button('Apply', applyDates, 'qs-apply'),
      button('✕ Clear', () => setRange('', ''), 'qs-clear'));

    const year = el('select', 'qs-year');
    year.title = 'Show one whole year';
    year.appendChild(new Option('Year…', ''));
    for (let y = new Date().getFullYear(); y >= 2005; y--) year.appendChild(new Option(String(y), String(y)));
    year.addEventListener('change', () => {
      if (year.value) setRange(`${year.value}-01-01`, `${year.value}-12-31`);
    });
    // "◀ Day ▶" and "◀ Month ▶" steppers (they search straight away)
    const stepper = (label, onStep, prevClass, nextClass, unit) => {
      const group = el('span', 'qs-step');
      const prev = button('◀', () => onStep(-1), prevClass);
      prev.title = `Previous ${unit}`;
      const next = button('▶', () => onStep(1), nextClass);
      next.title = `Next ${unit}`;
      group.append(prev, el('span', '', label), next);
      return group;
    };

    dates.append(year, el('span', 'qs-sep'),
      stepper('Day', home ? stepHomeDay : stepDay, 'qs-prev', 'qs-next', 'day'),
      stepper('Month', home ? stepHomeMonth : stepMonth, 'qs-prev-month', 'qs-next-month', 'month'),
      button('Google ↗', () => openGoogle(from.value, to.value), 'qs-google'));
    dates.lastChild.title = 'Same search on Google, only youtube.com, same dates';
    if (home) dates.lastChild.remove();

    // Row 2: sorting, status, load more
    const sort = el('div', 'qs-row');
    sort.appendChild(el('span', 'qs-label', 'Sort:'));
    for (const [value, text] of [['relevance', 'Relevance'], ['newest', 'Newest first'], ['oldest', 'Oldest first']]) {
      const b = button(text, () => home ? setHomeMode(value) : setMode(value));
      b.dataset.mode = value;
      sort.appendChild(b);
    }
    const more = button(`Load ${LOAD_MORE} more`, home ? loadHomeMore : loadMore, 'qs-more');
    more.title = home ? 'Load more Home recommendations, then sort and filter them' : 'Load more search results, then sort them all';
    sort.append(el('div', 'qs-status'), more);

    bar.append(dates, sort);
    return bar;
  }

  // Puts the dates from the current search into the date boxes.
  function fillDates(bar) {
    const query = currentQuery();
    if (bar.dataset.query === query) return;
    bar.dataset.query = query;
    const { from, to } = readRange(query);
    bar.querySelector('.qs-from').value = from;
    bar.querySelector('.qs-to').value = to;
    const wholeYear = from && to && from.slice(0, 4) === to.slice(0, 4) &&
      from.endsWith('-01-01') && to.endsWith('-12-31');
    bar.querySelector('.qs-year').value = wholeYear ? from.slice(0, 4) : '';
    // Nothing newer than today.
    bar.querySelector('.qs-next').disabled = (to || from || today()) >= today();
    bar.querySelector('.qs-next-month').disabled = (to || from || today()).slice(0, 7) >= today().slice(0, 7);
    bar.querySelector('.qs-clear').disabled = !(from || to);
  }

  function updateBar(message) {
    const bar = document.getElementById(BAR_ID);
    if (!bar) return;
    fillDates(bar);
    bar.querySelectorAll('button[data-mode]').forEach((b) => {
      b.classList.toggle('qs-active', b.dataset.mode === mode);
    });
    bar.querySelector('.qs-more').disabled = loading;

    const { from, to } = readRange(currentQuery());
    const monthName = (iso) => new Date(iso + 'T00:00:00Z')
      .toLocaleString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    const range = from && to && from === to ? `Uploads on ${from}`
      : isWholeMonth(from, to) ? `Uploads in ${monthName(from)}`
      : from && to ? `Uploads from ${from} to ${to}`
      : from ? `Uploads from ${from} onward`
      : to ? `Uploads up to ${to}` : '';
    const sorting = mode === 'relevance'
      ? `${sortedCount} videos loaded, in YouTube's order.`
      : `${sortedCount} loaded videos sorted ${mode} first. Load more to sort a bigger set.`;
    const text = message || (range ? `${range}, across all of YouTube. ${sorting}` : sorting);
    const status = bar.querySelector('.qs-status');
    if (status.textContent !== text) {
      status.textContent = text;
      status.title = text; // full text on hover when it's cut short
    }
  }

  function ensureBar() {
    const root = searchRoot();
    if (!isSearchPage() || !root) return;
    const existing = root.querySelector(`:scope > #${BAR_ID}`);
    if (existing) {
      if (existing.dataset.query !== currentQuery()) updateBar(); // a new search on the same page
      return;
    }
    document.getElementById(BAR_ID)?.remove();
    document.getElementById(SPACER_ID)?.remove();
    const contents = root.querySelector(':scope > #contents');
    // The spacer marks the bar's normal place and keeps that space when the bar is pinned.
    const spacer = el('div');
    spacer.id = SPACER_ID;
    root.insertBefore(spacer, contents || root.firstChild);
    root.insertBefore(buildBar(), contents || root.firstChild);
    updateBar();
    updatePin();
  }

  // ---------- pinning the bar under YouTube's top bar ----------

  const SPACER_ID = 'yt-search-sort-spacer';

  function topBarBottom() {
    const masthead = document.getElementById('masthead-container') || document.querySelector('ytd-masthead');
    return masthead ? Math.max(0, masthead.getBoundingClientRect().bottom) : 56;
  }

  function updatePin() {
    const bar = document.getElementById(BAR_ID);
    const spacer = document.getElementById(SPACER_ID);
    if (!bar || !spacer) return;
    const top = topBarBottom();
    const place = spacer.getBoundingClientRect();
    const pinned = bar.classList.contains('qs-stuck');
    if (place.width && place.top < top) {
      if (!pinned) {
        spacer.style.height = bar.offsetHeight + 14 + 'px'; // bar height + its margins
        bar.classList.add('qs-stuck');
      }
      // Follow the results column (the side menu can open or close).
      bar.style.top = top + 'px';
      bar.style.left = place.left + 'px';
      bar.style.width = place.width + 'px';
    } else if (pinned) {
      bar.classList.remove('qs-stuck');
      spacer.style.height = '';
      bar.style.top = bar.style.left = bar.style.width = '';
    }
  }

  let pinFrame = 0;
  const pinSoon = () => {
    if (!pinFrame) pinFrame = requestAnimationFrame(() => { pinFrame = 0; updatePin(); });
  };
  window.addEventListener('scroll', pinSoon, { passive: true });
  window.addEventListener('resize', pinSoon);

  // ---------- keeping up with the page ----------

  function onChange() {
    if (!isSearchPage()) return;
    ensureBar();
    pinSoon(); // the page layout may have changed
    if (loading) return;
    const count = videoCards().length;
    if (count !== sortedCount) applySort(); // new results arrived (or a new search)
  }

  let timer = null;
  new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(onChange, 400);
  }).observe(document.body, { childList: true, subtree: true });

  // A new search reuses the page: start fresh.
  window.addEventListener('yt-navigate-finish', () => {
    // YouTube reuses result cards, so old position numbers must be cleared.
    document.querySelectorAll('[data-qs-order]').forEach((card) => delete card.dataset.qsOrder);
    nextOrder = 0;
    homes = new WeakMap();
    if (topMarker) topMarker.remove();
    topMarker = null;
    sortedCount = 0;
    if (!REMEMBER_CHOICE) mode = 'relevance';
    setTimeout(onChange, 400);
  });

  onChange();

  // ---------- Home recommendations (separate state from search) ----------
  const HOME_BAR_ID = 'yt-home-sort-bar';
  const HOME_SPACER_ID = 'yt-home-sort-spacer';
  const isHomePage = () => location.pathname === '/';
  const homeStyle = document.createElement('style');
  homeStyle.textContent = style.textContent.replaceAll(BAR_ID, HOME_BAR_ID) + `
    #${HOME_BAR_ID} { margin: 8px 12px 16px; grid-column: 1 / -1; align-self: stretch; }
    #${HOME_BAR_ID}.qs-stuck { margin: 0; z-index: 999; }
    #${HOME_SPACER_ID} { margin-inline: 12px; grid-column: 1 / -1; align-self: stretch; }
    [data-qs-home-filtered] { display: none !important; }
  `;
  document.head.appendChild(homeStyle);

  let homeMode = 'relevance', homeRange = { from: '', to: '' };
  let homeGrid = null, homeSlots = new Map(), homeSequence = 0;
  let homeLoading = false, homeGeneration = 0, homeFilterGeneration = 0;
  let homeTopic = '', homeTimer, homeScrollFrame = 0;
  const homeDateCache = new Map(), homeDatePending = new Set();
  const homeDateQueue = [];
  let homeDateWorkers = 0;

  function findHomeGrid() {
    return document.querySelector('ytd-browse[page-subtype="home"]:not([hidden]) ytd-rich-grid-renderer') ||
      document.querySelector('ytd-browse:not([hidden]) ytd-rich-grid-renderer');
  }

  function homeCards(grid = homeGrid) {
    if (!grid) return [];
    const contents = grid.querySelector(':scope > #contents');
    if (!contents) return [];
    return [...contents.querySelectorAll(':scope > ytd-rich-item-renderer, :scope > ytd-rich-grid-row > #contents > ytd-rich-item-renderer')]
      .filter(card => {
        const link = card.querySelector('a[href*="/watch?v="], a[href*="/shorts/"]');
        return link && !card.querySelector('a[href*="/playlist?list="]');
      });
  }

  function homeVideoId(card) {
    const link = card.querySelector('a[href*="/watch?v="], a[href*="/shorts/"]');
    if (!link) return '';
    const url = new URL(link.href, location.origin);
    return url.searchParams.get('v') || url.pathname.split('/')[2] || '';
  }

  // On Home, date ranges use the actual published date of each accessible video.
  // Limit requests to three at a time; the public watch page requires no API key.
  function queueHomeDate(id) {
    if (!/^[\w-]{11}$/.test(id) || homeDateCache.has(id) || homeDatePending.has(id)) return;
    homeDatePending.add(id);
    homeDateQueue.push({ id, generation: homeGeneration, filter: homeFilterGeneration });
    pumpHomeDates();
  }

  function pumpHomeDates() {
    while (homeDateWorkers < 3 && homeDateQueue.length) {
      const job = homeDateQueue.shift();
      if (job.generation !== homeGeneration || job.filter !== homeFilterGeneration || !isHomePage() || !(homeRange.from || homeRange.to)) {
        homeDatePending.delete(job.id);
        continue;
      }
      homeDateWorkers++;
      fetchHomeDate(job.id).then(date => {
        homeDateCache.set(job.id, date);
        if (homeDateCache.size > 2000) homeDateCache.delete(homeDateCache.keys().next().value);
      }).finally(() => {
        homeDateWorkers--;
        homeDatePending.delete(job.id);
        if (isHomePage()) scheduleHome();
        pumpHomeDates();
      });
    }
  }

  async function fetchHomeDate(id) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch('/watch?v=' + encodeURIComponent(id), {
        credentials: 'same-origin', signal: controller.signal
      });
      if (!response.ok) return null;
      const html = await response.text();
      let value = /"publishDate"\s*:\s*"(\d{4}-\d{2}-\d{2})/.exec(html)?.[1] ||
        /"uploadDate"\s*:\s*"(\d{4}-\d{2}-\d{2})/.exec(html)?.[1];
      if (!value) {
        try {
          const meta = new DOMParser().parseFromString(html, 'text/html');
          value = meta.querySelector('meta[itemprop="datePublished"]')?.content ||
            meta.querySelector('meta[itemprop="uploadDate"]')?.content;
        } catch { /* The JSON metadata is preferred on pages enforcing Trusted Types. */ }
      }
      return /^\d{4}-\d{2}-\d{2}/.test(value || '') ? value.slice(0, 10) : null;
    } catch { return null; }
    finally { clearTimeout(timeout); }
  }

  function restoreHomeOrder() {
    const ordered = [...homeSlots.entries()].sort((a,b) => a[1].order - b[1].order);
    for (const [card, slot] of ordered) {
      card.removeAttribute('data-qs-home-filtered');
      if (card.isConnected && slot.marker.isConnected && slot.marker.previousSibling !== card)
        slot.marker.parentNode.insertBefore(card, slot.marker);
    }
    for (const [, slot] of ordered) slot.marker.remove();
    homeSlots.clear();
    homeSequence = 0;
  }

  function rememberHomeCards(cards) {
    const set = new Set(cards);
    for (const [card, slot] of homeSlots) {
      if (!set.has(card) || !slot.marker.isConnected) {
        slot.marker.remove();
        card.removeAttribute('data-qs-home-filtered');
        homeSlots.delete(card);
      }
    }
    for (const card of cards) {
      if (homeSlots.has(card)) continue;
      const marker = document.createComment('home-sort-position');
      card.after(marker);
      homeSlots.set(card, { marker, order: homeSequence++ });
    }
  }

  function applyHomeSort() {
    if (!isHomePage() || !homeGrid) return;
    const cards = homeCards();
    rememberHomeCards(cards);
    const order = [...homeSlots.entries()].sort((a,b) => a[1].order - b[1].order);
    const items = order.map(([card, slot]) => ({ card, order: slot.order, age: ageOf(card) }));
    if (homeMode !== 'relevance') items.sort((a,b) => {
      if (a.age === null || b.age === null)
        return a.age === b.age ? a.order - b.order : a.age === null ? 1 : -1;
      return (homeMode === 'newest' ? a.age - b.age : b.age - a.age) || a.order - b.order;
    });
    // Keep every recommendation in an existing video slot. Shelves, Shorts and ads stay where YouTube placed them.
    for (let i = 0; i < items.length; i++) {
      const marker = order[i][1].marker, card = items[i].card;
      if (marker.isConnected && marker.previousSibling !== card) marker.parentNode.insertBefore(card, marker);
    }
    const filtering = !!(homeRange.from || homeRange.to);
    let shown = 0, pending = 0, unknown = 0;
    for (const {card} of items) {
      let visible = true;
      if (filtering) {
        const id = homeVideoId(card);
        if (!homeDateCache.has(id)) {
          if (id) { queueHomeDate(id); pending++; }
          else unknown++;
          visible = false;
        } else {
          const date = homeDateCache.get(id);
          if (!date) unknown++;
          visible = !!date && (!homeRange.from || date >= homeRange.from) && (!homeRange.to || date <= homeRange.to);
        }
      }
      card.toggleAttribute('data-qs-home-filtered', !visible);
      if (visible) shown++;
    }
    updateHomeBar(`${shown} of ${cards.length} Home videos` +
      (pending ? ` · Checking ${pending} dates…` : '') +
      (unknown ? ` · ${unknown} dates unavailable` : '') +
      (filtering ? ' · Loaded recommendations only' : homeMode === 'relevance' ? " · YouTube's order" : ` · ${homeMode} first`));
  }

  function updateHomeBar(message) {
    const bar = document.getElementById(HOME_BAR_ID);
    if (!bar) return;
    const {from,to} = homeRange;
    const key = from + '/' + to;
    if (bar.dataset.range !== key) {
      bar.dataset.range = key;
      bar.querySelector('.qs-from').value = from;
      bar.querySelector('.qs-to').value = to;
      bar.querySelector('.qs-year').value = from && to && from.endsWith('-01-01') &&
        to === from.slice(0,4) + '-12-31' ? from.slice(0,4) : '';
    }
    bar.querySelector('.qs-clear').disabled = !(from || to);
    bar.querySelector('.qs-next').disabled = (to || from || today()) >= today();
    bar.querySelector('.qs-next-month').disabled = (to || from || today()).slice(0,7) >= today().slice(0,7);
    bar.querySelector('.qs-more').disabled = homeLoading;
    bar.querySelectorAll('button[data-mode]').forEach(b => b.classList.toggle('qs-active', b.dataset.mode === homeMode));
    if (message) {
      const status = bar.querySelector('.qs-status');
      if (status.textContent !== message) status.textContent = message;
      status.title = message;
    }
  }

  function setHomeMode(value) {
    homeMode = value;
    applyHomeSort();
  }

  function setHomeRange(from,to) {
    if (from && to && from > to) {
      updateHomeBar('The start date must be before or equal to the end date.');
      return;
    }
    homeRange = {from,to};
    for (const [id,date] of homeDateCache) if (date === null) homeDateCache.delete(id);
    homeFilterGeneration++;
    applyHomeSort();
  }

  function stepHomeDay(direction) {
    const {from,to} = homeRange;
    let day = !from && !to ? today() : addDays(direction < 0 ? from || to : to || from, direction);
    if (day > today()) day = today();
    setHomeRange(day,day);
  }

  function stepHomeMonth(direction) {
    const {from,to} = homeRange, base = direction < 0 ? from || to || today() : to || from || today();
    const [first,last] = monthRange(Number(base.slice(0,4)), Number(base.slice(5,7)) + (from || to ? direction : 0));
    if (first <= today()) setHomeRange(first,last);
  }

  async function loadHomeMore() {
    if (homeLoading || !homeGrid) return;
    homeLoading = true;
    const generation = homeGeneration, startingY = window.scrollY, goal = homeCards().length + LOAD_MORE;
    let previous = -1, stuck = 0;
    try {
      while (isHomePage() && generation === homeGeneration && homeCards().length < goal && stuck < 8) {
        const continuation = homeGrid.querySelector('ytd-continuation-item-renderer, yt-continuation-item-view-model');
        if (!continuation) break;
        continuation.scrollIntoView({block:'end'});
        updateHomeBar(`Loading… ${homeCards().length} Home videos`);
        await sleep(800);
        const count = homeCards().length;
        stuck = count === previous ? stuck + 1 : 0;
        previous = count;
      }
    } finally {
      if (generation === homeGeneration) {
        homeLoading = false;
        if (isHomePage()) { applyHomeSort(); window.scrollTo(0, startingY); }
      }
    }
  }

  function homeTopicKey(grid) {
    const chip = grid.querySelector('yt-chip-cloud-chip-renderer[aria-selected="true"], yt-chip-cloud-chip-renderer[selected], [role="tab"][aria-selected="true"]');
    return chip?.textContent.trim() || '';
  }

  // YouTube pins an inner chip wrapper independently of the grid header.
  // Measure the visible wrapper and actual chips, not the scrolling header placeholder.
  function homePinnedTop() {
    const mastheadBottom = topBarBottom();
    const browse = homeGrid?.closest('ytd-browse') || homeGrid;
    if (!browse) return mastheadBottom;
    const selectors = [
      'ytd-feed-filter-chip-bar-renderer',
      'ytd-feed-filter-chip-bar-renderer #chips-wrapper',
      'ytd-feed-filter-chip-bar-renderer #chips',
      'yt-chip-cloud-renderer',
      'yt-chip-cloud-chip-renderer',
      'yt-chip-cloud-chip-view-model',
      '#header #chips-wrapper',
      '#header #chips'
    ].join(',');
    let bottom = mastheadBottom;
    for (const node of browse.querySelectorAll(selectors)) {
      if (node.closest('[hidden]')) continue;
      const rect = node.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0 || rect.height > 144) continue;
      if (rect.bottom <= mastheadBottom || rect.top > mastheadBottom + 100) continue;
      const css = getComputedStyle(node);
      if (css.display === 'none' || css.visibility === 'hidden') continue;
      // The visible strip may have a transparent wrapper and padding around its chips.
      bottom = Math.max(bottom, rect.bottom);
    }
    if (bottom > mastheadBottom) return Math.ceil(bottom + 8);
    // Some Home layouts expose only a zero-height host while the chips are fixed.
    // Reserve YouTube's standard topic-strip height when that host is still visible.
    const host = browse.querySelector('ytd-feed-filter-chip-bar-renderer:not([hidden])');
    if (host && !host.closest('[hidden]')) {
      const css = getComputedStyle(host);
      if (css.display !== 'none' && css.visibility !== 'hidden')
        return Math.ceil(mastheadBottom + 56);
    }
    return Math.ceil(mastheadBottom);
  }

  function updateHomePin() {
    const bar = document.getElementById(HOME_BAR_ID), spacer = document.getElementById(HOME_SPACER_ID);
    if (!bar || !spacer || !isHomePage()) return;
    const top = homePinnedTop();
    const place = spacer.getBoundingClientRect();
    if (place.width && place.top < top - 1) {
      bar.classList.add('qs-stuck');
      const height = bar.offsetHeight + 24 + 'px';
      if (spacer.style.height !== height) spacer.style.height = height;
      bar.style.top = top + 'px';
      bar.style.left = place.left + 'px';
      bar.style.width = place.width + 'px';
    } else if (bar.classList.contains('qs-stuck')) {
      bar.classList.remove('qs-stuck');
      spacer.style.height = '';
      bar.style.top = bar.style.left = bar.style.width = '';
    }
  }

  function cleanupHome() {
    restoreHomeOrder();
    document.getElementById(HOME_BAR_ID)?.remove();
    document.getElementById(HOME_SPACER_ID)?.remove();
    homeGrid = null;
    homeLoading = false;
    homeGeneration++;
  }

  function onHomeChange() {
    if (!isHomePage()) {
      if (homeGrid) cleanupHome();
      return;
    }
    const grid = findHomeGrid();
    if (!grid) return;
    const topic = homeTopicKey(grid);
    if (grid !== homeGrid || topic !== homeTopic) {
      if (homeGrid) cleanupHome();
      homeGrid = grid;
      homeTopic = topic;
    }
    const contents = grid.querySelector(':scope > #contents');
    if (!contents) return;
    let bar = document.getElementById(HOME_BAR_ID);
    if (!bar || bar.parentNode !== grid) {
      bar?.remove();
      document.getElementById(HOME_SPACER_ID)?.remove();
      const spacer = el('div');
      spacer.id = HOME_SPACER_ID;
      grid.insertBefore(spacer, contents);
      bar = buildBar(true);
      grid.insertBefore(bar, contents);
    }
    // Hide the search bar if YouTube retained it during navigation.
    const searchBar = document.getElementById(BAR_ID);
    if (searchBar) { searchBar.remove(); document.getElementById(SPACER_ID)?.remove(); }
    applyHomeSort();
    updateHomePin();
  }

  function scheduleHome() {
    clearTimeout(homeTimer);
    homeTimer = setTimeout(onHomeChange, 160);
  }
  function homePinSoon() {
    if (!homeScrollFrame) homeScrollFrame = requestAnimationFrame(() => { homeScrollFrame=0; updateHomePin(); });
  }
  window.addEventListener('yt-navigate-finish', scheduleHome);
  window.addEventListener('scroll', homePinSoon, {passive:true});
  window.addEventListener('resize', homePinSoon);
  const homeHeaderResize = new ResizeObserver(homePinSoon);
  function watchHomeHeader() {
    homeHeaderResize.disconnect();
    const masthead = document.getElementById('masthead-container') || document.querySelector('ytd-masthead');
    if (masthead) homeHeaderResize.observe(masthead);
    const browse = homeGrid?.closest('ytd-browse') || homeGrid;
    for (const node of browse?.querySelectorAll('ytd-feed-filter-chip-bar-renderer, ytd-feed-filter-chip-bar-renderer #chips-wrapper, yt-chip-cloud-renderer') || [])
      homeHeaderResize.observe(node);
  }
  window.addEventListener('yt-navigate-finish', () => setTimeout(watchHomeHeader, 250));
  new MutationObserver(scheduleHome).observe(document.body,{childList:true,subtree:true});
  onHomeChange();
  watchHomeHeader();

})();
