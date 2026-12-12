// ==UserScript==
// @name         YouTube Search Sort
// @namespace    youtube-search-sort
// @version      2.4.1
// @description  Adds a bar to YouTube search results: search by upload dates (any range or year, across all of YouTube), step older/newer, and sort loaded results Newest/Oldest. Works signed in or signed out.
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

  function buildBar() {
    const bar = el('div');
    bar.id = BAR_ID;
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
    const applyDates = () => searchWithRange(from.value, to.value);
    dates.append(from, el('span', 'qs-dim', 'to'), to,
      button('Apply', applyDates, 'qs-apply'),
      button('✕ Clear', () => searchWithRange('', ''), 'qs-clear'));

    const year = el('select', 'qs-year');
    year.title = 'Show one whole year';
    year.appendChild(new Option('Year…', ''));
    for (let y = new Date().getFullYear(); y >= 2005; y--) year.appendChild(new Option(String(y), String(y)));
    year.addEventListener('change', () => {
      if (year.value) searchWithRange(`${year.value}-01-01`, `${year.value}-12-31`);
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
      stepper('Day', stepDay, 'qs-prev', 'qs-next', 'day'),
      stepper('Month', stepMonth, 'qs-prev-month', 'qs-next-month', 'month'),
      button('Google ↗', () => openGoogle(from.value, to.value), 'qs-google'));
    dates.lastChild.title = 'Same search on Google, only youtube.com, same dates';

    // Row 2: sorting, status, load more
    const sort = el('div', 'qs-row');
    sort.appendChild(el('span', 'qs-label', 'Sort:'));
    for (const [value, text] of [['relevance', 'Relevance'], ['newest', 'Newest first'], ['oldest', 'Oldest first']]) {
      const b = button(text, () => setMode(value));
      b.dataset.mode = value;
      sort.appendChild(b);
    }
    const more = button(`Load ${LOAD_MORE} more`, loadMore, 'qs-more');
    more.title = 'Load more search results, then sort them all';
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
})();
