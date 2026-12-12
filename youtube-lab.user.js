// ==UserScript==
// @name         YouTube Lab — 91 prototypes (private test bench)
// @namespace    xgx-youtube-lab
// @version      0.1.1
// @description  One menu to try every prototype idea on YouTube and vote on it. For private testing only.
// @match        https://www.youtube.com/*
// @grant        none
// @run-at       document-idle
// @noframes
// ==/UserScript==

(function () {
if (window.top !== window.self || window.__ytLabLoaded) return; window.__ytLabLoaded = true;
const SN = {};
// ---- demoAlerts ----
SN["demoAlerts"] = function () {

window.__alerts = () => {
  const Y = __yt; document.getElementById('qs-alerts')?.remove();
  const kws = () => JSON.parse(localStorage.getItem('qsAlerts') || '[]');
  const box = Y.el('div', Y.panel + 'position:fixed;top:64px;right:14px;width:320px;z-index:3000;box-shadow:0 6px 20px rgba(0,0,0,.6);margin:0'); box.id = 'qs-alerts';
  const inp = Y.el('input', 'flex:1;padding:6px 8px;border-radius:8px;border:1px solid #555;background:#1a1a1a;color:#fff;font:13px Roboto,Arial'); inp.placeholder = 'Keyword to watch…'; inp.id = 'qs-kw'; inp.addEventListener('keydown', e => e.stopPropagation());
  const add = Y.el('button', Y.btn, '+ Add'); const row = Y.el('div', 'display:flex;gap:6px;margin:8px 0');
  row.append(inp, add); const list = Y.el('div'); const check = Y.el('button', Y.btn + 'width:100%;margin-top:8px;background:#ffd400', '🔔 Check for new uploads now');
  box.append(Y.el('div', 'font-weight:700;font-size:15px', '🔔 Keyword alerts'), Y.el('div', 'font-size:12px;opacity:.7', 'Press the button to check today\'s uploads'), row, list, check); document.body.append(box);
  const paint = () => { list.textContent = ''; kws().forEach(k => list.append(Y.el('div', 'padding:5px 8px;margin-top:4px;border-radius:8px;background:#1f1f1f', '🔎 ' + k))); };
  add.onclick = () => { if (inp.value.trim()) localStorage.setItem('qsAlerts', JSON.stringify([...kws(), inp.value.trim()])); inp.value = ''; paint(); };
  check.onclick = async () => { check.textContent = 'Checking…'; const found = [];
    for (const k of kws()) { const j = await Y.post('search', { query: k, params: 'EgIIAg%3D%3D' }); const vids = []; const walk = o => { if (!o || typeof o !== 'object') return; if (o.videoRenderer) { vids.push(o.videoRenderer); return; } for (const x in o) walk(o[x]); }; walk(j.contents);
      if (vids.length) found.push({ k, n: vids.length, top: vids.slice(0, 2).map(v => v.title.runs[0].text) }); }
    check.textContent = '🔔 Check for new uploads now';
    document.getElementById('qs-toast')?.remove();
    const t = Y.el('div', 'position:fixed;right:14px;bottom:14px;width:360px;z-index:4000;background:#fff;color:#111;border-radius:12px;padding:12px 14px;box-shadow:0 8px 28px rgba(0,0,0,.6);font:13px/18px Segoe UI,Roboto,Arial'); t.id = 'qs-toast';
    t.append(Y.el('div', 'font-weight:700;display:flex;gap:6px;align-items:center', '🔔 YouTube keyword alert · Tampermonkey'));
    found.forEach(f => { t.append(Y.el('div', 'margin-top:6px;font-weight:700', f.n + ' new videos today for “' + f.k + '”')); f.top.forEach(x => t.append(Y.el('div', 'opacity:.75;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', '• ' + x))); });
    document.body.append(t); };
  paint();
};

};
// ---- demoCFilter ----
SN["demoCFilter"] = function () {

window.__cfilter = async () => {
  const Y = __yt; const id = new URLSearchParams(location.search).get('v'); document.getElementById('qs-cfilter')?.remove();
  const box = Y.el('div', Y.panel + 'position:fixed;top:64px;right:14px;width:340px;z-index:3000;box-shadow:0 6px 20px rgba(0,0,0,.6);margin:0;max-height:470px;display:flex;flex-direction:column'); box.id = 'qs-cfilter';
  const head = Y.el('div', 'font-weight:700;font-size:15px', '💬 Comment filter'); const info = Y.el('div', 'font-size:12px;opacity:.7;margin:2px 0 6px', 'Loading comments…');
  const word = Y.el('input', 'width:100%;box-sizing:border-box;padding:6px 8px;border-radius:8px;border:1px solid #555;background:#1a1a1a;color:#fff;font:13px Roboto,Arial'); word.placeholder = 'Filter by word…'; word.id = 'qs-cword'; word.addEventListener('keydown', e => e.stopPropagation());
  const row = Y.el('div', 'display:flex;gap:5px;margin:6px 0;flex-wrap:wrap'); let lang = 'all', noSpam = false;
  const list = Y.el('div', 'overflow:auto;flex:1');
  box.append(head, info, word, row, list); document.body.append(box);
  const cs = await __comments(id, 8);
  const btns = {}; const mk = (k, t) => { const b = Y.el('button', Y.btn + 'padding:4px 10px;background:#3a3a3a;color:#fff', t); b.onclick = () => { if (k === 'spam') noSpam = !noSpam; else lang = k; paint(); }; btns[k] = b; row.append(b); };
  mk('all', 'All'); mk('ar', 'العربية only'); mk('en', 'English only'); mk('spam', 'Hide short/spam');
  const paint = () => { const w = word.value.toLowerCase();
    Object.entries(btns).forEach(([k, b]) => { const on = k === 'spam' ? noSpam : k === lang; b.style.background = on ? '#3ea6ff' : '#3a3a3a'; b.style.color = on ? '#0f0f0f' : '#fff'; });
    const shown = cs.filter(c => { const ar = /[؀-ۿ]/.test(c.text); if (lang === 'ar' && !ar) return false; if (lang === 'en' && (ar || !/[a-z]{3}/i.test(c.text))) return false; if (noSpam && (c.text.trim().length < 15 || /(.)\1{4,}|sub ?4 ?sub|check my channel/i.test(c.text))) return false; return !w || c.text.toLowerCase().includes(w); });
    info.textContent = shown.length + ' of ' + cs.length + ' comments shown'; list.textContent = '';
    shown.slice(0, 40).forEach(c => { const d = Y.el('div', 'padding:6px 8px;margin-top:4px;border-radius:8px;background:#1f1f1f'); const dir = /[؀-ۿ]/.test(c.text) ? 'rtl' : 'ltr';
      d.append(Y.el('div', 'font-size:11px;opacity:.6', c.author + (c.likes ? ' · 👍 ' + c.likes : ''))); const t = Y.el('div', 'font-size:13px;direction:' + dir, c.text.slice(0, 160)); d.append(t); list.append(d); }); };
  word.oninput = paint; paint(); return cs.length;
};

};
// ---- demoChanCard ----
SN["demoChanCard"] = function () {

window.__chanCard = () => {
  const Y = __yt; const cache = {};
  const info = async href => {
    if (cache[href]) return cache[href];
    const res = await Y.post('navigation/resolve_url', { url: new URL(href, location.origin).href }); const id = res.endpoint?.browseEndpoint?.browseId; if (!id) return null;
    const r = await Y.post('browse', { browseId: id }); const ph = JSON.stringify(r.header?.pageHeaderRenderer?.content?.pageHeaderViewModel || {});
    const meta = [...ph.matchAll(/"content":"([^"]{1,60})"/g)].map(m => m[1].replace(/[⁨⁩‎]/g, ''));
    const avatar = (ph.match(/"url":"(https:\/\/yt3[^"]+)"/) || [])[1];
    let about = {}; for (const t of [...ph.matchAll(/"token":"([^"]+)"/g)].map(m => m[1])) { const a = await Y.post('browse', { continuation: t }); const m = JSON.stringify(a).match(/"aboutChannelViewModel":(\{.*?"canonicalChannelUrl":"[^"]*")/); if (m) { about = JSON.parse(m[1] + '}'); break; } }
    const xml = await (await fetch('/feeds/videos.xml?channel_id=' + id)).text(); const dates = [...xml.matchAll(/<published>([^<]+)/g)].slice(1).map(m => new Date(m[1]));
    const perWeek = dates.length > 1 ? (dates.length - 1) / ((dates[0] - dates[dates.length - 1]) / 604800000) : 0;
    return cache[href] = { name: meta[0], handle: meta.find(x => x.startsWith('@')), subs: meta.find(x => /subscriber/.test(x)), videos: meta.find(x => /videos?$/.test(x)), avatar, joined: about.joinedDateText?.content, country: about.country, views: about.viewCountText, perWeek, last: dates[0] };
  };
  let card = null, timer = null;
  const hide = () => { clearTimeout(timer); card?.remove(); card = null; };
  const show = async (a) => { const d = await info(a.getAttribute('href')); if (!d) return; hide();
    const r = a.getBoundingClientRect(); card = Y.el('div', Y.panel + 'position:fixed;z-index:4000;width:300px;margin:0;box-shadow:0 8px 26px rgba(0,0,0,.7);left:' + Math.min(r.left, innerWidth - 320) + 'px;top:' + (r.bottom + 8) + 'px'); card.id = 'qs-chancard';
    const top = Y.el('div', 'display:flex;gap:10px;align-items:center;margin-bottom:8px'); const img = Y.el('img', 'width:44px;height:44px;border-radius:50%'); img.src = d.avatar || '';
    const nm = Y.el('div'); nm.append(Y.el('div', 'font-weight:700;font-size:15px', d.name), Y.el('div', 'opacity:.7;font-size:12px', d.handle || '')); top.append(img, nm); card.append(top);
    const row = (k, v) => { if (!v) return; const x = Y.el('div', 'display:flex;justify-content:space-between;padding:3px 0;border-top:1px solid #333;font-size:13px'); x.append(Y.el('span', 'opacity:.7', k), Y.el('b', '', v)); card.append(x); };
    row('Subscribers', d.subs?.replace(' subscribers', '')); row('Videos', d.videos?.replace(' videos', '')); row('Total views', d.views?.replace(' views', '')); row('Joined', d.joined?.replace('Joined ', '')); row('Country', d.country);
    row('Uploads', d.perWeek >= 1 ? '~' + Math.round(d.perWeek) + ' per week' : d.perWeek > 0 ? '~' + Math.round(d.perWeek * 4.3) + ' per month' : 'rare'); row('Last upload', d.last ? Math.max(0, Math.round((Date.now() - d.last) / 86400000)) + ' days ago' : '');
    document.body.append(card); const h = card.offsetHeight; if (r.bottom + 8 + h > innerHeight) card.style.top = Math.max(60, r.top - h - 8) + 'px'; };
  document.addEventListener('mouseover', e => { const a = e.target.closest?.('ytd-search ytd-video-renderer #channel-name a, ytd-search ytd-video-renderer ytd-channel-name a'); if (!a) return; clearTimeout(timer); timer = setTimeout(() => show(a), 350); });
  document.addEventListener('mouseout', e => { if (e.target.closest?.('#channel-name a, ytd-channel-name a')) { clearTimeout(timer); setTimeout(() => { if (card && !card.matches(':hover')) hide(); }, 1500); } });
  window.__showChan = show;
};

};
// ---- demoComments ----
SN["demoComments"] = function () {

window.__comments = async (videoId, pages = 3, sortNewest = false) => {
  const Y = __yt; const first = await Y.next({ videoId });
  const findTokens = (o, out = []) => { if (!o || typeof o !== 'object') return out; if (o.continuationCommand && JSON.stringify(o).length < 2000) out.push(o.continuationCommand.token); for (const k in o) findTokens(o[k], out); return out; };
  const sec = (first.contents?.twoColumnWatchNextResults?.results?.results?.contents || []).find(c => c.itemSectionRenderer?.sectionIdentifier === 'comment-item-section');
  let token = findTokens(sec)[0]; const out = [];
  if (!token) return out;
  if (sortNewest) { const h = await Y.next({ continuation: token }); const sub = JSON.stringify(h).match(/"title":"Newest first"[\s\S]{0,600}?"token":"([^"]+)"/); if (sub) token = sub[1]; }
  for (let p = 0; p < pages && token; p++) {
    const r = await Y.next({ continuation: token });
    for (const m of r.frameworkUpdates?.entityBatchUpdate?.mutations || []) { const c = m.payload?.commentEntityPayload; if (c) out.push({ text: c.properties?.content?.content || '', author: c.author?.displayName || '', likes: c.toolbar?.likeCountNotliked || '' }); }
    const items = r.onResponseReceivedEndpoints?.slice(-1)[0]; const last = JSON.stringify(items || {}); const m = last.match(/"continuationItemRenderer"[\s\S]*?"token":"([^"]+)"/g); token = m ? /"token":"([^"]+)"/.exec(m[m.length - 1])[1] : null;
  }
  return out;
};

};
// ---- demoDedupe ----
SN["demoDedupe"] = function () {

window.__dedupe = async () => {
  const Y = __yt; const cards = Y.cards().slice(0, 16);
  const norm = s => new Set(s.toLowerCase().replace(/[^a-z0-9؀-ۿ ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !['original', 'official', 'video', 'the', 'again', 'hd', 'full'].includes(w)));
  const info = await Promise.all(cards.map(async c => { const p = await Y.player(Y.idOf(c)); return { c, words: norm(p.videoDetails?.title || c.querySelector('#video-title')?.textContent || ''), date: p.microformat?.playerMicroformatRenderer?.publishDate || '9999' }; }));
  const sim = (a, b) => { const inter = [...a].filter(x => b.has(x)).length; return inter / new Set([...a, ...b]).size; };
  const groups = [];
  for (const it of info) { const g = groups.find(g => sim(g[0].words, it.words) >= 0.7 && it.words.size >= 2); g ? g.push(it) : groups.push([it]); }
  let hidden = 0;
  for (const g of groups) { if (g.length < 2) continue; g.sort((a, b) => a.date.localeCompare(b.date)); const keep = g[0]; const firstPos = g.reduce((m, x) => cards.indexOf(x.c) < cards.indexOf(m.c) ? x : m, g[0]); if (firstPos !== keep) firstPos.c.before(keep.c);
    g.slice(1).forEach(x => { x.c.style.display = 'none'; x.c.dataset.dupOf = '1'; hidden++; });
    keep.c.querySelector('.qs-dup')?.remove();
    const b = Y.el('button', 'margin-top:6px;padding:3px 10px;border:0;border-radius:6px;background:#6d28d9;color:#fff;font:700 12px Roboto,Arial;cursor:pointer', '🗂 Earliest of ' + g.length + ' copies (' + keep.date.slice(0, 10) + ') · show ' + (g.length - 1) + ' more ▾'); b.className = 'qs-dup';
    b.onclick = () => { g.slice(1).forEach(x => { x.c.style.display = ''; x.c.style.opacity = '.55'; x.c.style.marginLeft = '40px'; keep.c.after(x.c); }); b.textContent = '🗂 Showing all ' + g.length + ' copies (faded = re-uploads)'; };
    (keep.c.querySelector('#metadata-line')?.parentElement || keep.c).append(b); }
  document.getElementById('qs-dedupe')?.remove(); const box = Y.el('div', Y.panel, '🗂 Duplicates collapsed: ' + hidden + ' re-uploads hidden, the earliest copy of each kept.'); box.id = 'qs-dedupe'; box.style.fontWeight = '700'; Y.insertTop(box);
  return hidden;
};

};
// ---- demoExact ----
SN["demoExact"] = function () {
window.__exact = async () => {
  const Y = __yt, cards = Y.cards().slice(0, 12); let i = 0;
  const fmt = iso => { const d = new Date(iso); return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC'; };
  const work = async () => { while (i < cards.length) { const c = cards[i++]; const id = Y.idOf(c); if (!id) continue;
    const p = await Y.player(id); const iso = p.microformat?.playerMicroformatRenderer?.publishDate; if (!iso) continue;
    const line = c.querySelector('#metadata-line'); if (!line) continue;
    line.querySelector('.qs-exact')?.remove();
    const tag = Y.el('span', 'display:inline-block;margin-left:8px;padding:1px 8px;border-radius:6px;background:#3ea6ff;color:#0f0f0f;font-weight:700;font-size:12px', '📅 ' + fmt(iso));
    tag.className = 'qs-exact'; line.appendChild(tag); } };
  await Promise.all([work(), work(), work(), work()]);
};
};
// ---- demoExport ----
SN["demoExport"] = function () {

window.__exportDemo = () => {
  const Y = __yt; document.getElementById('qs-export')?.remove();
  const box = Y.el('div', Y.panel + 'display:flex;align-items:center;gap:10px;flex-wrap:wrap'); box.id = 'qs-export';
  const b = Y.el('button', Y.btn, '⬇ Export these results to a spreadsheet (CSV)'); const info = Y.el('span', 'opacity:.75', ''); const out = Y.el('div', 'flex-basis:100%');
  box.append(b, info, out); Y.insertTop(box);
  b.onclick = async () => {
    const cards = Y.cards().slice(0, 10); const rows = []; let n = 0;
    await Promise.all(cards.map(async c => { const id = Y.idOf(c); const p = await Y.player(id);
      let likes = ''; try { const r = await (await fetch('https://returnyoutubedislikeapi.com/votes?videoId=' + id)).json(); likes = r.likes; } catch (e) {}
      rows.push({ title: p.videoDetails.title, channel: p.videoDetails.author, date: (p.microformat?.playerMicroformatRenderer?.publishDate || '').slice(0, 10), views: +p.videoDetails.viewCount, likes, ratio: likes ? (likes / p.videoDetails.viewCount * 100).toFixed(2) + '%' : '', link: 'https://youtu.be/' + id, order: cards.indexOf(c) }); info.textContent = 'Reading ' + (++n) + ' / ' + cards.length + '…'; }));
    rows.sort((a, c) => a.order - c.order);
    const cols = ['title', 'channel', 'date', 'views', 'likes', 'ratio', 'link'];
    const csv = [cols.join(','), ...rows.map(r => cols.map(k => '"' + String(r[k]).replace(/"/g, '""') + '"').join(','))].join('\n');
    window.__csv = csv; info.textContent = '✅ youtube-results.csv saved — ' + rows.length + ' rows (preview below)';
    const t = Y.el('table', 'width:100%;border-collapse:collapse;margin-top:10px;font-size:12px;background:#fff;color:#111;border-radius:6px;overflow:hidden');
    const tr = (cells, head) => { const r = Y.el('tr'); cells.forEach(x => { const td = Y.el(head ? 'th' : 'td', 'border:1px solid #ccc;padding:4px 6px;text-align:left;white-space:nowrap;max-width:260px;overflow:hidden;text-overflow:ellipsis;' + (head ? 'background:#1d6f42;color:#fff' : ''), String(x)); r.append(td); }); return r; };
    t.append(tr(['Title', 'Channel', 'Uploaded', 'Views', 'Likes', 'Like %', 'Link'], true)); rows.slice(0, 7).forEach(r => t.append(tr([r.title, r.channel, r.date, r.views.toLocaleString(), r.likes === '' ? '' : r.likes.toLocaleString(), r.ratio, r.link])));
    out.textContent = ''; out.append(t);
  };
};

};
// ---- demoFollow ----
SN["demoFollow"] = function () {

window.__follow = {
  list: () => JSON.parse(localStorage.getItem('qsFollow') || '[]'),
  save: l => localStorage.setItem('qsFollow', JSON.stringify(l)),
  chan() { const canon = document.querySelector('link[rel=canonical]')?.href || ''; const id = (/channel\/(UC[\w-]+)/.exec(canon) || [])[1]; return id && { id, name: (document.querySelector('meta[property="og:title"]')?.content || document.title.replace(' - YouTube', '')) }; },
  addButton() {
    const Y = __yt; document.getElementById('qs-follow')?.remove();
    const c = this.chan(); if (!c) return 'no channel';
    const b = Y.el('button', Y.btn + 'margin-left:10px;font-size:14px;padding:9px 16px;border-radius:18px;'); b.id = 'qs-follow';
    const paint = () => { const on = this.list().some(x => x.id === c.id); b.textContent = on ? '✅ Following (saved in this browser)' : '⭐ Follow without signing in'; b.style.background = on ? '#2ba640' : '#3ea6ff'; b.style.color = on ? '#fff' : '#0f0f0f'; };
    b.onclick = () => { let l = this.list(); l = l.some(x => x.id === c.id) ? l.filter(x => x.id !== c.id) : [...l, c]; this.save(l); paint(); };
    paint();
    const sub = [...document.querySelectorAll('button, a')].find(e => e.textContent.trim() === 'Subscribe' && e.offsetParent);
    const row = sub ? sub.closest('div[class*="flexible-actions"], yt-flexible-actions-view-model') || sub.parentElement.parentElement : document.body;
    row.appendChild(b); return 'button added for ' + c.name;
  },
  async renderHome() {
    const Y = __yt; document.getElementById('qs-home')?.remove();
    const box = Y.el('div', 'padding:16px 24px;color:#f1f1f1;font:500 14px Roboto,Arial,sans-serif'); box.id = 'qs-home';
    box.append(Y.el('div', 'font-size:20px;font-weight:700;margin-bottom:4px', '⭐ New from channels you follow'), Y.el('div', 'opacity:.7;margin-bottom:14px;font-size:13px', 'Signed out · saved in this browser · ' + this.list().map(c => c.name).join(', ')));
    const grid = Y.el('div', 'display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px'); box.append(grid);
    const host = document.querySelector('ytd-browse[page-subtype=home] #primary') || document.querySelector('ytd-browse #primary');
    host.prepend(box);
    const items = [];
    for (const c of this.list()) { const xml = await (await fetch('/feeds/videos.xml?channel_id=' + c.id)).text();
      for (const e of xml.split('<entry>').slice(1, 5)) items.push({ id: /<yt:videoId>([^<]+)/.exec(e)[1], title: (/<title>([^<]+)/.exec(e) || [])[1], date: /<published>([^<]+)/.exec(e)[1], ch: c.name }); }
    items.sort((a, b) => b.date.localeCompare(a.date));
    const ago = d => { const s = (Date.now() - new Date(d)) / 1000; return s < 86400 ? Math.round(s / 3600) + ' hours ago' : Math.round(s / 86400) + ' days ago'; };
    const dec = s => (s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    for (const it of items.slice(0, 8)) { const a = Y.el('a', 'color:inherit;text-decoration:none'); a.href = '/watch?v=' + it.id;
      const img = Y.el('img', 'width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px;display:block'); img.src = 'https://i.ytimg.com/vi/' + it.id + '/mqdefault.jpg';
      a.append(img, Y.el('div', 'font-weight:700;margin-top:6px;font-size:13px;line-height:17px;max-height:34px;overflow:hidden', dec(it.title)), Y.el('div', 'opacity:.7;font-size:12px;margin-top:2px', it.ch + ' · ' + ago(it.date))); grid.append(a); }
    return items.length;
  }
};

};
// ---- demoHistory ----
SN["demoHistory"] = function () {

window.__history = {
  list: () => JSON.parse(localStorage.getItem('qsHistory') || '[]'),
  async record(seekTo) {
    const Y = __yt; const id = new URLSearchParams(location.search).get('v'); const p = await Y.player(id); const len = +p.videoDetails.lengthSeconds;
    for (let t = 0; t < 60 && document.querySelector('.ad-showing'); t++) { await new Promise(r => setTimeout(r, 500)); document.querySelector('.ytp-skip-ad-button, .ytp-ad-skip-button-modern')?.click(); }
    const v = document.querySelector('video'); if (seekTo != null) { v.currentTime = seekTo; await new Promise(r => setTimeout(r, 800)); } v.pause();
    const pct = Math.min(100, Math.round(v.currentTime / len * 100));
    const l = this.list().filter(x => x.id !== id); l.unshift({ id, title: p.videoDetails.title, ch: p.videoDetails.author, pct, len, at: new Date().toISOString() }); localStorage.setItem('qsHistory', JSON.stringify(l));
    return pct + '% of ' + p.videoDetails.title;
  },
  render() {
    const Y = __yt; document.getElementById('qs-history')?.remove();
    const page = Y.el('div', 'position:fixed;top:56px;left:72px;right:0;bottom:0;z-index:2500;background:#0f0f0f;color:#f1f1f1;font:500 14px Roboto,Arial,sans-serif;padding:20px 40px;overflow:auto'); page.id = 'qs-history';
    const q = Y.el('input', 'width:360px;padding:8px 12px;border-radius:18px;border:1px solid #444;background:#121212;color:#fff;font:14px Roboto,Arial;margin:6px 0 14px'); q.placeholder = '🔎 Search your watch history'; q.id = 'qs-hq'; q.addEventListener('keydown', e => e.stopPropagation());
    const list = Y.el('div');
    page.append(Y.el('div', 'font-size:24px;font-weight:700', '🕘 Watch history (this browser, no account)'), Y.el('div', 'opacity:.7;font-size:13px', this.list().length + ' videos · kept only on this computer'), q, list);
    const paint = () => { list.textContent = ''; const s = q.value.toLowerCase();
      for (const it of this.list().filter(x => !s || (x.title + x.ch).toLowerCase().includes(s))) {
        const row = Y.el('a', 'display:flex;gap:14px;padding:8px;border-radius:10px;color:inherit;text-decoration:none;margin-bottom:6px;background:#181818'); row.href = '/watch?v=' + it.id + '&t=' + Math.round(it.pct / 100 * it.len);
        const th = Y.el('div', 'position:relative;width:168px;flex:none'); const img = Y.el('img', 'width:168px;aspect-ratio:16/9;object-fit:cover;border-radius:8px;display:block'); img.src = 'https://i.ytimg.com/vi/' + it.id + '/mqdefault.jpg';
        const bar = Y.el('div', 'position:absolute;left:0;bottom:0;height:4px;background:#ff0033;border-radius:0 0 0 8px;width:' + it.pct + '%'); th.append(img, bar);
        const d = new Date(it.at); const txt = Y.el('div');
        txt.append(Y.el('div', 'font-weight:700;font-size:15px', it.title), Y.el('div', 'opacity:.75;font-size:13px;margin-top:3px', it.ch), Y.el('div', 'font-size:12px;margin-top:6px;color:' + (it.pct >= 90 ? '#2ba640' : '#ffb020'), (it.pct >= 90 ? '✓ Watched' : '▶ ' + it.pct + '% watched — click to resume') + '  ·  ' + d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })));
        row.append(th, txt); list.append(row); } };
    q.oninput = paint; paint(); document.body.append(page);
  }
};

};
// ---- demoList ----
SN["demoList"] = function () {

window.__listView = () => {
  const Y = __yt; document.getElementById('qs-list')?.remove();
  if (!document.getElementById('qs-list-css')) { const s = document.createElement('style'); s.id = 'qs-list-css'; s.textContent = `
    html.qs-compact ytd-search ytd-video-renderer { margin-top: 4px !important; }
    html.qs-compact ytd-search ytd-video-renderer #dismissible { padding: 6px 8px; border-radius: 10px; background: #1b1b1b; align-items: center; }
    html.qs-compact ytd-search ytd-video-renderer ytd-thumbnail { width: 128px !important; min-width: 128px !important; max-width: 128px !important; flex: none !important; margin-right: 12px !important; }
    html.qs-compact ytd-search ytd-video-renderer #description-text, html.qs-compact ytd-search ytd-video-renderer .metadata-snippet-container,
    html.qs-compact ytd-search ytd-video-renderer #badges, html.qs-compact ytd-search ytd-video-renderer #expandable-metadata,
    html.qs-compact ytd-search ytd-video-renderer #channel-thumbnail, html.qs-compact ytd-search ytd-video-renderer ytd-badge-supported-renderer { display: none !important; }
    html.qs-compact ytd-search ytd-video-renderer #video-title { font-size: 14px !important; line-height: 18px !important; max-height: 18px; -webkit-line-clamp: 1 !important; }
    html.qs-compact ytd-search ytd-video-renderer #channel-info { padding: 0 !important; margin: 0 !important; }
    html.qs-compact ytd-search ytd-video-renderer #meta, html.qs-compact ytd-search ytd-video-renderer .text-wrapper { display: flex; flex-direction: column; justify-content: center; }
    html.qs-compact ytd-search ytd-shelf-renderer, html.qs-compact ytd-search ytd-reel-shelf-renderer, html.qs-compact ytd-search grid-shelf-view-model { display: none !important; }
  `; document.head.append(s); }
  const box = Y.el('div', Y.panel + 'display:flex;align-items:center;gap:10px'); box.id = 'qs-list';
  const b = Y.el('button', Y.btn); const info = Y.el('span', 'opacity:.75;font-size:12px');
  const paint = () => { const on = document.documentElement.classList.contains('qs-compact'); b.textContent = on ? '▦ Normal view' : '☰ Compact list view'; info.textContent = on ? 'Slim rows: ~3x more videos per screen. Shelves hidden.' : 'Switch to slim rows to scan results faster'; };
  b.onclick = () => { document.documentElement.classList.toggle('qs-compact'); paint(); };
  box.append(b, info); Y.insertTop(box); paint();
};

};
// ---- demoMoments ----
SN["demoMoments"] = function () {

window.__moments = async () => {
  const Y = __yt; const id = new URLSearchParams(location.search).get('v'); const v = document.querySelector('video'); const dur = v.duration || 1347;
  const cs = await __comments(id, 12); const hits = {};
  for (const c of cs) for (const m of c.text.matchAll(/\b(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\b/g)) { const s = (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]); if (s < dur) { const k = Math.round(s / 10) * 10; (hits[k] = hits[k] || []).push(c.text.slice(0, 60)); } }
  const bar = document.querySelector('.ytp-progress-bar'); document.getElementById('qs-marks')?.remove();
  const layer = Y.el('div', 'position:absolute;left:0;right:0;bottom:6px;height:0;pointer-events:none;z-index:60'); layer.id = 'qs-marks'; bar.appendChild(layer);
  const max = Math.max(...Object.values(hits).map(a => a.length));
  for (const [k, arr] of Object.entries(hits)) { const h = 8 + arr.length / max * 16;
    const mk = Y.el('div', 'position:absolute;bottom:0;width:5px;margin-left:-2px;border-radius:3px;background:#ffd400;box-shadow:0 0 4px #000;height:' + h + 'px;left:' + (k / dur * 100) + '%'); layer.append(mk); }
  document.getElementById('qs-moments')?.remove();
  const box = Y.el('div', Y.panel + 'position:fixed;top:64px;right:14px;width:300px;z-index:3000;box-shadow:0 6px 20px rgba(0,0,0,.6);margin:0'); box.id = 'qs-moments';
  box.append(Y.el('div', 'font-weight:700;font-size:15px;margin-bottom:6px', '🔥 Moments people mention in comments'), Y.el('div', 'opacity:.7;font-size:12px;margin-bottom:6px', cs.length + ' comments read · yellow marks on the progress bar'));
  const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  Object.entries(hits).sort((a, b) => b[1].length - a[1].length).slice(0, 6).forEach(([k, arr]) => { const r = Y.el('div', 'padding:5px 8px;margin-top:4px;border-radius:8px;background:#1f1f1f;cursor:pointer');
    r.append(Y.el('div', 'font-weight:700;color:#ffd400', '▶ ' + mmss(+k) + '  ·  ' + arr.length + ' mention' + (arr.length > 1 ? 's' : '')), Y.el('div', 'font-size:12px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', arr[0]));
    r.onclick = () => { v.currentTime = +k; v.play(); }; box.append(r); });
  document.body.append(box); return Object.keys(hits).length;
};

};
// ---- demoNotebook ----
SN["demoNotebook"] = function () {

window.__notebook = {
  list: () => JSON.parse(localStorage.getItem('qsNotebook') || '[]'),
  save: l => localStorage.setItem('qsNotebook', JSON.stringify(l)),
  mmss: s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'),
  show() {
    const Y = __yt; document.getElementById('qs-notebook')?.remove();
    const box = Y.el('div', Y.panel + 'position:fixed;top:64px;right:14px;width:330px;z-index:3000;box-shadow:0 6px 20px rgba(0,0,0,.6);margin:0'); box.id = 'qs-notebook';
    const head = Y.el('div', 'font-weight:700;font-size:15px;margin-bottom:8px', '📒 Research notebook');
    const note = Y.el('input', 'width:100%;box-sizing:border-box;padding:6px 8px;border-radius:8px;border:1px solid #555;background:#1a1a1a;color:#fff;font:13px Roboto,Arial;margin-bottom:6px'); note.placeholder = 'Note for this moment…'; note.id = 'qs-note';
    note.addEventListener('keydown', e => e.stopPropagation());
    const row = Y.el('div', 'display:flex;gap:6px;margin-bottom:8px');
    const add = Y.el('button', Y.btn, '📌 Save this moment'); const exp = Y.el('button', Y.btn + 'background:#555;color:#fff', '⬇ Export');
    row.append(add, exp); const list = Y.el('div', 'max-height:300px;overflow:auto');
    box.append(head, note, row, list); document.body.append(box);
    const paint = () => { list.textContent = ''; for (const it of this.list().slice().reverse()) { const a = Y.el('a', 'display:block;padding:6px 8px;margin-top:4px;border-radius:8px;background:#1f1f1f;color:inherit;text-decoration:none'); a.href = '/watch?v=' + it.id + '&t=' + Math.floor(it.t);
      a.append(Y.el('div', 'font-weight:700;color:#3ea6ff', '▶ ' + this.mmss(it.t) + ' · ' + it.title.slice(0, 38)), Y.el('div', 'font-size:12px;opacity:.85', it.note || '—')); list.append(a); } };
    add.onclick = () => { const v = document.querySelector('video'); const id = new URLSearchParams(location.search).get('v'); const title = document.title.replace(' - YouTube', '');
      this.save([...this.list(), { id, t: v.currentTime, title, note: note.value, saved: new Date().toISOString() }]); note.value = ''; paint(); };
    exp.onclick = () => { const text = this.list().map(it => this.mmss(it.t) + '  ' + it.title + '\n   https://youtu.be/' + it.id + '?t=' + Math.floor(it.t) + '\n   Note: ' + (it.note || '')).join('\n\n');
      const pre = Y.el('pre', 'white-space:pre-wrap;font:12px/16px monospace;background:#111;padding:8px;border-radius:8px;margin-top:8px;max-height:200px;overflow:auto', text); list.prepend(pre);
      const a = Y.el('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = 'youtube-notebook.txt'; window.__lastExport = text; };
    paint();
  }
};

};
// ---- demoOTD ----
SN["demoOTD"] = function () {

window.__onThisDay = async () => {
  const Y = __yt, q = Y.words(); document.getElementById('qs-otd')?.remove();
  const now = new Date(); const mm = String(now.getMonth() + 1).padStart(2, '0'), dd = String(now.getDate()).padStart(2, '0');
  const cur = (/after:(\d{4})/.exec(new URLSearchParams(location.search).get('search_query') || '') || [])[1];
  const label = now.toLocaleString('en', { day: 'numeric', month: 'long' });
  const box = Y.el('div', Y.panel); box.id = 'qs-otd';
  box.append(Y.el('div', 'font-weight:700;font-size:14px;margin-bottom:8px', '📅 On this day (' + label + ') in past years — “' + q + '”' + (cur ? '  ·  showing ' + label + ' ' + cur : '')));
  const row = Y.el('div', 'display:flex;flex-wrap:wrap;gap:6px'); box.append(row); Y.insertTop(box);
  const next = d => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
  const years = []; for (let y = now.getFullYear() - 1; y >= 2007; y--) years.push(y);
  const chips = {};
  for (const y of years) { const c = Y.el('button', Y.btn + 'background:' + (String(y) === cur ? '#ff0033;color:#fff' : '#3a3a3a;color:#fff') + ';display:flex;flex-direction:column;align-items:center;line-height:15px;padding:4px 10px');
    c.append(Y.el('span', 'font-weight:700', String(y)), Y.el('span', 'font-size:11px;opacity:.7', '…')); const day = y + '-' + mm + '-' + dd;
    c.onclick = () => location.assign('/results?search_query=' + encodeURIComponent(q + ' after:' + day + ' before:' + next(day))); row.append(c); chips[y] = c; }
  let i = 0; const work = async () => { while (i < years.length) { const y = years[i++]; const day = y + '-' + mm + '-' + dd; const j = await Y.search(q + ' after:' + day + ' before:' + next(day)); let n = 0; const walk = o => { if (!o || typeof o !== 'object') return; if (o.videoRenderer) { n++; return; } for (const k in o) walk(o[k]); }; walk(j.contents); chips[y].lastChild.textContent = n >= 18 ? '20+ videos' : n + ' videos'; } };
  await Promise.all([work(), work(), work(), work()]);
};

};
// ---- demoOriginal ----
SN["demoOriginal"] = function () {
window.__original = () => {
  const Y = __yt; document.getElementById('qs-original')?.remove();
  const box = Y.el('div', Y.panel + 'margin:0 0 12px'); box.id = 'qs-original';
  const b = Y.el('button', Y.btn, '🔍 Find the original upload'); const list = Y.el('div', 'margin-top:8px');
  box.append(b, list); document.querySelector('#secondary-inner, #secondary').prepend(box);
  b.onclick = async () => {
    b.textContent = 'Searching copies…'; const here = new URLSearchParams(location.search).get('v');
    const me = await Y.player(here); const title = me.videoDetails.title;
    const norm = s => s.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !['original','official','the','video','again'].includes(w));
    const want = new Set(norm(title));
    const j = await Y.search(title); const vids = []; const walk = o => { if (!o || typeof o !== 'object') return; if (o.videoRenderer) { vids.push(o.videoRenderer); return; } for (const k in o) walk(o[k]); }; walk(j.contents);
    const similar = vids.filter(v => { const w = norm(v.title.runs.map(r => r.text).join('')); const hit = w.filter(x => want.has(x)).length; return hit >= Math.max(2, want.size * 0.6) && !/where|now|react|living|years ago/i.test(v.title.runs[0].text); });
    if (!similar.some(v => v.videoId === here)) similar.push({ videoId: here, title: { runs: [{ text: title }] }, ownerText: { runs: [{ text: me.videoDetails.author }] } });
    const rows = await Promise.all(similar.slice(0, 12).map(async v => { const p = v.videoId === here ? me : await Y.player(v.videoId); return { id: v.videoId, date: p.microformat?.playerMicroformatRenderer?.publishDate || '', ch: v.ownerText?.runs?.[0]?.text || '', views: +(p.videoDetails?.viewCount || 0) }; }));
    rows.sort((a, c) => a.date.localeCompare(c.date));
    b.textContent = '✅ ' + rows.length + ' copies found — oldest first';
    list.textContent = '';
    rows.forEach((r, k) => { const row = Y.el('a', 'display:block;padding:6px 8px;margin-top:4px;border-radius:8px;text-decoration:none;color:inherit;background:' + (k === 0 ? '#1e4620' : r.id === here ? '#3a3a3a' : 'transparent'));
      row.href = '/watch?v=' + r.id;
      row.append(Y.el('div', 'font-weight:700', (k === 0 ? '⭐ EARLIEST · ' : '') + r.date.slice(0, 10) + (r.id === here ? '  ← this video' : '')), Y.el('div', 'opacity:.8;font-size:12px', r.ch + ' · ' + Y.compact(r.views) + ' views'));
      list.append(row); });
  };
};
};
// ---- demoSaver ----
SN["demoSaver"] = function () {

window.__saver = () => {
  const Y = __yt; const P = document.getElementById('movie_player'); const v = document.querySelector('video'); document.getElementById('qs-saver')?.remove();
  const box = Y.el('div', Y.panel + 'position:fixed;top:64px;right:14px;width:300px;z-index:3000;box-shadow:0 6px 20px rgba(0,0,0,.6);margin:0'); box.id = 'qs-saver';
  const q = Y.el('div', 'font-size:12px;opacity:.8;margin:4px 0 8px'); const audio = Y.el('button', Y.btn + 'width:100%', '🎧 Audio only + lowest quality (data saver)');
  const sleepRow = Y.el('div', 'display:flex;gap:5px;flex-wrap:wrap;margin-top:10px'); const timer = Y.el('div', 'margin-top:8px;font-weight:700;color:#ffd400;font-size:14px');
  box.append(Y.el('div', 'font-weight:700;font-size:15px', '🔋 Data saver & sleep timer'), q, audio, Y.el('div', 'margin-top:10px;font-weight:700', '😴 Sleep timer'), sleepRow, timer); document.body.append(box);
  const showQ = () => { q.textContent = 'Playing at: ' + (P.getPlaybackQuality?.() || '?') + (document.documentElement.classList.contains('qs-audio') ? ' · picture hidden' : ''); };
  if (!document.getElementById('qs-audio-css')) { const s = document.createElement('style'); s.id = 'qs-audio-css'; s.textContent = 'html.qs-audio #movie_player video{opacity:0!important} html.qs-audio #movie_player .html5-video-container{background:#111 center/120px no-repeat} #qs-cover{display:none} html.qs-audio #qs-cover{display:flex}'; document.head.append(s); }
  if (!document.getElementById('qs-cover')) { const c = Y.el('div', 'position:absolute;inset:0;align-items:center;justify-content:center;flex-direction:column;gap:8px;color:#fff;font:700 18px Roboto,Arial;z-index:10;pointer-events:none;background:radial-gradient(circle,#1d2b3a,#0b0b0b)'); c.id = 'qs-cover'; c.append(Y.el('div', 'font-size:54px', '🎧'), Y.el('div', '', 'Audio only — saving data'), Y.el('div', 'font-size:13px;opacity:.7;font-weight:500', 'Lowest quality stream · picture hidden')); P.append(c); }
  audio.onclick = () => { const on = document.documentElement.classList.toggle('qs-audio'); if (on) { P.setPlaybackQualityRange?.('tiny', 'tiny'); P.setPlaybackQuality?.('tiny'); } else { P.setPlaybackQualityRange?.('auto'); } audio.textContent = on ? '🎬 Show video again' : '🎧 Audio only + lowest quality (data saver)'; setTimeout(showQ, 1200); };
  let end = 0, iv;
  const start = (min, atEnd) => { clearInterval(iv); end = atEnd ? null : Date.now() + min * 60000; iv = setInterval(() => { if (end === null) { const left = v.duration - v.currentTime; timer.textContent = '⏳ Pausing at end of video (' + Math.ceil(left / 60) + ' min left)'; v.loop = false; return; } const s = Math.max(0, (end - Date.now()) / 1000); timer.textContent = '⏳ Pausing in ' + Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); if (s <= 0) { v.pause(); clearInterval(iv); timer.textContent = '💤 Paused by sleep timer'; } }, 500); };
  [['15 min', 15], ['30 min', 30], ['60 min', 60]].forEach(([t, m]) => { const b = Y.el('button', Y.btn + 'background:#3a3a3a;color:#fff', t); b.onclick = () => start(m); sleepRow.append(b); });
  const e = Y.el('button', Y.btn + 'background:#3a3a3a;color:#fff', 'End of video'); e.onclick = () => start(0, true); sleepRow.append(e); showQ();
};

};
// ---- demoSelect ----
SN["demoSelect"] = function () {

window.__select = () => {
  const Y = __yt; document.getElementById('qs-select')?.remove();
  const cards = Y.cards().slice(0, 14);
  const bar = Y.el('div', Y.panel + 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;position:relative;z-index:2100'); bar.id = 'qs-select';
  const count = Y.el('b', 'margin-right:6px', '0 selected');
  const out = Y.el('div', 'flex-basis:100%;font-size:12px;opacity:.85;white-space:pre-wrap');
  const sel = () => cards.filter(c => c.querySelector('.qs-check')?.checked);
  const mk = (t, f) => { const b = Y.el('button', Y.btn + 'background:#3a3a3a;color:#fff', t); b.onclick = f; bar.append(b); };
  bar.append(count);
  mk('↗ Open all in new tabs', () => { out.textContent = '✅ Would open ' + sel().length + ' tabs:\n' + sel().map(c => 'youtube.com/watch?v=' + Y.idOf(c)).join('\n'); });
  mk('📋 Copy links', () => { const t = sel().map(c => c.querySelector('#video-title').textContent.trim() + ' — https://youtu.be/' + Y.idOf(c)).join('\n'); navigator.clipboard?.writeText(t).catch(() => {}); out.textContent = '📋 Copied ' + sel().length + ' links:\n' + t; });
  mk('⬇ Export CSV', () => { out.textContent = '⬇ youtube-selected.csv — ' + sel().length + ' rows'; });
  mk('Clear', () => { cards.forEach(c => { const x = c.querySelector('.qs-check'); if (x) { x.checked = false; x.dispatchEvent(new Event('change')); } }); out.textContent = ''; });
  bar.append(out); Y.insertTop(bar);
  for (const c of cards) { if (c.querySelector('.qs-check')) continue; const box = Y.el('input', 'position:absolute;top:10px;left:10px;width:22px;height:22px;z-index:5;accent-color:#3ea6ff;cursor:pointer'); box.type = 'checkbox'; box.className = 'qs-check';
    const th = c.querySelector('ytd-thumbnail') || c; th.style.position = 'relative'; th.append(box);
    box.addEventListener('click', e => e.stopPropagation());
    box.addEventListener('change', () => { c.style.outline = box.checked ? '3px solid #3ea6ff' : 'none'; c.style.borderRadius = '12px'; count.textContent = sel().length + ' selected'; }); }
};

};
// ---- demoShops ----
SN["demoShops"] = function () {

window.__shops = async () => {
  const Y = __yt; const shops = [['Amazon', /amzn\.to|amazon\.[a-z.]+|a\.co\//i, '#ff9900', '#111'], ['Noon', /noon\.com/i, '#feee00', '#111'], ['AliExpress', /aliexpress|s\.click\.ali/i, '#e43225', '#fff'], ['Temu', /temu\.(com|to)/i, '#fb7701', '#fff'], ['Walmart', /walmart\.com/i, '#0071ce', '#fff'], ['eBay', /ebay\.[a-z.]+/i, '#86b817', '#111'], ['Shopify/own store', /myshopify|\.store\b|\/shop\//i, '#5e8e3e', '#fff']];
  const cards = Y.cards().slice(0, 12); let i = 0; const summary = {};
  const work = async () => { while (i < cards.length) { const c = cards[i++]; const id = Y.idOf(c); if (!id) continue;
    const p = await Y.player(id); const d = p.videoDetails?.shortDescription || ''; const links = d.match(/https?:\/\/\S+/g) || [];
    const row = Y.el('div', 'display:flex;flex-wrap:wrap;gap:5px;margin-top:6px'); row.className = 'qs-shops';
    let any = false;
    for (const [name, re, bg, fg] of shops) { const n = links.filter(l => re.test(l)).length; if (n) { any = true; summary[name] = (summary[name] || 0) + 1; row.append(Y.el('span', 'padding:2px 8px;border-radius:6px;font:700 12px Roboto,Arial;background:' + bg + ';color:' + fg, '🛒 ' + name + ' ×' + n)); } }
    if (!any) row.append(Y.el('span', 'padding:2px 8px;border-radius:6px;font:600 12px Roboto,Arial;background:#3a3a3a;color:#bbb', links.length ? 'No shop links (' + links.length + ' other links)' : 'No links'));
    c.querySelector('.qs-shops')?.remove(); (c.querySelector('#metadata-line')?.parentElement || c).append(row); } };
  await Promise.all([work(), work(), work(), work()]); return summary;
};

};
// ---- demoSorts ----
SN["demoSorts"] = function () {

window.__sorts = async () => {
  const Y = __yt; document.getElementById('qs-sorts')?.remove(); document.querySelectorAll('.qs-shops').forEach(e => e.remove());
  const cards = Y.cards().slice(0, 14); const data = new Map();
  const box = Y.el('div', Y.panel + 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;position:relative;z-index:2100'); box.id = 'qs-sorts';
  const status = Y.el('span', 'flex-basis:100%;font-size:12px;opacity:.75;margin-top:4px', 'Reading views, likes and length…');
  box.append(Y.el('b', 'margin-right:4px', 'Sort:'));
  await Promise.all(cards.map(async c => { const id = Y.idOf(c); const p = await Y.player(id); let likes = 0; try { likes = (await (await fetch('https://returnyoutubedislikeapi.com/votes?videoId=' + id)).json()).likes || 0; } catch (e) {}
    const views = +p.videoDetails.viewCount, len = +p.videoDetails.lengthSeconds; data.set(c, { views, len, likes, ratio: views ? likes / views * 100 : 0 });
    c.querySelector('.qs-stat')?.remove(); const s = Y.el('div', 'display:inline-block;margin-top:6px;padding:2px 8px;border-radius:6px;background:#1f3b57;color:#cfe8ff;font:700 12px Roboto,Arial', '👁 ' + Y.compact(views) + '   👍 ' + (views ? (likes / views * 100).toFixed(2) : 0) + '%   ⏱ ' + Math.floor(len / 60) + ':' + String(len % 60).padStart(2, '0')); s.className = 'qs-stat'; (c.querySelector('#metadata-line')?.parentElement || c).append(s); }));
  const list = cards[0].parentElement; const original = [...cards];
  const apply = (fn, label, filter) => { const arr = [...original].sort(fn); arr.forEach(c => { list.appendChild(c); c.style.display = filter && !filter(data.get(c)) ? 'none' : ''; });
    list.prepend(...arr.filter(c => c.style.display !== 'none')); box.querySelectorAll('button').forEach(b => b.style.outline = b.textContent === label ? '2px solid #fff' : 'none');
    status.textContent = label + ' · ' + arr.filter(c => c.style.display !== 'none').length + ' videos shown'; window.scrollTo(0, 0); };
  const B = (label, fn, filter) => { const b = Y.el('button', Y.btn + 'background:#3a3a3a;color:#fff', label); b.onclick = () => apply(fn, label, filter); box.append(b); };
  B('Relevance', (a, b) => original.indexOf(a) - original.indexOf(b));
  B('Most viewed', (a, b) => data.get(b).views - data.get(a).views);
  B('Best like %', (a, b) => data.get(b).ratio - data.get(a).ratio);
  B('Longest', (a, b) => data.get(b).len - data.get(a).len);
  B('Shortest', (a, b) => data.get(a).len - data.get(b).len);
  B('💎 Hidden gems', (a, b) => data.get(b).ratio - data.get(a).ratio, d => d.ratio >= 0.8 && d.views < 100000);
  box.append(status); status.textContent = cards.length + ' videos ready. Hidden gems = like % ≥ 0.8 and under 100K views.'; Y.insertTop(box);
};

};
// ---- demoTimeline ----
SN["demoTimeline"] = function () {
window.__timeline = async () => {
  const Y = __yt, q = Y.words();
  const curYear = (/after:(\d{4})/.exec(new URLSearchParams(location.search).get('search_query') || '') || [])[1];
  document.getElementById('qs-timeline')?.remove();
  const box = Y.el('div', Y.panel); box.id = 'qs-timeline';
  const head = Y.el('div', 'font-weight:700;margin-bottom:10px;font-size:14px', '📊 Uploads about “' + q + '” per year — click a year to open it');
  const chart = Y.el('div', 'display:flex;align-items:flex-end;gap:5px;height:130px');
  box.append(head, chart); Y.insertTop(box);
  const years = []; for (let y = 2006; y <= 2026; y++) years.push(y);
  const bars = {};
  for (const y of years) {
    const col = Y.el('div', 'flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;height:100%;cursor:pointer');
    const num = Y.el('div', 'font-size:10px;opacity:.85', '');
    const bar = Y.el('div', 'width:100%;height:3px;background:#555;border-radius:4px 4px 0 0;transition:height .5s');
    const lab = Y.el('div', 'font-size:11px;font-weight:700;' + (String(y) === curYear ? 'color:#ff4e45' : 'opacity:.8'), String(y));
    col.onclick = () => location.assign('/results?search_query=' + encodeURIComponent(q + ' after:' + y + '-01-01 before:' + (y + 1) + '-01-01'));
    col.append(num, bar, lab); chart.append(col); bars[y] = { bar, num };
  }
  const counts = {}; let i = 0;
  const draw = () => { const max = Math.max(1, ...Object.values(counts)); for (const y in counts) { bars[y].bar.style.height = Math.max(3, counts[y] / max * 92) + 'px'; bars[y].bar.style.background = String(y) === curYear ? '#ff0033' : '#3ea6ff'; bars[y].num.textContent = Y.compact(counts[y]); } };
  const work = async () => { while (i < years.length) { const y = years[i++]; const j = await Y.search(q + ' after:' + y + '-01-01 before:' + (y + 1) + '-01-01'); counts[y] = +j.estimatedResults || 0; draw(); } };
  await Promise.all([work(), work(), work(), work()]);
};
};
// ---- demoToolkit ----
SN["demoToolkit"] = function () {

window.__toolkit = async () => {
  const Y = __yt; const id = new URLSearchParams(location.search).get('v'); const p = await Y.player(id); document.getElementById('qs-toolkit')?.remove();
  const date = new Date(p.microformat.playerMicroformatRenderer.publishDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const cite = '“' + p.videoDetails.title + '” — ' + p.videoDetails.author + ', YouTube, ' + date + '. https://youtu.be/' + id;
  const box = Y.el('div', Y.panel + 'position:fixed;top:64px;right:14px;width:320px;z-index:3000;box-shadow:0 6px 20px rgba(0,0,0,.6);margin:0'); box.id = 'qs-toolkit';
  const out = Y.el('div', 'margin-top:8px;font-size:12px;background:#111;border-radius:8px;padding:8px;display:none;word-break:break-word');
  const mk = (t, f) => { const b = Y.el('button', Y.btn + 'width:100%;margin-top:6px;text-align:left', t); b.onclick = f; box.append(b); };
  box.append(Y.el('div', 'font-weight:700;font-size:15px', '🧰 Research toolkit'));
  mk('📋 Copy citation', () => { navigator.clipboard?.writeText(cite).catch(() => {}); out.style.display = 'block'; out.textContent = '✅ Copied:\n' + cite; });
  mk('🖼 Open full-size thumbnail', () => { const o = Y.el('div', 'position:fixed;inset:0;z-index:5000;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;flex-direction:column;gap:8px;cursor:zoom-out'); o.id = 'qs-thumb';
    const img = Y.el('img', 'max-width:88vw;max-height:78vh;border-radius:8px;box-shadow:0 10px 40px #000'); img.src = 'https://i.ytimg.com/vi/' + id + '/maxresdefault.jpg'; img.onerror = () => { img.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'; };
    o.append(img, Y.el('div', 'color:#fff;font:600 13px Roboto,Arial', 'Full-resolution thumbnail · right-click to save · click to close')); o.onclick = () => o.remove(); document.body.append(o); });
  mk('🏛 Save to Internet Archive (Wayback Machine)', () => { out.style.display = 'block'; out.textContent = '🏛 Archive link (opens in a new tab):\nweb.archive.org/save/youtube.com/watch?v=' + id + '\nKeeps a copy of the page even if the video is deleted.'; });
  box.append(out); document.body.append(box);
};

};
// ---- demoVPD ----
SN["demoVPD"] = function () {

window.__vpd = async () => {
  const Y = __yt; const cards = Y.cards().slice(0, 12); let i = 0;
  const work = async () => { while (i < cards.length) { const c = cards[i++]; const id = Y.idOf(c); if (!id) continue; const p = await Y.player(id);
    const iso = p.microformat?.playerMicroformatRenderer?.publishDate; const views = +p.videoDetails?.viewCount; if (!iso || !views) continue;
    const days = Math.max(1, (Date.now() - new Date(iso)) / 86400000); const vpd = views / days;
    const [bg, fg, tag] = vpd >= 10000 ? ['#ff0033', '#fff', '🔥'] : vpd >= 1000 ? ['#ff8c1a', '#111', '📈'] : vpd >= 100 ? ['#3a3a3a', '#ddd', '📊'] : ['#2a2a2a', '#999', '🐢'];
    c.querySelector('.qs-vpd')?.remove(); const b = Y.el('span', 'display:inline-block;margin-left:8px;padding:1px 8px;border-radius:6px;font:700 12px Roboto,Arial;background:' + bg + ';color:' + fg, tag + ' ' + Y.compact(Math.round(vpd)) + ' views/day'); b.className = 'qs-vpd';
    b.title = Y.compact(views) + ' views in ' + Math.round(days) + ' days'; c.querySelector('#metadata-line')?.append(b); } };
  await Promise.all([work(), work(), work(), work()]);
};

};
// ---- r2Boost ----
SN["r2Boost"] = function () {

window.__boost = () => {
  const Y = __yt; const v = document.querySelector('video'); document.getElementById('qs-boost')?.remove();
  const box = Y.el('div', Y.panel + 'position:fixed;top:64px;right:14px;width:300px;z-index:3000;box-shadow:0 6px 20px rgba(0,0,0,.6);margin:0'); box.id = 'qs-boost';
  const label = Y.el('div', 'font-size:28px;font-weight:800;margin:6px 0;color:#3ea6ff', '🔊 100%');
  const slider = Y.el('input', 'width:100%;accent-color:#3ea6ff'); slider.type = 'range'; slider.min = 100; slider.max = 400; slider.step = 25; slider.value = 100; slider.id = 'qs-boost-slider';
  const presets = Y.el('div', 'display:flex;gap:5px;margin:6px 0'); const meter = Y.el('canvas'); meter.width = 272; meter.height = 70; meter.style.cssText = 'width:272px;height:70px;background:#111;border-radius:8px;display:block;margin-top:6px';
  box.append(Y.el('div', 'font-weight:700;font-size:15px', '🎚 Volume booster'), Y.el('div', 'font-size:12px;opacity:.7', 'For quiet videos: up to 400% · live loudness meter'), label, slider, presets, meter); document.body.append(box);
  let ctx, gain, an; const init = () => { if (ctx) return; ctx = new AudioContext(); const s = ctx.createMediaElementSource(v); gain = ctx.createGain(); an = ctx.createAnalyser(); an.fftSize = 256; s.connect(gain); gain.connect(an); an.connect(ctx.destination); draw(); };
  const set = val => { init(); ctx.resume(); gain.gain.value = val / 100; slider.value = val; label.textContent = '🔊 ' + val + '%'; label.style.color = val > 250 ? '#ff4e45' : val > 100 ? '#ffb020' : '#3ea6ff'; };
  slider.oninput = () => set(+slider.value);
  [100, 150, 200, 300, 400].forEach(p => { const b = Y.el('button', Y.btn + 'padding:4px 9px;background:#3a3a3a;color:#fff', p + '%'); b.onclick = () => set(p); presets.append(b); });
  const g = meter.getContext('2d'); const data = new Uint8Array(128);
  const draw = () => { requestAnimationFrame(draw); an.getByteTimeDomainData(data); let peak = 0; for (const x of data) peak = Math.max(peak, Math.abs(x - 128) / 128);
    g.fillStyle = '#111'; g.fillRect(0, 0, 272, 70); const bars = 24; const lvl = Math.min(1, peak * 1.1);
    for (let i = 0; i < bars; i++) { const on = i / bars < lvl; g.fillStyle = on ? (i > bars * 0.8 ? '#ff4e45' : i > bars * 0.55 ? '#ffb020' : '#2ba640') : '#2a2a2a'; g.fillRect(8 + i * 10.6, 14, 8, 42); }
    g.fillStyle = '#aaa'; g.font = '11px Roboto'; g.fillText('loudness', 8, 11); };
  window.__boostSet = set;
};

};
// ---- r2Chapters ----
SN["r2Chapters"] = function () {

window.__chapters = async () => {
  const Y = __yt; const id = new URLSearchParams(location.search).get('v'); const v = document.querySelector('video'); const p = await Y.player(id);
  const desc = p.videoDetails.shortDescription || ''; const ch = [];
  for (const line of desc.split('\n')) { const m = line.match(/^[^\w(]*\(?((?:\d{1,2}:)?\d{1,2}:\d{2})\)?\s*[-–—:|]?\s*(.+)$/u) || line.match(/^(.+?)\s*[-–—]?\s*\(?((?:\d{1,2}:)?\d{1,2}:\d{2})\)?\s*$/);
    if (!m) continue; const [t, title] = /\d:\d{2}/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]]; const s = t.split(':').reverse().reduce((a, x, i) => a + (+x) * 60 ** i, 0); ch.push({ s, t, title: title.trim().slice(0, 60) }); }
  document.getElementById('qs-chapters')?.remove();
  const box = Y.el('div', Y.panel + 'position:fixed;top:64px;right:14px;width:300px;z-index:3000;box-shadow:0 6px 20px rgba(0,0,0,.6);margin:0'); box.id = 'qs-chapters';
  const q = Y.el('input', 'width:100%;box-sizing:border-box;padding:6px 8px;border-radius:8px;border:1px solid #555;background:#1a1a1a;color:#fff;font:13px Roboto,Arial;margin:6px 0'); q.placeholder = '🔎 Search chapters…'; q.id = 'qs-chq'; q.addEventListener('keydown', e => e.stopPropagation());
  const list = Y.el('div'); box.append(Y.el('div', 'font-weight:700;font-size:15px', '📑 Chapters (' + ch.length + ')'), Y.el('div', 'font-size:12px;opacity:.7', 'Read from the description · click to jump'), q, list); document.body.append(box);
  const paint = () => { list.textContent = ''; const cur = ch.filter(c => c.s <= v.currentTime).pop();
    ch.filter(c => !q.value || c.title.toLowerCase().includes(q.value.toLowerCase())).forEach(c => { const on = c === cur; const r = Y.el('div', 'display:flex;gap:8px;padding:6px 8px;margin-top:3px;border-radius:8px;cursor:pointer;background:' + (on ? '#3ea6ff' : '#1f1f1f') + ';color:' + (on ? '#0f0f0f' : '#f1f1f1'));
      r.append(Y.el('b', 'width:40px', c.t), Y.el('span', '', (on ? '▶ ' : '') + c.title)); r.onclick = () => { v.currentTime = c.s; v.play(); setTimeout(paint, 300); }; list.append(r); }); };
  q.oninput = paint; v.addEventListener('timeupdate', () => { if (!q.value) paint(); }); paint(); return ch.map(c => c.t + ' ' + c.title);
};

};
// ---- r2Cinema ----
SN["r2Cinema"] = function () {

window.__cinema = () => {
  const Y = __yt; document.getElementById('qs-cinema-btn')?.remove(); document.getElementById('qs-spot')?.remove();
  if (window.__cinemaH) { window.removeEventListener('scroll', window.__cinemaH.place); window.removeEventListener('resize', window.__cinemaH.place); document.removeEventListener('keydown', window.__cinemaH.key, true); }
  const spot = Y.el('div', 'position:fixed;z-index:2500;pointer-events:none;border-radius:10px;box-shadow:0 0 0 9999px rgba(0,0,0,.93),0 0 90px 20px rgba(62,166,255,.35);opacity:0;transition:opacity .5s'); spot.id = 'qs-spot'; document.body.append(spot);
  const place = () => { const r = document.querySelector('#movie_player video').getBoundingClientRect(); const p = document.getElementById('movie_player').getBoundingClientRect(); const L = Math.max(r.left, p.left), T = Math.max(r.top, p.top); Object.assign(spot.style, { left: L + 'px', top: T + 'px', width: (Math.min(r.right, p.right) - L) + 'px', height: (Math.min(r.bottom, p.bottom) - T) + 'px' }); };
  const b = Y.el('button', Y.btn + 'position:fixed;right:16px;top:64px;z-index:2700;font-size:14px;padding:8px 14px;box-shadow:0 4px 14px rgba(0,0,0,.6)', '🎬 Cinema mode (Shift+L)'); b.id = 'qs-cinema-btn';
  let on = false; const toggle = () => { on = !on; place(); spot.style.opacity = on ? '1' : '0'; b.textContent = on ? '💡 Lights on (or press Shift+L)' : '🎬 Cinema mode (Shift+L)'; };
  b.onclick = toggle; document.body.append(b);
  // Shift+L, not C: YouTube already uses C for captions.
  const key = e => { if (e.shiftKey && e.code === 'KeyL' && !e.target.closest('input,textarea,[contenteditable]')) { e.preventDefault(); e.stopPropagation(); toggle(); } };
  window.__cinemaH = { place, key };
  window.addEventListener('scroll', place, { passive: true }); window.addEventListener('resize', place);
  document.addEventListener('keydown', key, true);
};

};
// ---- r2Clickbait ----
SN["r2Clickbait"] = function () {

window.__clickbait = () => {
  const Y = __yt; document.getElementById('qs-cb')?.remove();
  const BAIT = /\b(shocking|insane|crazy|unbelievable|you won'?t believe|gone wrong|must see|epic|destroyed|exposed|secret|impossible|worst|best ever|emotional|at 3 ?am)\b/gi;
  const score = t => { const letters = t.replace(/[^a-z]/gi, ''); const caps = letters.length ? (t.replace(/[^A-Z]/g, '').length / letters.length) : 0; let s = 0;
    s += Math.min(40, Math.round(caps * 50)); s += Math.min(20, ((t.match(/[!?]/g) || []).length) * 5); s += Math.min(25, ((t.match(BAIT) || []).length) * 12); s += Math.min(10, ((t.match(/\p{Extended_Pictographic}/gu) || []).length) * 4); s += /\$\s?\d[\d,]{3,}/.test(t) ? 8 : 0; return Math.min(100, s); };
  const clean = t => { let x = t.replace(/\p{Extended_Pictographic}|️/gu, '').replace(/([!?])\1+/g, '$1').replace(/\s{2,}/g, ' ').trim();
    x = x.split(' ').map(w => w.length > 3 && w === w.toUpperCase() && /[A-Z]/.test(w) ? w.charAt(0) + w.slice(1).toLowerCase() : w).join(' '); return x; };
  const box = Y.el('div', Y.panel + 'display:flex;align-items:center;gap:8px;position:relative;z-index:2100'); box.id = 'qs-cb'; const btn = Y.el('button', Y.btn, '🧹 Clean titles: ON'); const info = Y.el('span', 'font-size:12px;opacity:.75');
  box.append(Y.el('b', '', '🎣 Clickbait cleaner'), btn, info); Y.insertTop(box); let on = true;
  const apply = () => { let sum = 0, n = 0; Y.cards().forEach(c => { const el = c.querySelector('#video-title yt-formatted-string, #video-title'); if (!el) return; if (!el.dataset.orig) el.dataset.orig = el.textContent.trim(); const o = el.dataset.orig; const s = score(o); sum += s; n++;
      el.textContent = on ? clean(o) : o; c.querySelector('.qs-cbs')?.remove(); const col = s >= 60 ? '#ff4e45' : s >= 30 ? '#ffb020' : '#2ba640';
      const b = Y.el('span', 'display:inline-block;margin-left:8px;padding:1px 8px;border-radius:6px;font:700 12px Roboto,Arial;color:#0f0f0f;background:' + col, '🎣 Clickbait ' + s + '/100'); b.className = 'qs-cbs'; c.querySelector('#metadata-line')?.append(b); });
    info.textContent = 'Average clickbait score: ' + Math.round(sum / Math.max(1, n)) + '/100 · ' + (on ? 'titles calmed (no ALL CAPS, emoji or !!!)' : 'showing original titles'); btn.textContent = on ? '🧹 Clean titles: ON' : '🧹 Clean titles: OFF'; };
  btn.onclick = () => { on = !on; apply(); }; apply(); window.__cbToggle = () => btn.click();
};

};
// ---- r2Compare ----
SN["r2Compare"] = function () {

window.__compare = async (a, b) => {
  const Y = __yt; document.getElementById('qs-compare')?.remove();
  const box = Y.el('div', Y.panel + 'position:relative;z-index:2100'); box.id = 'qs-compare';
  const head = Y.el('div', 'display:flex;gap:10px;align-items:center;margin-bottom:10px;font-weight:700;font-size:14px');
  const chip = (t, c) => Y.el('span', 'padding:3px 10px;border-radius:8px;background:' + c + ';color:#fff', t);
  head.append(Y.el('span', '', '📈 Trend compare:'), chip(a, '#3ea6ff'), Y.el('span', 'opacity:.7', 'vs'), chip(b, '#ff4e45'), Y.el('span', 'opacity:.6;font-weight:500;font-size:12px', 'uploads per year (YouTube estimates)'));
  const chart = Y.el('div', 'display:flex;align-items:flex-end;gap:6px;height:140px'); box.append(head, chart); Y.insertTop(box);
  const years = []; for (let y = 2008; y <= 2025; y++) years.push(y);
  const cols = {}; years.forEach(y => { const col = Y.el('div', 'flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%'); const pair = Y.el('div', 'display:flex;gap:2px;align-items:flex-end;width:100%;height:118px'); const ba = Y.el('div', 'flex:1;background:#3ea6ff;border-radius:3px 3px 0 0;height:2px;transition:height .4s'); const bb = Y.el('div', 'flex:1;background:#ff4e45;border-radius:3px 3px 0 0;height:2px;transition:height .4s'); pair.append(ba, bb); col.append(pair, Y.el('div', 'font-size:10px;opacity:.75;margin-top:3px', "'" + String(y).slice(2))); chart.append(col); cols[y] = { ba, bb }; });
  const data = { a: {}, b: {} }; const jobs = []; years.forEach(y => { jobs.push(['a', a, y], ['b', b, y]); });
  const draw = () => { const max = Math.max(1, ...Object.values(data.a), ...Object.values(data.b)); years.forEach(y => { if (data.a[y] != null) cols[y].ba.style.height = Math.max(2, data.a[y] / max * 118) + 'px'; if (data.b[y] != null) cols[y].bb.style.height = Math.max(2, data.b[y] / max * 118) + 'px'; }); };
  let i = 0; const work = async () => { while (i < jobs.length) { const [k, q, y] = jobs[i++]; const j = await Y.search(q + ' after:' + y + '-01-01 before:' + (y + 1) + '-01-01'); data[k][y] = +j.estimatedResults || 0; draw(); } };
  await Promise.all([work(), work(), work(), work(), work()]); return data;
};

};
// ---- r2Float ----
SN["r2Float"] = function () {

window.__float = () => {
  if (!document.getElementById('qs-float-css')) { const s = document.createElement('style'); s.id = 'qs-float-css'; s.textContent = `
    html.qs-float #movie_player { position: fixed !important; right: 18px !important; bottom: 18px !important; left: auto !important; top: auto !important; width: 420px !important; height: 236px !important; z-index: 3000 !important; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,.8); outline: 2px solid #3ea6ff; }
    html.qs-float #movie_player video { width: 420px !important; height: 236px !important; left: 0 !important; top: 0 !important; }
    html.qs-float #movie_player .ytp-chrome-bottom { width: 400px !important; left: 10px !important; }
    #qs-float-label { display: none; } html.qs-float #qs-float-label { display: block; }`; document.head.append(s); }
  if (!document.getElementById('qs-float-label')) { const l = __yt.el('div', 'position:fixed;right:18px;bottom:260px;z-index:3001;background:#3ea6ff;color:#0f0f0f;font:700 12px Roboto,Arial;padding:3px 10px;border-radius:8px', '📌 Floating player · keeps playing while you read'); l.id = 'qs-float-label'; document.body.append(l); }
  const host = document.querySelector('#player-container-inner, #player-container-outer, #player');
  const check = () => { const r = host.getBoundingClientRect(); const on = r.bottom < 60; if (on !== document.documentElement.classList.contains('qs-float')) { document.documentElement.classList.toggle('qs-float', on); window.dispatchEvent(new Event('resize')); } };
  if (window.__floatH) window.removeEventListener('scroll', window.__floatH);
  window.__floatH = check;
  window.addEventListener('scroll', check, { passive: true }); check();
};

};
// ---- r2Lang ----
SN["r2Lang"] = function () {

window.__langFilter = () => {
  const Y = __yt; document.getElementById('qs-lang')?.remove();
  const box = Y.el('div', Y.panel + 'display:flex;align-items:center;gap:8px;position:relative;z-index:2100'); box.id = 'qs-lang';
  const info = Y.el('span', 'font-size:12px;opacity:.75;margin-left:6px');
  const langOf = c => { const t = (c.querySelector('#video-title')?.textContent || '').trim(); const ar = (t.match(/[؀-ۿ]/g) || []).length, la = (t.match(/[a-z]/gi) || []).length; return ar > la ? 'ar' : 'en'; };
  let mode = 'all'; const btns = {};
  const apply = () => { let shown = 0, total = 0; Y.cards().forEach(c => { total++; const ok = mode === 'all' || langOf(c) === mode; c.style.display = ok ? '' : 'none'; if (ok) shown++; });
    Object.entries(btns).forEach(([k, b]) => { b.style.background = k === mode ? '#3ea6ff' : '#3a3a3a'; b.style.color = k === mode ? '#0f0f0f' : '#fff'; });
    const ar = Y.cards().filter(c => langOf(c) === 'ar').length; info.textContent = shown + ' of ' + total + ' shown · ' + ar + ' Arabic, ' + (total - ar) + ' English'; };
  box.append(Y.el('b', '', '🌐 Language:'));
  [['all', 'All'], ['ar', 'العربية'], ['en', 'English']].forEach(([k, t]) => { const b = Y.el('button', Y.btn, t); b.onclick = () => { mode = k; apply(); window.scrollTo(0, 0); }; btns[k] = b; box.append(b); });
  box.append(info); Y.insertTop(box); apply();
  new MutationObserver(() => apply()).observe(Y.root(), { childList: true, subtree: false });
};

};
// ---- r2Later ----
SN["r2Later"] = function () {

window.__later = {
  list: () => JSON.parse(localStorage.getItem('qsLater') || '[]'), save: l => localStorage.setItem('qsLater', JSON.stringify(l)),
  addButtons() { const Y = __yt; for (const c of Y.cards().slice(0, 12)) { if (c.querySelector('.qs-later')) continue; const id = Y.idOf(c); const title = c.querySelector('#video-title')?.textContent.trim() || '';
    const b = Y.el('button', 'position:absolute;right:8px;top:8px;z-index:6;padding:5px 10px;border:0;border-radius:8px;font:700 12px Roboto,Arial;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.6)'); b.className = 'qs-later';
    const paint = () => { const on = this.list().some(x => x.id === id); b.textContent = on ? '✓ In queue' : '⏱ Watch later'; b.style.background = on ? '#2ba640' : 'rgba(0,0,0,.8)'; b.style.color = '#fff'; };
    b.onclick = e => { e.preventDefault(); e.stopPropagation(); let l = this.list(); l = l.some(x => x.id === id) ? l.filter(x => x.id !== id) : [...l, { id, title, ch: c.querySelector('ytd-channel-name a')?.textContent.trim() || '' }]; this.save(l); paint(); this.panel(); };
    const th = c.querySelector('ytd-thumbnail'); th.style.position = 'relative'; th.append(b); paint(); } },
  panel() { const Y = __yt; document.getElementById('qs-queue')?.remove(); const l = this.list(); if (!l.length) return;
    const box = Y.el('div', Y.panel + 'position:fixed;right:14px;bottom:14px;width:300px;z-index:3000;box-shadow:0 6px 20px rgba(0,0,0,.6);margin:0'); box.id = 'qs-queue';
    const cur = new URLSearchParams(location.search).get('v');
    box.append(Y.el('div', 'font-weight:700;font-size:15px;margin-bottom:6px', '⏱ Watch later (' + l.length + ') · no account'));
    l.forEach((it, k) => { const r = Y.el('a', 'display:flex;gap:8px;align-items:center;padding:4px;border-radius:8px;margin-top:4px;color:inherit;text-decoration:none;background:' + (it.id === cur ? '#3ea6ff33' : '#1f1f1f')); r.href = '/watch?v=' + it.id + '&qsq=1';
      const img = Y.el('img', 'width:72px;aspect-ratio:16/9;object-fit:cover;border-radius:6px'); img.src = 'https://i.ytimg.com/vi/' + it.id + '/mqdefault.jpg';
      const t = Y.el('div', 'font-size:12px;line-height:15px'); t.append(Y.el('div', 'font-weight:700;max-height:30px;overflow:hidden', (it.id === cur ? '▶ Now: ' : (k + 1) + '. ') + it.title), Y.el('div', 'opacity:.7', it.ch)); r.append(img, t); box.append(r); });
    const play = Y.el('a', Y.btn + 'display:block;text-align:center;margin-top:8px;text-decoration:none', cur ? '⏭ Play next in queue' : '▶ Play queue'); const i = l.findIndex(x => x.id === cur); const nx = l[cur ? i + 1 : 0]; play.href = nx ? '/watch?v=' + nx.id + '&qsq=1' : '#'; box.append(play);
    document.body.append(box); }
};

};
// ---- r2Mute ----
SN["r2Mute"] = function () {

window.__mute = () => {
  const Y = __yt; document.getElementById('qs-mute')?.remove();
  const words = () => JSON.parse(localStorage.getItem('qsMute') || '[]');
  const box = Y.el('div', Y.panel + 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;position:relative;z-index:2100'); box.id = 'qs-mute';
  const inp = Y.el('input', 'padding:5px 8px;border-radius:8px;border:1px solid #555;background:#1a1a1a;color:#fff;font:13px Roboto,Arial;width:150px'); inp.placeholder = 'Add word to mute…'; inp.id = 'qs-mutein'; inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && inp.value.trim()) { localStorage.setItem('qsMute', JSON.stringify([...words(), inp.value.trim().toLowerCase()])); inp.value = ''; apply(); } });
  const chips = Y.el('span', 'display:flex;gap:5px'); const info = Y.el('span', 'font-size:12px;opacity:.75;margin-left:4px');
  box.append(Y.el('b', '', '🔇 Muted words:'), chips, inp, info); Y.insertTop(box);
  const apply = () => { chips.textContent = ''; words().forEach(w => { const c = Y.el('span', 'padding:3px 8px;border-radius:12px;background:#5b2a2a;color:#ffd5d5;font:600 12px Roboto,Arial;cursor:pointer', w + ' ✕'); c.onclick = () => { localStorage.setItem('qsMute', JSON.stringify(words().filter(x => x !== w))); apply(); }; chips.append(c); });
    let hidden = 0; Y.cards().forEach(c => { c.querySelector('.qs-muted')?.remove(); const t = (c.querySelector('#video-title')?.textContent || '').toLowerCase(); const hit = words().find(w => t.includes(w));
      const inner = c.querySelector('#dismissible'); if (inner) inner.style.display = hit ? 'none' : '';
      if (hit) { hidden++; c.append(Y.el('div', 'padding:6px 12px;margin:4px 0;border-radius:8px;background:#1b1b1b;color:#888;font:500 12px Roboto,Arial', '🔇 Hidden: title contains “' + hit + '”')); c.lastChild.className = 'qs-muted'; } });
    info.textContent = hidden + ' video' + (hidden === 1 ? '' : 's') + ' hidden'; };
  apply(); window.__muteApply = apply;
};

};
// ---- r2Peek ----
SN["r2Peek"] = function () {

window.__peek = () => {
  const Y = __yt; let timer, box;
  const hide = () => { clearTimeout(timer); box?.remove(); box = null; };
  const show = (card) => { const id = Y.idOf(card); if (!id) return; hide(); const th = card.querySelector('ytd-thumbnail'); const r = th.getBoundingClientRect();
    box = Y.el('div', 'position:fixed;z-index:4000;background:#0f0f0f;border:2px solid #3ea6ff;border-radius:10px;padding:6px;box-shadow:0 8px 24px rgba(0,0,0,.8);display:flex;gap:6px;left:' + r.left + 'px;top:' + (r.top + r.height * 0.55) + 'px'); box.id = 'qs-peek';
    ['1', '2', '3'].forEach((n, k) => { const f = Y.el('div', 'position:relative'); const img = Y.el('img', 'width:' + Math.round(r.width / 3 - 8) + 'px;aspect-ratio:4/3;object-fit:cover;border-radius:6px;display:block'); img.src = 'https://i.ytimg.com/vi/' + id + '/hq' + n + '.jpg';
      f.append(img, Y.el('span', 'position:absolute;left:4px;bottom:4px;background:rgba(0,0,0,.8);color:#fff;font:700 11px Roboto,Arial;padding:1px 5px;border-radius:4px', ['25%', '50%', '75%'][k] + ' in')); box.append(f); });
    document.body.append(box); };
  document.addEventListener('mouseover', e => { const card = e.target.closest?.('ytd-search ytd-video-renderer'); if (!card) { if (box && !e.target.closest?.('#qs-peek')) hide(); return; } if (!e.target.closest('ytd-thumbnail')) return; clearTimeout(timer); timer = setTimeout(() => show(card), 300); });
  window.__peekShow = show;
};

};
// ---- r2PlTime ----
SN["r2PlTime"] = function () {

window.__plTime = () => {
  const Y = __yt; document.getElementById('qs-pltime')?.remove();
  const rows = [...document.querySelectorAll('ytd-playlist-video-renderer, yt-lockup-view-model')].filter(x => !x.parentElement.closest('yt-lockup-view-model') && x.querySelector('badge-shape, #time-status'));
  const secs = rows.map(r => { const t = (r.querySelector('badge-shape, #time-status #text')?.textContent || '').trim(); const p = t.match(/\d+/g); return p ? p.map(Number).reduce((a, x) => a * 60 + x, 0) : 0; });
  const total = secs.reduce((a, b) => a + b, 0); const fmt = s => { const h = Math.floor(s / 3600), m = Math.round(s % 3600 / 60); return (h ? h + 'h ' : '') + m + 'm'; };
  const box = Y.el('div', Y.panel + 'position:fixed;top:64px;right:14px;width:290px;z-index:3000;box-shadow:0 6px 20px rgba(0,0,0,.6);margin:0'); box.id = 'qs-pltime';
  box.append(Y.el('div', 'font-weight:700;font-size:15px', '⏱ Playlist length'), Y.el('div', 'font-size:34px;font-weight:800;color:#3ea6ff;margin:4px 0', fmt(total)), Y.el('div', 'font-size:12px;opacity:.75;margin-bottom:8px', rows.length + ' videos · average ' + fmt(total / Math.max(1, rows.length))));
  [[1.25, '1.25×'], [1.5, '1.5×'], [2, '2×']].forEach(([sp, l]) => { const r = Y.el('div', 'display:flex;justify-content:space-between;padding:4px 0;border-top:1px solid #333'); r.append(Y.el('span', 'opacity:.8', 'At ' + l + ' speed'), Y.el('b', '', fmt(total / sp))); box.append(r); });
  const daily = Y.el('div', 'margin-top:8px;font-size:12px;background:#1f1f1f;border-radius:8px;padding:6px 8px', '📅 At 30 min a day: about ' + Math.ceil(total / 1800) + ' days'); box.append(daily);
  rows.forEach((r, k) => { r.querySelector('.qs-cum')?.remove(); const done = secs.slice(0, k).reduce((a, b) => a + b, 0); const tag = Y.el('span', 'display:inline-block;margin-left:8px;padding:1px 6px;border-radius:5px;background:#333;color:#ccc;font:600 11px Roboto,Arial', '⏳ ' + fmt(total - done) + ' left from here'); tag.className = 'qs-cum'; r.querySelector('yt-lockup-metadata-view-model, #metadata, #byline-container, #meta')?.append(tag); });
  document.body.append(box); return [rows.length, total];
};

};
// ---- r2Replayed ----
SN["r2Replayed"] = function () {

window.__replayed = async () => {
  const Y = __yt; const id = new URLSearchParams(location.search).get('v'); const v = document.querySelector('video');
  const nx = await Y.next({ videoId: id });
  const ent = (nx.frameworkUpdates?.entityBatchUpdate?.mutations || []).map(m => m.payload?.macroMarkersListEntity).find(e => e?.markersList?.markerType === 'MARKER_TYPE_HEATMAP');
  if (!ent) return 'no heatmap';
  const mk = ent.markersList.markers.map(m => ({ s: +m.startMillis / 1000, d: +m.durationMillis / 1000, i: +m.intensityScoreNormalized }));
  const peaks = []; [...mk].sort((a, b) => b.i - a.i).forEach(m => { if (m.s > 3 && peaks.length < 5 && peaks.every(p => Math.abs(p.s - m.s) > 25)) peaks.push(m); });
  document.getElementById('qs-replay')?.remove();
  const box = Y.el('div', Y.panel + 'position:fixed;top:64px;right:14px;width:310px;z-index:3000;box-shadow:0 6px 20px rgba(0,0,0,.6);margin:0'); box.id = 'qs-replay';
  box.append(Y.el('div', 'font-weight:700;font-size:15px', '🔁 Most replayed moments'), Y.el('div', 'font-size:12px;opacity:.7;margin-bottom:6px', 'From YouTube\'s replay heatmap · click to jump'));
  const chart = Y.el('div', 'display:flex;align-items:flex-end;height:46px;gap:1px;margin-bottom:8px;background:#151515;border-radius:6px;padding:3px'); const max = Math.max(...mk.map(m => m.i));
  mk.forEach(m => { const isPeak = peaks.some(p => p.s === m.s); chart.append(Y.el('div', 'flex:1;border-radius:2px;background:' + (isPeak ? '#ff0033' : '#5a5a5a') + ';height:' + Math.max(2, m.i / max * 40) + 'px')); });
  box.append(chart);
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  peaks.forEach((p, k) => { const r = Y.el('div', 'display:flex;align-items:center;gap:8px;padding:5px 8px;margin-top:4px;border-radius:8px;background:#1f1f1f;cursor:pointer');
    r.append(Y.el('b', 'color:#ff4e45;width:22px', '#' + (k + 1)), Y.el('b', 'width:44px', mmss(p.s)), Y.el('div', 'flex:1;height:8px;border-radius:4px;background:linear-gradient(90deg,#ff0033 ' + Math.round(p.i * 100) + '%,#333 0)'), Y.el('span', 'font-size:12px;opacity:.8', Math.round(p.i * 100) + '%'));
    r.onclick = () => { v.currentTime = p.s; v.play(); }; box.append(r); });
  document.body.append(box); return peaks.map(p => mmss(p.s));
};

};
// ---- r2Searches ----
SN["r2Searches"] = function () {

window.__searches = {
  get: k => JSON.parse(localStorage.getItem(k) || '[]'), set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
  record() { const q = new URLSearchParams(location.search).get('search_query'); if (!q) return; this.set('qsRecent', [q, ...this.get('qsRecent').filter(x => x !== q)].slice(0, 8)); },
  init() {
    const Y = __yt; this.record();
    const input = document.querySelector('input[name="search_query"]'); const form = input.closest('form') || input.parentElement;
    document.getElementById('qs-savebtn')?.remove();
    const save = Y.el('button', Y.btn + 'position:fixed;z-index:3000;font-size:12px;padding:6px 10px'); save.id = 'qs-savebtn';
    const r = form.getBoundingClientRect(); Object.assign(save.style, { left: (r.right + 66) + 'px', top: (r.top + 6) + 'px' });
    const cur = () => new URLSearchParams(location.search).get('search_query');
    const paintSave = () => { const on = this.get('qsSaved').includes(cur()); save.textContent = on ? '📌 Saved' : '📌 Save search'; save.style.background = on ? '#2ba640' : '#3ea6ff'; save.style.color = on ? '#fff' : '#0f0f0f'; };
    save.onclick = () => { const q = cur(); let s = this.get('qsSaved'); s = s.includes(q) ? s.filter(x => x !== q) : [q, ...s]; this.set('qsSaved', s); paintSave(); }; document.body.append(save); paintSave();
    const drop = () => { document.getElementById('qs-drop')?.remove(); const rr = form.getBoundingClientRect();
      const box = Y.el('div', Y.panel + 'position:fixed;z-index:3100;margin:0;width:' + rr.width + 'px;left:' + rr.left + 'px;top:' + (rr.bottom + 6) + 'px;box-shadow:0 10px 30px rgba(0,0,0,.7)'); box.id = 'qs-drop';
      const sec = (title, items, icon, color) => { if (!items.length) return; box.append(Y.el('div', 'font-weight:700;font-size:12px;opacity:.7;margin:4px 0', title));
        items.forEach(q => { const a = Y.el('a', 'display:block;padding:6px 8px;border-radius:8px;color:inherit;text-decoration:none;font-size:14px', icon + '  ' + q); a.href = '/results?search_query=' + encodeURIComponent(q); a.onmouseenter = () => a.style.background = '#333'; a.onmouseleave = () => a.style.background = ''; if (color) a.style.color = color; box.append(a); }); };
      sec('📌 SAVED SEARCHES', this.get('qsSaved'), '📌', '#8fd0ff'); sec('🕘 RECENT (this browser, no account)', this.get('qsRecent'), '🕘');
      document.body.append(box); };
    input.addEventListener('focus', drop); document.addEventListener('mousedown', e => { if (!e.target.closest('#qs-drop') && e.target !== input) document.getElementById('qs-drop')?.remove(); });
    window.__drop = drop;
  }
};

};
// ---- r3CC ----
SN["r3CC"] = function () {

window.__creatorComments = async (id, maxPages = 5) => {
  const Y = __yt; const n = await Y.next({ videoId: id }); const s = JSON.stringify(n);
  const toks = [...s.matchAll(/"continuationCommand":\{"token":"([^"]+)","request":"CONTINUATION_REQUEST_TYPE_WATCH_NEXT"/g)].map(m => m[1]); let t = toks[toks.length - 1];
  const ents = {}; const replyToks = [];
  const walk = (o, f) => { if (o && typeof o === 'object') { f(o); for (const k in o) walk(o[k], f); } };
  for (let p = 0; p < maxPages && t; p++) {
    const c = await Y.next({ continuation: t }); (c.frameworkUpdates?.entityBatchUpdate?.mutations || []).forEach(m => { const e = m.payload?.commentEntityPayload; if (e) ents[e.properties.commentId] = e; });
    walk(c.onResponseReceivedEndpoints, o => { if (o.commentThreadRenderer) { const th = o.commentThreadRenderer; const cid = th.commentViewModel?.commentViewModel?.commentId; const rr = th.replies?.commentRepliesRenderer; if (rr?.viewRepliesCreatorThumbnail) { const rt = JSON.stringify(rr).match(/"token":"([^"]+)"/); if (rt) replyToks.push([cid, rt[1]]); } } });
    const nt = [...JSON.stringify(c.onResponseReceivedEndpoints || []).matchAll(/"token":"([^"]+)"/g)].map(m => m[1]); t = nt[nt.length - 1];
  }
  const out = Object.values(ents).filter(e => e.author?.isCreator).map(e => ({ q: null, a: e.properties.content.content }));
  await Promise.all(replyToks.slice(0, 10).map(async ([cid, rt]) => { const r = await Y.next({ continuation: rt }); const ms = (r.frameworkUpdates?.entityBatchUpdate?.mutations || []).map(m => m.payload?.commentEntityPayload).filter(Boolean); ms.filter(e => e.author?.isCreator).forEach(e => out.push({ q: ents[cid] ? { who: ents[cid].author.displayName, text: ents[cid].properties.content.content } : null, a: e.properties.content.content })); }));
  return { total: Object.keys(ents).length, out };
};
window.__creatorPanel = async () => {
  const Y = __yt; document.getElementById('qs-cc')?.remove(); const id = new URLSearchParams(location.search).get('v');
  const box = Y.el('div', 'background:#1f1f1f;border:1px solid #3a3a3a;border-left:4px solid #ff0033;border-radius:14px;padding:12px 14px;margin:10px 0;color:#f1f1f1;font-family:Roboto'); box.id = 'qs-cc';
  const head = Y.el('div', 'font-weight:700;font-size:16px', 'Creator comments first - reading comments...'); box.append(head); document.querySelector('#below').prepend(box);
  const { total, out } = await __creatorComments(id); const ch = document.querySelector('ytd-watch-metadata ytd-channel-name a')?.textContent.trim() || 'Creator';
  head.textContent = '\u{1F399}️ ' + ch + ' answered ' + out.filter(o => o.q).length + ' questions'; box.append(Y.el('div', 'font-size:12px;opacity:.65;margin:2px 0 8px', 'Found in ' + total + ' top comments + their reply threads - no scrolling needed'));
  out.filter((o, i, arr) => o.q || !arr.some(x => x.q && x.a === o.a)).sort((a, b) => !!b.q - !!a.q).slice(0, 5).forEach(o => { const it = Y.el('div', 'background:#272727;border-radius:10px;padding:8px 10px;margin-top:6px;font-size:13px;line-height:1.4'); if (o.q) it.append(Y.el('div', 'opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', '\u{1F4AC} ' + o.q.who + ': ' + o.q.text.replace(/\s+/g, ' '))); it.append(Y.el('div', 'margin-top:3px;font-weight:600;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden', '↳ ' + ch + ': ' + o.a.replace(/\s+/g, ' '))); box.append(it); });
  return out.length;
};

};
// ---- r3Cmp ----
SN["r3Cmp"] = function () {

window.__chanStats = async handle => {
  const Y = __yt; const rs = await Y.post('navigation/resolve_url', { url: 'https://www.youtube.com/' + handle }); const bid = rs.endpoint?.browseEndpoint?.browseId;
  const b = await Y.post('browse', { browseId: bid }); const s = JSON.stringify(b); const toks = [...s.matchAll(/"token":"([^"]+)"/g)].map(m => m[1]); let a = {};
  for (const t of toks.slice(0, 6)) { const c = await Y.post('browse', { continuation: t }); if (JSON.stringify(c).includes('aboutChannelViewModel')) { a = c.onResponseReceivedEndpoints[0].appendContinuationItemsAction.continuationItems[0].aboutChannelRenderer.metadata.aboutChannelViewModel; break; } }
  const name = b.metadata?.channelMetadataRenderer?.title || handle; const avatar = b.metadata?.channelMetadataRenderer?.avatar?.thumbnails?.[0]?.url;
  const rss = await fetch('/feeds/videos.xml?channel_id=' + bid, { credentials: 'omit' }).then(r => r.text()); 
  const ents = rss.split('<entry>').slice(1); const views = ents.map(e => +((e.match(/views="(\d+)"/) || [])[1] || 0)); const dates = ents.map(e => new Date((e.match(/<published>([^<]+)/) || [])[1]));
  const span = dates.length > 1 ? (dates[0] - dates[dates.length - 1]) / 864e5 : 0;
  const num = t => { const m = String(t || '').replace(/,/g, '').match(/([\d.]+)\s*([KMB])?/); return m ? +m[1] * ({ K: 1e3, M: 1e6, B: 1e9 }[m[2]] || 1) : 0; };
  return { name, avatar, subs: num(a.subscriberCountText), views: num(a.viewCountText), videos: num(a.videoCountText), joined: (a.joinedDateText?.content || '').replace('Joined ', ''), country: a.country || '—', avgRecent: views.length ? views.reduce((x, y) => x + y, 0) / views.length : 0, perWeek: span ? ents.length / span * 7 : 0 };
};
window.__compare = async (h1, h2) => {
  const Y = __yt; document.getElementById('qs-cmp')?.remove();
  const box = Y.el('div', 'position:fixed;top:64px;left:12px;right:12px;z-index:9999;background:#181818;border:1px solid #444;border-radius:16px;padding:14px 16px;color:#fff;font-family:Roboto;box-shadow:0 10px 30px #000a'); box.id = 'qs-cmp';
  box.append(Y.el('div', 'font-weight:800;font-size:16px;margin-bottom:10px', '⚔️ Channel vs Channel  ·  loading…')); document.body.append(box);
  const [A, B] = await Promise.all([__chanStats(h1), __chanStats(h2)]); box.firstChild.textContent = '⚔️ Channel vs Channel';
  const f = n => n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(0) + 'K' : (Math.round(n * 10) / 10).toString();
  const g = Y.el('div', 'display:grid;grid-template-columns:1fr 150px 150px;gap:6px 10px;font-size:13.5px;align-items:center');
  const head = (x) => { const d = Y.el('div', 'display:flex;flex-direction:column;align-items:center;gap:4px;font-weight:700;text-align:center'); const im = document.createElement('img'); im.src = x.avatar; im.style.cssText = 'width:44px;height:44px;border-radius:50%'; d.append(im, x.name); return d; };
  g.append(Y.el('div'), head(A), head(B));
  const rows = [['👥 Subscribers', 'subs', f], ['👁️ Total views', 'views', f], ['🎬 Videos', 'videos', f], ['📊 Avg views (last 15)', 'avgRecent', f], ['📅 Uploads per week', 'perWeek', n => n.toFixed(1)], ['👁️ Views per video', x => x.views / Math.max(1, x.videos), f], ['🗓️ Joined', 'joined', null], ['🌍 Country', 'country', null]];
  rows.forEach(([lab, key, fmt]) => { const va = typeof key === 'function' ? key(A) : A[key], vb = typeof key === 'function' ? key(B) : B[key]; const win = fmt ? (va > vb ? 0 : vb > va ? 1 : -1) : -1; g.append(Y.el('div', 'opacity:.75', lab)); [va, vb].forEach((v, i) => g.append(Y.el('div', 'text-align:center;font-weight:700;padding:4px;border-radius:8px;' + (win === i ? 'background:#1b5e20;color:#b9f6ca' : 'background:#262626'), (fmt ? fmt(v) : v) + (win === i ? ' 🏆' : '')))); });
  box.append(g); return [A, B];
};

};
// ---- r3Facts ----
SN["r3Facts"] = function () {

window.__facts = async () => {
  const Y = __yt; document.getElementById('qs-facts')?.remove();
  const id = new URLSearchParams(location.search).get('v'); const p = await Y.player(id); const m = p.microformat?.playerMicroformatRenderer || {}; const v = p.videoDetails || {};
  const n = (m.availableCountries || []).length; const pub = new Date(m.publishDate); const days = Math.round((Date.now() - pub) / 864e5);
  const views = +m.viewCount || +v.viewCount, likes = +m.likeCount || 0; const len = +v.lengthSeconds;
  const rows = [['📂 Category', m.category], ['📅 Published', pub.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) + ' (' + days + ' days ago)'], ['⏱️ Length', Math.floor(len / 60) + ' min ' + len % 60 + ' s'], ['📈 Views per day', Math.round(views / Math.max(days, 1)).toLocaleString()], ['👍 Like rate', likes ? (likes / views * 100).toFixed(2) + '% of viewers liked' : '—'], ['🌍 Availability', n >= 249 ? 'All 249 countries — not blocked anywhere' : 'Blocked in ' + (249 - n) + ' countries'], ['👪 Family safe', m.isFamilySafe ? '✅ Yes' : '⛔ No (age-restricted)'], ['🔒 Visibility', m.isUnlisted ? 'Unlisted' : 'Public'], ['📱 Shorts eligible', m.isShortsEligible ? 'Yes' : 'No'], ['🏷️ Hidden tags', (v.keywords || []).length + ' tags']];
  const box = Y.el('div', 'background:#1f1f1f;border:1px solid #3a3a3a;border-radius:14px;padding:12px 14px;margin:10px 0;color:#f1f1f1;font-family:Roboto'); box.id = 'qs-facts';
  box.append(Y.el('div', 'font-weight:700;font-size:16px;margin-bottom:8px', 'ℹ️ Video facts YouTube doesn\'t show'));
  const g = Y.el('div', 'display:grid;grid-template-columns:150px 1fr;gap:6px 10px;font-size:13.5px');
  rows.forEach(([k, val]) => g.append(Y.el('div', 'opacity:.7', k), Y.el('div', 'font-weight:600', String(val))));
  box.append(g); document.querySelector('#below').prepend(box); return rows;
};

};
// ---- r3Focus ----
SN["r3Focus"] = function () {

window.__focus = on => {
  const Y = __yt; document.getElementById('qs-focus-css')?.remove(); document.getElementById('qs-focus-pill')?.remove(); document.getElementById('qs-focus-note')?.remove();
  if (!on) return;
  const st = document.createElement('style'); st.id = 'qs-focus-css';
  st.textContent = 'ytd-watch-next-secondary-results-renderer, #related, ytd-comments, #comments, .ytp-endscreen-content, .ytp-ce-element, ytd-reel-shelf-renderer, ytd-rich-section-renderer, #chips-wrapper { display:none !important } ytd-thumbnail img, yt-image img, .yt-core-image, ytd-rich-item-renderer img { filter: grayscale(1) contrast(.9) !important; opacity:.75 } ytd-rich-item-renderer:hover img, ytd-video-renderer:hover img { filter:none !important; opacity:1 }';
  document.head.append(st);
  const pill = Y.el('div', 'position:fixed;top:72px;left:50%;transform:translateX(-50%);z-index:9999;background:#5b3cc4;color:#fff;font:700 13px Roboto;padding:7px 16px;border-radius:18px;box-shadow:0 4px 14px #0008;cursor:pointer', '🎯 Focus mode ON · click to turn off'); pill.id = 'qs-focus-pill'; pill.onclick = () => __focus(false); document.body.append(pill);
  const below = document.querySelector('#below'); if (below) { const n = Y.el('div', 'margin:18px 0;padding:22px;border:1px dashed #555;border-radius:14px;text-align:center;color:#aaa;font:14px Roboto'); n.id = 'qs-focus-note'; n.textContent = ''; n.append('🎯 Recommendations and comments are hidden.', Y.el('br'), 'Finish this video, then decide on purpose what to watch next.'); below.append(n); }
};

};
// ---- r3Grid ----
SN["r3Grid"] = function () {

window.__grid = on => {
  document.getElementById('qs-grid-css')?.remove(); document.getElementById('qs-grid-btn')?.remove(); if (!on) return;
  const st = document.createElement('style'); st.id = 'qs-grid-css';
  st.textContent = 'ytd-search ytd-item-section-renderer > #contents{display:grid !important;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:18px 14px} ytd-search ytd-item-section-renderer > #contents > *:not(ytd-video-renderer){grid-column:1/-1} ytd-search ytd-video-renderer{margin:0 !important;max-width:none !important} ytd-search ytd-video-renderer #dismissible{flex-direction:column !important} ytd-search ytd-video-renderer ytd-thumbnail{width:100% !important;max-width:none !important;min-width:0 !important;margin:0 0 8px 0 !important;flex:none !important} ytd-search ytd-video-renderer .text-wrapper{max-width:none !important} ytd-search ytd-video-renderer #description-text, ytd-search ytd-video-renderer .metadata-snippet-text, ytd-search ytd-video-renderer yt-formatted-string.metadata-snippet-text, ytd-search ytd-video-renderer .metadata-snippet-container, ytd-search ytd-video-renderer #expandable-metadata, ytd-search ytd-video-renderer ytd-badge-supported-renderer.ytd-video-renderer{display:none !important} ytd-search ytd-video-renderer #video-title{font-size:15px !important;line-height:20px !important}';
  document.head.append(st);
};

};
// ---- r3Keys ----
SN["r3Keys"] = function () {

window.__keys = () => {
  const Y = __yt; let i = -1; document.getElementById('qs-keys-css')?.remove();
  const st = document.createElement('style'); st.id = 'qs-keys-css'; st.textContent = '.qs-sel{outline:3px solid #3ea6ff !important;outline-offset:6px;border-radius:14px;background:rgba(62,166,255,.08)}'; document.head.append(st);
  const hint = Y.el('div', 'position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:9999;background:rgba(20,20,20,.95);border:1px solid #444;color:#fff;font:600 13px Roboto;padding:8px 14px;border-radius:12px;display:flex;gap:14px;white-space:nowrap;box-shadow:0 4px 14px #0008'); hint.id = 'qs-keys';
  const k = (key, t) => { const s = Y.el('span'); s.append(Y.el('b', 'background:#3a3a3a;border-radius:5px;padding:1px 7px;margin-right:4px;font-family:monospace', key), t); return s; };
  document.getElementById('qs-keys')?.remove(); hint.append(k('J', 'next'), k('K', 'previous'), k('Enter', 'open')); document.body.append(hint);
  const sel = n => { const cs = Y.cards(); if (!cs.length) return; i = Math.max(0, Math.min(cs.length - 1, n)); cs.forEach(c => c.classList.remove('qs-sel')); const c = cs[i]; c.classList.add('qs-sel'); const top = c.getBoundingClientRect().top + scrollY - 110; window.scrollTo({ top }); hint.firstChild.lastChild.textContent = 'next  (' + (i + 1) + '/' + cs.length + ')'; };
  window.__keysHandler && document.removeEventListener('keydown', window.__keysHandler, true);
  window.__keysHandler = e => { if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable) return; const key = e.key.toLowerCase(); if (key === 'j') { e.stopPropagation(); sel(i + 1); } else if (key === 'k') { e.stopPropagation(); sel(i - 1); } else if (key === 'enter' && i >= 0) { e.preventDefault(); Y.cards()[i].querySelector('a#thumbnail, a[href*="watch"]')?.click(); } };
  document.addEventListener('keydown', window.__keysHandler, true);
};

};
// ---- r3Kw ----
SN["r3Kw"] = function () {

window.__kwIdeas = async () => {
  const Y = __yt; document.getElementById('qs-kw')?.remove();
  const box = Y.el('div', Y.panel + 'position:relative;z-index:2100'); box.id = 'qs-kw';
  const head = Y.el('div', 'font-weight:700;font-size:15px', '💡 Keyword ideas from the top results'); const info = Y.el('div', 'font-size:12px;opacity:.7;margin:2px 0 8px', 'Reading tags of the top videos…'); const list = Y.el('div');
  box.append(head, info, list); Y.insertTop(box);
  const cards = Y.cards().slice(0, 15); const count = {}; let withTags = 0;
  await Promise.all(cards.map(async c => { const p = await Y.player(Y.idOf(c)); const ks = [...new Set((p.videoDetails?.keywords || []).map(k => k.toLowerCase().trim()))]; if (ks.length) withTags++; ks.forEach(k => count[k] = (count[k] || 0) + 1); }));
  const top = Object.entries(count).filter(([k, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 10);
  info.textContent = withTags + ' of ' + cards.length + ' top videos use tags · how many of them use each keyword:';
  const max = top[0]?.[1] || 1;
  top.forEach(([k, n]) => { const r = Y.el('div', 'display:flex;align-items:center;gap:8px;margin-top:4px;font-size:13px'); r.append(Y.el('span', 'width:230px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600', k), Y.el('div', 'flex:1;height:14px;border-radius:7px;background:linear-gradient(90deg,#3ea6ff ' + (n / max * 100) + '%,#2a2a2a 0)'), Y.el('b', 'width:60px;text-align:right', n + ' videos')); list.append(r); });
  return top;
};

};
// ---- r3Lab ----
SN["r3Lab"] = function () {

window.__labels = () => {
  const Y = __yt; const KEY = 'qsChanLabels'; const get = () => JSON.parse(localStorage.getItem(KEY) || '{}');
  const colors = { '⭐': '#2e7d32', '⚠': '#c62828', '🛒': '#6a1b9a' };
  const paint = () => Y.cards().forEach(c => {
    const nameEl = [...c.querySelectorAll('ytd-channel-name a')].find(a => a.offsetParent); if (!nameEl) return;
    const ch = nameEl.textContent.trim(); const host = nameEl.closest('#channel-info') || nameEl.closest('ytd-channel-name').parentElement;
    host.parentElement.querySelector('.qs-lab')?.remove();
    const wrap = Y.el('div', 'display:flex;gap:6px;align-items:center;margin:4px 0 2px'); wrap.className = 'qs-lab';
    const lab = get()[ch];
    if (lab) wrap.append(Y.el('span', 'background:' + (colors[[...lab][0]] || '#1565c0') + ';color:#fff;font:700 12.5px Roboto;padding:3px 10px;border-radius:12px', lab));
    const btn = Y.el('span', 'cursor:pointer;border:1px dashed #777;color:#bbb;font:600 12px Roboto;padding:2px 9px;border-radius:12px', lab ? '✎' : '🏷️ + label');
    btn.onclick = e => { e.preventDefault(); e.stopPropagation(); const inp = Y.el('input', 'background:#121212;color:#fff;border:1px solid #3ea6ff;border-radius:8px;padding:4px 8px;font:13px Roboto;width:170px'); inp.placeholder = 'Label for ' + ch; inp.value = lab || ''; inp.onclick = ev => ev.stopPropagation(); inp.onkeydown = ev => { if (ev.key === 'Enter') { const m = get(); inp.value.trim() ? m[ch] = inp.value.trim() : delete m[ch]; localStorage.setItem(KEY, JSON.stringify(m)); paint(); } }; btn.replaceWith(inp); inp.focus(); };
    wrap.append(btn); host.after(wrap);
  });
  paint(); window.__labPaint = paint;
};

};
// ---- r3MaxQ ----
SN["r3MaxQ"] = function () {

window.__maxQ = () => {
  const Y = __yt; const mp = document.getElementById('movie_player'); const lv = mp.getAvailableQualityLevels().filter(q => q !== 'auto');
  const names = { hd2160: '4K', hd1440: '1440p', hd1080: '1080p', hd720: '720p', large: '480p', medium: '360p', small: '240p', tiny: '144p' };
  const best = lv[0]; mp.setPlaybackQualityRange?.(best, best); mp.setPlaybackQuality?.(best);
  document.getElementById('qs-maxq')?.remove();
  const b = Y.el('div', 'position:absolute;top:12px;left:12px;z-index:70;display:flex;gap:6px;align-items:center;font:800 14px Roboto;pointer-events:none'); b.id = 'qs-maxq';
  b.append(Y.el('span', 'background:' + (best === 'hd2160' ? '#e53935' : '#1e88e5') + ';color:#fff;padding:5px 10px;border-radius:8px;box-shadow:0 2px 8px #0008', '★ Max ' + names[best]), Y.el('span', 'background:rgba(0,0,0,.75);color:#fff;padding:5px 10px;border-radius:8px', 'Auto-set to best quality'));
  mp.append(b); return best;
};

};
// ---- r3Old ----
SN["r3Old"] = function () {

window.__oldWarn = async () => {
  const Y = __yt; const id = new URLSearchParams(location.search).get('v'); const p = await Y.player(id); document.getElementById('qs-old')?.remove();
  const pub = new Date(p.microformat.playerMicroformatRenderer.publishDate); const years = (Date.now() - pub) / (365.25 * 86400000); if (years < 2) return 'recent';
  const box = Y.el('div', 'margin:8px 0 12px;padding:12px 14px;border-radius:12px;background:#3a2a05;border:1px solid #b8860b;color:#ffe2a8;font:500 14px/19px Roboto,Arial,sans-serif'); box.id = 'qs-old';
  box.append(Y.el('div', 'font-weight:800;font-size:16px', '⚠️ This video is ' + Math.floor(years) + ' years old'), Y.el('div', 'margin:2px 0 8px', 'Uploaded ' + pub.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) + '. Facts, numbers and the situation may have changed since.'));
  const btn = Y.el('button', Y.btn + 'background:#ffb020;color:#111;padding:7px 14px;font-size:14px', '🔎 Find newer coverage (last 12 months)'); const list = Y.el('div', 'margin-top:8px'); box.append(btn, list);
  btn.onclick = async () => { btn.textContent = 'Searching…';
    const stop = new Set(['the', 'in', 'of', 'and', 'a', 'to', 'explained', 'minutes', 'five', 'video', 'official', 'full']);
    const words = p.videoDetails.title.toLowerCase().replace(/[^a-z0-9؀-ۿ ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !stop.has(w)).slice(0, 4).join(' ');
    const since = new Date(Date.now() - 365 * 86400000).toISOString().slice(0, 10);
    const j = await Y.search(words + ' after:' + since); const vids = []; const walk = o => { if (!o || typeof o !== 'object') return; if (o.videoRenderer) { vids.push(o.videoRenderer); return; } for (const k in o) walk(o[k]); }; walk(j.contents);
    btn.textContent = '✅ Newer videos about “' + words + '”:';
    vids.slice(0, 3).forEach(v => { const a = Y.el('a', 'display:flex;gap:10px;align-items:center;padding:6px;margin-top:6px;border-radius:8px;background:rgba(0,0,0,.35);color:#fff;text-decoration:none'); a.href = '/watch?v=' + v.videoId;
      const img = Y.el('img', 'width:96px;aspect-ratio:16/9;object-fit:cover;border-radius:6px'); img.src = 'https://i.ytimg.com/vi/' + v.videoId + '/mqdefault.jpg';
      const t = Y.el('div', 'font-size:13px'); t.append(Y.el('div', 'font-weight:700', v.title.runs[0].text.slice(0, 70)), Y.el('div', 'opacity:.75', (v.ownerText?.runs?.[0]?.text || '') + ' · ' + (v.publishedTimeText?.simpleText || ''))); a.append(img, t); list.append(a); }); };
  (document.querySelector('#below') || document.body).prepend(box); return Math.floor(years);
};

};
// ---- r3Price ----
SN["r3Price"] = function () {

window.__prices = async () => {
  const Y = __yt; const rx = /(?:(?:US)?\$|USD\s?|AED\s?|SAR\s?|Dhs?\.?\s?|€|£)\s?\d[\d,]*(?:\.\d{1,2})?|\d[\d,]*(?:\.\d{1,2})?\s?(?:AED|SAR|USD|dhs|درهم|ريال)/gi;
  const cards = Y.cards().slice(0, 12); let found = 0;
  await Promise.all(cards.map(async c => {
    const p = await Y.player(Y.idOf(c)); const d = (p.videoDetails?.shortDescription || '') + ' ' + (p.videoDetails?.title || '');
    const ps = [...new Set((d.match(rx) || []).map(s => s.replace(/\s+/g, '')))].filter(s => !/^\$?0$/.test(s));
    c.querySelector('.qs-price')?.remove(); const host = c.querySelector('#metadata-line'); if (!host) return;
    const b = Y.el('div', 'display:flex;gap:5px;margin-top:6px;flex-wrap:wrap;align-items:center'); b.className = 'qs-price';
    if (ps.length) { found++; const nums = ps.map(s => parseFloat(s.replace(/[^\d.]/g, ''))).filter(n => n > 0); b.append(Y.el('span', 'font:700 12px Roboto;color:#ffd54f', '💲 ' + ps.length + ' price' + (ps.length > 1 ? 's' : '') + (nums.length > 1 ? ' · ' + Math.min(...nums) + '–' + Math.max(...nums) : '') + ':')); ps.slice(0, 5).forEach(s => b.append(Y.el('span', 'background:#3d3200;border:1px solid #ffd54f;color:#ffe082;font:700 12px Roboto;padding:2px 8px;border-radius:10px', s))); if (ps.length > 5) b.append(Y.el('span', 'font:12px Roboto;opacity:.7', '+' + (ps.length - 5))); }
    else b.append(Y.el('span', 'font:12px Roboto;opacity:.5', 'no prices in description'));
    host.after(b);
  }));
  return found + '/' + cards.length;
};

};
// ---- r3SameDay ----
SN["r3SameDay"] = function () {

window.__sameDay = async () => {
  const Y = __yt; const id = new URLSearchParams(location.search).get('v'); const p = await Y.player(id); document.getElementById('qs-sameday')?.remove();
  const day = p.microformat.playerMicroformatRenderer.publishDate.slice(0, 10); const next = new Date(day + 'T00:00:00Z'); next.setUTCDate(next.getUTCDate() + 1); const nd = next.toISOString().slice(0, 10);
  const stop = new Set(['the', 'in', 'of', 'and', 'a', 'to', 'explained', 'minutes', 'five', 'video', 'official', 'full', 'war']);
  const kw = (p.videoDetails.keywords || []).find(k => !/\s/.test(k)) || p.videoDetails.title.toLowerCase().split(/\W+/).find(w => w.length > 3 && !stop.has(w));
  const box = Y.el('div', Y.panel + 'margin:8px 0 12px'); box.id = 'qs-sameday';
  const pretty = new Date(day).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  box.append(Y.el('div', 'font-weight:700;font-size:15px', '📰 Same-day coverage · ' + pretty), Y.el('div', 'font-size:12px;opacity:.7;margin-bottom:6px', 'Other videos about “' + kw + '” uploaded that same day'));
  (document.querySelector('#below') || document.body).prepend(box);
  const j = await Y.search(kw + ' after:' + day + ' before:' + nd); const vids = []; const walk = o => { if (!o || typeof o !== 'object') return; if (o.videoRenderer) { vids.push(o.videoRenderer); return; } for (const k in o) walk(o[k]); }; walk(j.contents);
  vids.filter(v => v.videoId !== id).slice(0, 4).forEach(v => { const a = Y.el('a', 'display:flex;gap:10px;align-items:center;padding:6px;margin-top:6px;border-radius:8px;background:#1f1f1f;color:#fff;text-decoration:none'); a.href = '/watch?v=' + v.videoId;
    const img = Y.el('img', 'width:110px;aspect-ratio:16/9;object-fit:cover;border-radius:6px'); img.src = 'https://i.ytimg.com/vi/' + v.videoId + '/mqdefault.jpg';
    const t = Y.el('div', 'font-size:13px'); t.append(Y.el('div', 'font-weight:700', v.title.runs[0].text.slice(0, 75)), Y.el('div', 'opacity:.7', (v.ownerText?.runs?.[0]?.text || '') + ' · ' + (v.viewCountText?.simpleText || ''))); a.append(img, t); box.append(a); });
  return [kw, day, vids.length];
};

};
// ---- r3Sched ----
SN["r3Sched"] = function () {

window.__schedule = async () => {
  const Y = __yt; document.getElementById('qs-sched')?.remove();
  const canon = document.querySelector('link[rel=canonical]')?.href || ''; const id = (/channel\/(UC[\w-]+)/.exec(canon) || [])[1];
  const xml = await (await fetch('/feeds/videos.xml?channel_id=' + id)).text(); const dates = [...xml.matchAll(/<published>([^<]+)/g)].slice(1).map(m => new Date(m[1]));
  const days = Array(7).fill(0), hours = Array(24).fill(0); dates.forEach(d => { days[d.getDay()]++; hours[d.getHours()]++; });
  const dn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const box = Y.el('div', Y.panel + 'position:fixed;top:64px;right:12px;width:330px;z-index:3000;box-shadow:0 6px 20px rgba(0,0,0,.7);margin:0'); box.id = 'qs-sched';
  const bestDay = dn[days.indexOf(Math.max(...days))]; const hb = hours.map((n, h) => [n, h]).sort((a, b) => b[0] - a[0])[0][1];
  const span = (dates[0] - dates[dates.length - 1]) / 86400000;
  box.append(Y.el('div', 'font-weight:700;font-size:15px', '🗓 When this channel posts'), Y.el('div', 'font-size:12px;opacity:.7;margin-bottom:8px', 'Last ' + dates.length + ' uploads over ' + Math.round(span) + ' days · your local time'),
    Y.el('div', 'background:#1e3a2a;color:#9be7b0;border-radius:8px;padding:6px 8px;font-weight:700;margin-bottom:8px', '⭐ Usually: ' + bestDay + ' around ' + String(hb).padStart(2, '0') + ':00 · ~' + (dates.length / Math.max(1, span) * 7).toFixed(1) + ' per week'));
  const dRow = Y.el('div', 'display:flex;gap:4px;align-items:flex-end;height:70px;margin-bottom:4px'); const md = Math.max(...days);
  days.forEach((n, i) => { const c = Y.el('div', 'flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%'); c.append(Y.el('div', 'font-size:10px', n || ''), Y.el('div', 'width:100%;border-radius:4px 4px 0 0;background:' + (n === md ? '#ffb020' : '#3ea6ff') + ';height:' + Math.max(2, n / md * 50) + 'px'), Y.el('div', 'font-size:11px;opacity:.8', dn[i])); dRow.append(c); });
  const hRow = Y.el('div', 'display:flex;gap:1px;align-items:flex-end;height:44px;margin-top:10px'); const mh = Math.max(...hours);
  hours.forEach((n, h) => hRow.append(Y.el('div', 'flex:1;border-radius:2px 2px 0 0;background:' + (n === mh ? '#ffb020' : '#5a5a5a') + ';height:' + Math.max(2, n / mh * 40) + 'px')));
  const lab = Y.el('div', 'display:flex;justify-content:space-between;font-size:10px;opacity:.7'); ['00', '06', '12', '18', '23'].forEach(x => lab.append(Y.el('span', '', x)));
  box.append(Y.el('div', 'font-size:12px;font-weight:700', 'By day of week'), dRow, Y.el('div', 'font-size:12px;font-weight:700;margin-top:8px', 'By hour of day'), hRow, lab);
  document.body.append(box); return [days, hb];
};

};
// ---- r3Share ----
SN["r3Share"] = function () {

window.__shareAt = () => {
  const Y = __yt; const v = document.querySelector('video'); document.getElementById('qs-share')?.remove();
  const box = Y.el('div', Y.panel + 'margin:8px 0 12px'); box.id = 'qs-share';
  const id = new URLSearchParams(location.search).get('v'); const title = document.title.replace(' - YouTube', '');
  const head = Y.el('div', 'font-weight:700;font-size:15px;margin-bottom:8px'); const row = Y.el('div', 'display:flex;gap:8px;flex-wrap:wrap'); const out = Y.el('div', 'margin-top:8px;font-size:13px;background:#111;border-radius:8px;padding:8px;word-break:break-all;display:none');
  const t = () => Math.floor(v.currentTime); const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const link = () => 'https://youtu.be/' + id + '?t=' + t(); const msg = () => title + ' (from ' + mmss(t()) + ')\n' + link();
  const paint = () => head.textContent = '📤 Share this exact moment · ' + mmss(t());
  const mk = (label, bg, url) => { const b = Y.el('button', Y.btn + 'background:' + bg + ';color:#fff;padding:8px 14px;font-size:14px', label); b.onclick = () => { out.style.display = 'block'; out.textContent = (url ? 'Opens ' + label.replace(/^\S+\s/, '') + ' with:\n' : '✅ Copied:\n') + msg(); if (!url) navigator.clipboard?.writeText(msg()).catch(() => {}); window.__lastShareUrl = url && url(); }; row.append(b); };
  mk('🟢 WhatsApp', '#25d366', () => 'https://wa.me/?text=' + encodeURIComponent(msg()));
  mk('✈️ Telegram', '#2aabee', () => 'https://t.me/share/url?url=' + encodeURIComponent(link()) + '&text=' + encodeURIComponent(title));
  mk('𝕏 Post', '#000', () => 'https://x.com/intent/post?text=' + encodeURIComponent(msg()));
  mk('🔗 Copy link', '#3a3a3a');
  box.append(head, row, out); (document.querySelector('#below') || document.body).prepend(box); paint(); v.addEventListener('timeupdate', paint);
};

};
// ---- r3Sp ----
SN["r3Sp"] = function () {

window.__sponsor = async () => {
  const Y = __yt; const rx = [[/sponsored by|thanks to .{0,40} for sponsoring|this video is sponsored|paid promotion/i, 'Sponsored'], [/use (my )?code|promo code|discount code|coupon/i, 'Promo code'], [/amzn\.to|amazon\.com\/[^\s]*tag=|affiliate|commission/i, 'Affiliate links']];
  const cards = Y.cards().slice(0, 12); let hits = 0;
  await Promise.all(cards.map(async c => {
    const p = await Y.player(Y.idOf(c)); const d = p.videoDetails?.shortDescription || '';
    const tags = rx.filter(([r]) => r.test(d)).map(([, n]) => n);
    c.querySelector('.qs-sp')?.remove();
    const host = c.querySelector('#metadata-line') || c.querySelector('#meta'); if (!host) return;
    const b = Y.el('div', 'display:flex;gap:6px;margin-top:6px;flex-wrap:wrap'); b.className = 'qs-sp';
    if (tags.length) { hits++; tags.forEach(t => b.append(Y.el('span', 'background:' + (t === 'Sponsored' ? '#ff9800' : t === 'Promo code' ? '#e91e63' : '#7c4dff') + ';color:#fff;font:700 12px Roboto;padding:3px 9px;border-radius:12px', (t === 'Sponsored' ? '💰 ' : t === 'Promo code' ? '🏷️ ' : '🔗 ') + t))); }
    else b.append(Y.el('span', 'background:#1e4620;color:#8fd694;font:700 12px Roboto;padding:3px 9px;border-radius:12px', '✓ No sponsor found'));
    host.after(b);
  }));
  return hits + '/' + cards.length;
};

};
// ---- r3TL ----
SN["r3TL"] = function () {

window.__timeLimit = (usedMin, limitMin) => {
  const Y = __yt; document.getElementById('qs-tl')?.remove();
  const box = Y.el('div', 'position:fixed;left:12px;bottom:14px;z-index:9999;background:rgba(20,20,20,.94);border:1px solid #444;border-radius:14px;padding:10px 14px;color:#fff;font-family:Roboto;width:220px;box-shadow:0 6px 20px #0008'); box.id = 'qs-tl';
  const pct = Math.min(100, usedMin / limitMin * 100); const col = pct >= 100 ? '#ff4e45' : pct >= 75 ? '#ffb300' : '#2ecc71';
  box.append(Y.el('div', 'font-weight:700;font-size:14px', '⏱️ YouTube today'), Y.el('div', 'font-size:22px;font-weight:800;margin:2px 0;color:' + col, usedMin + ' min / ' + limitMin + ' min'), Y.el('div', 'height:8px;border-radius:4px;background:linear-gradient(90deg,' + col + ' ' + pct + '%,#333 0)'), Y.el('div', 'font-size:12px;opacity:.7;margin-top:4px', pct >= 100 ? 'Limit reached' : (limitMin - usedMin) + ' min left today'));
  document.body.append(box);
  if (pct >= 100) {
    document.querySelector('video')?.pause(); document.getElementById('qs-tl-ov')?.remove();
    const ov = Y.el('div', 'position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.86);backdrop-filter:blur(6px);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-family:Roboto;text-align:center;padding:20px'); ov.id = 'qs-tl-ov';
    const btns = Y.el('div', 'display:flex;gap:10px;margin-top:18px');
    btns.append(Y.el('button', 'background:#fff;color:#000;border:0;border-radius:20px;padding:10px 18px;font:700 14px Roboto', '✅ OK, close YouTube'), Y.el('button', 'background:#333;color:#fff;border:0;border-radius:20px;padding:10px 18px;font:600 14px Roboto', '+5 min (just this once)'));
    ov.append(Y.el('div', 'font-size:56px', '🌙'), Y.el('div', 'font-size:26px;font-weight:800;margin-top:6px', 'Daily limit reached'), Y.el('div', 'font-size:15px;opacity:.8;margin-top:6px;max-width:420px', 'You watched ' + usedMin + ' minutes of YouTube today. The video is paused — back to Fenex work 💪'), btns);
    document.body.append(ov);
  }
};

};
// ---- r3Tags ----
SN["r3Tags"] = function () {

window.__tags = async () => {
  const Y = __yt; const id = new URLSearchParams(location.search).get('v'); const p = await Y.player(id); document.getElementById('qs-tags')?.remove();
  const tags = p.videoDetails.keywords || [];
  const box = Y.el('div', Y.panel + 'margin:8px 0 12px'); box.id = 'qs-tags';
  const head = Y.el('div', 'display:flex;align-items:center;gap:8px;margin-bottom:8px'); const copy = Y.el('button', Y.btn + 'margin-left:auto', '📋 Copy all');
  head.append(Y.el('div', 'font-weight:700;font-size:15px', '🏷 Hidden tags (' + tags.length + ')'), copy);
  const chips = Y.el('div', 'display:flex;flex-wrap:wrap;gap:6px'); tags.forEach(t => chips.append(Y.el('span', 'padding:4px 10px;border-radius:14px;background:#263850;color:#cfe6ff;font:600 13px Roboto,Arial', t)));
  const note = Y.el('div', 'font-size:12px;opacity:.7;margin-top:8px', tags.length ? 'Keywords the creator added for search. YouTube keeps these hidden.' : 'This video has no tags.');
  copy.onclick = () => { navigator.clipboard?.writeText(tags.join(', ')).catch(() => {}); copy.textContent = '✅ Copied ' + tags.length + ' tags'; };
  box.append(head, chips, note); (document.querySelector('#below') || document.body).prepend(box); return tags.length;
};

};
// ---- r3Words ----
SN["r3Words"] = function () {

window.__topWords = async () => {
  const Y = __yt; const id = new URLSearchParams(location.search).get('v'); document.getElementById('qs-words')?.remove();
  const box = Y.el('div', Y.panel + 'margin:8px 0 12px'); box.id = 'qs-words';
  const head = Y.el('div', 'font-weight:700;font-size:15px', '💬 What the comments talk about'); const info = Y.el('div', 'font-size:12px;opacity:.7;margin:2px 0 8px', 'Reading comments…'); const cloud = Y.el('div', 'display:flex;flex-wrap:wrap;gap:6px 10px;align-items:baseline');
  box.append(head, info, cloud); (document.querySelector('#below') || document.querySelector('ytd-watch-metadata')?.parentElement).prepend(box);
  const cs = await __comments(id, 10);
  const stop = new Set('the a an and or but of to in on for is are was were be been it its this that these those with as at by from i you he she we they my your our their me him her them not no so if just like what who how why when all can will would do does did have has had more very about up out there than then also only one get got really much many some any even into over because lol im dont its thats people video videos youtube comment comments watch years year ago still back know think make made way well good great time now'.split(' '));
  const arStop = new Set('في من على و ان أن هذا هذه الى إلى عن ما لا مع هو هي كان يا الله'.split(' '));
  const freq = {}; for (const c of cs) { const seen = new Set(); for (const w of c.text.toLowerCase().match(/[a-z؀-ۿ']{3,}/g) || []) { const x = w.replace(/'s$/, ''); if (stop.has(x) || arStop.has(x) || seen.has(x)) continue; seen.add(x); freq[x] = (freq[x] || 0) + 1; } }
  const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 26); const max = top[0]?.[1] || 1;
  info.textContent = cs.length + ' comments read · bigger word = mentioned in more comments';
  const colors = ['#3ea6ff', '#ff4e45', '#2ba640', '#ffb020', '#c58aff', '#f1f1f1'];
  top.sort(() => Math.random() - 0.5).forEach(([w, n], k) => { const s = Y.el('span', 'font-weight:700;line-height:1.1;cursor:default;color:' + colors[k % colors.length] + ';font-size:' + Math.round(12 + (n / max) * 26) + 'px', w); s.title = n + ' comments'; cloud.append(s); });
  return top.slice(0, 8);
};

};
// ---- r4AB ----
SN["r4AB"] = function () {

window.__abLoop = () => {
  const Y = __yt; document.getElementById('qs-ab')?.remove(); const v = document.querySelector('video'); const S = { a: null, b: null, on: false, n: 0 };
  const box = Y.el('div', 'background:#1f1f1f;border:1px solid #3a3a3a;border-radius:14px;padding:10px 14px;margin:10px 0;color:#f1f1f1;font-family:Roboto'); box.id = 'qs-ab';
  const row = Y.el('div', 'display:flex;gap:8px;align-items:center;flex-wrap:wrap'); const mk = (t, bg) => Y.el('button', 'background:' + bg + ';color:#fff;border:0;border-radius:16px;padding:7px 13px;font:700 13px Roboto;cursor:pointer', t);
  const bA = mk('A  Set start', '#2e7d32'), bB = mk('B  Set end', '#c62828'), bX = mk('✕ Clear', '#444'); const st = Y.el('div', 'font-size:13.5px;font-weight:600;margin-left:auto', '🔁 Loop a part: pick A then B');
  const bar = Y.el('div', 'position:relative;height:14px;border-radius:7px;background:#333;margin-top:10px;overflow:hidden'); const reg = Y.el('div', 'position:absolute;top:0;bottom:0;background:#ffd600;display:none'); const pos = Y.el('div', 'position:absolute;top:0;bottom:0;width:3px;background:#fff'); bar.append(reg, pos);
  row.append(Y.el('b', 'font-size:15px', '🔁'), bA, bB, bX, st); box.append(row, bar); document.querySelector('#below').prepend(box);
  const draw = () => { if (S.a != null) { reg.style.display = ''; reg.style.left = S.a / v.duration * 100 + '%'; reg.style.width = Math.max(0.6, ((S.b ?? S.a) - S.a) / v.duration * 100) + '%'; } else reg.style.display = 'none';
    st.textContent = S.on ? '🔁 Looping ' + __fmt(S.a) + ' → ' + __fmt(S.b) + ' · repeated ' + S.n + '×' : S.a != null ? 'A = ' + __fmt(S.a) + ' · now pick B' : '🔁 Loop a part: pick A then B'; st.style.color = S.on ? '#ffd600' : ''; };
  bA.onclick = () => { S.a = v.currentTime; S.b = null; S.on = false; S.n = 0; draw(); }; bB.onclick = () => { if (S.a == null || v.currentTime <= S.a) return; S.b = v.currentTime; S.on = true; v.currentTime = S.a; v.play(); draw(); }; bX.onclick = () => { S.a = S.b = null; S.on = false; draw(); };
  v.addEventListener('timeupdate', () => { pos.style.left = v.currentTime / v.duration * 100 + '%'; if (S.on && v.currentTime >= S.b) { v.currentTime = S.a; S.n++; draw(); } }); window.__abS = S; draw();
};

};
// ---- r4Ar ----
SN["r4Ar"] = function () {

window.__tr1 = async (text, tl = 'ar', sl = 'auto') => { const r = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=' + sl + '&tl=' + tl + '&dt=t&q=' + encodeURIComponent(text)).then(r => r.json()); return { text: r[0].map(x => x[0]).join(''), src: r[2] }; };
window.__arTitles = async () => {
  const Y = __yt; const cards = Y.cards().slice(0, 14); let n = 0;
  await Promise.all(cards.map(async c => { const t = c.querySelector('#video-title'); if (!t || c.querySelector('.qs-ar')) return; const { text, src } = await __tr1(t.textContent.trim()); if (src === 'ar') return; const d = Y.el('div', 'direction:rtl;text-align:right;color:#ffe066;font:700 15px "Segoe UI",Tahoma,Arial;line-height:1.45;margin:3px 0 4px;padding:3px 8px;background:rgba(255,224,102,.08);border-right:3px solid #ffe066;border-radius:4px', text); d.className = 'qs-ar'; (t.closest('#title-wrapper') || t.closest('h3') || t).after(d); n++; }));
  return n;
};

};
// ---- r4Art ----
SN["r4Art"] = function () {

window.__article = async () => {
  const Y = __yt; document.getElementById('qs-art')?.remove(); document.getElementById('qs-si')?.remove(); const v = document.querySelector('video'); const tr = await __getTranscript(); __capsOff();
  const paras = []; let cur = null; tr.forEach((e, i) => { if (!cur || cur.n >= 5 && /[.?!]$/.test(cur.text) || cur.n >= 8) { cur = { t: e.t, text: '', n: 0 }; paras.push(cur); } cur.text += (cur.text ? ' ' : '') + e.text; cur.n++; cur.end = e.t + e.d; });
  const words = tr.map(e => e.text).join(' ').split(/\s+/).length; const readMin = Math.max(1, Math.round(words / 230));
  const box = Y.el('div', 'background:#1f1f1f;border:1px solid #3a3a3a;border-radius:14px;padding:14px 16px;margin:10px 0;color:#f1f1f1;font-family:Roboto'); box.id = 'qs-art';
  const head = Y.el('div', 'display:flex;align-items:center;gap:8px;margin-bottom:4px'); head.append(Y.el('div', 'font-weight:700;font-size:16px;flex:1', '📖 Read this video as an article'));
  const cp = Y.el('button', 'background:#3ea6ff;color:#000;border:0;border-radius:16px;padding:6px 12px;font:700 12.5px Roboto;cursor:pointer', '📋 Copy text'); cp.onclick = () => { navigator.clipboard?.writeText(paras.map(p => p.text).join('\n\n')); cp.textContent = '✓ Copied ' + words + ' words'; }; head.append(cp);
  box.append(head, Y.el('div', 'font-size:12.5px;color:#8fd694;margin-bottom:8px;font-weight:600', '⏱ ' + readMin + ' min to read  instead of  ' + Math.round(v.duration / 60) + ' min to watch  ·  ' + words + ' words'));
  const body = Y.el('div', 'max-height:420px;overflow:auto;padding-right:6px'); const els = paras.map(p => { const d = Y.el('div', 'display:flex;gap:10px;padding:7px 8px;border-radius:8px;cursor:pointer;font-size:14px;line-height:1.5;border-left:3px solid transparent'); d.append(Y.el('b', 'color:#3ea6ff;min-width:36px;font-size:12.5px;padding-top:2px', __fmt(p.t)), Y.el('span', '', p.text)); d.onclick = () => { v.currentTime = p.t; v.play(); }; body.append(d); return d; });
  box.append(body); document.querySelector('#below').prepend(box);
  const upd = () => { const i = paras.findIndex((p, k) => v.currentTime >= p.t && (k === paras.length - 1 || v.currentTime < paras[k + 1].t)); els.forEach((d, k) => { d.style.background = k === i ? '#263850' : ''; d.style.borderLeftColor = k === i ? '#3ea6ff' : 'transparent'; }); if (i >= 0) body.scrollTop = els[i].offsetTop - body.offsetTop - 60; };
  v.addEventListener('timeupdate', upd); upd(); return paras.length;
};

};
// ---- r4Dual ----
SN["r4Dual"] = function () {

window.__dualSubs = async (lang) => {
  const Y = __yt; document.getElementById('qs-dual')?.remove(); const v = document.querySelector('video'); const mp = document.getElementById('movie_player');
  const [a, b] = await Promise.all([__getTranscript(), __getTranscript(lang)]); __capsOff();
  const box = Y.el('div', 'position:absolute;left:0;right:0;bottom:9%;z-index:60;display:flex;flex-direction:column;align-items:center;gap:5px;pointer-events:none;padding:0 16px'); box.id = 'qs-dual';
  const l1 = Y.el('div', 'background:rgba(0,0,0,.78);color:#fff;font:600 19px Roboto;padding:4px 12px;border-radius:6px;text-align:center;max-width:92%'); const l2 = Y.el('div', 'background:rgba(0,0,0,.78);color:#ffe066;font:700 21px "Segoe UI",Tahoma,Arial;padding:4px 12px;border-radius:6px;text-align:center;direction:rtl;max-width:92%');
  box.append(l1, l2); mp.append(box);
  const at = (arr, t) => { let r = null; for (const e of arr) { if (e.t <= t + 0.05) r = e; else break; } return r && t < r.t + Math.max(r.d, 2.5) ? r.text : ''; };
  const upd = () => { const x = at(a, v.currentTime), y = at(b, v.currentTime); l1.textContent = x; l2.textContent = y; l1.style.display = x ? '' : 'none'; l2.style.display = y ? '' : 'none'; };
  v.addEventListener('timeupdate', upd); upd(); return [a.length, b.length];
};

};
// ---- r4Earn ----
SN["r4Earn"] = function () {

window.__earn = async () => {
  const Y = __yt; document.getElementById('qs-earn')?.remove(); const id = new URLSearchParams(location.search).get('v'); const p = await Y.player(id); const m = p.microformat?.playerMicroformatRenderer || {}; const views = +m.viewCount || +p.videoDetails?.viewCount;
  const T = { 'Science & Technology': [2.5, 7], 'Autos & Vehicles': [2, 6], 'Education': [2, 6], 'Howto & Style': [2, 5], 'Gaming': [1, 3], 'Music': [0.5, 2], 'Entertainment': [1, 3.5], 'News & Politics': [1.5, 4] }; const [lo, hi] = T[m.category] || [1, 4];
  const f = n => '$' + (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : Math.round(n)); const days = Math.max(1, (Date.now() - new Date(m.publishDate)) / 864e5);
  const rss = await fetch('/feeds/videos.xml?channel_id=' + m.externalChannelId, { credentials: 'omit' }).then(r => r.text()); const ents = rss.split('<entry>').slice(1); const vs = ents.map(e => +((e.match(/views="(\d+)"/) || [])[1] || 0)); const ds = ents.map(e => new Date((e.match(/<published>([^<]+)/) || [])[1])); const span = Math.max(1, (ds[0] - ds[ds.length - 1]) / 864e5); const recent = vs.reduce((a, b) => a + b, 0);
  const box = Y.el('div', 'background:linear-gradient(135deg,#10301a,#1f1f1f 60%);border:1px solid #2e7d32;border-radius:14px;padding:12px 16px;margin:10px 0;color:#f1f1f1;font-family:Roboto'); box.id = 'qs-earn';
  box.append(Y.el('div', 'font-weight:700;font-size:15px;opacity:.9', '💵 Estimated ad earnings of this video'), Y.el('div', 'font-size:30px;font-weight:800;color:#69f0ae;margin:2px 0', f(views / 1000 * lo) + ' – ' + f(views / 1000 * hi)), Y.el('div', 'font-size:12.5px;opacity:.75', views.toLocaleString() + ' views × $' + lo + '–$' + hi + ' per 1,000 views (' + (m.category || 'general') + ')'));
  const g = Y.el('div', 'display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px'); const cell = (a, b, c) => { const d = Y.el('div', 'background:#262626;border-radius:10px;padding:8px 10px'); d.append(Y.el('div', 'font-size:12px;opacity:.7', a), Y.el('div', 'font-size:17px;font-weight:800', b), Y.el('div', 'font-size:11.5px;opacity:.6', c)); return d; };
  g.append(cell('This video, per day', f(views / days / 1000 * lo) + ' – ' + f(views / days / 1000 * hi), Math.round(views / days).toLocaleString() + ' views/day'), cell('Channel, per month', f(recent / span * 30 / 1000 * lo) + ' – ' + f(recent / span * 30 / 1000 * hi), 'from its last ' + ents.length + ' uploads'));
  box.append(g, Y.el('div', 'font-size:11.5px;opacity:.55;margin-top:8px', '⚠ Rough guess from public view counts. Sponsors, Shorts and real ad rates are not included.')); document.querySelector('#below').prepend(box); return [views, m.category, recent, span];
};

};
// ---- r4F ----
SN["r4F"] = function () {

window.__filters = () => {
  const Y = __yt; document.getElementById('qs-fb')?.remove(); const S = { min: 0, max: 0, views: 0, age: 0, shorts: false };
  const box = Y.el('div', 'background:#1f1f1f;border:1px solid #3a3a3a;border-radius:14px;padding:10px 14px;margin:8px 0 14px;color:#f1f1f1;font-family:Roboto;position:relative;z-index:5;display:flex;gap:10px 14px;align-items:center;flex-wrap:wrap;font-size:13px;font-weight:600'); box.id = 'qs-fb';
  const inp = (key, w, ph) => { const i = Y.el('input', 'width:' + w + 'px;background:#121212;color:#fff;border:1px solid #555;border-radius:8px;padding:5px 7px;font:700 13px Roboto;text-align:center'); i.placeholder = ph; ['keydown', 'keyup', 'keypress'].forEach(ev => i.addEventListener(ev, e => e.stopPropagation())); i.oninput = () => { const m = i.value.trim().toUpperCase().match(/^([\d.]+)\s*([KM])?$/); S[key] = m ? +m[1] * ({ K: 1e3, M: 1e6 }[m[2]] || 1) : 0; apply(); }; i.dataset.k = key; return i; };
  const grp = (...x) => { const g = Y.el('span', 'display:flex;align-items:center;gap:6px'); g.append(...x); return g; }; const cb = Y.el('input', 'width:16px;height:16px;accent-color:#3ea6ff'); cb.type = 'checkbox'; cb.onchange = () => { S.shorts = cb.checked; apply(); }; const count = Y.el('span', 'margin-left:auto;color:#3ea6ff;font-weight:800');
  box.append(Y.el('span', 'font-size:15px', '🎚️'), grp('Length', inp('min', 42, 'min'), '–', inp('max', 42, 'max'), 'min'), grp('Views ≥', inp('views', 54, 'any')), grp('Newer than', inp('age', 38, 'any'), 'yr'), grp(cb, 'Hide Shorts'), count); Y.insertTop(box);
  const num = s => { const m = String(s || '').replace(/,/g, '').match(/([\d.]+)\s*([KMB])?/i); return m ? +m[1] * ({ K: 1e3, M: 1e6, B: 1e9 }[(m[2] || '').toUpperCase()] || 1) : 0; };
  const apply = () => { let shown = 0; const cs = Y.cards(); cs.forEach(c => { const lt = ((c.querySelector('ytd-thumbnail-overlay-time-status-renderer, badge-shape')?.textContent || '').match(/\d+(:\d+)+/) || [''])[0].split(':').map(Number); const len = lt.length === 3 ? lt[0] * 60 + lt[1] + lt[2] / 60 : lt.length === 2 ? lt[0] + lt[1] / 60 : 0; const meta = [...c.querySelectorAll('#metadata-line span.inline-metadata-item')].map(x => x.textContent.trim()).join('\n'); const views = num(meta.split('\n')[0]); const am = meta.match(/(\d+)\s*(y|mo|w|d|h|min)/); const yrs = am ? +am[1] * ({ y: 1, mo: 1 / 12, w: 1 / 52, d: 1 / 365, h: 0, min: 0 }[am[2]]) : 0;
      const ok = (!S.min || len >= S.min) && (!S.max || len <= S.max) && (!S.views || views >= S.views) && (!S.age || yrs <= S.age); c.style.display = ok ? '' : 'none'; if (ok) shown++; });
    document.querySelectorAll('ytd-search ytd-reel-shelf-renderer, ytd-search grid-shelf-view-model, ytd-search ytd-shelf-renderer').forEach(e => e.style.display = S.shorts ? 'none' : ''); count.textContent = 'Showing ' + shown + ' of ' + cs.length; };
  window.__fbSet = o => { Object.assign(S, o); box.querySelectorAll('input[data-k]').forEach(i => { const v = S[i.dataset.k]; i.value = v ? (v >= 1000 ? v / 1000 + 'K' : v) : ''; }); cb.checked = S.shorts; apply(); }; apply();
};

};
// ---- r4FS ----
SN["r4FS"] = function () {

window.__filmstrip = (n = 20, colsOut = 4) => {
  const Y = __yt; document.getElementById('qs-fs')?.remove(); const v = document.querySelector('video'); const spec = document.getElementById('movie_player').getPlayerResponse().storyboards?.playerStoryboardSpecRenderer?.spec; if (!spec) return 'no storyboard';
  const parts = spec.split('|'); const base = parts[0]; const lv = parts.slice(1).map((p, i) => { const [w, h, count, cols, rows, interval, name, sigh] = p.split('#'); return { i, w: +w, h: +h, count: +count, cols: +cols, rows: +rows, name, sigh }; }); const L = lv.filter(l => l.w >= 120)[0] || lv[lv.length - 1];
  const url = s => base.replace('$L', L.i).replace('$N', L.name.replace('$M', s)) + '&sigh=' + L.sigh; const per = L.cols * L.rows;
  const box = Y.el('div', 'background:#1f1f1f;border:1px solid #3a3a3a;border-radius:14px;padding:12px 14px;margin:10px 0;color:#f1f1f1;font-family:Roboto'); box.id = 'qs-fs';
  box.append(Y.el('div', 'font-weight:700;font-size:16px', '🎞️ The whole video in one picture'), Y.el('div', 'font-size:12px;opacity:.7;margin:2px 0 8px', n + ' frames from start to end · click any frame to jump there'));
  const g = Y.el('div', 'display:grid;grid-template-columns:repeat(' + colsOut + ',1fr);gap:5px'); box.append(g); document.querySelector('#below').prepend(box);
  const W = (g.clientWidth - 5 * (colsOut - 1)) / colsOut, sc = W / L.w;
  for (let k = 0; k < n; k++) { const f = Math.min(L.count - 1, Math.round((k + 0.5) / n * L.count)); const sheet = Math.floor(f / per), idx = f % per, cx = idx % L.cols, cy = Math.floor(idx / L.cols); const t = f / L.count * v.duration;
    const c = Y.el('div', 'position:relative;cursor:pointer;border-radius:6px;overflow:hidden;height:' + (L.h * sc) + 'px;background-image:url("' + url(sheet) + '");background-size:' + (L.cols * L.w * sc) + 'px auto;background-position:-' + (cx * L.w * sc) + 'px -' + (cy * L.h * sc) + 'px;outline:0 solid #3ea6ff');
    c.append(Y.el('span', 'position:absolute;left:4px;bottom:3px;background:rgba(0,0,0,.8);color:#fff;font:700 11px Roboto;padding:1px 5px;border-radius:4px', __fmt(t))); c.onclick = () => { v.currentTime = t; v.play(); g.querySelectorAll('div').forEach(d => d.style.outlineWidth = 0); c.style.outlineWidth = '3px'; }; g.append(c); }
  return JSON.stringify(L);
};

};
// ---- r4Ins ----
SN["r4Ins"] = function () {

window.__comments = async (id, maxPages = 5) => {
  const Y = __yt; const n = await Y.next({ videoId: id }); const toks = [...JSON.stringify(n).matchAll(/"continuationCommand":\{"token":"([^"]+)","request":"CONTINUATION_REQUEST_TYPE_WATCH_NEXT"/g)].map(m => m[1]); let t = toks[toks.length - 1]; const out = {};
  for (let p = 0; p < maxPages && t; p++) { const c = await Y.next({ continuation: t }); (c.frameworkUpdates?.entityBatchUpdate?.mutations || []).forEach(m => { const e = m.payload?.commentEntityPayload; if (e) out[e.properties.commentId] = { text: e.properties.content.content, who: e.author.displayName, creator: e.author.isCreator, likes: e.toolbar?.likeCountNotliked || '0' }; }); const nt = [...JSON.stringify(c.onResponseReceivedEndpoints || []).matchAll(/"token":"([^"]+)"/g)].map(m => m[1]); const nx = nt[nt.length - 1]; if (nx === t) break; t = nx; }
  return Object.values(out);
};
window.__insights = async () => {
  const Y = __yt; document.getElementById('qs-ins')?.remove(); const id = new URLSearchParams(location.search).get('v');
  const box = Y.el('div', 'background:#1f1f1f;border:1px solid #3a3a3a;border-radius:14px;padding:12px 14px;margin:10px 0;color:#f1f1f1;font-family:Roboto'); box.id = 'qs-ins'; const head = Y.el('div', 'font-weight:700;font-size:16px', '🧠 Buyer insights · reading comments…'); box.append(head); document.querySelector('#below').prepend(box);
  const cs = (await __comments(id, 6)).filter(c => !c.creator); const num = s => { const m = String(s).match(/([\d.]+)\s*([KM])?/); return m ? +m[1] * ({ K: 1e3, M: 1e6 }[m[2]] || 1) : 0; };
  const NEG = /\b(scratch\w*|ruin\w*|damag\w*|leak\w*|tore|torn|rip\w*|waste|junk|return\w*|refund\w*|terrible|worst|doesn'?t fit|didn'?t fit|broke\w*|poor|garbage|never again|disappoint\w*|awful|mold\w*|fad\w*|suck\w*|scam|fell apart|blew off|problem\w*)\b/gi, POS = /\b(love\w*|great|perfect\w*|excellent|recommend\w*|best|happy|works? well|good quality|amazing|awesome|fits? (great|perfect\w*|well)|no issues|worth)\b/gi;
  const bad = [], good = [], ask = []; const words = {}; cs.forEach(c => { const n = c.text.match(NEG) || [], p = c.text.match(POS) || []; if (/\?/.test(c.text)) ask.push(c); if (n.length > p.length) { bad.push(c); new Set(n.map(w => w.toLowerCase().replace(/(es|ed|ing|s)$/, ''))).forEach(w => words[w] = (words[w] || 0) + 1); } else if (p.length > n.length) good.push(c); });
  const srt = a => a.sort((x, y) => num(y.likes) - num(x.likes)); head.textContent = '🧠 Buyer insights from ' + cs.length + ' comments';
  const tot = bad.length + good.length || 1; const meter = Y.el('div', 'display:flex;height:22px;border-radius:11px;overflow:hidden;margin:8px 0 4px;font:700 12px Roboto;color:#000'); meter.append(Y.el('div', 'background:#ff6e6e;display:flex;align-items:center;justify-content:center;width:' + bad.length / tot * 100 + '%', '😡 ' + bad.length + ' complaints'), Y.el('div', 'background:#69f0ae;display:flex;align-items:center;justify-content:center;flex:1', '😀 ' + good.length + ' praise')); box.append(meter);
  const chips = Y.el('div', 'display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 2px;align-items:center;font-size:12.5px'); chips.append(Y.el('b', '', 'Top complaint words:')); Object.entries(words).sort((a, b) => b[1] - a[1]).slice(0, 6).forEach(([w, n]) => chips.append(Y.el('span', 'background:#4a1c1c;border:1px solid #ff6e6e;color:#ffb3b3;padding:2px 9px;border-radius:11px;font-weight:700', w + ' ×' + n))); box.append(chips);
  const sec = (title, col, arr, k) => { box.append(Y.el('div', 'font-weight:700;font-size:13.5px;margin:10px 0 2px;color:' + col, title + ' (' + arr.length + ')')); srt(arr).slice(0, k).forEach(c => box.append(Y.el('div', 'background:#272727;border-left:3px solid ' + col + ';border-radius:6px;padding:5px 9px;margin-top:4px;font-size:12.5px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden', '👍' + c.likes + '  ' + c.text.replace(/\s+/g, ' ')))); };
  sec('😡 What buyers complain about', '#ff6e6e', bad, 3); sec('❓ Questions buyers ask', '#64b5f6', ask, 3); sec('😀 What buyers like', '#69f0ae', good, 2); return [cs.length, bad.length, good.length, ask.length];
};

};
// ---- r4N ----
SN["r4N"] = function () {

window.__niche = async () => {
  const Y = __yt; document.getElementById('qs-niche')?.remove(); const cards = Y.cards().slice(0, 18); const q = new URLSearchParams(location.search).get('search_query');
  const box = Y.el('div', 'background:#1f1f1f;border:1px solid #3a3a3a;border-radius:14px;padding:12px 14px;margin:8px 0 14px;color:#f1f1f1;font-family:Roboto;position:relative;z-index:5'); box.id = 'qs-niche'; const head = Y.el('div', 'font-weight:700;font-size:16px', '📊 Niche report · analysing…'); box.append(head); Y.insertTop(box);
  const vs = (await Promise.all(cards.map(async c => { const p = await Y.player(Y.idOf(c)); const d = p.videoDetails, m = p.microformat?.playerMicroformatRenderer; if (!d || !m) return null; return { title: d.title, len: +d.lengthSeconds, views: +d.viewCount || +m.viewCount, date: new Date(m.publishDate), ch: d.author }; }))).filter(v => v && v.len > 61);
  const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] || 0; }; const f = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : Math.round(n); const age = v => (Date.now() - v.date) / 864e5 / 365;
  head.textContent = '📊 Niche report: “' + q + '”'; box.append(Y.el('div', 'font-size:12px;opacity:.65;margin:2px 0 8px', 'From the top ' + vs.length + ' videos (Shorts ignored)'));
  const g = Y.el('div', 'display:grid;grid-template-columns:repeat(4,1fr);gap:8px'); const cell = (a, b) => { const d = Y.el('div', 'background:#272727;border-radius:10px;padding:8px;text-align:center'); d.append(Y.el('div', 'font-size:19px;font-weight:800;color:#3ea6ff', b), Y.el('div', 'font-size:11.5px;opacity:.7;margin-top:2px', a)); return d; };
  const old = vs.filter(v => age(v) > 2).length, fresh = vs.filter(v => age(v) < 1).length; const chans = new Set(vs.map(v => v.ch)).size;
  g.append(cell('typical views', f(med(vs.map(v => v.views)))), cell('typical length', __fmt(med(vs.map(v => v.len)))), cell('typical age', med(vs.map(age)).toFixed(1) + ' yr'), cell('channels', chans + ' / ' + vs.length)); box.append(g);
  const B = [['under 5 min', v => v.len < 300], ['5–12 min', v => v.len >= 300 && v.len < 720], ['over 12 min', v => v.len >= 720]].map(([n, fn]) => { const a = vs.filter(fn); return { n, c: a.length, m: med(a.map(v => v.views)) }; }); const mx = Math.max(...B.map(b => b.m)) || 1;
  box.append(Y.el('div', 'font-weight:700;font-size:13px;margin:12px 0 4px', '⏱ Which length gets the most views?')); B.forEach(b => { const r = Y.el('div', 'display:flex;align-items:center;gap:8px;font-size:12.5px;margin-top:3px'); r.append(Y.el('span', 'width:90px', b.n), Y.el('div', 'flex:1;height:13px;border-radius:7px;background:linear-gradient(90deg,' + (b.m === mx ? '#2ecc71' : '#3ea6ff') + ' ' + b.m / mx * 100 + '%,#2a2a2a 0)'), Y.el('b', 'width:150px;text-align:right', b.c ? f(b.m) + ' views · ' + b.c + ' videos' : '—')); box.append(r); });
  const stop = new Set('the a an and or of to in for on with is are this that you your my how what why best top vs i it at by from be not do'.split(' ')); const wc = {}; vs.forEach(v => new Set(v.title.toLowerCase().match(/[a-z؀-ۿ]{3,}/g) || []).forEach(w => { if (!stop.has(w)) wc[w] = (wc[w] || 0) + 1; }));
  const chips = Y.el('div', 'display:flex;gap:6px;flex-wrap:wrap;margin-top:4px'); Object.entries(wc).sort((a, b) => b[1] - a[1]).slice(0, 8).forEach(([w, n]) => chips.append(Y.el('span', 'background:#263238;border-radius:11px;padding:2px 9px;font:600 12px Roboto', w + ' ' + Math.round(n / vs.length * 100) + '%'))); box.append(Y.el('div', 'font-weight:700;font-size:13px;margin:12px 0 2px', '🔤 Words the winning titles use'), chips);
  const pct = fn => Math.round(vs.filter(fn).length / vs.length * 100); const ins = []; ins.push(pct(v => /\d/.test(v.title)) + '% of titles contain a number, ' + pct(v => /20\d\d/.test(v.title)) + '% a year');
  ins.push(old / vs.length > .5 ? '🟢 ' + old + ' of ' + vs.length + ' top videos are over 2 years old — room for a fresh video' : fresh / vs.length > .5 ? '🔴 Most top videos are under 1 year old — active competition' : '🟡 Mix of old and new videos'); const best = B.filter(b => b.c).sort((a, b) => b.m - a.m)[0]; ins.push('🎯 Best target: a ' + best.n + ' video');
  box.append(Y.el('div', 'font-weight:700;font-size:13px;margin:12px 0 2px', '💡 What this means')); ins.forEach(t => box.append(Y.el('div', 'font-size:13px;line-height:1.5', '• ' + t))); return [vs.length, old, fresh];
};

};
// ---- r4O ----
SN["r4O"] = function () {

window.__outlier = () => {
  const Y = __yt; document.querySelectorAll('.qs-out').forEach(e => e.remove()); document.getElementById('qs-out-bar')?.remove(); const num = s => { const m = String(s || '').replace(/,/g, '').match(/([\d.]+)\s*([KMB])?/i); return m ? +m[1] * ({ K: 1e3, M: 1e6, B: 1e9 }[(m[2] || '').toUpperCase()] || 1) : 0; };
  const items = [...document.querySelectorAll('ytd-rich-item-renderer')].map(c => { const lines = c.innerText.split('\n').map(s => s.trim()).filter(Boolean); const vl = lines.find(l => /^[\d.,]+\s?[KMB]?(\s+views)?$/i.test(l)); return { c, views: num(vl), title: lines.find(l => l.length > 12) }; }).filter(x => x.views);
  const s = items.map(x => x.views).sort((a, b) => a - b); const med = s[Math.floor(s.length / 2)]; const f = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : n;
  items.forEach(x => { const m = x.views / med; x.m = m; const col = m >= 3 ? '#ff3d00' : m >= 1.5 ? '#2ecc71' : m >= 0.67 ? '#616161' : '#37474f'; const b = Y.el('div', 'position:absolute;left:8px;top:8px;z-index:5;background:' + col + ';color:#fff;font:800 14px Roboto;padding:4px 9px;border-radius:14px;box-shadow:0 2px 8px #000a;pointer-events:none', (m >= 3 ? '🔥 ' : m >= 1.5 ? '▲ ' : m < 0.67 ? '▼ ' : '') + (m >= 10 ? Math.round(m) : m.toFixed(1)) + '×'); b.className = 'qs-out'; const host = x.c.querySelector('yt-thumbnail-view-model, ytd-thumbnail') || x.c; host.style.position = 'relative'; host.append(b); if (m >= 3) x.c.style.outline = '2px solid #ff3d00', x.c.style.outlineOffset = '4px', x.c.style.borderRadius = '12px'; });
  const hot = items.filter(x => x.m >= 3).sort((a, b) => b.m - a.m); const bar = Y.el('div', 'background:#1f1f1f;border:1px solid #ff3d00;border-radius:14px;padding:10px 14px;margin:10px 16px;color:#f1f1f1;font-family:Roboto;position:relative;z-index:5'); bar.id = 'qs-out-bar';
  bar.append(Y.el('div', 'font-weight:700;font-size:15px', '🔥 Outlier finder · this channel\'s normal video gets ' + f(med) + ' views'), Y.el('div', 'font-size:12.5px;opacity:.75;margin-top:2px', hot.length + ' of the ' + items.length + ' videos below did 3× better or more — those topics are the winners')); hot.slice(0, 3).forEach(x => bar.append(Y.el('div', 'font-size:13px;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', '🔥 ' + x.m.toFixed(1) + '×  ' + x.title)));
  (document.querySelector('ytd-rich-grid-renderer #contents') || document.querySelector('ytd-rich-grid-renderer')).before(bar); return [items.length, med, hot.length];
};

};
// ---- r4PA ----
SN["r4PA"] = function () {

window.__playAll = () => {
  const Y = __yt; document.getElementById('qs-pa')?.remove(); const id = (window.ytInitialData?.metadata?.channelMetadataRenderer?.externalId) || (document.querySelector('link[rel="canonical"]')?.href.match(/channel\/(UC[\w-]+)/) || [])[1] || (document.documentElement.innerHTML.match(/"externalId":"(UC[\w-]+)"/) || [])[1]; if (!id) return 'no id'; const s = id.slice(2);
  const box = Y.el('div', 'background:#1f1f1f;border:1px solid #3a3a3a;border-radius:14px;padding:10px 14px;margin:10px 16px;color:#f1f1f1;font-family:Roboto;position:relative;z-index:5'); box.id = 'qs-pa';
  box.append(Y.el('div', 'font-weight:700;font-size:14.5px;margin-bottom:8px', '▶ Play this whole channel as a playlist')); const row = Y.el('div', 'display:flex;gap:8px;flex-wrap:wrap');
  [['▶ All uploads', 'UU', '#3ea6ff', '#000'], ['🔥 Most popular first', 'UULP', '#ff3d00', '#fff'], ['🎬 Long videos only', 'UULF', '#2e7d32', '#fff'], ['📱 Shorts only', 'UUSH', '#6a1b9a', '#fff']].forEach(([t, p, bg, fg]) => { const a = Y.el('a', 'background:' + bg + ';color:' + fg + ';border-radius:18px;padding:8px 14px;font:700 13.5px Roboto;text-decoration:none', t); a.href = '/playlist?list=' + p + s; row.append(a); });
  box.append(row); (document.querySelector('ytd-rich-grid-renderer #contents') || document.querySelector('ytd-rich-grid-renderer') || document.querySelector('ytd-browse #contents')).before(box); return id;
};

};
// ---- r4Q ----
SN["r4Q"] = function () {

window.__queueSave = () => { const Y = __yt; const items = Y.cards().filter(c => c.style.display !== 'none').slice(0, 20).map(c => ({ id: Y.idOf(c), title: c.querySelector('#video-title')?.textContent.trim(), len: ((c.querySelector('ytd-thumbnail-overlay-time-status-renderer, badge-shape')?.textContent || '').match(/\d+(:\d+)+/) || [''])[0] })).filter(x => x.id && x.title); sessionStorage.setItem('qsQueue', JSON.stringify({ q: new URLSearchParams(location.search).get('search_query'), url: location.href, items })); return items.length; };
window.__queuePanel = () => {
  const Y = __yt; document.getElementById('qs-q')?.remove(); const Q = JSON.parse(sessionStorage.getItem('qsQueue') || 'null'); if (!Q) return 'no queue'; const id = new URLSearchParams(location.search).get('v'); const i = Q.items.findIndex(x => x.id === id); if (i < 0) return 'not in queue';
  const box = Y.el('div', 'background:#1f1f1f;border:1px solid #3ea6ff;border-radius:14px;padding:10px 12px;margin:10px 0;color:#f1f1f1;font-family:Roboto'); box.id = 'qs-q';
  const head = Y.el('div', 'display:flex;align-items:center;gap:8px;margin-bottom:8px'); const mk = (t, href, dis) => { const a = Y.el('a', 'background:' + (dis ? '#2a2a2a;color:#666;pointer-events:none' : '#3ea6ff;color:#000') + ';border-radius:16px;padding:6px 12px;font:700 13px Roboto;text-decoration:none;white-space:nowrap', t); if (href) a.href = href; return a; };
  const lab = Y.el('div', 'flex:1;min-width:0;font-size:13.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'); lab.append('🔎 “' + Q.q + '”  ', Y.el('span', 'color:#3ea6ff', 'result ' + (i + 1) + ' of ' + Q.items.length));
  head.append(lab, mk('◀ Prev', i > 0 ? '/watch?v=' + Q.items[i - 1].id : '', i === 0), mk('Next ▶', i < Q.items.length - 1 ? '/watch?v=' + Q.items[i + 1].id : '', i === Q.items.length - 1), mk('↩ Results', Q.url)); box.append(head);
  const strip = Y.el('div', 'display:flex;gap:8px;overflow-x:auto;padding-bottom:4px'); Q.items.forEach((x, k) => { const a = Y.el('a', 'flex:none;width:132px;text-decoration:none;color:inherit;border-radius:8px;overflow:hidden;background:#272727;outline:' + (k === i ? '3px solid #3ea6ff' : 'none') + ';opacity:' + (k < i ? .45 : 1)); a.href = '/watch?v=' + x.id; const w = Y.el('div', 'position:relative'); const im = document.createElement('img'); im.src = 'https://i.ytimg.com/vi/' + x.id + '/mqdefault.jpg'; im.style.cssText = 'width:100%;display:block;aspect-ratio:16/9;object-fit:cover'; w.append(im, Y.el('span', 'position:absolute;right:3px;bottom:3px;background:rgba(0,0,0,.8);color:#fff;font:700 10.5px Roboto;padding:1px 4px;border-radius:3px', x.len), Y.el('span', 'position:absolute;left:3px;top:3px;background:' + (k === i ? '#3ea6ff;color:#000' : 'rgba(0,0,0,.8);color:#fff') + ';font:800 11px Roboto;padding:1px 5px;border-radius:3px', k === i ? '▶ now' : String(k + 1)));
    a.append(w, Y.el('div', 'font-size:11.5px;line-height:1.3;padding:4px 6px;height:30px;overflow:hidden', x.title)); strip.append(a); }); box.append(strip); document.querySelector('#below').prepend(box); strip.scrollLeft = Math.max(0, i * 140 - 140); return i;
};

};
// ---- r4SB ----
SN["r4SB"] = function () {

window.__sponsorSkip = async () => {
  const Y = __yt; document.getElementById('qs-sb')?.remove(); const v = document.querySelector('video'); const mp = document.getElementById('movie_player'); const id = new URLSearchParams(location.search).get('v');
  const segs = await fetch('https://sponsor.ajay.app/api/skipSegments?videoID=' + id + '&categories=' + encodeURIComponent('["sponsor","selfpromo","intro","outro","interaction"]')).then(r => r.ok ? r.json() : []).catch(() => []);
  const col = { sponsor: '#00d400', selfpromo: '#ffd600', intro: '#00e5ff', outro: '#2979ff', interaction: '#d500f9' }, nm = { sponsor: 'Sponsor', selfpromo: 'Self-promo', intro: 'Intro', outro: 'Outro', interaction: 'Subscribe reminder' };
  const box = Y.el('div', 'background:#1f1f1f;border:1px solid #3a3a3a;border-radius:14px;padding:10px 14px;margin:10px 0;color:#f1f1f1;font-family:Roboto'); box.id = 'qs-sb';
  const tot = segs.reduce((s, x) => s + x.segment[1] - x.segment[0], 0); const head = Y.el('div', 'font-weight:700;font-size:15px', '⏭ ' + segs.length + ' skippable parts found · saves ' + __fmt(tot) + ' of this video');
  const bar = Y.el('div', 'position:relative;height:14px;border-radius:7px;background:#444;margin:9px 0 7px;overflow:hidden'); const pos = Y.el('div', 'position:absolute;top:0;bottom:0;width:3px;background:#fff;z-index:2'); bar.append(pos);
  const leg = Y.el('div', 'display:flex;gap:6px;flex-wrap:wrap;font-size:12px;font-weight:600'); segs.forEach(s => { bar.append(Y.el('div', 'position:absolute;top:0;bottom:0;background:' + col[s.category] + ';left:' + s.segment[0] / v.duration * 100 + '%;width:' + Math.max(.5, (s.segment[1] - s.segment[0]) / v.duration * 100) + '%')); leg.append(Y.el('span', 'background:#2a2a2a;border-left:4px solid ' + col[s.category] + ';padding:2px 8px;border-radius:4px', nm[s.category] + ' ' + __fmt(s.segment[0]) + '–' + __fmt(s.segment[1]))); });
  box.append(head, bar, leg); document.querySelector('#below').prepend(box); let saved = 0;
  v.addEventListener('timeupdate', () => { pos.style.left = v.currentTime / v.duration * 100 + '%'; if (document.querySelector('.ad-showing')) return; const s = segs.find(s => v.currentTime >= s.segment[0] && v.currentTime < s.segment[1] - 0.3); if (!s) return; const d = s.segment[1] - v.currentTime; v.currentTime = s.segment[1]; saved += d;
    document.getElementById('qs-sb-toast')?.remove(); const t = Y.el('div', 'position:absolute;right:14px;bottom:70px;z-index:70;background:rgba(0,0,0,.85);border-left:5px solid ' + col[s.category] + ';color:#fff;font:700 15px Roboto;padding:10px 14px;border-radius:8px', '⏭ Skipped ' + nm[s.category].toLowerCase() + ' · saved ' + Math.round(d) + ' s'); t.id = 'qs-sb-toast'; mp.append(t); setTimeout(() => t.remove(), 6000); });
  return segs.map(s => s.category + ':' + s.segment.map(x => x.toFixed(0)).join('-'));
};

};
// ---- r4SI ----
SN["r4SI"] = function () {

window.__searchInside = async () => {
  const Y = __yt; document.getElementById('qs-si')?.remove(); const v = document.querySelector('video'); const tr = await __getTranscript(); __capsOff();
  const box = Y.el('div', 'background:#1f1f1f;border:1px solid #3a3a3a;border-radius:14px;padding:12px 14px;margin:10px 0;color:#f1f1f1;font-family:Roboto'); box.id = 'qs-si';
  const inp = Y.el('input', 'width:100%;box-sizing:border-box;background:#121212;color:#fff;border:1px solid #3ea6ff;border-radius:20px;padding:9px 14px;font:15px Roboto;outline:none'); inp.placeholder = '🔎 Search inside this video (what is spoken)…';
  ['keydown', 'keyup', 'keypress'].forEach(ev => inp.addEventListener(ev, e => e.stopPropagation()));
  const info = Y.el('div', 'font-size:12px;opacity:.7;margin:8px 2px 4px', tr.length + ' spoken lines loaded'); const bar = Y.el('div', 'position:relative;height:16px;border-radius:8px;background:#333;margin:4px 0 8px;display:none'); const list = Y.el('div');
  box.append(inp, info, bar, list); document.querySelector('#below').prepend(box);
  const go = t => { v.currentTime = Math.max(0, t - 0.5); v.play(); };
  inp.oninput = () => { const q = inp.value.trim().toLowerCase(); list.textContent = ''; bar.textContent = ''; if (q.length < 2) { bar.style.display = 'none'; info.textContent = tr.length + ' spoken lines loaded'; return; }
    const hits = tr.filter(e => e.text.toLowerCase().includes(q)); bar.style.display = 'block'; info.textContent = hits.length + ' moments where "' + inp.value.trim() + '" is spoken — click to jump';
    hits.forEach(h => { const tick = Y.el('div', 'position:absolute;top:-2px;width:5px;height:20px;border-radius:3px;background:#ffd600;cursor:pointer;left:' + (h.t / v.duration * 100) + '%'); tick.onclick = () => go(h.t); bar.append(tick);
      const row = Y.el('div', 'display:flex;gap:10px;align-items:baseline;padding:6px 8px;border-radius:8px;cursor:pointer;font-size:13.5px;line-height:1.35'); row.onmouseenter = () => row.style.background = '#2c2c2c'; row.onmouseleave = () => row.style.background = ''; row.onclick = () => go(h.t);
      const i = h.text.toLowerCase().indexOf(q); const tx = Y.el('span'); tx.append(h.text.slice(0, i), Y.el('b', 'background:#ffd600;color:#000;border-radius:3px;padding:0 2px', h.text.slice(i, i + q.length)), h.text.slice(i + q.length));
      row.append(Y.el('b', 'color:#3ea6ff;min-width:38px', __fmt(h.t)), tx); list.append(row); }); };
  return tr.length;
};

};
// ---- r4Shot ----
SN["r4Shot"] = function () {

window.__shots = () => {
  const Y = __yt; document.getElementById('qs-shot-btn')?.remove(); document.getElementById('qs-shots')?.remove(); const v = document.querySelector('video'); const mp = document.getElementById('movie_player');
  const btn = Y.el('button', 'position:absolute;top:12px;right:12px;z-index:70;background:rgba(0,0,0,.75);color:#fff;border:1px solid #fff6;border-radius:20px;padding:7px 13px;font:700 13px Roboto;cursor:pointer', '📸 Screenshot'); btn.id = 'qs-shot-btn'; mp.append(btn);
  const tray = Y.el('div', 'background:#1f1f1f;border:1px solid #3a3a3a;border-radius:14px;padding:12px 14px;margin:10px 0;color:#f1f1f1;font-family:Roboto;display:none'); tray.id = 'qs-shots';
  const head = Y.el('div', 'font-weight:700;font-size:15px;margin-bottom:8px', '📸 Your screenshots'); const row = Y.el('div', 'display:flex;gap:10px;flex-wrap:wrap'); tray.append(head, row); document.querySelector('#below').prepend(tray);
  btn.onclick = e => { e.stopPropagation(); const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); let ok = true; try { c.toDataURL('image/png').length; } catch (err) { ok = false; }
    const fl = Y.el('div', 'position:absolute;inset:0;background:#fff;z-index:69;opacity:.85;transition:opacity .5s;pointer-events:none'); mp.append(fl); setTimeout(() => fl.style.opacity = 0, 30); setTimeout(() => fl.remove(), 600);
    tray.style.display = ''; const card = Y.el('div', 'width:calc(50% - 5px);background:#272727;border-radius:10px;overflow:hidden'); c.style.cssText = 'width:100%;display:block'; const name = document.title.replace(' - YouTube', '').replace(/[^\w]+/g, '-').slice(0, 24) + '_' + __fmt(v.currentTime).replace(':', 'm') + 's.png';
    const meta = Y.el('div', 'padding:6px 8px;font-size:12px;display:flex;align-items:center;gap:6px'); const dl = Y.el('a', 'margin-left:auto;background:#3ea6ff;color:#000;border-radius:12px;padding:3px 9px;font-weight:700;text-decoration:none;cursor:pointer', '⬇ Save'); dl.onclick = () => { c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); }); };
    meta.append(Y.el('span', 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis', '🕐 ' + __fmt(v.currentTime) + ' · ' + c.width + '×' + c.height + (ok ? '' : ' ⚠')), dl); card.append(c, meta); row.prepend(card); head.textContent = '📸 Your screenshots (' + row.children.length + ')'; window.__shotOk = ok; };
};

};
// ---- r4T ----
SN["r4T"] = function () {

window.__getTranscript = async (tlang) => {
  const mp = document.getElementById('movie_player'); const find = () => performance.getEntriesByType('resource').map(e => e.name).filter(n => n.includes('/api/timedtext') && n.includes('v=' + new URLSearchParams(location.search).get('v')));
  let es = find(); if (!es.length) { mp.loadModule?.('captions'); const tr = mp.getPlayerResponse().captions?.playerCaptionsTracklistRenderer?.captionTracks?.[0]; if (!tr) return []; mp.setOption('captions', 'track', { languageCode: tr.languageCode }); for (let i = 0; i < 20 && !es.length; i++) { await new Promise(r => setTimeout(r, 300)); es = find(); } }
  if (!es.length) return []; const u = es[es.length - 1].replace(/&fmt=[^&]*/, '').replace(/&tlang=[^&]*/, '') + '&fmt=json3' + (tlang ? '&tlang=' + tlang : '');
  const j = await fetch(u).then(r => r.json()); return j.events.filter(e => e.segs).map(e => ({ t: e.tStartMs / 1000, d: (e.dDurationMs || 0) / 1000, text: e.segs.map(s => s.utf8).join('').replace(/\s+/g, ' ').trim() })).filter(e => e.text);
};
window.__fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
window.__capsOff = () => { try { document.getElementById('movie_player').unloadModule('captions'); } catch (e) {} };

};
// ---- r4TC ----
SN["r4TC"] = function () {

window.__topComment = async () => {
  const Y = __yt; const cards = Y.cards().slice(0, 10); let n = 0;
  await Promise.all(cards.map(async c => { c.querySelector('.qs-tc')?.remove(); let cs = []; try { cs = await __comments(Y.idOf(c), 1); } catch (e) {} const num = s => { const m = String(s).match(/([\d.]+)\s*([KM])?/); return m ? +m[1] * ({ K: 1e3, M: 1e6 }[m[2]] || 1) : 0; };
    const top = cs.filter(x => !x.creator && x.text.length > 15).sort((a, b) => num(b.likes) - num(a.likes))[0]; const host = c.querySelector('.text-wrapper') || c.querySelector('#meta'); if (!host) return;
    const d = Y.el('div', 'margin-top:8px;background:#1d2733;border-left:3px solid #3ea6ff;border-radius:8px;padding:6px 10px;font:13px/1.4 Roboto;color:#e8e8e8;position:relative;z-index:2'); d.className = 'qs-tc';
    if (top) { n++; const h = Y.el('div', 'font-size:11.5px;color:#8ab4f8;font-weight:700;margin-bottom:2px', '💬 Top comment · 👍 ' + top.likes + ' · ' + top.who); const t = Y.el('div', 'display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden', top.text.replace(/\s+/g, ' ')); d.append(h, t); } else d.append(Y.el('div', 'opacity:.6;font-size:12px', '💬 No comments (or comments turned off)'));
    host.append(d); }));
  return n;
};

};
// ---- r4TL ----
SN["r4TL"] = function () {

window.__twoLang = async () => {
  const Y = __yt; document.getElementById('qs-2l')?.remove(); const q = new URLSearchParams(location.search).get('search_query'); const isAr = /[؀-ۿ]/.test(q); const tl = isAr ? 'en' : 'ar';
  const box = Y.el('div', 'background:#1f1f1f;border:1px solid #3ea6ff;border-radius:14px;padding:12px 14px;margin:8px 0 14px;color:#f1f1f1;font-family:Roboto;position:relative;z-index:5'); box.id = 'qs-2l';
  const head = Y.el('div', 'font-weight:700;font-size:15px', '🌍 Searching in ' + (isAr ? 'English' : 'Arabic') + ' too…'); box.append(head); Y.insertTop(box);
  const { text } = await __tr1(q, tl); const r = await Y.search(text); const vids = []; const walk = o => { if (o && typeof o === 'object') { if (o.videoRenderer) vids.push(o.videoRenderer); else for (const k in o) walk(o[k]); } }; walk(r);
  head.textContent = ''; head.append('🌍 Same search in ' + (isAr ? 'English' : 'Arabic') + ':  ', Y.el('span', 'color:#3ea6ff', '“' + text + '”')); box.append(Y.el('div', 'font-size:12px;opacity:.65;margin:2px 0 8px', 'Your words: “' + q + '” · results you would never see by searching in one language'));
  const g = Y.el('div', 'display:grid;grid-template-columns:1fr 1fr;gap:10px');
  vids.slice(0, 4).forEach(v => { const a = Y.el('a', 'display:block;text-decoration:none;color:inherit;background:#272727;border-radius:10px;overflow:hidden'); a.href = '/watch?v=' + v.videoId; const im = document.createElement('img'); im.src = 'https://i.ytimg.com/vi/' + v.videoId + '/mqdefault.jpg'; im.style.cssText = 'width:100%;display:block;aspect-ratio:16/9;object-fit:cover';
    const m = Y.el('div', 'padding:6px 8px'); m.append(Y.el('div', 'font-size:13px;font-weight:600;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden', v.title?.runs?.[0]?.text || ''), Y.el('div', 'font-size:11.5px;opacity:.65;margin-top:3px', (v.ownerText?.runs?.[0]?.text || '') + ' · ' + (v.shortViewCountText?.simpleText || '') + ' · ' + (v.lengthText?.simpleText || ''))); a.append(im, m); g.append(a); });
  const more = Y.el('a', 'display:inline-block;margin-top:10px;color:#3ea6ff;font:700 13px Roboto;text-decoration:none', 'See all ' + (isAr ? 'English' : 'Arabic') + ' results →'); more.href = '/results?search_query=' + encodeURIComponent(text); box.append(g, more); return text + ' ' + vids.length;
};

};
// ---- r4Tr ----
SN["r4Tr"] = function () {

window.__trend = async () => {
  const Y = __yt; const cards = Y.cards().slice(0, 12); const cache = {}; const out = [];
  await Promise.all(cards.map(async c => { c.querySelector('.qs-trend')?.remove(); const p = await Y.player(Y.idOf(c)); const ch = p.microformat?.playerMicroformatRenderer?.externalChannelId || p.videoDetails?.channelId; if (!ch) return;
    cache[ch] = cache[ch] || fetch('/feeds/videos.xml?channel_id=' + ch, { credentials: 'omit' }).then(r => r.text()); const rss = await cache[ch]; let es = rss.split('<entry>').slice(1).map(e => ({ v: +((e.match(/views="(\d+)"/) || [])[1] || 0), d: new Date((e.match(/<published>([^<]+)/) || [])[1]) })).filter(e => Date.now() - e.d > 5 * 864e5).reverse(); if (es.length < 6) return;
    const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }; const k = Math.floor(es.length / 3); const old = med(es.slice(0, k).map(e => e.v)), neu = med(es.slice(-k).map(e => e.v)); const ch_ = old ? (neu - old) / old * 100 : 0; const col = ch_ > 25 ? '#2ecc71' : ch_ < -25 ? '#ff5252' : '#ffb300'; const lab = ch_ > 25 ? '📈 Rising +' + Math.round(ch_) + '%' : ch_ < -25 ? '📉 Falling ' + Math.round(ch_) + '%' : '➡ Steady';
    const w = Y.el('div', 'display:flex;align-items:flex-end;gap:8px;margin:6px 0 2px'); w.className = 'qs-trend'; const bars = Y.el('div', 'display:flex;align-items:flex-end;gap:2px;height:26px;padding:2px 4px;background:#1c1c1c;border-radius:5px'); const mx = Math.max(...es.map(e => e.v)) || 1; es.forEach(e => bars.append(Y.el('div', 'width:5px;border-radius:1px;background:' + col + ';height:' + Math.max(2, e.v / mx * 24) + 'px')));
    const last = es[es.length - 1].d; const days = Math.round((Date.now() - last) / 864e5); w.append(bars, Y.el('span', 'font:700 12.5px Roboto;color:' + col, lab), Y.el('span', 'font:11.5px Roboto;opacity:.6', 'last ' + es.length + ' uploads'));
    const nameHost = [...c.querySelectorAll('ytd-channel-name')].find(a => a.offsetParent); (nameHost?.closest('#channel-info') || nameHost?.parentElement || c.querySelector('#meta')).after(w); out.push(Math.round(ch_)); }));
  return out;
};

};
// ---- r4Trust ----
SN["r4Trust"] = function () {

window.__trust = async () => {
  const Y = __yt; document.getElementById('qs-trust')?.remove(); const id = new URLSearchParams(location.search).get('v'); const p = await Y.player(id); const m = p.microformat?.playerMicroformatRenderer || {}; const d = (p.videoDetails?.shortDescription || ''); const views = +m.viewCount, likes = +m.likeCount || 0;
  const tr = await __getTranscript(); __capsOff(); const speech = tr.map(e => e.text).join(' ').toLowerCase(); const cnt = rx => (speech.match(rx) || []).length;
  const aff = (d.match(/amzn\.to|geni\.us|amazon\.[a-z.]+\/[^\s]*tag=|bit\.ly|affiliate|commission/gi) || []).length; const spons = /sponsored by|thanks to .{0,40} for sponsoring|paid promotion|sent (me|us) this|provided by/i.test(d + ' ' + speech); const code = /use (my |our )?code|promo code|discount code|coupon/i.test(d);
  const neg = cnt(/\b(downside|drawback|problem|issue|complain|disappoint|don'?t like|not great|cheap feel|flaw|however|unfortunately|the bad|cons)\b/g); const hands = cnt(/\b(i tested|i bought|i installed|i've been using|i have been using|my car|my truck|after \w+ (weeks|months))\b/g); const rate = views ? likes / views * 100 : 0;
  const S = []; const add = (ok, pts, text) => S.push({ ok, pts, text });
  add(rate >= 2, rate >= 2 ? 20 : rate >= 1 ? 8 : 0, 'Like rate ' + rate.toFixed(2) + '% ' + (rate >= 2 ? '(viewers approve)' : '(low — viewers not impressed)'));
  add(aff === 0, aff === 0 ? 20 : aff <= 2 ? 8 : 0, aff ? aff + ' affiliate / commission links in the description' : 'No affiliate links in the description');
  add(!spons, spons ? 0 : 15, spons ? 'Sponsored or free product mentioned' : 'No sponsorship mentioned'); add(!code, code ? 0 : 10, code ? 'Pushes a promo code' : 'No promo code');
  if (tr.length) { add(neg >= 3, neg >= 3 ? 20 : neg >= 1 ? 8 : 0, 'Mentions downsides ' + neg + '× in the speech' + (neg >= 3 ? '' : ' (mostly praise)')); add(hands >= 2, hands >= 2 ? 15 : hands ? 6 : 0, hands ? 'Talks about own use ' + hands + '× ("I bought", "my car"…)' : 'Never says they bought or used it'); } else S.push({ ok: null, pts: 0, text: 'No captions — speech could not be checked' });
  const max = tr.length ? 100 : 65; const score = Math.round(S.reduce((a, s) => a + s.pts, 0) / max * 100); const col = score >= 70 ? '#2ecc71' : score >= 45 ? '#ffb300' : '#ff5252'; const grade = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : score >= 40 ? 'D' : 'F';
  const box = Y.el('div', 'background:#1f1f1f;border:1px solid #3a3a3a;border-left:5px solid ' + col + ';border-radius:14px;padding:12px 16px;margin:10px 0;color:#f1f1f1;font-family:Roboto;display:flex;gap:16px;align-items:center'); box.id = 'qs-trust';
  const ring = Y.el('div', 'flex:none;width:92px;height:92px;border-radius:50%;background:conic-gradient(' + col + ' ' + score * 3.6 + 'deg,#333 0);display:flex;align-items:center;justify-content:center'); const inner = Y.el('div', 'width:72px;height:72px;border-radius:50%;background:#1f1f1f;display:flex;flex-direction:column;align-items:center;justify-content:center'); inner.append(Y.el('div', 'font-size:28px;font-weight:800;line-height:1;color:' + col, grade), Y.el('div', 'font-size:12px;opacity:.8', score + '/100')); ring.append(inner);
  const right = Y.el('div', 'flex:1;min-width:0'); right.append(Y.el('div', 'font-weight:700;font-size:15.5px;margin-bottom:5px', '🛡️ Review trust check')); S.forEach(s => right.append(Y.el('div', 'font-size:13px;line-height:1.5;color:' + (s.ok === null ? '#aaa' : s.ok ? '#b9f6ca' : '#ff8a80'), (s.ok === null ? '• ' : s.ok ? '✓ ' : '✗ ') + s.text)));
  right.append(Y.el('div', 'font-size:11px;opacity:.5;margin-top:4px', 'A hint from public signals, not a verdict.')); box.append(ring, right); document.querySelector('#below').prepend(box); return { score, rate, aff, spons, code, neg, hands, lines: tr.length };
};

};
// ---- r4ZT ----
SN["r4ZT"] = function () {

window.__zoomTools = () => {
  const Y = __yt; document.getElementById('qs-zt')?.remove(); const v = document.querySelector('video'); const S = { z: 1, x: 50, y: 50, b: 100, c: 100, flip: 1, rot: 0 };
  const box = Y.el('div', 'background:#1f1f1f;border:1px solid #3a3a3a;border-radius:14px;padding:10px 14px;margin:10px 0;color:#f1f1f1;font-family:Roboto;display:flex;gap:14px;align-items:center;flex-wrap:wrap;font-size:13px;font-weight:600'); box.id = 'qs-zt';
  const lab = {}; const sl = (name, key, min, max, step, unit) => { const w = Y.el('label', 'display:flex;align-items:center;gap:6px'); const i = Y.el('input', 'width:110px;accent-color:#3ea6ff'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = S[key]; const o = Y.el('b', 'min-width:42px;color:#3ea6ff'); lab[key] = [i, o, unit]; i.oninput = () => { S[key] = +i.value; apply(); }; w.append(name, i, o); return w; };
  const apply = () => { v.style.transformOrigin = S.x + '% ' + S.y + '%'; v.style.transform = 'scale(' + S.z * S.flip + ',' + S.z + ') rotate(' + S.rot + 'deg)'; v.style.filter = 'brightness(' + S.b + '%) contrast(' + S.c + '%)'; for (const k in lab) { lab[k][0].value = S[k]; lab[k][1].textContent = (k === 'z' ? S[k].toFixed(1) : S[k]) + lab[k][2]; } };
  const fl = Y.el('button', 'background:#333;color:#fff;border:0;border-radius:14px;padding:6px 11px;font:700 12.5px Roboto;cursor:pointer', '↔ Mirror'); fl.onclick = () => { S.flip *= -1; apply(); }; const rs = Y.el('button', 'background:#333;color:#fff;border:0;border-radius:14px;padding:6px 11px;font:700 12.5px Roboto;cursor:pointer', '↺ Reset'); rs.onclick = () => { Object.assign(S, { z: 1, x: 50, y: 50, b: 100, c: 100, flip: 1 }); apply(); };
  box.append(Y.el('span', 'font-size:15px', '🔍'), sl('Zoom', 'z', 1, 5, 0.1, '×'), sl('Brightness', 'b', 50, 250, 5, '%'), sl('Contrast', 'c', 50, 200, 5, '%'), fl, rs); document.querySelector('#below').prepend(box);
  v.parentElement.addEventListener('wheel', e => { if (!e.altKey) return; e.preventDefault(); const r = v.parentElement.getBoundingClientRect(); S.x = (e.clientX - r.left) / r.width * 100; S.y = (e.clientY - r.top) / r.height * 100; S.z = Math.max(1, Math.min(5, S.z - e.deltaY / 300)); apply(); }, { passive: false });
  window.__zt = (o) => { Object.assign(S, o); apply(); }; apply();
};

};
// ---- r5A ----
SN["r5A"] = function () {

window.__P = 'background:#1f1f1f;border:1px solid #3a3a3a;border-radius:14px;padding:12px 14px;margin:10px 0;color:#f1f1f1;font-family:Roboto;';
window.__noKeys = i => ['keydown', 'keyup', 'keypress'].forEach(ev => i.addEventListener(ev, e => e.stopPropagation()));
window.__notes = () => {
  const Y = __yt; document.getElementById('qs-notes')?.remove(); const v = document.querySelector('video'); const KEY = 'qsNotes_' + new URLSearchParams(location.search).get('v'); const get = () => JSON.parse(localStorage.getItem(KEY) || '[]');
  const box = Y.el('div', __P); box.id = 'qs-notes'; const head = Y.el('div', 'font-weight:700;font-size:15.5px;margin-bottom:8px'); const row = Y.el('div', 'display:flex;gap:8px');
  const inp = Y.el('input', 'flex:1;min-width:0;background:#121212;color:#fff;border:1px solid #3ea6ff;border-radius:18px;padding:8px 13px;font:14px Roboto;outline:none'); inp.placeholder = 'Write a note — it is saved with the current time…'; __noKeys(inp);
  const add = Y.el('button', 'background:#3ea6ff;color:#000;border:0;border-radius:18px;padding:8px 13px;font:700 13px Roboto;cursor:pointer;white-space:nowrap'); const bar = Y.el('div', 'position:relative;height:12px;border-radius:6px;background:#333;margin:10px 0 6px'); const pos = Y.el('div', 'position:absolute;top:0;bottom:0;width:3px;background:#fff;z-index:2'); const list = Y.el('div');
  row.append(inp, add); box.append(head, row, bar, list); document.querySelector('#below').prepend(box);
  const draw = () => { const a = get().sort((x, y) => x.t - y.t); head.textContent = '📝 My notes on this video' + (a.length ? ' (' + a.length + ')' : ''); list.textContent = ''; bar.textContent = ''; bar.append(pos);
    a.forEach(n => { const tick = Y.el('div', 'position:absolute;top:-3px;width:6px;height:18px;border-radius:3px;background:#ffd600;cursor:pointer;left:' + n.t / v.duration * 100 + '%'); tick.onclick = () => { v.currentTime = n.t; }; bar.append(tick);
      const r = Y.el('div', 'display:flex;gap:10px;align-items:baseline;padding:7px 8px;border-radius:8px;cursor:pointer;font-size:14px;line-height:1.4;margin-top:3px;background:#272727'); r.onclick = () => { v.currentTime = n.t; v.play(); list.querySelectorAll('div').forEach(d => d.style.outline = ''); r.style.outline = '2px solid #3ea6ff'; };
      const x = Y.el('span', 'margin-left:auto;opacity:.5;cursor:pointer;padding:0 4px', '✕'); x.onclick = e => { e.stopPropagation(); localStorage.setItem(KEY, JSON.stringify(get().filter(q => q.t !== n.t))); draw(); };
      r.append(Y.el('b', 'color:#000;background:#ffd600;border-radius:5px;padding:1px 7px;font-size:12.5px;flex:none', __fmt(n.t)), Y.el('span', '', n.text), x); list.append(r); }); };
  const save = () => { if (!inp.value.trim()) return; const a = get(); a.push({ t: v.currentTime, text: inp.value.trim() }); localStorage.setItem(KEY, JSON.stringify(a)); inp.value = ''; draw(); };
  add.onclick = save; inp.addEventListener('keydown', e => { if (e.key === 'Enter') save(); }); const tu = () => { add.textContent = '+ Add at ' + __fmt(v.currentTime); pos.style.left = v.currentTime / v.duration * 100 + '%'; }; v.addEventListener('timeupdate', tu); tu(); draw();
};

};
// ---- r5B ----
SN["r5B"] = function () {

window.__stop = new Set("the a an and or but of to in for on with is are was were be been this that these those you your i it its it's at by from as not do don't so if then than they them he she we my me can could will would just very really about into over out up down there here what which who how when where why all any some one also get got going go like know you're i'm that's there's have has had make made want need right now well because too only even more most much many few lot let lets let's thing things kind way yeah okay oh hey gonna cause off put see say said use used course something anything everything they're".split(' '));
window.__W = s => (s.toLowerCase().match(/[a-z']{3,}/g) || []).filter(w => !__stop.has(w));
window.__sb = () => { const v = document.querySelector('video'); const spec = document.getElementById('movie_player').getPlayerResponse().storyboards?.playerStoryboardSpecRenderer?.spec; if (!spec) return null; const parts = spec.split('|'); const base = parts[0]; const lv = parts.slice(1).map((p, i) => { const [w, h, count, cols, rows, , name, sigh] = p.split('#'); return { i, w: +w, h: +h, count: +count, cols: +cols, rows: +rows, name, sigh }; }); const L = lv.filter(l => l.w >= 120)[0] || lv[lv.length - 1]; const per = L.cols * L.rows;
  return (t, W) => { const sc = W / L.w; const f = Math.min(L.count - 1, Math.round(t / v.duration * L.count)); const sheet = Math.floor(f / per), idx = f % per; return 'flex:none;width:' + W + 'px;height:' + L.h * sc + 'px;border-radius:6px;background-image:url("' + base.replace('$L', L.i).replace('$N', L.name.replace('$M', sheet)) + '&sigh=' + L.sigh + '");background-size:' + L.cols * L.w * sc + 'px auto;background-position:-' + (idx % L.cols) * L.w * sc + 'px -' + Math.floor(idx / L.cols) * L.h * sc + 'px'; }; };
window.__autoCh = () => {
  const Y = __yt; document.getElementById('qs-ach')?.remove(); const v = document.querySelector('video'); const tr = window.__TR; const bags = tr.map(e => __W(e.text)); const n = tr.length, w = 4; const sims = [];
  for (let i = w; i <= n - w; i++) { const A = {}, B = {}; bags.slice(i - w, i).flat().forEach(x => A[x] = (A[x] || 0) + 1); bags.slice(i, i + w).flat().forEach(x => B[x] = (B[x] || 0) + 1); let dot = 0, na = 0, nb = 0; for (const k in A) { na += A[k] ** 2; if (B[k]) dot += A[k] * B[k]; } for (const k in B) nb += B[k] ** 2; sims.push({ i, s: dot / (Math.sqrt(na * nb) || 1) }); }
  const K = Math.min(8, Math.max(3, Math.round(v.duration / 50))); const minGap = Math.max(20, v.duration / (K * 2)); const cuts = [0];
  sims.sort((a, b) => a.s - b.s).forEach(c => { if (cuts.length < K && tr[c.i].t >= minGap && v.duration - tr[c.i].t >= minGap / 2 && cuts.every(j => Math.abs(tr[j].t - tr[c.i].t) >= minGap)) cuts.push(c.i); }); cuts.sort((a, b) => a - b);
  const segs = cuts.map((c, k) => ({ t: k ? tr[c].t : 0, end: k < cuts.length - 1 ? tr[cuts[k + 1]].t : v.duration, words: bags.slice(c, k < cuts.length - 1 ? cuts[k + 1] : n).flat(), first: tr[c].text })); const df = {}; segs.forEach(s => new Set(s.words).forEach(x => df[x] = (df[x] || 0) + 1));
  segs.forEach(s => { const tf = {}; s.words.forEach(x => tf[x] = (tf[x] || 0) + 1); s.title = Object.entries(tf).map(([x, c]) => [x, c * Math.log(1 + segs.length / df[x])]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0][0].toUpperCase() + x[0].slice(1)).join(' · '); });
  const col = ['#3ea6ff', '#ffd600', '#69f0ae', '#ff8a65', '#ce93d8', '#4dd0e1', '#fff176', '#f48fb1']; const th = __sb(); const box = Y.el('div', __P); box.id = 'qs-ach';
  box.append(Y.el('div', 'font-weight:700;font-size:15.5px', '📑 Auto-chapters · made from what is said'), Y.el('div', 'font-size:12px;opacity:.7;margin:2px 0 8px', 'This video has no chapters — the script found ' + segs.length + ' topic changes in the speech'));
  const bar = Y.el('div', 'display:flex;gap:3px;height:12px;margin-bottom:8px'); const rows = segs.map((s, k) => { bar.append(Y.el('div', 'border-radius:4px;background:' + col[k % 8] + ';width:' + (s.end - s.t) / v.duration * 100 + '%'));
    const r = Y.el('div', 'display:flex;gap:10px;align-items:center;padding:5px 6px;border-radius:8px;cursor:pointer;margin-top:3px;border-left:4px solid ' + col[k % 8]); if (th) r.append(Y.el('div', th(s.t + (s.end - s.t) * .35, 104)));
    const m = Y.el('div', 'min-width:0;flex:1'); m.append(Y.el('div', 'font-size:14px;font-weight:700', (k + 1) + '. ' + s.title), Y.el('div', 'font-size:12px;opacity:.65;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', '“' + s.first + '…”'));
    r.append(m, Y.el('b', 'font-size:12.5px;color:#3ea6ff;flex:none', __fmt(s.t) + ' – ' + __fmt(s.end))); r.onclick = () => { v.currentTime = s.t; v.play(); rows.forEach(x => x.style.background = ''); r.style.background = '#263850'; }; return r; });
  box.append(bar, ...rows); document.querySelector('#below').prepend(box); return segs.map(s => __fmt(s.t) + ' ' + s.title);
};
window.__keyPts = () => {
  const Y = __yt; document.getElementById('qs-kp')?.remove(); const v = document.querySelector('video'); const tr = window.__TR; const tf = {}; tr.forEach(e => __W(e.text).forEach(x => tf[x] = (tf[x] || 0) + 1)); const units = []; for (let i = 0; i < tr.length; i += 2) { const a = tr.slice(i, i + 2); units.push({ t: a[0].t, text: a.map(e => e.text).join(' ') }); }
  const cue = /\b(best|never|always|don't|make sure|you need|important|problem|truth|certainly|recommend|worth|perfect|cheap|expensive|good ones?|bad)\b|\$\d+/gi; units.forEach(u => { const ws = [...new Set(__W(u.text))]; u.s = ws.reduce((a, x) => a + tf[x], 0) / Math.sqrt(ws.length || 1) + 2 * (u.text.match(cue) || []).length; });
  const top = [...units].sort((a, b) => b.s - a.s).slice(0, 5).sort((a, b) => a.t - b.t); const words = tr.map(e => e.text).join(' ').split(/\s+/).length; const box = Y.el('div', __P + 'border-left:5px solid #ffd600'); box.id = 'qs-kp';
  box.append(Y.el('div', 'font-weight:700;font-size:15.5px', '⚡ Key points in 30 seconds'), Y.el('div', 'font-size:12px;opacity:.7;margin:2px 0 6px', 'The 5 strongest moments picked from ' + words + ' spoken words · ' + Math.round(v.duration / 60) + ' min video'));
  const chips = Y.el('div', 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;font-size:12px;align-items:center'); chips.append(Y.el('b', '', 'Main topics:')); Object.entries(tf).sort((a, b) => b[1] - a[1]).slice(0, 7).forEach(([x, c]) => chips.append(Y.el('span', 'background:#3d3200;border:1px solid #ffd600;color:#ffe082;border-radius:11px;padding:1px 9px;font-weight:700', x + ' ×' + c))); box.append(chips);
  top.forEach((u, k) => { const r = Y.el('div', 'display:flex;gap:10px;align-items:baseline;padding:6px 8px;border-radius:8px;cursor:pointer;font-size:13.5px;line-height:1.4;background:#272727;margin-top:4px'); let t = u.text.replace(/[,\s]+$/, ''); t = t[0].toUpperCase() + t.slice(1); r.append(Y.el('b', 'color:#ffd600;flex:none', (k + 1) + '.'), Y.el('span', 'flex:1', t + '…'), Y.el('b', 'color:#3ea6ff;font-size:12.5px;flex:none', '▶ ' + __fmt(u.t))); r.onclick = () => { v.currentTime = u.t; v.play(); }; box.append(r); });
  document.querySelector('#below').prepend(box); return top.map(u => __fmt(u.t));
};
window.__nums = () => {
  const Y = __yt; document.getElementById('qs-num')?.remove(); const v = document.querySelector('video'); const tr = window.__TR; const N = '(?:\\d[\\d,.]*|a|one|two|three|four|five|six|seven|eight|nine|ten|couple of|few)';
  const rx = new RegExp('\\$\\s?\\d[\\d,]*(?:\\.\\d+)?|\\b\\d[\\d,]*(?:\\.\\d+)?\\s?(?:dollars|bucks|percent|%)|\\b' + N + '(?:\\s(?:or|to)\\s(?:\\d+|two|three|four|five|six))?\\s(?:inch(?:es)?|feet|foot|pounds?|lbs?|miles?|years?|months?|weeks?|days?|hours?|minutes?|layers?|degrees)(?:\\sand a half)?\\b|\\b\\d{2,}[\\d,]*\\b', 'gi');
  const hits = []; tr.forEach((e, i) => { const tx = e.text; let m; rx.lastIndex = 0; while ((m = rx.exec(tx))) { const s = m[0]; const type = /\$|dollars|bucks/i.test(s) ? '💲' : /year|month|week|day|hour|minute/i.test(s) ? '⏳' : /inch|feet|foot|pound|lbs?|mile|layer|degree/i.test(s) ? '📏' : '#️⃣'; hits.push({ t: e.t, s, type, pre: tx.slice(Math.max(0, m.index - 38), m.index), post: tx.slice(m.index + s.length, m.index + s.length + 38) }); } });
  const cnt = t => hits.filter(h => h.type === t).length; const box = Y.el('div', __P); box.id = 'qs-num'; box.append(Y.el('div', 'font-weight:700;font-size:15.5px', '🔢 Every price and number said in this video'), Y.el('div', 'font-size:12.5px;opacity:.8;margin:3px 0 8px', '💲 ' + cnt('💲') + ' prices  ·  ⏳ ' + cnt('⏳') + ' time spans  ·  📏 ' + cnt('📏') + ' sizes / weights  ·  click one to hear it'));
  hits.forEach(h => { const r = Y.el('div', 'display:flex;gap:9px;align-items:baseline;padding:5px 8px;border-radius:8px;cursor:pointer;font-size:13.5px;line-height:1.35;background:#272727;margin-top:3px'); const tx = Y.el('span', 'flex:1;min-width:0'); tx.append('…' + h.pre, Y.el('b', 'background:' + (h.type === '💲' ? '#69f0ae' : h.type === '⏳' ? '#ffd600' : '#4dd0e1') + ';color:#000;border-radius:4px;padding:0 4px', h.s), h.post + '…'); r.append(Y.el('span', 'flex:none', h.type), Y.el('b', 'color:#3ea6ff;flex:none;min-width:34px;font-size:12.5px', __fmt(h.t)), tx); r.onclick = () => { v.currentTime = h.t; v.play(); }; box.append(r); });
  document.querySelector('#below').prepend(box); return hits.map(h => h.s);
};

};
// ---- r5C ----
SN["r5C"] = function () {

window.__speed = () => {
  const Y = __yt; document.getElementById('qs-spd')?.remove(); document.getElementById('qs-spd-b')?.remove(); const v = document.querySelector('video'); const mp = document.getElementById('movie_player'); const ch = document.querySelector('ytd-watch-metadata ytd-channel-name a')?.textContent.trim() || 'this channel'; const mem = JSON.parse(localStorage.getItem('qsSpeed') || '{}');
  const box = Y.el('div', __P + 'padding:10px 14px'); box.id = 'qs-spd'; const row = Y.el('div', 'display:flex;gap:6px;align-items:center;flex-wrap:wrap'); const B = (t, bg) => Y.el('button', 'background:' + (bg || '#333') + ';color:#fff;border:0;border-radius:14px;padding:6px 11px;font:700 13px Roboto;cursor:pointer', t);
  const minus = B('−'), plus = B('+'), big = Y.el('b', 'font-size:22px;min-width:64px;text-align:center;color:#3ea6ff'); row.append(Y.el('span', 'font-size:16px', '⚡'), minus, big, plus, Y.el('span', 'width:6px')); const pre = [1, 1.25, 1.5, 2, 2.5, 3].map(r => { const b = B(r + '×'); b.onclick = () => set(r); row.append(b); return [r, b]; });
  const info = Y.el('div', 'font-size:13.5px;margin-top:8px;font-weight:600'), memo = Y.el('div', 'font-size:12.5px;margin-top:4px;color:#8fd694'); box.append(row, info, memo); document.querySelector('#below').prepend(box); const badge = Y.el('div', 'position:absolute;top:12px;left:12px;z-index:70;background:rgba(0,0,0,.75);color:#3ea6ff;font:800 16px Roboto;padding:5px 11px;border-radius:8px;pointer-events:none'); badge.id = 'qs-spd-b'; mp.append(badge);
  const draw = () => { const r = v.playbackRate; big.textContent = r.toFixed(2).replace(/0$/, '') + '×'; badge.textContent = '⚡ ' + big.textContent; badge.style.display = r === 1 ? 'none' : ''; pre.forEach(([x, b]) => b.style.background = x === r ? '#3ea6ff' : '#333'); const left = v.duration - v.currentTime; const end = new Date(Date.now() + left / r * 1000);
    info.textContent = r === 1 ? __fmt(left) + ' left at normal speed' : __fmt(left / r) + ' left instead of ' + __fmt(left) + '  ·  you save ' + __fmt(left - left / r) + '  ·  ends at ' + end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); memo.textContent = mem[ch] && mem[ch] !== 1 ? '✓ Remembered: every ' + ch + ' video will start at ' + mem[ch] + '×' : ''; };
  const set = r => { r = Math.max(.25, Math.min(4, Math.round(r * 20) / 20)); v.playbackRate = r; mem[ch] = r; localStorage.setItem('qsSpeed', JSON.stringify(mem)); draw(); }; minus.onclick = () => set(v.playbackRate - .1); plus.onclick = () => set(v.playbackRate + .1); v.addEventListener('timeupdate', draw); v.addEventListener('ratechange', draw); draw();
};
window.__wordSubs = () => {
  const Y = __yt; ['qs-ws', 'qs-vocab', 'qs-wpop'].forEach(i => document.getElementById(i)?.remove()); const v = document.querySelector('video'); const mp = document.getElementById('movie_player'); const tr = window.__TR; const vocab = [];
  const line = Y.el('div', 'position:absolute;left:0;right:0;bottom:9%;z-index:60;display:flex;justify-content:center;padding:0 14px;pointer-events:none'); line.id = 'qs-ws'; const inner = Y.el('div', 'background:rgba(0,0,0,.82);border-radius:8px;padding:6px 10px;font:600 21px Roboto;color:#fff;text-align:center;pointer-events:auto;line-height:1.55'); line.append(inner); mp.append(line);
  const vb = Y.el('div', __P + 'display:none'); vb.id = 'qs-vocab'; const vh = Y.el('div', 'font-weight:700;font-size:15.5px;margin-bottom:6px'); const vl = Y.el('div'); vb.append(vh, vl); document.querySelector('#below').prepend(vb);
  const drawV = () => { vb.style.display = ''; vh.textContent = '📚 My word list (' + vocab.length + ') — saved from this video'; vl.textContent = ''; vocab.forEach(w => { const r = Y.el('div', 'display:flex;gap:10px;align-items:center;padding:6px 9px;border-radius:8px;background:#272727;margin-top:4px;cursor:pointer'); r.onclick = () => { v.currentTime = w.t; };
      const mid = Y.el('div', 'flex:1;min-width:0'); mid.append(Y.el('div', 'font-size:12px;opacity:.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', '“' + w.line + '”')); r.append(Y.el('b', 'font-size:15px;min-width:92px', w.en), Y.el('b', 'font:700 17px "Segoe UI",Tahoma;color:#ffe066;min-width:110px;direction:rtl;text-align:right', w.ar), mid, Y.el('b', 'color:#3ea6ff;font-size:12.5px;flex:none', __fmt(w.t))); vl.append(r); }); };
  const pop = (s, en, ar, e) => { document.getElementById('qs-wpop')?.remove(); const R = mp.getBoundingClientRect(), r = s.getBoundingClientRect(); const p = Y.el('div', 'position:absolute;z-index:75;transform:translate(-50%,-100%);background:#fff;color:#000;border-radius:12px;padding:10px 14px;text-align:center;box-shadow:0 6px 20px #000a;left:' + (r.left + r.width / 2 - R.left) + 'px;top:' + (r.top - R.top - 10) + 'px'); p.id = 'qs-wpop';
    const sv = Y.el('button', 'background:#ffd600;color:#000;border:0;border-radius:12px;padding:5px 11px;font:700 12.5px Roboto;cursor:pointer;margin-top:6px', '⭐ Save word'); sv.onclick = ev => { ev.stopPropagation(); if (!vocab.some(w => w.en === en)) vocab.push({ en, ar, t: e.t, line: e.text }); sv.textContent = '✓ Saved'; drawV(); }; p.onclick = ev => ev.stopPropagation();
    p.append(Y.el('div', 'font:800 26px "Segoe UI",Tahoma;direction:rtl', ar), Y.el('div', 'font:600 13px Roboto;opacity:.65', en), sv); mp.append(p); };
  let cur = -1; const upd = () => { let idx = -1; for (let i = 0; i < tr.length; i++) { if (tr[i].t <= v.currentTime + .05) idx = i; else break; } if (idx === cur || idx < 0) return; cur = idx; inner.textContent = ''; document.getElementById('qs-wpop')?.remove(); const e = tr[idx];
    e.text.split(/\s+/).forEach(w => { const s = Y.el('span', 'cursor:pointer;border-radius:5px;padding:1px 3px;display:inline-block', w); s.onmouseenter = () => s.style.background = '#3ea6ff'; s.onmouseleave = () => { if (!s._sel) s.style.background = ''; };
      s.onclick = async ev => { ev.stopPropagation(); ev.preventDefault(); v.pause(); inner.querySelectorAll('span').forEach(x => { x._sel = false; x.style.background = ''; }); s._sel = true; s.style.background = '#3ea6ff'; const en = w.replace(/[^\w'-]/g, '').toLowerCase(); const { text } = await __tr1(en, 'ar', 'en'); pop(s, en, text, e); }; inner.append(s, ' '); }); };
  ['click', 'dblclick', 'mousedown', 'mouseup'].forEach(n => line.addEventListener(n, ev => ev.stopPropagation())); v.addEventListener('timeupdate', upd); upd(); window.__wsPos = t => [...inner.querySelectorAll('span')].filter(s => s.textContent.toLowerCase().includes(t)).map(s => { const q = s.getBoundingClientRect(); return [Math.round((q.left + q.width / 2) * 1.25), Math.round((q.top + q.height / 2) * 1.25)]; })[0];
};
window.__wheel = () => {
  const Y = __yt; ['qs-wh', 'qs-wh-hint'].forEach(i => document.getElementById(i)?.remove()); const v = document.querySelector('video'); const mp = document.getElementById('movie_player');
  const hud = Y.el('div', 'position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);z-index:70;background:rgba(0,0,0,.82);color:#fff;padding:14px 26px;border-radius:16px;pointer-events:none;display:none;text-align:center;white-space:nowrap;min-width:190px'); hud.id = 'qs-wh'; const big = Y.el('div', 'font:800 32px Roboto'), sub = Y.el('div', 'height:8px;border-radius:4px;background:#444;margin-top:10px;overflow:hidden'), fill = Y.el('div', 'height:100%;background:#3ea6ff'); sub.append(fill); hud.append(big, sub); mp.append(hud);
  const hint = Y.el('div', 'position:absolute;left:0;right:0;top:0;height:100%;z-index:59;display:flex;pointer-events:none;font:700 13px Roboto;color:#fff'); hint.id = 'qs-wh-hint'; hint.append(Y.el('div', 'width:33%;border-right:2px dashed #fff8;display:flex;align-items:flex-start;justify-content:center;padding-top:10px;text-shadow:0 1px 4px #000', '🖱 scroll here = jump ±5 s'), Y.el('div', 'flex:1;display:flex;align-items:flex-start;justify-content:center;padding-top:10px;text-shadow:0 1px 4px #000', '🖱 scroll here = volume')); mp.append(hint);
  let tm; const show = (t, p) => { big.textContent = t; fill.style.width = p + '%'; hud.style.display = 'block'; clearTimeout(tm); tm = setTimeout(() => hud.style.display = 'none', 6000); }; window.__whH && document.removeEventListener('wheel', window.__whH, true);
  window.__whH = e => { if (!e.target.closest || !e.target.closest('#movie_player') || document.querySelector('.ad-showing')) return; e.preventDefault(); e.stopPropagation(); const r = mp.getBoundingClientRect(); const left = (e.clientX - r.left) / r.width < .33; const up = e.deltaY < 0; window.__whN = (window.__whN || 0) + 1;
    if (left) { v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + (up ? 5 : -5))); show((up ? '⏩ ' : '⏪ ') + __fmt(v.currentTime) + ' / ' + __fmt(v.duration), v.currentTime / v.duration * 100); } else { if (mp.isMuted()) mp.unMute(); const vol = Math.max(0, Math.min(100, Math.round(mp.getVolume() / 5) * 5 + (up ? 5 : -5))); mp.setVolume(vol); show((vol ? '🔊 ' : '🔇 ') + vol + '%', vol); } };
  document.addEventListener('wheel', window.__whH, { capture: true, passive: false });
};
window.__clip = () => {
  const Y = __yt; ['qs-clip-btn', 'qs-clips'].forEach(i => document.getElementById(i)?.remove()); const v = document.querySelector('video'); const mp = document.getElementById('movie_player'); const btn = Y.el('button', 'position:absolute;top:12px;right:12px;z-index:70;background:rgba(0,0,0,.75);color:#fff;border:1px solid #fff6;border-radius:20px;padding:7px 13px;font:700 13px Roboto;cursor:pointer', '🎬 Record 5 s clip'); btn.id = 'qs-clip-btn'; mp.append(btn);
  const tray = Y.el('div', __P + 'display:none'); tray.id = 'qs-clips'; const head = Y.el('div', 'font-weight:700;font-size:15px;margin-bottom:8px', '🎬 Your clips'); const rowc = Y.el('div', 'display:flex;gap:10px;flex-wrap:wrap'); tray.append(head, rowc); document.querySelector('#below').prepend(tray);
  btn.onclick = e => { e.stopPropagation(); if (btn._rec) return; const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)); const rec = new MediaRecorder(v.captureStream(), { mimeType: mime, videoBitsPerSecond: 2500000 }); const chunks = []; const t0 = v.currentTime; rec.ondataavailable = ev => ev.data.size && chunks.push(ev.data);
    rec.onstop = () => { const blob = new Blob(chunks, { type: 'video/webm' }); const url = URL.createObjectURL(blob); const card = Y.el('div', 'width:calc(50% - 5px);background:#272727;border-radius:10px;overflow:hidden'); const pv = document.createElement('video'); pv.src = url; pv.loop = true; pv.muted = true; pv.autoplay = true; pv.playsInline = true; pv.style.cssText = 'width:100%;display:block;background:#000';
      const meta = Y.el('div', 'padding:6px 8px;font-size:12px;display:flex;align-items:center;gap:6px'); const dl = Y.el('a', 'margin-left:auto;background:#3ea6ff;color:#000;border-radius:12px;padding:3px 9px;font-weight:700;text-decoration:none;cursor:pointer', '⬇ Save'); dl.href = url; dl.download = 'clip_' + __fmt(t0).replace(':', 'm') + 's.webm'; meta.append(Y.el('span', '', '🔁 ' + __fmt(t0) + ' → ' + __fmt(v.currentTime) + ' · ' + (blob.size / 1048576).toFixed(1) + ' MB · with sound'), dl); card.append(pv, meta); rowc.prepend(card); tray.style.display = ''; head.textContent = '🎬 Your clips (' + rowc.children.length + ')'; window.__clipInfo = [blob.size, chunks.length, mime]; };
    v.play(); rec.start(500); btn._rec = true; let n = 5; btn.textContent = '● REC  ' + n + ' s'; btn.style.background = '#d50000'; const iv = setInterval(() => { n--; btn.textContent = '● REC  ' + n + ' s'; if (n <= 0) { clearInterval(iv); rec.stop(); btn._rec = false; btn.textContent = '🎬 Record 5 s clip'; btn.style.background = 'rgba(0,0,0,.75)'; v.pause(); } }, 1000); };
};

};
// ---- r5D ----
SN["r5D"] = function () {

window.__stores = async () => {
  const Y = __yt; document.getElementById('qs-st')?.remove(); const p = await Y.player(new URLSearchParams(location.search).get('v')); const d = p.videoDetails.shortDescription; const items = [];
  d.split('\n').forEach(l => { const m = l.match(/^[^\w]*(?:\d+\s*[.)\-:]\s*)?(.{3,70}?)\s*[-–—:➜→👉]+\s*(https?:\/\/\S+)/); if (m && !/subscribe|instagram|facebook|twitter|tiktok|channel|website|email|discord|patreon|here/i.test(m[1])) items.push({ name: m[1].trim(), host: new URL(m[2]).hostname }); });
  const bg = {}; items.forEach(i => { const w = i.name.toLowerCase().split(/\s+/); for (let k = 0; k < w.length - 1; k++) { const b = w[k] + ' ' + w[k + 1]; bg[b] = (bg[b] || 0) + 1; } }); const topic = (Object.entries(bg).sort((a, b) => b[1] - a[1])[0] || [])[0]; items.forEach(i => { i.q = topic && !i.name.toLowerCase().includes(topic) ? i.name + ' ' + topic : i.name; });
  const S = [['Amazon.ae', '#ff9900', '#000', 'https://www.amazon.ae/s?k='], ['Amazon.sa', '#ff9900', '#000', 'https://www.amazon.sa/s?k='], ['Noon', '#feee00', '#000', 'https://www.noon.com/uae-en/search/?q='], ['Alibaba', '#ff6a00', '#fff', 'https://www.alibaba.com/trade/search?SearchText=']];
  const box = Y.el('div', __P + 'border-left:5px solid #ff9900'); box.id = 'qs-st'; box.append(Y.el('div', 'font-weight:700;font-size:15.5px', '🛒 ' + items.length + ' products in this video — find them in YOUR market'), Y.el('div', 'font-size:12px;opacity:.7;margin:2px 0 8px', 'The video links go to US stores (' + [...new Set(items.map(i => i.host))].join(', ') + ') · these buttons search the Gulf stores and the factory price'));
  items.forEach((i, k) => { const r = Y.el('div', 'display:flex;gap:6px;align-items:center;padding:6px 8px;border-radius:8px;background:#272727;margin-top:4px'); r.append(Y.el('b', 'color:#ff9900;flex:none', (k + 1) + '.'), Y.el('span', 'flex:1;min-width:0;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', i.q)); S.forEach(([n, b, f, u]) => { const a = Y.el('a', 'flex:none;background:' + b + ';color:' + f + ';border-radius:11px;padding:3px 8px;font:700 11.5px Roboto;text-decoration:none', n); a.href = u + encodeURIComponent(i.q); a.target = '_blank'; r.append(a); }); box.append(r); });
  document.querySelector('#below').prepend(box); return items.map(i => i.q);
};
window.__arComments = async () => { const Y = __yt; const els = [...document.querySelectorAll('ytd-comment-view-model #content-text, ytd-comment-renderer #content-text')].slice(0, 14); let n = 0;
  await Promise.all(els.map(async el => { if (el.parentElement.querySelector('.qs-arc')) return; const t = el.textContent.trim(); if (!t || /[؀-ۿ]/.test(t)) return; const { text } = await __tr1(t.slice(0, 600)); const d = Y.el('div', 'direction:rtl;text-align:right;color:#ffe066;font:600 15px/1.6 "Segoe UI",Tahoma,Arial;margin:5px 0 2px;padding:5px 10px;background:rgba(255,224,102,.08);border-right:3px solid #ffe066;border-radius:6px', text); d.className = 'qs-arc'; el.after(d); n++; })); return n; };

};
// ---- r5E ----
SN["r5E"] = function () {

window.__num = s => { const m = String(s || '').replace(/,/g, '').match(/([\d.]+)\s*([KMB])?/i); return m ? +m[1] * ({ K: 1e3, M: 1e6, B: 1e9 }[(m[2] || '').toUpperCase()] || 1) : 0; };
window.__f = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(Math.round(n));
window.__SP = 'background:#1f1f1f;border:1px solid #3a3a3a;border-radius:14px;padding:12px 14px;margin:8px 0 14px;color:#f1f1f1;font-family:Roboto;position:relative;z-index:5;';
window.__money = (cur = 'AED') => {
  const Y = __yt; document.querySelectorAll('.qs-cv').forEach(e => e.remove()); document.getElementById('qs-cv-pill')?.remove(); const rate = cur === 'AED' ? 3.6725 : 3.75; const cnt = { m: 0, s: 0 };
  const rx = /(?:US)?\$\s?(\d[\d,]*(?:\.\d+)?)(\s?[kK]\b)?|\b(\d[\d,]*(?:\.\d+)?)\s?(?:USD|dollars|bucks)\b|\b(\d+(?:\.\d+)?)[\s-]?(?:inch(?:es)?\b|")|\b(\d+(?:\.\d+)?)\s?(?:lbs?|pounds)\b/gi;
  document.querySelectorAll('ytd-search #video-title, ytd-search .metadata-snippet-text, ytd-search #description-text, ytd-watch-metadata h1, ytd-watch-metadata #description').forEach(root => { const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const nodes = []; while (tw.nextNode()) nodes.push(tw.currentNode);
    nodes.forEach(n => { const t = n.nodeValue; rx.lastIndex = 0; let m, last = 0, frag = null; while ((m = rx.exec(t))) { frag = frag || document.createDocumentFragment(); const end = m.index + m[0].length; frag.append(t.slice(last, end)); let label; if (m[1] || m[3]) { const usd = parseFloat((m[1] || m[3]).replace(/,/g, '')) * (m[2] ? 1000 : 1); label = '≈ ' + Math.round(usd * rate).toLocaleString() + ' ' + cur; cnt.m++; } else if (m[4]) { label = '≈ ' + (m[4] * 2.54).toFixed(m[4] < 10 ? 1 : 0) + ' cm'; cnt.s++; } else { label = '≈ ' + (m[5] * 0.4536).toFixed(1) + ' kg'; cnt.s++; }
        const chip = Y.el('span', 'display:inline-block;margin:0 5px;background:#0d47a1;color:#fff;font:700 .7em Roboto;padding:1px 8px;border-radius:10px;vertical-align:middle;white-space:nowrap', label); chip.className = 'qs-cv'; frag.append(chip); last = end; } if (frag) { frag.append(t.slice(last)); n.replaceWith(frag); } }); });
  document.querySelectorAll('ytd-search #video-title').forEach(t => { if (!t.querySelector('.qs-cv')) return; [t, ...t.querySelectorAll('yt-formatted-string')].forEach(e => { e.style.maxHeight = 'none'; e.style.webkitLineClamp = '4'; e.style.overflow = 'visible'; }); }); const pill = Y.el('div', 'position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:9999;background:#0d47a1;color:#fff;font:700 13px Roboto;padding:8px 16px;border-radius:18px;box-shadow:0 4px 14px #0008;white-space:nowrap', '💱 ' + cnt.m + ' prices shown in ' + cur + '  ·  1 USD = ' + rate + ' ' + cur + (cnt.s ? '  ·  ' + cnt.s + ' sizes in cm / kg' : '')); pill.id = 'qs-cv-pill'; document.body.append(pill); return cnt;
};
window.__sugg = async (q, gl = 'ae') => { const r = await fetch('https://suggestqueries-clients6.youtube.com/complete/search?client=youtube&hl=en&gl=' + gl + '&ds=yt&q=' + encodeURIComponent(q)).then(r => r.text()); return JSON.parse(r.slice(r.indexOf('(') + 1, r.lastIndexOf(')')))[1].map(x => x[0]); };
window.__kwx = async () => {
  const Y = __yt; document.getElementById('qs-kwx')?.remove(); const q = new URLSearchParams(location.search).get('search_query'); const box = Y.el('div', __SP + 'border-color:#ab47bc'); box.id = 'qs-kwx'; const head = Y.el('div', 'font-weight:700;font-size:15.5px', '🔮 Asking YouTube what people type…'); box.append(head); Y.insertTop(box);
  const G = [['🔥 Most typed', q], ['❓ How / which', q + ' how'], ['🏆 “best …”', 'best ' + q], ['🚗 … for (which car?)', q + ' for '], ['🛒 Buying words', q + ' price'], ['⚔ … vs', q + ' vs']]; const res = await Promise.all(G.map(g => __sugg(g[1]).catch(() => []))); const az = (await Promise.all('abcdefghilmnprstuw'.split('').map(l => __sugg(q + ' ' + l).catch(() => [])))).flat();
  const seen = new Set(); const uniq = a => a.filter(x => x !== q && !seen.has(x) && seen.add(x)); const groups = G.map((g, i) => [g[0], uniq(res[i]).slice(0, 8)]); groups.push(['🔤 A–Z long tail', uniq(az).slice(0, 26)]);
  head.textContent = '🔮 What people really type about “' + q + '”'; const sub = Y.el('div', 'font-size:12px;opacity:.7;margin:2px 0 4px;display:flex;align-items:center;gap:8px'); const cp = Y.el('button', 'margin-left:auto;background:#ab47bc;color:#fff;border:0;border-radius:14px;padding:4px 11px;font:700 12px Roboto;cursor:pointer', '📋 Copy all'); cp.onclick = () => { navigator.clipboard?.writeText([...seen].join('\n')); cp.textContent = '✓ Copied ' + seen.size; }; sub.append(seen.size + ' real searches from YouTube’s own autocomplete (UAE) · click one to search it', cp); box.append(sub);
  groups.forEach(([n, a]) => { if (!a.length) return; box.append(Y.el('div', 'font-weight:700;font-size:12.5px;margin:8px 0 3px;color:#ce93d8', n)); const ch = Y.el('div', 'display:flex;gap:5px;flex-wrap:wrap'); a.forEach(x => { const c = Y.el('a', 'background:#2a1f30;border:1px solid #6a3d7a;color:#f3e5f5;border-radius:11px;padding:2px 9px;font:600 12.5px Roboto;text-decoration:none', x); c.href = '/results?search_query=' + encodeURIComponent(x); ch.append(c); }); box.append(ch); }); return seen.size;
};
window.__countryBar = () => {
  const Y = __yt; document.getElementById('qs-cty')?.remove(); const q = new URLSearchParams(location.search).get('search_query'); const box = Y.el('div', __SP + 'border-color:#26a69a'); box.id = 'qs-cty'; const row = Y.el('div', 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:13px;font-weight:700'); row.append('🌍 See this search as a viewer in:'); const out = Y.el('div');
  const C = [['UAE', 'AE', 'en'], ['Saudi Arabia', 'SA', 'ar'], ['Egypt', 'EG', 'ar'], ['USA', 'US', 'en'], ['UK', 'GB', 'en'], ['India', 'IN', 'en']]; const mine = Y.cards().map(c => Y.idOf(c));
  C.forEach(([name, gl, hl]) => { const b = Y.el('button', 'background:#333;color:#fff;border:0;border-radius:14px;padding:5px 11px;font:700 12.5px Roboto;cursor:pointer', name); b.onclick = async () => { row.querySelectorAll('button').forEach(x => x.style.background = '#333'); b.style.background = '#26a69a'; out.textContent = ''; out.append(Y.el('div', 'font-size:12.5px;opacity:.7;margin-top:8px', 'Loading the results for ' + name + '…'));
      const r = await fetch('/youtubei/v1/search?prettyPrint=false', { method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: ytcfg.data_.INNERTUBE_CLIENT_VERSION, hl, gl } }, query: q }) }).then(r => r.json()); const vids = []; const walk = o => { if (o && typeof o === 'object') { if (o.videoRenderer) vids.push(o.videoRenderer); else for (const k in o) walk(o[k]); } }; walk(r); const top = vids.filter((v, i, a) => a.findIndex(x => x.videoId === v.videoId) === i).slice(0, 10); const nu = top.filter(v => !mine.includes(v.videoId)).length;
      out.textContent = ''; out.append(Y.el('div', 'font-size:13.5px;font-weight:700;margin:10px 0 4px', 'Top results in ' + name + ' (' + (hl === 'ar' ? 'Arabic' : 'English') + ' interface): ' + nu + ' of the top 10 are NOT in your results')); top.slice(0, 6).forEach((v, i) => { const pos = mine.indexOf(v.videoId); const a = Y.el('a', 'display:flex;gap:9px;align-items:center;padding:5px 6px;border-radius:8px;background:#272727;margin-top:4px;text-decoration:none;color:inherit'); a.href = '/watch?v=' + v.videoId; const im = document.createElement('img'); im.src = 'https://i.ytimg.com/vi/' + v.videoId + '/mqdefault.jpg'; im.style.cssText = 'width:92px;aspect-ratio:16/9;object-fit:cover;border-radius:6px;flex:none';
        const m = Y.el('div', 'flex:1;min-width:0'); m.append(Y.el('div', 'font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', v.title?.runs?.[0]?.text || ''), Y.el('div', 'font-size:11.5px;opacity:.65', (v.ownerText?.runs?.[0]?.text || '') + ' · ' + (v.shortViewCountText?.simpleText || ''))); a.append(Y.el('b', 'color:#26a69a;width:20px;flex:none', '#' + (i + 1)), im, m, Y.el('span', 'flex:none;font:700 11px Roboto;padding:2px 8px;border-radius:10px;' + (pos < 0 ? 'background:#ff7043;color:#000' : 'background:#37474f;color:#cfd8dc'), pos < 0 ? 'NEW for you' : 'your #' + (pos + 1))); out.append(a); }); window.__ctyDone = name + ':' + nu; }; row.append(b); });
  box.append(row, out); Y.insertTop(box);
};
window.__gems = async () => {
  const Y = __yt; document.querySelectorAll('.qs-gem').forEach(e => e.remove()); document.getElementById('qs-gem-bar')?.remove(); const cards = Y.cards().slice(0, 14); const gems = [];
  await Promise.all(cards.map(async c => { const n = await Y.next({ videoId: Y.idOf(c) }); const m = JSON.stringify(n).match(/"subscriberCountText":\{.{0,220}?"simpleText":"([^"]+)"/); const subs = __num(m && m[1]); const meta = [...c.querySelectorAll('#metadata-line span.inline-metadata-item')].map(x => x.textContent.trim()); const views = __num(meta[0]); if (!subs || !views) return; const r = views / subs; const gem = r >= 3 && subs < 2e5;
    const col = gem ? '#00e5ff' : r >= 1 ? '#2ecc71' : r < .1 ? '#78909c' : '#ffb300'; const txt = gem ? '💎 Hidden gem · ' + __f(views) + ' views from a ' + __f(subs) + '-subscriber channel (' + r.toFixed(1) + '×)' : r >= 1 ? '▲ ' + r.toFixed(1) + '× more views than subscribers (' + __f(subs) + ')' : r < .1 ? 'Big channel (' + __f(subs) + ' subs), weak video here (' + r.toFixed(2) + '×)' : __f(subs) + ' subscribers · ' + r.toFixed(1) + '× ';
    const w = Y.el('div', 'margin:6px 0 2px;font:700 12.5px Roboto;color:' + col + (gem ? ';background:rgba(0,229,255,.1);border:1px solid #00e5ff;border-radius:10px;padding:4px 9px;display:inline-block' : ''), txt); w.className = 'qs-gem'; const nameHost = [...c.querySelectorAll('ytd-channel-name')].find(a => a.offsetParent); (nameHost?.closest('#channel-info') || nameHost?.parentElement || c.querySelector('#meta')).after(w); if (gem) { c.style.outline = '2px solid #00e5ff'; c.style.outlineOffset = '5px'; c.style.borderRadius = '12px'; gems.push({ r, t: c.querySelector('#video-title')?.textContent.trim(), subs }); } }));
  const bar = Y.el('div', __SP + 'border-color:#00e5ff'); bar.id = 'qs-gem-bar'; bar.append(Y.el('div', 'font-weight:700;font-size:15px', '💎 ' + gems.length + ' hidden gems in these results'), Y.el('div', 'font-size:12.5px;opacity:.75;margin-top:2px', 'Small channels whose video got far more views than they have subscribers — proof the TOPIC works, not the channel name')); gems.sort((a, b) => b.r - a.r).slice(0, 4).forEach(g => bar.append(Y.el('div', 'font-size:13px;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', '💎 ' + g.r.toFixed(1) + '×  ' + g.t))); Y.insertTop(bar); return gems.length;
};
window.__rankFetch = async (q, pages = 3) => { const Y = __yt; const vids = []; const walk = o => { if (o && typeof o === 'object') { if (o.videoRenderer) vids.push(o.videoRenderer); else for (const k in o) walk(o[k]); } }; let r = await Y.search(q); walk(r); for (let p = 1; p < pages; p++) { const t = (JSON.stringify(r).match(/"continuationCommand":\{"token":"([^"]+)"/) || [])[1]; if (!t) break; r = await Y.post('search', { continuation: t }); walk(r); }
  return vids.filter((v, i, a) => a.findIndex(x => x.videoId === v.videoId) === i).map((v, i) => ({ rank: i + 1, id: v.videoId, title: v.title?.runs?.[0]?.text || '', ch: v.ownerText?.runs?.[0]?.text || '' })); };
window.__rank = () => {
  const Y = __yt; document.getElementById('qs-rk')?.remove(); const q = new URLSearchParams(location.search).get('search_query'); const box = Y.el('div', __SP + 'border-color:#ffc107'); box.id = 'qs-rk'; const row = Y.el('div', 'display:flex;gap:8px;align-items:center;font-size:13.5px;font-weight:700'); const inp = Y.el('input', 'flex:1;min-width:0;background:#121212;color:#fff;border:1px solid #ffc107;border-radius:16px;padding:7px 12px;font:14px Roboto;outline:none'); inp.placeholder = 'Your channel name…'; __noKeys(inp); row.append('🏆 Rank tracker', inp); const out = Y.el('div'), tbl = Y.el('div'); box.append(row, out, tbl); Y.insertTop(box);
  const kws = [q]; const check = async kw => { const list = await __rankFetch(kw); const name = inp.value.trim().toLowerCase(); const mine = list.filter(v => v.ch.toLowerCase().includes(name)); const H = JSON.parse(localStorage.getItem('qsRank') || '{}'); const key = name + '|' + kw; (H[key] = H[key] || []).push({ d: new Date().toISOString().slice(0, 10), r: mine[0]?.rank || 0 }); localStorage.setItem('qsRank', JSON.stringify(H)); return { kw, list, mine }; };
  const drawT = async () => { tbl.textContent = ''; tbl.append(Y.el('div', 'font-weight:700;font-size:13px;margin:12px 0 4px', '📋 Your tracked keywords · checked today, saved to compare next time')); for (const kw of kws) { const r = Y.el('div', 'display:flex;gap:8px;align-items:center;padding:6px 9px;border-radius:8px;background:#272727;margin-top:4px;font-size:13px'); const badge = Y.el('b', 'flex:none;min-width:64px;text-align:center;border-radius:10px;padding:2px 8px;background:#444', '…'); const t = Y.el('span', 'flex:1;min-width:0;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px'); r.append(Y.el('b', 'width:170px;flex:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', kw), badge, t); tbl.append(r);
      const x = await check(kw); const m = x.mine[0]; badge.textContent = m ? '#' + m.rank : 'not top ' + x.list.length; badge.style.background = !m ? '#5d4037' : m.rank <= 3 ? '#ffc107' : m.rank <= 10 ? '#2e7d32' : '#455a64'; badge.style.color = m && m.rank <= 3 ? '#000' : '#fff'; t.textContent = m ? m.title : 'none of your videos in the first ' + x.list.length + ' results'; } };
  window.__rankAdd = async kw => { kws.push(kw); await drawT(); };
  inp.addEventListener('keydown', async e => { if (e.key !== 'Enter' || !inp.value.trim()) return; out.textContent = 'Checking the first 60 results…'; const list = await __rankFetch(q); const name = inp.value.trim().toLowerCase(); const mine = list.filter(v => v.ch.toLowerCase().includes(name)); out.textContent = ''; out.append(Y.el('div', 'font-size:15px;font-weight:800;margin-top:10px;color:#ffc107', mine.length ? '“' + mine[0].ch + '” ranks #' + mine[0].rank + ' for “' + q + '”' : 'Not in the first ' + list.length + ' results for “' + q + '”'), Y.el('div', 'font-size:12.5px;opacity:.75', mine.length + ' of your videos in the first ' + list.length + ' results' + (mine.length > 1 ? ' (positions ' + mine.map(v => '#' + v.rank).join(', ') + ')' : '')));
    Y.cards().forEach(c => { c.querySelector('.qs-rkb')?.remove(); const m = mine.find(v => v.id === Y.idOf(c)); if (!m) return; c.style.outline = '3px solid #ffc107'; c.style.outlineOffset = '5px'; c.style.borderRadius = '12px'; const b = Y.el('div', 'position:absolute;left:8px;top:8px;z-index:5;background:#ffc107;color:#000;font:800 13px Roboto;padding:4px 10px;border-radius:12px;box-shadow:0 2px 8px #000a', '🏆 #' + m.rank + ' · YOUR VIDEO'); b.className = 'qs-rkb'; const th = c.querySelector('ytd-thumbnail'); th.style.position = 'relative'; th.append(b); }); await drawT(); window.__rankDone = true; });
};

};
// ---- r5F ----
SN["r5F"] = function () {

window.__meta = c => [...c.querySelectorAll('#metadata-line span.inline-metadata-item')].map(x => x.textContent.trim());
window.__wall = () => {
  const Y = __yt; document.getElementById('qs-wall')?.remove(); const items = Y.cards().map(c => { const m = __meta(c); return { id: Y.idOf(c), title: c.querySelector('#video-title')?.textContent.trim(), views: __num(m[0]), vt: m[0], age: m[1] }; }).filter(x => x.id && x.views).sort((a, b) => b.views - a.views).slice(0, 18);
  const box = Y.el('div', __SP + 'border-color:#ec407a'); box.id = 'qs-wall'; box.append(Y.el('div', 'font-weight:700;font-size:15.5px', '🖼 Thumbnail wall · top ' + items.length + ' results, biggest first'), Y.el('div', 'font-size:12px;opacity:.7;margin:2px 0 8px', 'Only the pictures, sorted by views — see at a glance what the winners put on their thumbnails'));
  const g = Y.el('div', 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px'); items.forEach((x, i) => { const a = Y.el('a', 'position:relative;display:block;border-radius:8px;overflow:hidden;' + (i < 3 ? 'outline:2px solid #ffc107' : '')); a.href = '/watch?v=' + x.id; a.title = x.title; const im = document.createElement('img'); im.src = 'https://i.ytimg.com/vi/' + x.id + '/mqdefault.jpg'; im.style.cssText = 'width:100%;display:block;aspect-ratio:16/9;object-fit:cover';
    a.append(im, Y.el('span', 'position:absolute;left:4px;top:4px;background:' + (i < 3 ? '#ffc107;color:#000' : 'rgba(0,0,0,.8);color:#fff') + ';font:800 12px Roboto;padding:1px 7px;border-radius:9px', '#' + (i + 1)), Y.el('span', 'position:absolute;left:0;right:0;bottom:0;padding:14px 6px 4px;background:linear-gradient(transparent,rgba(0,0,0,.9));color:#fff;font:800 13px Roboto', x.vt + ' views · ' + x.age)); g.append(a); }); box.append(g); Y.insertTop(box); return items.length;
};
window.__playHere = () => { const Y = __yt; Y.cards().forEach(c => { if (c.querySelector('.qs-ph')) return; const th = c.querySelector('ytd-thumbnail'); if (!th) return; th.style.position = 'relative'; const b = Y.el('button', 'position:absolute;left:8px;bottom:8px;z-index:5;background:#ff0033;color:#fff;border:0;border-radius:14px;padding:5px 11px;font:800 12.5px Roboto;cursor:pointer;box-shadow:0 2px 8px #000a', '▶ Play here'); b.className = 'qs-ph';
    b.onclick = e => { e.preventDefault(); e.stopPropagation(); document.getElementById('qs-ph-box')?.remove(); const box = Y.el('div', 'position:relative;margin:10px 0 18px;border:2px solid #ff0033;border-radius:14px;overflow:hidden;background:#000'); box.id = 'qs-ph-box'; const f = document.createElement('iframe'); f.src = 'https://www.youtube.com/embed/' + Y.idOf(c) + '?autoplay=1&rel=0'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.style.cssText = 'width:100%;aspect-ratio:16/9;border:0;display:block';
      const bar = Y.el('div', 'display:flex;align-items:center;gap:8px;padding:7px 10px;background:#1f1f1f;color:#fff;font:700 13px Roboto'); const x = Y.el('button', 'background:#333;color:#fff;border:0;border-radius:12px;padding:4px 10px;font:700 12px Roboto;cursor:pointer;flex:none', '✕ Close'); x.onclick = () => box.remove(); bar.append(Y.el('span', 'flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', '▶ Playing here — your results stay on the page'), x); box.append(bar, f); c.after(box); }; th.append(b); }); return document.querySelectorAll('.qs-ph').length; };
window.__vs = () => {
  const Y = __yt; document.querySelectorAll('.qs-vsb').forEach(e => e.remove()); document.getElementById('qs-vs')?.remove(); const sel = [];
  const show = async () => { document.getElementById('qs-vs')?.remove(); const box = Y.el('div', 'position:fixed;top:64px;left:12px;right:12px;z-index:9999;background:#181818;border:1px solid #7e57c2;border-radius:16px;padding:12px 14px;color:#fff;font-family:Roboto;box-shadow:0 10px 30px #000c'); box.id = 'qs-vs'; const head = Y.el('div', 'display:flex;align-items:center;font-weight:800;font-size:15.5px;margin-bottom:8px'); const x = Y.el('button', 'margin-left:auto;background:#333;color:#fff;border:0;border-radius:12px;padding:4px 10px;font:700 12px Roboto;cursor:pointer', '✕'); x.onclick = () => box.remove(); head.append('⚖ Video vs video · loading…', x); box.append(head); document.body.append(box);
    const D = await Promise.all(sel.map(async id => { const p = await Y.player(id); const d = p.videoDetails || {}, m = p.microformat?.playerMicroformatRenderer || {}; const views = +d.viewCount || +m.viewCount, likes = +m.likeCount || 0, days = Math.max(1, (Date.now() - new Date(m.publishDate)) / 864e5); return { id, title: d.title, ch: d.author, views, likes, rate: views ? likes / views * 100 : 0, len: +d.lengthSeconds, date: new Date(m.publishDate), vpd: views / days, tags: (d.keywords || []).map(k => k.toLowerCase()), cat: m.category }; })); head.firstChild.textContent = '⚖ Video vs video';
    const g = Y.el('div', 'display:grid;grid-template-columns:132px 1fr 1fr;gap:6px 8px;font-size:13px;align-items:center'); g.append(Y.el('div')); D.forEach(v => { const h = Y.el('div', 'text-align:center'); const im = document.createElement('img'); im.src = 'https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg'; im.style.cssText = 'width:100%;border-radius:8px;display:block;aspect-ratio:16/9;object-fit:cover'; h.append(im, Y.el('div', 'font-weight:700;font-size:12.5px;line-height:1.3;margin-top:4px;height:32px;overflow:hidden', v.title), Y.el('div', 'font-size:11.5px;opacity:.65', v.ch)); g.append(h); });
    const R = [['👁 Views', v => v.views, __f, 1], ['👍 Likes', v => v.likes, __f, 1], ['❤ Like rate', v => v.rate, n => n.toFixed(2) + '%', 1], ['📈 Views per day', v => v.vpd, n => __f(n), 1], ['⏱ Length', v => v.len, n => __fmt(n), 0], ['📅 Published', v => v.date.getTime(), n => new Date(n).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), 0], ['🏷 Hidden tags', v => v.tags.length, n => n + ' tags', 0], ['📂 Category', v => v.cat, n => n, 0]];
    R.forEach(([lab, fn, fmt, cmp]) => { const a = fn(D[0]), b = fn(D[1]); const win = cmp ? (a > b ? 0 : b > a ? 1 : -1) : -1; g.append(Y.el('div', 'opacity:.75', lab)); [a, b].forEach((val, i) => g.append(Y.el('div', 'text-align:center;font-weight:700;padding:5px;border-radius:8px;' + (win === i ? 'background:#1b5e20;color:#b9f6ca' : 'background:#262626'), fmt(val) + (win === i ? ' 🏆' : '')))); });
    const shared = D[0].tags.filter(t => D[1].tags.includes(t)); box.append(g, Y.el('div', 'font-size:12.5px;margin-top:8px;opacity:.85', '🔗 ' + shared.length + ' tags used by BOTH: ' + (shared.slice(0, 6).join(', ') || '—'))); window.__vsDone = true; };
  Y.cards().forEach(c => { const th = c.querySelector('ytd-thumbnail'); if (!th) return; th.style.position = 'relative'; const b = Y.el('button', 'position:absolute;left:8px;top:8px;z-index:5;background:rgba(0,0,0,.8);color:#fff;border:1px solid #fff6;border-radius:14px;padding:4px 10px;font:800 12px Roboto;cursor:pointer', '⚖ Compare'); b.className = 'qs-vsb'; b.onclick = e => { e.preventDefault(); e.stopPropagation(); const id = Y.idOf(c); const i = sel.indexOf(id); if (i >= 0) { sel.splice(i, 1); b.textContent = '⚖ Compare'; b.style.background = 'rgba(0,0,0,.8)'; return; } if (sel.length >= 2) return; sel.push(id); b.textContent = '✓ Picked ' + sel.length + ' of 2'; b.style.background = '#7e57c2'; if (sel.length === 2) show(); }; th.append(b); });
};

};
// ---- r5G ----
SN["r5G"] = function () {

window.__qr = () => { const Y = __yt; ['qs-qr-btn', 'qs-qr'].forEach(i => document.getElementById(i)?.remove()); const v = document.querySelector('video'); const mp = document.getElementById('movie_player'); const btn = Y.el('button', 'position:absolute;top:12px;right:12px;z-index:70;background:rgba(0,0,0,.75);color:#fff;border:1px solid #fff6;border-radius:20px;padding:7px 13px;font:700 13px Roboto;cursor:pointer', '📱 Send to my phone'); btn.id = 'qs-qr-btn'; mp.append(btn);
  btn.onclick = e => { e.stopPropagation(); v.pause(); document.getElementById('qs-qr')?.remove(); const t = Math.floor(v.currentTime); const url = 'https://youtu.be/' + new URLSearchParams(location.search).get('v') + '?t=' + t; const card = Y.el('div', 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:75;background:#fff;color:#000;border-radius:18px;padding:16px 18px;text-align:center;box-shadow:0 10px 40px #000c;font-family:Roboto;width:270px'); card.id = 'qs-qr'; card.onclick = ev => ev.stopPropagation();
    const im = document.createElement('img'); im.src = 'https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=4&data=' + encodeURIComponent(url); im.style.cssText = 'width:220px;height:220px;display:block;margin:6px auto'; const x = Y.el('button', 'background:#eee;border:0;border-radius:14px;padding:6px 14px;font:700 13px Roboto;cursor:pointer;margin-top:8px', '✕ Close'); x.onclick = () => card.remove();
    card.append(Y.el('div', 'font-weight:800;font-size:16px', '📱 Continue on your phone'), im, Y.el('div', 'font-size:13.5px;font-weight:700', 'Scan with the phone camera — opens at ' + __fmt(t)), Y.el('div', 'font-size:11.5px;opacity:.6;margin-top:3px;word-break:break-all', url), x); mp.append(card); window.__qrImg = im; }; };
window.__moneyMap = async () => {
  const Y = __yt; document.getElementById('qs-mm')?.remove(); const p = await Y.player(new URLSearchParams(location.search).get('v')); const ch = p.videoDetails.channelId, name = p.videoDetails.author; const rss = await fetch('/feeds/videos.xml?channel_id=' + ch, { credentials: 'omit' }).then(r => r.text()); const dec = s => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  const descs = rss.split('<entry>').slice(1).map(e => dec((e.match(/<media:description>([\s\S]*?)<\/media:description>/) || [])[1] || '')); const N = descs.length; const cnt = (m, k) => m[k] = (m[k] || 0) + 1; const dom = {}, spons = {}, codes = {}, stores = {};
  descs.forEach(d => { const a = new Set(), b = new Set(), c = new Set(), s = new Set(); (d.match(/https?:\/\/[^\s<]+/g) || []).forEach(u => { try { a.add(new URL(u).hostname.replace(/^www\./, '')); } catch (e) {} });
    [...d.matchAll(/(?:[Tt]hanks to|[Ss]ponsored by|[Ss]ponsor(?:ed)?:)\s+([A-Z0-9][\w.&'’-]*(?:\s[A-Z0-9][\w.&'’-]*){0,2})/g)].forEach(m => b.add(m[1].replace(/[.,!:]+$/, ''))); [...d.matchAll(/\b(?:code|coupon)\s+["“]?([A-Z][A-Z0-9]{2,14})\b/g)].forEach(m => c.add(m[1])); [...d.matchAll(/\b(Amazon|Newegg|Best Buy|B&H|AliExpress|Temu|Walmart|eBay|Noon)\b/g)].forEach(m => s.add(m[1]));
    a.forEach(x => cnt(dom, x)); b.forEach(x => cnt(spons, x)); c.forEach(x => cnt(codes, x)); s.forEach(x => cnt(stores, x)); });
  const type = h => /instagram|twitter|x\.com|facebook|tiktok|twitch|discord|youtube\.com|youtu\.be|threads|linkedin/.test(h) ? ['social', '#546e7a'] : /geni\.us|amzn\.to|bit\.ly|lmg\.gg|kit\.co|howl\.|amazon\.|rstyle|shrsl|linktr/.test(h) ? ['affiliate / tracked', '#7c4dff'] : /patreon|floatplane|ko-fi|buymeacoffee|paypal/.test(h) ? ['fan money', '#e91e63'] : /store|shop|merch/.test(h) ? ['own shop', '#2e7d32'] : ['other', '#455a64'];
  const box = Y.el('div', __P + 'border-left:5px solid #2ecc71'); box.id = 'qs-mm'; box.append(Y.el('div', 'font-weight:700;font-size:15.5px', '💰 Money map: how “' + name + '” earns'), Y.el('div', 'font-size:12px;opacity:.7;margin:2px 0 4px', 'Read from the descriptions of its last ' + N + ' uploads · the number = in how many of them'));
  const sec = (title, map, col, max = 8, lab) => { const es = Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, max); box.append(Y.el('div', 'font-weight:700;font-size:13px;margin:9px 0 3px', title + (es.length ? '' : '  — none found'))); const row = Y.el('div', 'display:flex;gap:5px;flex-wrap:wrap'); es.forEach(([k, n]) => { const c = typeof col === 'function' ? col(k) : [null, col]; const chip = Y.el('span', 'background:' + c[1] + ';color:#fff;border-radius:11px;padding:2px 9px;font:700 12.5px Roboto', k + '  ×' + n + (c[0] && lab ? ' · ' + c[0] : '')); row.append(chip); }); box.append(row); };
  sec('🤝 Sponsors named', spons, '#ef6c00'); sec('🛒 Stores it sends buyers to', stores, '#ff9900'); sec('🏷 Promo codes', codes, '#c2185b'); sec('🔗 Where its links go', dom, type, 10, true); document.querySelector('#below').prepend(box); return { N, spons, stores, codes, dom: Object.keys(dom).length };
};

};
// ---- ytHelperSrc ----
SN["ytHelperSrc"] = function () {
window.__yt = (() => {
  const ver = ytcfg.get('INNERTUBE_CLIENT_VERSION');
  const post = (ep, body) => fetch('/youtubei/v1/' + ep + '?prettyPrint=false', { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: ver, hl: 'en', gl: 'US' } }, ...body }) }).then(r => r.json());
  const el = (t, css, txt) => { const e = document.createElement(t); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; };
  const words = () => (new URLSearchParams(location.search).get('search_query') || '').replace(/(?:^|\s)(?:after|before):\S+/g, ' ').trim();
  const compact = n => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  const root = () => document.querySelector('ytd-search ytd-section-list-renderer');
  const insertTop = node => { const r = root(); r.insertBefore(node, r.querySelector(':scope > #contents')); };
  const cards = () => [...document.querySelectorAll('ytd-search ytd-item-section-renderer #contents > ytd-video-renderer')];
  const idOf = c => { const a = c.querySelector('a[href*="/watch?v="]'); return a && new URL(a.href).searchParams.get('v'); };
  const panel = 'margin:8px 0 14px;padding:12px 14px;border-radius:12px;background:#272727;color:#f1f1f1;font:500 13px/18px Roboto,Arial,sans-serif;';
  const btn = 'padding:5px 12px;border:0;border-radius:8px;background:#3ea6ff;color:#0f0f0f;font:600 13px Roboto,Arial;cursor:pointer;';
  return { post, search: q => post('search', { query: q }), player: id => post('player', { videoId: id }), next: b => post('next', b), el, words, compact, root, insertTop, cards, idOf, panel, btn };
})();
};
const DEPS = {"demoAlerts":[],"demoCFilter":["demoComments"],"demoChanCard":[],"demoComments":[],"demoDedupe":[],"demoExact":[],"demoExport":[],"demoFollow":[],"demoHistory":[],"demoList":[],"demoMoments":["demoComments"],"demoNotebook":[],"demoOTD":[],"demoOriginal":[],"demoSaver":[],"demoSelect":[],"demoShops":[],"demoSorts":[],"demoTimeline":[],"demoToolkit":[],"demoVPD":[],"r2Boost":[],"r2Chapters":[],"r2Cinema":[],"r2Clickbait":[],"r2Compare":[],"r2Float":[],"r2Lang":[],"r2Later":[],"r2Mute":[],"r2Peek":[],"r2PlTime":[],"r2Replayed":[],"r2Searches":[],"r3CC":[],"r3Cmp":[],"r3Facts":[],"r3Focus":[],"r3Grid":[],"r3Keys":[],"r3Kw":[],"r3Lab":[],"r3MaxQ":[],"r3Old":[],"r3Price":[],"r3SameDay":[],"r3Sched":[],"r3Share":[],"r3Sp":[],"r3TL":[],"r3Tags":[],"r3Words":["demoComments"],"r4AB":["r4T"],"r4Ar":[],"r4Art":["r4T"],"r4Dual":["r4T"],"r4Earn":[],"r4F":[],"r4FS":["r4T"],"r4Ins":[],"r4N":["r4T"],"r4O":[],"r4PA":[],"r4Q":[],"r4SB":["r4T"],"r4SI":["r4T"],"r4Shot":["r4T"],"r4T":[],"r4TC":["r4Ins"],"r4TL":["r4Ar"],"r4Tr":[],"r4Trust":["r4T"],"r4ZT":[],"r5A":["r4T"],"r5B":["r5A","r4T"],"r5C":["r5A","r4T","r4Ar"],"r5D":["r5A","r4Ar"],"r5E":["r5A"],"r5F":["r5E","r4T"],"r5G":["r4T","r5A"],"ytHelperSrc":[]};
// ---- Lab menu ----

const el = (t, css, txt) => { const e = document.createElement(t); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; };
const noKeys = i => ['keydown', 'keyup', 'keypress'].forEach(ev => i.addEventListener(ev, e => e.stopPropagation()));
const VK = 'ytLabVotes'; const votes = (() => { try { return JSON.parse(localStorage.getItem(VK) || '{}'); } catch (e) { return {}; } })();
const page = () => { const p = location.pathname; return p === '/results' ? 's' : p === '/watch' ? 'w' : p.startsWith('/shorts/') ? 'x' : p === '/playlist' ? 'p' : /^\/(@|channel\/|c\/|user\/)/.test(p) ? 'c' : p === '/' ? 'h' : 'o'; };
const PN = { s: 'Search results page', w: 'Video page', c: 'Channel page', p: 'Playlist page', h: 'Home page', x: 'Shorts page', o: 'Other page', '*': 'Any page' };
const q = () => new URLSearchParams(location.search).get('search_query') || 'car cover';
const handle = () => (location.pathname.match(/^\/(@[^/]+)/) || [])[1] || '@ChrisFix';
const load = (key, extra) => { const order = [], seen = new Set(); const visit = k => { if (seen.has(k) || !SN[k]) return; seen.add(k); (DEPS[k] || []).forEach(visit); order.push(k); }; (extra || []).forEach(visit); visit(key); SN.ytHelperSrc(); order.filter(k => k !== 'ytHelperSrc').forEach(k => SN[k]()); };
const needTR = async () => { window.__TR = await __getTranscript(); __capsOff(); if (!window.__TR.length) throw new Error('this video has no captions (or an ad is playing)'); };
const shortsFix = () => { let n = 0; document.querySelectorAll('a[href*="/shorts/"]').forEach(a => { const m = (a.getAttribute('href') || '').match(/\/shorts\/([\w-]{11})/); if (m) { a.href = '/watch?v=' + m[1]; n++; } }); if (page() === 'x') { document.getElementById('qs-sh')?.remove(); const a = el('a', 'position:fixed;top:72px;left:50%;transform:translateX(-50%);z-index:9999;background:#3ea6ff;color:#000;font:800 15px Roboto;padding:11px 20px;border-radius:24px;box-shadow:0 6px 20px #000c;text-decoration:none;white-space:nowrap', '▶ Open as a normal video'); a.id = 'qs-sh'; a.href = '/watch?v=' + location.pathname.split('/')[2]; document.body.append(a); } return n + ' Shorts links changed to normal video links'; };
const F = []; const A = (id, name, desc, pg, key, run, o) => F.push(Object.assign({ id, name, desc, pg, key, run }, o || {}));
A('1.01', 'Timeline chart', 'Chart of when the results were uploaded', 's', 'demoTimeline', () => __timeline());
A('1.02', 'Exact upload date', 'Real date instead of "2 years ago"', 's', 'demoExact', () => __exact());
A('1.03', 'Find original upload', 'Looks for the earliest upload', 's', 'demoOriginal', () => __original());
A('1.04', 'Follow without signing in', 'Follow button on channel pages, feed on Home', 'ch', 'demoFollow', async () => { const r = __follow.addButton(); if (r === 'no channel') await __follow.renderHome(); });
A('1.05', 'Research notebook', 'Save videos with your notes', 'w', 'demoNotebook', () => __notebook.show());
A('1.06', 'Export results (CSV)', 'Download the result list as a table', 's', 'demoExport', () => __exportDemo());
A('1.07', 'Comment timestamps on the bar', 'Moments people mention in comments', 'w', 'demoMoments', () => __moments());
A('1.08', 'Shop link scanner', 'Finds store links in the description', 'w', 'demoShops', () => __shops());
A('1.09', 'More sort options', 'Extra ways to sort the results', 's', 'demoSorts', () => __sorts());
A('1.10', 'Keyword alerts', 'Checks today\'s uploads for your saved keywords (press Check)', 's', 'demoAlerts', () => __alerts());
A('1.11', 'On this day', 'Search the same day in past years', 's', 'demoOTD', () => __onThisDay());
A('1.12', 'Compact list view', 'Many results on one screen', 's', 'demoList', () => __listView());
A('1.13', 'Views per day', 'Daily views badge on each result', 's', 'demoVPD', () => __vpd());
A('1.14', 'Hide duplicates', 'Hides repeated uploads of the same video', 's', 'demoDedupe', () => __dedupe());
A('1.15', 'Watch history (signed out)', 'Local history with resume point', 'w', 'demoHistory', async () => { if (page() === 'w') await __history.record(); __history.render(); });
A('1.16', 'Select and act', 'Tick several results, act on all', 's', 'demoSelect', () => __select());
A('1.17', 'Comment filter', 'Filter comments by type or word', 'w', 'demoCFilter', () => __cfilter());
A('1.18', 'Data saver + sleep timer', 'Low quality and auto-stop', 'w', 'demoSaver', () => __saver());
A('1.19', 'Research toolkit', 'Quick research links for this video', 'w', 'demoToolkit', () => __toolkit());
A('1.20', 'Channel card on hover', 'Channel facts when you point at a name', 's', 'demoChanCard', () => __chanCard());
A('2.01', 'Most replayed moments', 'The parts people re-watch most', 'w', 'r2Replayed', () => __replayed());
A('2.02', 'Chapters from description', 'Chapters built from timestamps', 'w', 'r2Chapters', () => __chapters());
A('2.03', 'Peek inside video', 'Preview frames on each result', 's', 'r2Peek', () => __peek());
A('2.04', 'Floating player', 'Video stays visible while you scroll', 'w', 'r2Float', () => __float());
A('2.05', 'Cinema mode', 'Dims everything except the video', 'w', 'r2Cinema', () => __cinema());
A('2.06', 'Volume booster', 'Volume above 100%', 'w', 'r2Boost', () => __boost());
A('2.07', 'Watch later (no account)', 'Save results to a local list', 's', 'r2Later', () => { __later.addButtons(); __later.panel(); });
A('2.08', 'Saved + recent searches', 'Keeps and re-runs your searches', 's', 'r2Searches', () => __searches.init());
A('2.09', 'Trend compare', 'Compare two search terms', 's', 'r2Compare', a => __compare(a[0], a[1]), { ask: [['First term', q], ['Second term', () => 'car seat cover']] });
A('2.10', 'Playlist total time', 'Total length of a playlist', 'p', 'r2PlTime', () => __plTime());
A('2.11', 'Language filter', 'Show results in one language only', 's', 'r2Lang', () => __langFilter());
A('2.12', 'Word mute', 'Hide results containing chosen words', 's', 'r2Mute', () => __mute());
A('3.13', 'Clickbait cleaner', 'Calms SHOUTING titles', 's', 'r2Clickbait', () => __clickbait());
A('3.14', 'Comment top words', 'Most used words in the comments', 'w', 'r3Words', () => __topWords());
A('3.15', 'Channel posting schedule', 'Days and hours the channel uploads', 'wc', 'r3Sched', () => __schedule());
A('3.16', 'Share at current second', 'Share link that starts at this moment', 'w', 'r3Share', () => __shareAt());
A('3.17', 'Old video warning', 'Warns when a video is outdated', 'w', 'r3Old', () => __oldWarn());
A('3.18', 'Same-day coverage', 'Other videos from the same day', 'w', 'r3SameDay', () => __sameDay());
A('3.19', 'Hidden tags', 'The tags the uploader used', 'w', 'r3Tags', () => __tags());
A('3.20', 'Keyword ideas from top results', 'Most used tags in the top results', 's', 'r3Kw', () => __kwIdeas());
A('3.21', 'Sponsor / affiliate detector', 'Badges for paid or affiliate videos', 's', 'r3Sp', () => __sponsor());
A('3.22', 'Video facts panel', 'Exact date, category, views per day', 'w', 'r3Facts', () => __facts());
A('3.23', 'Private channel labels', 'Your own notes on channels', 's', 'r3Lab', () => __labels());
A('3.24', 'Daily time limit', 'Counter and stop screen', 'w', 'r3TL', a => __timeLimit(+a[0], +a[1]), { ask: [['Minutes watched today', () => '52'], ['Daily limit in minutes', () => '60']] });
A('3.25', 'Focus mode', 'Hides recommendations and comments', '*', 'r3Focus', () => __focus(true));
A('3.26', 'Keyboard browsing', 'J / K / Enter through results', 's', 'r3Keys', () => __keys());
A('3.27', 'Price spotter', 'Prices found in descriptions', 's', 'r3Price', () => __prices());
A('3.28', 'Channel vs channel', 'Two channels side by side', '*', 'r3Cmp', a => __compare(a[0], a[1]), { ask: [['First channel (@handle)', handle], ['Second channel (@handle)', () => '@scottykilmer']] });
A('3.29', 'Max quality', 'Switches to the best quality', 'w', 'r3MaxQ', () => __maxQ());
A('3.31', 'Creator comments first', 'Questions the creator answered', 'w', 'r3CC', () => __creatorPanel());
A('3.32', 'Grid view for search', 'Results side by side', 's', 'r3Grid', () => __grid(true));
A('4.01', 'Search inside the video', 'Find any spoken word', 'w', 'r4SI', () => __searchInside());
A('4.02', 'Read as article', 'The speech as readable text', 'w', 'r4Art', () => __article());
A('4.03', 'Dual subtitles', 'Original + second language', 'w', 'r4Dual', a => __dualSubs(a[0]), { ask: [['Second language code', () => 'ar']] });
A('4.04', 'Whole video in one picture', '20 frames from start to end', 'w', 'r4FS', () => __filmstrip());
A('4.05', 'Frame screenshot', 'Save the exact frame', 'w', 'r4Shot', () => __shots());
A('4.06', 'A–B loop', 'Repeat one part', 'w', 'r4AB', () => __abLoop());
A('4.07', 'Zoom & enhance', 'Zoom, brightness, contrast', 'w', 'r4ZT', () => __zoomTools());
A('4.08', 'Skip sponsor parts', 'Auto-skips sponsor reads (SponsorBlock)', 'w', 'r4SB', () => __sponsorSkip());
A('4.09', 'Earnings estimator', 'Rough ad earnings guess', 'w', 'r4Earn', () => __earn());
A('4.10', 'Review trust check', 'Signals that a review is honest', 'w', 'r4Trust', () => __trust());
A('4.11', 'Buyer insights', 'Complaints, questions, praise from comments', 'w', 'r4Ins', () => __insights());
A('4.12', 'Arabic titles', 'Arabic meaning under each title', 's', 'r4Ar', () => __arTitles());
A('4.13', 'Search in two languages', 'Adds results in the other language', 's', 'r4TL', () => __twoLang());
A('4.14', 'Top comment preview', 'Most-liked comment under each result', 's', 'r4TC', () => __topComment());
A('4.15', 'Channel rising / falling', 'Mini trend bars per channel', 's', 'r4Tr', () => __trend());
A('4.16', 'Niche report', 'Report card for this search', 's', 'r4N', () => __niche());
A('4.17', 'Smart filters', 'Filter by length, views, age', 's', 'r4F', () => __filters());
A('4.18', 'Results stay with you', 'Run on search, open a result, run again', 'sw', 'r4Q', () => page() === 's' ? 'saved ' + __queueSave() + ' results — open one of them and run this again there' : __queuePanel());
A('4.19', 'Outlier finder', 'Videos that beat the channel normal (Videos tab)', 'c', 'r4O', () => __outlier());
A('4.20', 'Play whole channel', 'Playlist buttons for a channel', 'c', 'r4PA', () => __playAll());
A('5.01', 'Notes with timestamps', 'Notes saved at the exact moment', 'w', 'r5A', () => __notes());
A('5.02', 'Auto-chapters', 'Chapters made from the speech', 'w', 'r5B', () => __autoCh(), { tr: 1 });
A('5.03', 'Key points', '5 strongest moments', 'w', 'r5B', () => __keyPts(), { tr: 1 });
A('5.04', 'Spoken prices & numbers', 'Every price said in the video', 'w', 'r5B', () => __nums(), { tr: 1 });
A('5.05', 'Speed controller', 'Fine speed + time saved', 'w', 'r5C', () => __speed());
A('5.06', 'Click-a-word translate', 'Click subtitle words for Arabic', 'w', 'r5C', () => __wordSubs(), { tr: 1 });
A('5.07', 'Mouse-wheel controls', 'Wheel = volume (right) or seek (left)', 'w', 'r5C', () => __wheel());
A('5.08', 'Clip maker', 'Record 5 seconds as a video file', 'w', 'r5C', () => __clip());
A('5.09', 'Find products in Gulf stores', 'Amazon.ae / .sa / Noon / Alibaba buttons', 'w', 'r5D', () => __stores());
A('5.10', 'Comments in Arabic', 'Scroll to the comments first, then run', 'w', 'r5D', async () => (await __arComments()) + ' comments translated');
A('5.11', 'Prices in AED / SAR', 'Dollar amounts converted', '*', 'r5E', a => { __money(String(a[0]).toUpperCase() === 'SAR' ? 'SAR' : 'AED'); }, { ask: [['Currency: AED or SAR', () => 'AED']] });
A('5.12', 'Autocomplete explorer', 'What people really type', 's', 'r5E', () => __kwx());
A('5.13', 'Search as another country', 'Results as seen elsewhere', 's', 'r5E', () => __countryBar());
A('5.14', 'Hidden gems', 'Small channel, big video', 's', 'r5E', () => __gems());
A('5.15', 'Rank tracker', 'Your channel position for keywords', 's', 'r5E', () => __rank());
A('5.16', 'Thumbnail wall', 'Only thumbnails, sorted by views', 's', 'r5F', () => __wall());
A('5.17', 'Video vs video', 'Pick two results and compare', 's', 'r5F', () => __vs());
A('5.18', 'Shorts as normal videos', 'Opens Shorts in the normal player', '*', null, shortsFix);
A('5.19', 'Send to phone (QR)', 'QR code for this exact second', 'w', 'r5G', () => __qr());
A('5.20', 'Channel money map', 'Sponsors, stores, codes, links', 'w', 'r5G', () => __moneyMap());
const fits = f => f.pg === '*' || f.pg.includes(page());
const runF = async (f, args) => { try { if (f.key) load(f.key, f.tr ? ['r4T'] : null); if (f.tr) await needTR(); const r = await Promise.race([Promise.resolve().then(() => f.run(args || (f.ask || []).map(x => x[1]()))), new Promise((_, rej) => setTimeout(() => rej(new Error('no answer after 40 seconds')), 40000))]); return { ok: true, msg: typeof r === 'string' ? r : '' }; } catch (e) { return { ok: false, msg: String(e && e.message || e).slice(0, 160) }; } };
const S = { open: false, only: true, text: '', liked: false, status: {} };
const btn = el('button', 'position:fixed;right:16px;bottom:16px;z-index:99998;background:#7c4dff;color:#fff;border:0;border-radius:24px;padding:10px 16px;font:800 14px Roboto,Arial;cursor:pointer;box-shadow:0 4px 16px #000a', '🧪 Lab');
const panel = el('div', 'position:fixed;top:56px;right:0;bottom:0;width:390px;max-width:94vw;z-index:99999;background:#181818;color:#f1f1f1;font-family:Roboto,Arial,sans-serif;border-left:1px solid #444;box-shadow:-8px 0 30px #000a;display:none;flex-direction:column');
const head = el('div', 'padding:12px 14px 8px;border-bottom:1px solid #333;flex:none'); const list = el('div', 'flex:1;overflow:auto;padding:4px 10px 80px'); panel.append(head, list);
const toast = el('div', 'position:fixed;right:16px;bottom:64px;z-index:99998;background:#212121;border:1px solid #7c4dff;color:#fff;border-radius:14px;padding:9px 12px;font:600 13px Roboto,Arial;display:none;align-items:center;gap:8px;box-shadow:0 4px 16px #000a;max-width:360px');
const B = (t, bg, fg) => el('button', 'background:' + (bg || '#333') + ';color:' + (fg || '#fff') + ';border:0;border-radius:14px;padding:5px 11px;font:700 12.5px Roboto,Arial;cursor:pointer;flex:none', t);
const vote = (f, v) => { votes[f.id] = votes[f.id] === v ? 0 : v; localStorage.setItem(VK, JSON.stringify(votes)); render(); };
const voteBtns = f => { const up = B('👍', votes[f.id] === 1 ? '#2e7d32' : '#333'), dn = B('👎', votes[f.id] === -1 ? '#c62828' : '#333'); up.onclick = () => vote(f, 1); dn.onclick = () => vote(f, -1); return [up, dn]; };
const showToast = (f, r) => { toast.textContent = ''; toast.style.display = 'flex'; toast.style.borderColor = r.ok ? '#2ecc71' : '#ff5252'; const t = el('span', 'flex:1;min-width:0', (r.ok ? '✓ ' : '✗ ') + f.id + ' ' + f.name + (r.msg ? ' — ' + r.msg : '')); const op = B('Lab', '#7c4dff'); op.onclick = () => setOpen(true); toast.append(t, ...voteBtns(f), op); };
const setOpen = o => { S.open = o; panel.style.display = o ? 'flex' : 'none'; btn.style.display = o ? 'none' : ''; if (o) { toast.style.display = 'none'; render(); } };
const exportPicks = () => { const g = v => F.filter(f => (votes[f.id] || 0) === v).map(f => f.id + ' ' + f.name); const txt = 'YouTube Lab picks — ' + new Date().toISOString().slice(0, 10) + '\n\n👍 WANT (' + g(1).length + '):\n' + g(1).join('\n') + '\n\n👎 DO NOT WANT (' + g(-1).length + '):\n' + g(-1).join('\n') + '\n\nNOT RATED (' + g(0).length + '):\n' + g(0).map(s => s.split(' ')[0]).join(', '); try { navigator.clipboard.writeText(txt); } catch (e) {} return txt; };
const render = () => { head.textContent = ''; list.textContent = ''; const pg = page(); const up = F.filter(f => votes[f.id] === 1).length, dn = F.filter(f => votes[f.id] === -1).length;
  const r1 = el('div', 'display:flex;align-items:center;gap:8px'); const x = B('✕ Hide'); x.onclick = () => setOpen(false); r1.append(el('div', 'font-weight:800;font-size:16px;flex:1', '🧪 YouTube Lab · ' + F.length + ' prototypes'), x);
  const r2 = el('div', 'font-size:12.5px;opacity:.8;margin:5px 0', 'You are on: ' + PN[pg] + ' · ' + F.filter(fits).length + ' features fit here · 👍 ' + up + ' · 👎 ' + dn + ' · ' + (F.length - up - dn) + ' not rated');
  const r3 = el('div', 'display:flex;gap:6px;align-items:center;flex-wrap:wrap'); const inp = el('input', 'flex:1;min-width:110px;background:#121212;color:#fff;border:1px solid #555;border-radius:14px;padding:6px 10px;font:13px Roboto,Arial;outline:none'); inp.placeholder = 'Filter by name…'; inp.value = S.text; noKeys(inp); inp.oninput = () => { S.text = inp.value; drawList(); };
  const only = B(S.only ? '☑ this page only' : '☐ this page only', S.only ? '#3949ab' : '#333'); only.onclick = () => { S.only = !S.only; render(); }; const lk = B(S.liked ? '☑ 👍 only' : '☐ 👍 only', S.liked ? '#2e7d32' : '#333'); lk.onclick = () => { S.liked = !S.liked; render(); };
  const rl = B('↻ Reload page (clears features)'); rl.onclick = () => location.reload(); const ex = B('📋 Export my picks', '#7c4dff'); const ta = el('textarea', 'display:none;width:100%;height:150px;margin-top:8px;background:#121212;color:#fff;border:1px solid #555;border-radius:8px;font:12px monospace;box-sizing:border-box'); noKeys(ta); ex.onclick = () => { ta.value = exportPicks(); ta.style.display = 'block'; ex.textContent = '✓ Copied — also shown below'; };
  r3.append(inp, only, lk); const r4 = el('div', 'display:flex;gap:6px;margin-top:6px;flex-wrap:wrap'); r4.append(rl, ex); head.append(r1, r2, r3, r4, ta); drawList(); };
const drawList = () => { list.textContent = ''; const pg = page(); const G = [['s', 'Search results page'], ['w', 'Video page'], ['c', 'Channel page'], ['z', 'Other pages / any page']]; const grp = f => f.pg === '*' ? 'z' : f.pg[0] === 's' || f.pg[0] === 'w' || f.pg[0] === 'c' ? f.pg[0] : 'z';
  G.sort((a, b) => (b[0] === pg) - (a[0] === pg)).forEach(([g, title]) => { const fs = F.filter(f => grp(f) === g && (!S.only || fits(f)) && (!S.liked || votes[f.id] === 1) && (!S.text || (f.id + ' ' + f.name + ' ' + f.desc).toLowerCase().includes(S.text.toLowerCase()))); if (!fs.length) return; list.append(el('div', 'font-weight:800;font-size:13px;color:#b39ddb;margin:12px 4px 4px;text-transform:uppercase;letter-spacing:.04em', title + ' · ' + fs.length));
    fs.forEach(f => { const row = el('div', 'padding:8px 6px;border-bottom:1px solid #2a2a2a;opacity:' + (fits(f) ? 1 : .55)); const t = el('div', 'display:flex;gap:6px;align-items:center'); const nm = el('div', 'flex:1;min-width:0;font-size:13.5px;font-weight:700'); nm.append(el('span', 'color:#b39ddb;margin-right:6px', f.id), f.name); const go = B('▶ Run', '#3ea6ff', '#000'); t.append(nm, go, ...voteBtns(f));
      const d = el('div', 'font-size:12px;opacity:.7;margin-top:2px', f.desc + (fits(f) ? '' : '  ·  made for: ' + [...f.pg].map(c => PN[c] || c).join(' / '))); const st = el('div', 'font-size:12px;margin-top:3px;font-weight:600'); const s0 = S.status[f.id]; if (s0) { st.textContent = (s0.ok ? '✓ ran' : '✗ failed') + (s0.msg ? ' — ' + s0.msg : ''); st.style.color = s0.ok ? '#8fd694' : '#ff8a80'; }
      const asks = el('div', 'display:none;gap:6px;margin-top:6px;flex-wrap:wrap'); const ins = (f.ask || []).map(([lab, def]) => { const i = el('input', 'flex:1;min-width:120px;background:#121212;color:#fff;border:1px solid #3ea6ff;border-radius:10px;padding:5px 8px;font:13px Roboto,Arial;outline:none'); i.placeholder = lab; i.title = lab; i.value = def(); noKeys(i); asks.append(i); return i; });
      go.onclick = async () => { if (f.ask && asks.style.display === 'none') { asks.style.display = 'flex'; go.textContent = '▶ Go'; return; } st.style.color = '#ffd54f'; st.textContent = 'running…'; const r = await runF(f, f.ask ? ins.map(i => i.value.trim()) : null); S.status[f.id] = r; if (r.ok) { setOpen(false); showToast(f, r); } else { st.style.color = '#ff8a80'; st.textContent = '✗ failed — ' + r.msg; } };
      row.append(t, d, asks, st); list.append(row); }); }); if (!list.children.length) list.append(el('div', 'padding:20px;opacity:.7;font-size:13px', 'Nothing matches. Untick "this page only" to see all ' + F.length + '.')); };
btn.onclick = () => setOpen(true); document.body.append(btn, panel, toast); window.addEventListener('yt-navigate-finish', () => { if (S.open) render(); });
window.__ytLab = { F, runF, page, fits, votes, setOpen, exportPicks };

})();
