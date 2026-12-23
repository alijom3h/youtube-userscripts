// ==UserScript==
// @name YouTube - Reload from here
// @namespace ali.youtube
// @version 1.0.2
// @updateURL https://raw.githubusercontent.com/alijom3h/youtube-userscripts/main/youtube-reload-here.user.js
// @downloadURL https://raw.githubusercontent.com/alijom3h/youtube-userscripts/main/youtube-reload-here.user.js
// @run-at document-idle
// @match https://www.youtube.com/*
// @grant GM_registerMenuCommand
// @noframes
// ==/UserScript==
(()=>{
'use strict';
const key='ali.resume.once', ar=document.documentElement.lang.startsWith('ar');
const videoId=()=>new URL(location.href).searchParams.get('v')||location.pathname.match(/^\/shorts\/([^/]+)/)?.[1];
let pending;
try{pending=JSON.parse(sessionStorage.getItem(key));sessionStorage.removeItem(key)}catch{}
const button=document.createElement('button');
button.id='ali-reload-second';
button.type='button';
button.style.cssText='cursor:pointer;background:#151515c9;color:white;font:24px Arial;width:36px;height:36px;border:1px solid #fff4;border-radius:50%;position:absolute;top:56px;left:14px;z-index:65;transition:opacity .2s';
button.textContent='↻';
const style=document.createElement('style');
style.textContent='.ytp-autohide #ali-reload-second:not(:focus){opacity:.55;pointer-events:auto}';
document.head.append(style);
function player(){
 const p=document.querySelector('ytd-reel-video-renderer[is-active] .html5-video-player')||document.querySelector('#movie_player');
 const v=p?.querySelector('video.html5-main-video,video');
 return {p,v,ok:v&&v.readyState>0&&!p.matches('.ad-showing,.ad-interrupting,.ytp-live')&&Number.isFinite(v.duration)&&v.duration>0};
}
button.onclick=e=>{
 e.stopPropagation();
 const {v,ok}=player(),id=videoId();
 if(!ok||!id)return;
 const t=Math.floor(v.currentTime),u=new URL(location.href);
 u.searchParams.delete('start');u.searchParams.delete('time_continue');u.searchParams.set('t',t+'s');
 if(/^#t=/.test(u.hash))u.hash='';
 try{sessionStorage.setItem(key,JSON.stringify({id,t,at:Date.now()}))}catch{}
 if(u.href===location.href)location.reload();else location.replace(u.href);
};
function tick(){
 const {p,v,ok}=player(),id=videoId();
 if(!id||!ok){button.remove();return}
 if(button.parentNode!==p||!button.isConnected)p.append(button);
 const t=Math.floor(v.currentTime);
 button.title=(ar?'إعادة التحميل من الثانية ':'Reload from second ')+t;
 button.setAttribute('aria-label',button.title);
 if(pending){
 if(id!==pending.id||Date.now()-pending.at>120000){pending=null;return}
 if(v.readyState<2||v.seeking)return;
 if(Math.abs(v.currentTime-pending.t)>1.5)v.currentTime=Math.min(pending.t,v.duration);
 pending=null;
 }
}
setInterval(tick,500);tick();
if(typeof GM_registerMenuCommand==='function')GM_registerMenuCommand(ar?'إعادة التحميل من هنا':'Reload from here',()=>{
 const {ok}=player();
 if(ok&&videoId())button.click();
 else alert(ar?'افتح فيديو مسجلاً وانتظر انتهاء الإعلان':'Open a recorded video and wait for any ad to finish.');
});
})();
