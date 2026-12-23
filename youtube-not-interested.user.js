// ==UserScript==
// @name YouTube - Not interested in this topic
// @namespace ali.youtube
// @version 1.0.2
// @updateURL https://raw.githubusercontent.com/alijom3h/youtube-userscripts/main/youtube-not-interested.user.js
// @downloadURL https://raw.githubusercontent.com/alijom3h/youtube-userscripts/main/youtube-not-interested.user.js
// @run-at document-idle
// @match https://www.youtube.com/*
// @grant GM_getValue
// @grant GM_setValue
// @grant GM_addValueChangeListener
// @grant GM_registerMenuCommand
// @noframes
// ==/UserScript==
(()=>{
'use strict';
const ar=document.documentElement.lang.startsWith('ar'),L=(a,b)=>ar?a:b;
const key='rules-v1',read=()=>{const r=GM_getValue(key,[]);return Array.isArray(r)?r:[]},selector='ytd-rich-item-renderer,ytd-video-renderer,ytd-grid-video-renderer,ytd-compact-video-renderer,ytd-playlist-video-renderer,ytd-playlist-panel-video-renderer,ytd-reel-item-renderer,ytm-shorts-lockup-view-model,yt-lockup-view-model,ytd-video-with-context-renderer';
const normalize=s=>s.toLowerCase().normalize('NFKD').replace(/[\p{M}ـ]/gu,'').replace(/ى/g,'ي').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const stop=new Set(normalize('the a an how why my his her their our of in is to by you on at with from this it for and or as no i we what your new vs best full top highlights official hd video live shorts watch part music episode first today most ever now review tutorial guide after before amazing world all عن من الي هذا هذه في مع على و او هل كيف ما ان كل فيديو جديد الحلقة حلقه بث مباشر افضل اول اليوم ملخص كامل شرح بدون بعد قبل').split(' '));
const groups=['football|soccer|كرة القدم|كره القدم|دوري ابطال اوروبا|premier league|الدوري الانجليزي|real madrid|برشلونة|ريال مدريد','minecraft|ماين كرافت|ماينكرافت','fortnite|فورت نايت|فورتنايت','coffee|espresso|cappuccino|قهوة|القهوة|اسبريسو','iphone|ايفون|الايفون','wrestling|wwe|مصارعة|المصارعة','basketball|nba|كرة السلة','chess|شطرنج|الشطرنج','bitcoin|btc|بيتكوين','guitar|جيتار|غيتار','pubg|ببجي','rust gameplay|rust survival|لعبة راست','bigo live|بيجو لايف|بيغو لايف','formula 1|f1|فورمولا 1'].map(g=>g.split('|').map(normalize));
const has=(s,w)=>(' '+s+' ').includes(' '+w+' ');
function words(s){return [...new Set(normalize(s).split(' ').filter(w=>w.length>1&&!stop.has(w)&&!/^\d+$/.test(w)))]}
function infer(title){
 const s=normalize(title),tokens=words(s);
 for(const group of groups){let hit=group.find(w=>has(s,w));if(hit)return {label:hit,terms:group,need:1}}
 const terms=tokens.slice(0,5);
 if(terms.length===1&&terms[0].length<5)return {terms:[],label:'',need:1};
 return {terms,label:terms.join(' · '),need:terms.length>1?2:1};
}
let rules=read(),timer,toastTimer;
const css=document.createElement('style');
css.textContent=`[data-ali-excluded]{display:none!important}.ali-topic-anchor{position:relative!important}.ali-topic-btn{position:absolute;z-index:12;top:7px;inset-inline-start:7px;border-radius:20px;background:#151515e8;color:white;border:1px solid #ffffff80;min-width:31px;height:31px;cursor:pointer;font:20px Arial;padding:0 6px;pointer-events:auto}.ali-topic-btn:hover,.ali-topic-btn:focus{background:#9e2626}.ali-topic-btn:hover:after,.ali-topic-btn:focus-visible:after{content:attr(aria-label);font:bold 12px Arial;padding:0 5px;vertical-align:middle}#ali-feedback{position:fixed;bottom:23px;left:50%;transform:translateX(-50%);z-index:99999;background:#222;color:white;max-width:90vw;max-height:65vh;overflow:auto;padding:14px;border-radius:15px;box-shadow:0 3px 25px #0006;font:15px/1.6 Arial}#ali-feedback button{background:#393939;color:#a6daff;border:none;border-radius:12px;padding:8px;margin:4px;cursor:pointer}#ali-feedback div{border-top:1px solid #555;padding:6px}`;
document.head.append(css);
const box=document.createElement('aside');box.id='ali-feedback';box.hidden=true;box.setAttribute('role','status');document.body.append(box);
function message(text){clearTimeout(toastTimer);box.textContent=text;box.hidden=false}
function action(text,fn,parent=box){const b=document.createElement('button');b.textContent=text;b.onclick=fn;parent.append(b)}
function update(id,r){rules=read().filter(x=>x.id!==id);if(r)rules.push(r);GM_setValue(key,rules);box.hidden=true;scan()}
function edit(r){
 const value=prompt(L('اكتب موضوعاً أو عبارات بديلة مفصولة بفاصلة. اتركها فارغة لإخفاء الفيديو وحده','Enter a topic or comma-separated alternatives. Leave blank for this video only.'),r.terms.join(', '));
 if(value===null)return;
 const terms=value.split(/[,،]/).map(normalize).filter(Boolean);
 update(r.id,{...r,terms,label:terms.join(' / '),need:1});manage()
}
function manage(){
 message(L('المواضيع والفيديوهات المخفية','Hidden videos and topics'));
 action('×',()=>box.hidden=true);
 for(const r of read()){
 const row=document.createElement('div');row.textContent=r.title+' — '+(r.label||L('الفيديو فقط','Video only'));
 action(L('تعديل','Edit'),()=>edit(r),row);action(L('استعادة','Restore'),()=>{update(r.id);manage()},row);box.append(row)
 }
}
if(typeof GM_registerMenuCommand==='function')GM_registerMenuCommand(L('إدارة المواضيع المخفية','Manage hidden topics'),manage);
function block(id,title){
 const r={id,title,...infer(title)};update(id,r);
 message((r.label?L('أُخفي الفيديو والموضوع ','Hidden video and topic ')+r.label+(r.need===2?L(' (تطابق كلمتين)',' (two words required)') : ''):L('أُخفي الفيديو وحده','Hidden video only')));
 action(L('تراجع','Undo'),()=>update(id));action(L('الفيديو فقط','Video only'),()=>update(id,{...r,terms:[],label:''}));action(L('تعديل','Edit'),()=>edit(r));action(L('إدارة','Manage'),manage);
 toastTimer=setTimeout(()=>box.hidden=true,14000)
}
function scan(){
 for(const card of document.querySelectorAll(selector)){
 if(card.parentElement?.closest(selector))continue;
 const a=card.querySelector('a#video-title,a#video-title-link,h3 a[href*="watch"],h3 a[href*="/shorts/"]')||card.querySelector('a[href*="watch?v="],a[href*="/shorts/"]');
 const id=a?.href.match(/(?:[?&]v=|\/shorts\/)([\w-]+)/)?.[1];
 const title=(a?.title||card.querySelector('h3,#video-title')?.textContent||a?.getAttribute('aria-label')||a?.textContent||'').trim();
 let b=card.querySelector('.ali-topic-btn');
 if(!id||!title){card.removeAttribute('data-ali-excluded');b?.remove();continue}
 const s=normalize(title);
 const hide=rules.some(r=>r.id===id||r.terms.filter(t=>has(s,t)).length>=r.need);
 card.toggleAttribute('data-ali-excluded',hide);
 if(hide)continue;
 if(!b){
 if(getComputedStyle(card).position==='static')card.classList.add('ali-topic-anchor');
 b=document.createElement('button');b.type='button';b.className='ali-topic-btn';b.textContent='⊖';
 b.setAttribute('aria-label',L('غير مهتم','Not interested'));card.append(b)
 }
 const topic=infer(title).label;
 const tooltip=L('إخفاء الفيديو','Hide video')+(topic?' + '+topic:'');if(b.title!==tooltip)b.title=tooltip;
 b.onclick=e=>{e.preventDefault();e.stopPropagation();block(id,title)}
 }
}
function queue(){if(!timer)timer=setTimeout(()=>{timer=null;scan()},250)}
new MutationObserver(queue).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['href','title','aria-label']});
if(typeof GM_addValueChangeListener==="function")GM_addValueChangeListener(key,(_,old,value)=>{rules=value||[];queue()});
scan();
})();
