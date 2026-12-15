/* Lumo Flow — one matched island transition. Compatible with cached server code. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const rect=n=>{if(!n?.isConnected)return null;const r=n.getBoundingClientRect();return r.width>2&&r.height>2?{left:r.left,top:r.top,width:r.width,height:r.height}:null};
let root=null,watch=null,discovery=null,shown=false,flight=null,bypass=false,edge=null,server=false,origin=null;
function serverHasMotion(){return [...document.head.querySelectorAll('style')].some(s=>s!==css&&s.textContent.includes('.lmpf-root.lmpf-island-motion'))}
const css=document.createElement('style');css.textContent='#info.lmpf-profile-view{animation:none!important;transition:none!important;transform-origin:0 0;backface-visibility:hidden}#info.lmweb-island-running{overflow:hidden!important;will-change:transform,opacity}#info.lmweb-island-running .lmpf-nav,#info.lmweb-island-running .lmpf-nav .lmpf-btn{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}#info.lmweb-island-closing>*{pointer-events:none}';document.head.append(css);
function isProfile(){return root?.isConnected&&!root.classList.contains('hidden')&&root.classList.contains('lmpf-root')&&root.classList.contains('lmpf-profile-view')}
function cancel(){const f=flight;flight=null;if(f){clearTimeout(f.timer);try{f.a.cancel()}catch{}}root?.classList.remove('lmweb-island-running','lmweb-island-closing')}
function clear(){cancel();origin=null}
function animate(closing,done,source){
 if(!isProfile()||reduced()||typeof root.animate!=='function')return false;
 const src=source||rect($('#who'));if(!src)return false;
 let interrupted=null;if(closing&&flight){const c=getComputedStyle(root);interrupted={transform:c.transform,borderRadius:c.borderRadius,opacity:c.opacity}}
 cancel();const full=rect(root);if(!full||src.width>full.width*1.05||src.height>full.height)return false;
 const dx=src.left-full.left,dy=src.top-full.top,sx=src.width/full.width,sy=src.height/full.height,rr=Math.min(src.height/2,28,src.width/2);
 const capsule={transform:'translate3d('+dx+'px,'+dy+'px,0) scale('+sx+','+sy+')',borderRadius:(rr/sx)+'px / '+(rr/sy)+'px',opacity:.05};
 const expanded={transform:'translate3d(0,0,0) scale(1,1)',borderRadius:'0px / 0px',opacity:1};
 const frames=closing?[{...(interrupted||expanded),offset:0},{...capsule,offset:1}]:[{...capsule,offset:0},{...expanded,offset:1}];
 root.classList.add('lmweb-island-running');root.classList.toggle('lmweb-island-closing',closing);let a;try{a=root.animate(frames,{duration:closing?300:350,easing:closing?'cubic-bezier(.36,.02,.28,1)':'cubic-bezier(.18,.82,.22,1)',fill:'both'})}catch{cancel();return false}
 const f={a,closing,timer:null,root};flight=f;const finish=()=>{if(flight!==f)return;flight=null;clearTimeout(f.timer);try{if(closing&&isProfile())done?.()}finally{try{a.cancel()}catch{}f.root.classList.remove('lmweb-island-running','lmweb-island-closing')}};f.timer=setTimeout(finish,closing?390:440);Promise.resolve(a.finished).then(finish,finish);return true
}
function sync(){if(serverHasMotion()){server=true;clear();watch?.disconnect();discovery?.disconnect();return}const now=isProfile();if(now&&!shown){shown=true;const source=origin&&performance.now()-origin.at<450?origin.rect:null;origin=null;animate(false,null,source)}else if(!now&&shown){shown=false;clear()}}
function discover(){const n=$('#info');if(!n||root===n)return;if(root){clear();watch?.disconnect()}root=n;shown=false;watch=new MutationObserver(sync);watch.observe(root,{attributes:true,attributeFilter:['class']});sync();discovery?.disconnect()}
function backButton(){return root?.querySelector(':scope > .lmpf-nav > button:first-child')}
function returnToIsland(button){if(server||bypass||!isProfile()||!button||reduced())return false;if(flight?.closing)return true;return animate(true,()=>{const b=backButton();if(!b?.isConnected)return;bypass=true;try{b.click()}finally{bypass=false}})}
document.addEventListener('click',e=>{if(server||bypass)return;if(!isProfile()){const who=e.target.closest?.('#who');if(who)origin={rect:rect(who),at:performance.now()};return}const b=backButton();if(b&&b.contains(e.target)&&returnToIsland(b)){e.preventDefault();e.stopImmediatePropagation()}},true);
document.addEventListener('touchstart',e=>{edge=null;if(server||!isProfile()||e.touches.length!==1||!root.contains(e.target))return;const t=e.touches[0];if(t.clientX<22)edge={x:t.clientX,y:t.clientY}},{capture:true,passive:true});
document.addEventListener('touchcancel',()=>{edge=null},{capture:true,passive:true});
document.addEventListener('touchend',e=>{const start=edge;edge=null;if(server||!start||!isProfile())return;const t=e.changedTouches[0];if(t&&t.clientX-start.x>90&&Math.abs(t.clientY-start.y)<50&&returnToIsland(backButton())){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}},{capture:true,passive:false});
discovery=new MutationObserver(discover);discovery.observe(document.body,{childList:true,subtree:true});discover();
})();
