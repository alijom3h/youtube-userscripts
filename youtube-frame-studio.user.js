// ==UserScript==
// @name         YouTube Frame Studio
// @namespace    xgx-youtube
// @version      1.2.0
// @description  Channel limits, page-only hiding, similarity and layouts. Requires Whole video in one picture.
// @updateURL    https://raw.githubusercontent.com/alijom3h/youtube-userscripts/main/youtube-frame-studio.user.js
// @downloadURL  https://raw.githubusercontent.com/alijom3h/youtube-userscripts/main/youtube-frame-studio.user.js
// @match        https://www.youtube.com/*
// @grant        none
// @noframes
// @run-at       document-idle
// ==/UserScript==
(() => {
'use strict';
if (document.querySelector('yt-frame-studio')) return;
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const btn=(text,action,cls)=>{const e=node('button',text,cls);e.type='button';e.onclick=ev=>{ev.preventDefault();ev.stopPropagation();action(ev)};return e};
const all=(s,r=document)=>Array.from(r.querySelectorAll(s));
const host=node('yt-frame-studio'), root=host.attachShadow({mode:'open'}), dialog=node('dialog');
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
const defaults={limit:0,prefer:'First shown',group:false,threshold:88,layout:'Original',columns:0,thumb:0,frame:0,lines:0,gap:0,avatars:true,desc:true,shorts:true,sidebar:true};
const key='frameStudio.1';
let opt={...defaults},presets={};
try{const data=JSON.parse(localStorage.getItem(key));Object.assign(opt,data.options);presets=data.presets||{}}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify({options:opt,presets}))}catch{}}
let excluded=new Set(),shown=new Set(),groups=[],entries=[],hidden=0,revision=0;
const features=new Map();
const fmt=t=>[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t)%60].slice(t>=3600?0:1).map((x,i)=>i?String(x).padStart(2,'0'):x).join(':');
function layout(){
 const o=opt, search='ytd-search ytd-item-section-renderer > #contents';
 const cols=Math.max(1,Math.min(o.columns||3,Math.floor(innerWidth/130)));
 page.textContent=`
 yt-item-section-renderer>#contents>div:has(>yt-lockup-view-model[data-fs-hide]),[data-fs-hide]{display:none!important}

 .wvp-wrap .wvp-btn:not(.on){color:#202124!important;background:#e6e6e6!important}
 html[dark] .wvp-wrap .wvp-btn:not(.on){color:#fafafa!important;background:#383838!important}
 .wvp-wrap .wvp-btn:hover{outline:2px solid #3ea6ff}
 html[dark] .wvp-dock .wvp-bar{background:#242424;color:#fafafa}
 @media(hover:hover) and (pointer:fine){:not(:hover):not(:focus-within)>.wvp-wrap>.wvp-actions{opacity:0;pointer-events:none}}
 .fs-launch{background:#164a49!important;color:#a8f4e8!important}
 ${o.frame?'.wvp-g{grid-template-columns:repeat(auto-fit,minmax(min(100%,'+o.frame+'px),1fr))!important}':''}
 ${layoutRules(o,cols)}
 ${o.lines?':is(ytd-video-renderer,ytd-rich-item-renderer,yt-lockup-view-model) :is(#video-title,h3 a){display:-webkit-box!important;-webkit-box-orient:vertical;-webkit-line-clamp:'+o.lines+'!important;max-height:none!important;overflow:hidden}':''}
 ${o.avatars?'':'ytd-rich-item-renderer :is(#avatar,yt-avatar-shape),ytd-video-renderer #avatar-link{display:none!important}'}
 ${o.desc?'':'ytd-video-renderer :is(#description-text,.metadata-snippet-container){display:none!important}'}
 ${o.shorts?'':'ytd-reel-shelf-renderer,ytd-reel-item-renderer,ytm-shorts-lockup-view-model,ytd-rich-item-renderer:has(a[href^="/shorts/"]),ytd-rich-section-renderer:has(ytm-shorts-lockup-view-model){display:none!important}'}
 ${o.sidebar?'':'ytd-mini-guide-renderer,ytd-app #guide{display:none!important}ytd-app ytd-page-manager{margin-inline-start:0!important}'}
 `;
}
function entry(w){
 const card=w.parentElement,id=w.dataset.v,M=w._M;
 const channel=card.querySelector('#channel-name a[href],a[href^="/@"],a[href^="/channel/"],a[href^="/user/"],.xpl-s');
 const owner=location.pathname.match(/^\/(?:@[^/]+|channel\/[^/]+|user\/[^/]+)/)?.[0];
 const byline=card.closest('#related') && card.querySelector('#channel-name,span.ytAttributedStringHost[class*="ytContentMetadataViewModelMetadata"],.yt-content-metadata-view-model__metadata-row');
 const name=channel?.textContent.trim().split(' · ')[0]||byline?.textContent?.trim()||'';
 const title=card.querySelector('a#video-title,h3 a,.xpl-t,#video-title-link,h3')?.textContent.trim()||id;
 const meta=card.querySelector('#metadata-line,.yt-content-metadata-view-model,.xpl-s')?.textContent||'';
 const views=meta.match(/([\d.,]+)\s*([kmb]?)\s*views?/i);
 const age=meta.match(/([\d.,]+)\s*(second|minute|hour|day|week|month|year)s? ago/i);
 const dur=card.querySelector('ytd-thumbnail-overlay-time-status-renderer,.yt-badge-shape__text')?.textContent.trim();
 const rating=parseFloat(card.querySelector('.ylr-ratio')?.textContent);
 return {w,card,id,M,title,name,rating:Number.isFinite(rating)?rating:-1,channel:channel?.pathname?.toLowerCase()||name.toLowerCase()||owner?.toLowerCase()||'',views:views?Number(views[1].replaceAll(',',''))*({k:1e3,m:1e6,b:1e9}[views[2].toLowerCase()]||1):0,age:age?Number(age[1])*({second:1,minute:60,hour:3600,day:86400,week:604800,month:2592000,year:31536000}[age[2].toLowerCase()]):Infinity,dur:M?.dur||(/^\d+(:\d+)+$/.test(dur)?dur.split(':').reduce((n,x)=>n*60+Number(x),0):0)};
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
async function fingerprint(e){
 if(features.has(e.id))return;
 const samples=[];
 for(const point of [.12,.31,.52,.73,.92])samples.push(await pixels(e.M,Math.floor(point*e.M.small.count)));
 features.set(e.id,samples);
}
function similarity(a,b){
 if(a.id===b.id)return 100;
 const span=Math.max(a.dur,b.dur);
 if(!span||!a.dur||!b.dur)return 0;
 const length=Math.min(a.dur,b.dur)/span;
 if(length<.82)return 0;
 const tokenize=t=>new Set(t.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]);
 const x=tokenize(a.title),y=tokenize(b.title),words=[...x].filter(k=>y.has(k)).length/Math.max(1,new Set([...x,...y]).size);
 const A=features.get(a.id),B=features.get(b.id);
 if(!A||!B)return words>=.65?Math.round(75*words+24*length):0;
 let diff=0;
 for(let j=0;j<A.length;j++)for(let i=0;i<A[j].length;i++)if(i%4!==3)diff+=Math.abs(A[j][i]-B[j][i]);
 const visual=Math.max(0,1-diff/(5*96*3*110));
 return Math.min(99,Math.round(visual*79+words*10+length*11));
}
function apply(){
 entries=collect();
 for(const e of entries){
  let action=e.w.querySelector('.fs-channel');
  if(!e.channel){action?.remove();continue}
  if(!action){
   action=btn('Hide channel',()=>{
    const k=entry(e.w).channel;
    if(k){excluded.add(k);shown.clear();apply()}
   },'wvp-btn fs-channel');
   action.title='Hide videos from this channel until you leave this page. Restore in Studio → Channels.';
   let actions=e.w.querySelector('.wvp-actions');
   if(!actions){actions=node('div',null,'wvp-actions');e.w.append(actions)}
   actions.append(action);
  }
 }

 const hide=new Set(),counts=new Map(),kept=[],byChannel=new Map();
 const sorted=[...entries];
 if(opt.prefer==='Most views')sorted.sort((a,b)=>b.views-a.views);
 if(opt.prefer==='Highest like ratio')sorted.sort((a,b)=>b.rating-a.rating);
 if(opt.prefer==='Newest')sorted.sort((a,b)=>a.age-b.age);
 for(const e of sorted){
  if(shown.has(e.id))continue;
  if(excluded.has(e.channel)){hide.add(e.card);continue}
  if(opt.group){
   let best=0,leader;
   for(const k of kept){if(k.id!==e.id&&(!k.dur||!e.dur||opt.threshold===100))continue;const score=similarity(k,e);if(score>best){best=score;leader=k}}
   if(best>=opt.threshold){groups.push({e,leader,best});hide.add(e.card);continue}
  }
  const n=counts.get(e.channel)||0;
  if(e.channel&&opt.limit&&n>=opt.limit){
   hide.add(e.card);
   if(!byChannel.has(e.channel))byChannel.set(e.channel,[]);
   byChannel.get(e.channel).push(e);continue;
  }
  counts.set(e.channel,n+1);kept.push(e);
 }
 hidden=hide.size;
 for(const c of all('[data-fs-hide]'))if(!hide.has(c))c.removeAttribute('data-fs-hide');
 for(const c of hide)if(!c.hasAttribute('data-fs-hide'))c.setAttribute('data-fs-hide','');
 for(const k of all('.fs-more'))if(!byChannel.has(k._key)||!kept.some(e=>e.w===k.parentElement&&e.channel===k._key))k.remove();
 for(const [key,items] of byChannel){
  const first=kept.find(e=>e.channel===key);
  if(!first)continue;
  let b=first.w.querySelector('.fs-more');
  if(!b){b=btn('',()=>b._reveal(),'wvp-btn fs-more');first.w.append(b)}
  b._key=key;b._reveal=()=>{items.forEach(e=>shown.add(e.id));apply()};
  const label='Show '+items.length+' more from '+(first.name||key);
  if(b.textContent!==label)b.textContent=label;
 }
 const label=hidden?'Studio · '+hidden+' hidden':'Studio';
 if(launch.textContent!==label)launch.textContent=label;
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
function settings(tab='Channels'){
 apply();
 const {header,body,footer}=open('Frame Studio');
 const nav=node('nav');
 for(const name of ['Channels','Similar','Layout'])nav.append(btn(name,()=>settings(name),tab===name?'active':''));
 header.append(nav);
 const summary=node('output');
 const report=()=>summary.textContent=entries.length+' videos · '+hidden+' hidden';
 const commit=()=>{save();layout();apply();report()};
 const pick=(title,k,values)=>field(body,title,select(values,opt[k],v=>{opt[k]=v;shown.clear();commit();settings(tab)}));
 function check(title,k){
  const input=node('input');input.type='checkbox';input.checked=opt[k];
  input.onchange=()=>{opt[k]=input.checked;shown.clear();commit();settings(tab)};
  field(body,title,input);
 }
 function slide(label,k,min,max,unit=''){
  const text=()=>label+' · '+(opt[k]?opt[k]+unit:'Auto');
  const input=range(min,max,opt[k],v=>{opt[k]=v;l.firstChild.textContent=text();if(k!=='threshold'){layout();save()}});
  const l=field(body,text(),input);
  if(k==='thumb'||k==='frame'){input.step=10;input.addEventListener('input',()=>{if(opt[k]>0&&opt[k]<60){opt[k]=input.value=opt[k]===50?0:60;l.firstChild.textContent=text();layout();save()}})}
  if(k==='threshold')input.onchange=()=>{shown.clear();commit();settings(tab)};
 }
 report();footer.append(summary,btn('Done',close,'active'));
 if(tab==='Channels'){
  body.append(node('p','Limit repeat appearances in loaded results. Use Show more on a strip to reveal the rest.'));
  const row=node('div',null,'row');
  for(const n of [0,1,2,3,5])row.append(btn(n||'Unlimited',()=>{opt.limit=n;shown.clear();commit();settings(tab)},opt.limit===n?'active':''));
  body.append(row);pick('Keep first','prefer',['First shown','Newest','Most views','Highest like ratio']);
  body.append(node('small','Dates and views use English labels. Ratings use the Like Ratio script. Ties keep page order.'),node('h3','Hide channels until you leave this page'));
  const list=new Map(entries.filter(e=>e.channel).map(e=>[e.channel,e.name||e.channel]));
  for(const [k,v] of list){
   const b=btn(excluded.has(k)?'Restore':'Hide',()=>{excluded.has(k)?excluded.delete(k):excluded.add(k);shown.clear();commit();settings(tab)});
   field(body,v,b);
  }
  if(!list.size)body.append(node('p','No channel names found. Enable Frames and load some video cards.'));
 }else if(tab==='Similar'){
  check('Group likely duplicates','group');
  slide('Minimum similarity','threshold',50,100,'%');
  body.append(node('p','100% matches the same video ID. Lower settings compare titles and duration. Scan adds five frame samples per ready video. Scores are estimates.'));
  const status=node('p'),scan=btn('Scan ready videos',async()=>{
   const token=revision,ready=entries.filter(e=>e.M);
   scan.disabled=true;let done=0,failed=0;
   for(const e of ready){
    if(token!==revision)return;
    status.textContent='Checking '+(++done)+' of '+ready.length;
    try{await fingerprint(e)}catch{failed++}
   }
   if(token!==revision)return;
   opt.group=true;commit();settings(tab);
   root.querySelector('.scan-report').textContent=(done-failed)+' checked · '+failed+' unavailable';
  },'active');
  status.className='scan-report';status.textContent=entries.filter(e=>e.M).length+' ready for visual checks';
  body.append(scan,status);
  if(opt.group&&!groups.length)body.append(node('p','No matches at this threshold.'));
  for(const {e,leader,best} of groups){
   const r=node('article');r.append(node('small',best+'% · '+(best===100?'Same ID':features.has(e.id)&&features.has(leader.id)?'Visual + metadata':'Metadata only')),node('div',leader.title),node('p','Grouped with '+e.title),btn('Show both',()=>{shown.add(e.id);settings(tab)}));body.append(r);
  }
 }else{
  const row=node('div',null,'row');
  for(const name of ['A','B'])row.append(btn('Save '+name,()=>{presets[name]={...opt};save();settings(tab)}),Object.assign(btn('Load '+name,()=>{opt={...defaults,...presets[name]};commit();settings(tab)}),{disabled:!presets[name]}));
  body.append(row,node('p','Presets save layout and filter settings on this browser.'));
  pick('YouTube layout','layout',['Original','List','Grid','Compact']);
  slide('Grid columns','columns',0,12);
  body.append(node('small','Columns adapt to screen width. Thumbnail width applies to list results.'));
  slide('Thumbnail width','thumb',0,520,'px');
  slide('Frame width','frame',0,220,'px');
  slide('Title lines','lines',0,5);slide('Spacing','gap',0,40,'px');
  for(const [key,label] of Object.entries({avatars:'Channel avatars',desc:'Descriptions',shorts:'Shorts',sidebar:'Sidebar'}))check(label,key);
 }
 footer.append(btn('Reset all',()=>{opt={...defaults};shown.clear();excluded.clear();commit();settings(tab)}));
}

function layoutRules(o,cols){
 if(o.layout==='Original'&&!o.columns&&!o.thumb&&!o.gap)return '';
 const grid=o.layout==='Grid'||(o.layout==='Original'&&o.columns);
 const n=grid?cols:1;
 const container=':is(yt-item-section-renderer>#contents:has(>div>yt-lockup-view-model),:is(ytd-rich-grid-renderer,ytd-playlist-video-list-renderer,ytd-grid-renderer,ytd-search ytd-item-section-renderer) > :is(#contents,#items):has(> :is(ytd-video-renderer,ytd-playlist-video-renderer,ytd-rich-item-renderer,ytd-grid-video-renderer,yt-lockup-view-model,ytd-rich-grid-row-renderer)))';
 const item=':is(div:has(>yt-lockup-view-model),ytd-video-renderer,ytd-playlist-video-renderer,ytd-rich-item-renderer,ytd-grid-video-renderer,yt-lockup-view-model)';
 const width=grid?'100%':'min(42%,'+(o.thumb|| (o.layout==='Compact'?165:330))+'px)';
 return `
 ${container}{display:grid!important;grid-template-columns:repeat(${n},minmax(0,1fr))!important;gap:${o.gap||16}px!important}
 ${container}>:not(${item}){grid-column:1/-1}
 ${container}>ytd-rich-grid-row-renderer,${container}>ytd-rich-grid-row-renderer>#contents{display:contents!important}
 ${container} > ${item},${container} ytd-rich-grid-row-renderer ytd-rich-item-renderer{width:100%!important;max-width:none!important;min-width:0!important;margin:0!important}
 ${container} :is(ytd-video-renderer #dismissible,ytd-playlist-video-renderer #content,ytd-playlist-video-renderer #container,.yt-lockup-view-model){display:flex!important;flex-direction:${grid?'column':'row'}!important;align-items:flex-start!important;width:100%!important;min-width:0!important}
 ${container} :is(ytd-thumbnail,.yt-lockup-view-model__content-image){width:${width}!important;max-width:${width}!important;flex:none!important;margin:0 8px 6px 0!important}
 ${container} ytd-video-renderer :is(.text-wrapper,#meta,#title-wrapper,#channel-info,.metadata-snippet-container){min-width:0!important;max-width:100%!important;box-sizing:border-box;overflow:hidden}
 ${container} :is(#meta,.yt-lockup-view-model__metadata){min-width:0!important;align-self:stretch}
 `;
}
const launch=btn('Studio',()=>settings(),'wvp-btn fs-launch');
function mount(){
 const bar=document.querySelector('.wvp-bar');
 const target=bar?.framesAPI?.extras||bar;
 if(target&&launch.parentNode!==target)target.prepend(launch);
 apply();
}
let timer;
function later(){if(!timer)timer=setTimeout(()=>{timer=0;mount()},220)}
new MutationObserver(records=>{
 if(records.some(r=>r.target.nodeType===1&&!r.target.closest('.fs-more,.fs-launch,.fs-view,style')&&
 (r.type==='attributes'||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1))))later();
}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['href','data-v']});
window.addEventListener('yt-navigate-start',()=>{if(dialog.open)close();shown.clear();excluded.clear();features.clear();for(const c of all('[data-fs-hide]'))c.removeAttribute('data-fs-hide')});
window.addEventListener('yt-navigate-finish',later);
window.addEventListener('resize',()=>{if(opt.columns||opt.layout==='Grid')layout()});
layout();mount();
})();
