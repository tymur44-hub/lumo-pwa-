/* Lumo Flow v3: synchronous profile lifecycle, one rounded reveal. */
(function(){
'use strict';
const $=s=>document.querySelector(s), reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const rect=n=>{if(!n?.isConnected)return null;const r=n.getBoundingClientRect();return r.width>2&&r.height>2?{left:r.left,top:r.top,width:r.width,height:r.height,right:r.right,bottom:r.bottom}:null};
const css=document.createElement('style');css.id='lumo-profile-island-v4';css.textContent='#info.lmpf-profile-view{animation:none!important;transition:none!important;transform:none!important;transform-origin:0 0;backface-visibility:hidden}#info.lmweb-island-running{overflow:hidden!important;will-change:clip-path,opacity}#info.lmweb-island-running .lmpf-nav,#info.lmweb-island-running .lmpf-nav .lmpf-btn{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}#info.lmweb-island-closing{pointer-events:none!important}#info.lmweb-island-closed{display:none!important;visibility:hidden!important;opacity:0!important;pointer-events:none!important;animation:none!important;transition:none!important;transform:none!important}html.lmweb-profile-return #info{display:none!important;visibility:hidden!important;animation:none!important;transition:none!important}html.lmweb-profile-return #info *{animation:none!important;transition:none!important}';document.head.append(css);
let root=null,who=null,watch=null,shown=false,flight=null,edge=null,server=false,inOpen=false,closedLock=false,closeAt=0;
const handlers=new WeakMap();
function serverHasMotion(){return [...document.head.querySelectorAll('style')].some(s=>s!==css&&s.textContent.includes('.lmpf-root.lmpf-island-motion'))}
function isProfile(){return root?.isConnected&&!root.classList.contains('hidden')&&root.classList.contains('lmpf-root')&&root.classList.contains('lmpf-profile-view')}
function cancel(){const f=flight;flight=null;if(f){clearTimeout(f.timer);try{f.a.cancel()}catch{}}root?.classList.remove('lmweb-island-running','lmweb-island-closing')}
function releaseCloseLock(){
 closedLock=false;document.documentElement.classList.remove('lmweb-profile-return');root?.classList.remove('lmweb-island-closed');
}
function closeNow(fn,ev,node){
 const r=root;if(!r)return;
 // Keep the live panel hidden through all legacy close callbacks. Never replay a back click or render a legacy closing panel.
 closedLock=true;closeAt=performance.now();document.documentElement.classList.add('lmweb-profile-return');
 r.classList.add('lmweb-island-closed','hidden');
 cancel();shown=false;
 // The old toggleInfo(false) path can itself animate/re-render the legacy panel.
 // Hiding #info is the base close operation. Existing account/profile observers perform normal cleanup.
 r.classList.remove('lmpf-root','lmpf-profile-view','lmpf-island-motion','lmpf-island-animating','lmpf-island-closing','out','closing');
 r.ontouchstart=r.ontouchend=r.onscroll=null;
 r.replaceChildren();
}
function animate(closing,done,source){
 if(!isProfile()||reduced()||typeof root.animate!=='function')return false;
 const src=source||rect(who||$('#who')),full=rect(root);if(!src||!full)return false;
 const left=Math.max(0,src.left-full.left),top=Math.max(0,src.top-full.top),right=Math.max(0,full.left+full.width-src.left-src.width),bottom=Math.max(0,full.top+full.height-src.top-src.height);
 if(left+right>=full.width||top+bottom>=full.height)return false;
 const rr=Math.min(src.height/2,src.width/2,30);
 const capsule={clipPath:'inset('+top+'px '+right+'px '+bottom+'px '+left+'px round '+rr+'px)',opacity:.08};
 const expanded={clipPath:'inset(0px 0px 0px 0px round 0px)',opacity:1};
 let start=expanded;if(closing&&flight){const st=getComputedStyle(root);start={clipPath:st.clipPath==='none'?expanded.clipPath:st.clipPath,opacity:st.opacity}}
 cancel();const r=root;r.classList.add('lmweb-island-running');r.classList.toggle('lmweb-island-closing',closing);
 const frames=closing?[start,capsule]:[capsule,{clipPath:'inset('+(top*.15)+'px '+(right*.15)+'px '+(bottom*.12)+'px '+(left*.15)+'px round 15px)',opacity:1,offset:.67},expanded];
 let a;try{a=r.animate(frames,{duration:closing?285:340,easing:closing?'cubic-bezier(.36,.04,.24,1)':'cubic-bezier(.18,.80,.23,1)',fill:'both'})}catch{cancel();return false}
 const f={a,r,closing,timer:null};flight=f;
 const finish=()=>{if(flight!==f)return;if(closing){if(isProfile())done?.();else cancel()}else cancel()};
 f.timer=setTimeout(finish,closing?365:420);Promise.resolve(a.finished).then(finish,finish);return true
}
function original(node){const h=handlers.get(node);return h&&node.onclick===h.wrapper?h.original:node.onclick}
function bindBack(){
 const b=root?.querySelector(':scope > .lmpf-nav > button:first-child');if(!b||typeof b.onclick!=='function')return;
 const prev=handlers.get(b);if(prev&&b.onclick===prev.wrapper)return;
 const fn=b.onclick,wrapper=function(e){if(server||!isProfile()||reduced())return fn.call(this,e);if(flight?.closing)return;const node=this;const finish=()=>{const current=root?.querySelector(':scope > .lmpf-nav > button:first-child');const cb=current?original(current):fn;closeNow(cb,e,current||node)};if(!animate(true,finish))return closeNow(fn,e,node)};
 handlers.set(b,{original:fn,wrapper});b.onclick=wrapper
}
function sync(){
 if(serverHasMotion()){server=true;cancel();css.remove();watch?.disconnect();discovery?.disconnect();return}
 if(closedLock){if(root&&!root.classList.contains('hidden'))root.classList.add('hidden');return}const now=isProfile();if(now){bindBack();if(!shown){shown=true;if(!inOpen)animate(false)}}else if(shown){shown=false;cancel()}
}
function bindWho(){
 const n=$('#who');if(!n||typeof n.onclick!=='function')return;who=n;const prev=handlers.get(n);if(prev&&n.onclick===prev.wrapper)return;
 const fn=n.onclick,wrapper=function(e){if(server)return fn.call(this,e);const was=isProfile(),source=rect(n);if(closedLock)releaseCloseLock();inOpen=true;let result;try{result=fn.call(this,e)}finally{inOpen=false;if(!was&&isProfile()){shown=true;bindBack();animate(false,null,source)}else sync()}return result};
 handlers.set(n,{original:fn,wrapper});n.onclick=wrapper
}
function discover(){
 if(server)return;const n=$('#info');if(n&&root!==n){cancel();watch?.disconnect();root=n;shown=false;releaseCloseLock();watch=new MutationObserver(sync);watch.observe(root,{attributes:true,attributeFilter:['class'],childList:true});sync()}bindWho()
}
document.addEventListener('touchstart',e=>{edge=null;if(server||!isProfile()||e.touches.length!==1||!root.contains(e.target))return;const t=e.touches[0];if(t.clientX<22)edge={x:t.clientX,y:t.clientY}},{capture:true,passive:true});
document.addEventListener('touchcancel',()=>{edge=null},{capture:true,passive:true});
document.addEventListener('touchend',e=>{const start=edge;edge=null;if(server||!start||!isProfile()||reduced())return;const t=e.changedTouches[0];if(!t||t.clientX-start.x<=90||Math.abs(t.clientY-start.y)>=50)return;const b=root.querySelector(':scope > .lmpf-nav > button:first-child');if(typeof b?.onclick!=='function')return;e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();b.onclick.call(b,e)},{capture:true,passive:false});
document.addEventListener('click',e=>{if(closedLock&&!e.target.closest?.('#who')&&!e.target.closest?.('#info')&&performance.now()-closeAt>400)releaseCloseLock()},true);
const discovery=new MutationObserver(discover);discovery.observe(document.documentElement,{childList:true,subtree:true});discover();
})();
