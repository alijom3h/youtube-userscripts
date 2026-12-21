// ==UserScript==
// @name         YouTube Research and Filters
// @namespace    xgx-youtube
// @version      1.1.0
// @description  Compare videos, search captions, find similar videos and filter cards. Requires Whole video in one picture.
// @updateURL    https://raw.githubusercontent.com/alijom3h/youtube-userscripts/main/youtube-research-filters.user.js
// @downloadURL  https://raw.githubusercontent.com/alijom3h/youtube-userscripts/main/youtube-research-filters.user.js
// @match        https://www.youtube.com/*
// @grant        none
// @noframes
// @run-at       document-idle
// ==/UserScript==

(()=>{
'use strict';
function attach(){
 const bar=document.querySelector('.wvp-bar');
 if(!bar?.framesAPI || bar.framesAPI.actions)return;
 const api=bar.framesAPI;
 const {S,save,scan,build,hidePop,button}=api;
 const popup=()=>document.getElementById('wvp-pop');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const fmt = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
  const selected = new Map();
  function details(r,id) {
    const title = r.querySelector('.xpl-t,#video-title,h3 a,h3, #video-title-link,a[href*="/shorts/"][title]');
    const channel = r.querySelector('#channel-name a,a[href^="/@"],a[href^="/channel/"],.xpl-s');
    return {id,title:title?.textContent.trim() || title?.title || r.querySelector('a[aria-label]')?.getAttribute('aria-label') || id,
      channel:channel?.textContent.trim().split(' · ')[0] || ''};
  }
  function actions(r,w,id) {
    const area = w.querySelector('.wvp-actions') || el('div','wvp-actions');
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
  dialog.onclose = () => { hidePop(true); if (popup()) document.body.append(popup()); dialog.replaceChildren(); };
  function openPanel(title,wide) {
    hidePop(true);
    if (popup()) document.body.append(popup());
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
  const researchBtn = button('Research',()=>research());
  const filterBtn = button('Filters',()=>filters());

 (api.extras||bar).append(researchBtn,filterBtn);
 const style=el('style');
 style.textContent=`@media(hover:hover) and (pointer:fine){
 .wvp-wrap>.wvp-actions{transition:opacity .15s}
 :not(:hover):not(:focus-within)>.wvp-wrap>.wvp-actions{opacity:0;pointer-events:none}
 }`;
 document.head.append(style);
 Object.assign(api,{actions,hidden,draw(){
 researchBtn.hidden=!S.on;
 filterBtn.hidden=false;
 }});
 document.querySelectorAll('.wvp-wrap[data-v]:not(.wvp-tray *)').forEach(w=>actions(w.parentElement,w,w.dataset.v));
 window.addEventListener('yt-navigate-start',()=>dialog.close());
 api.draw();sync();scan();
}
document.addEventListener('frames-ready',attach);
attach();
})();
