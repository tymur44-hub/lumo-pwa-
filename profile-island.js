/* Lumo Flow v4: single rounded reveal; no legacy close replay. */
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
 r.classList.remove('lmpf-island-motion','lmpf-island-animating','lmpf-island-closing','out','closing');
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
 const fn=b.onclick,wrapper=function(e){if(server||!isProfile())return fn.call(this,e);e?.preventDefault?.();e?.stopImmediatePropagation?.();if(flight?.closing)return;const node=this;if(reduced())return closeNow(fn,e,node);const finish=()=>{const current=root?.querySelector(':scope > .lmpf-nav > button:first-child');const cb=current?original(current):fn;closeNow(cb,e,current||node)};if(!animate(true,finish))return closeNow(fn,e,node)};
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
document.addEventListener('touchend',e=>{const start=edge;edge=null;if(server||!start||!isProfile())return;const t=e.changedTouches[0];if(!t||t.clientX-start.x<=90||Math.abs(t.clientY-start.y)>=50)return;const b=root.querySelector(':scope > .lmpf-nav > button:first-child');if(typeof b?.onclick!=='function')return;e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();b.onclick.call(b,e)},{capture:true,passive:false});
document.addEventListener('click',e=>{if(closedLock&&!e.target.closest?.('#who')&&!e.target.closest?.('#info')&&(e.target.closest?.('#hMore')||performance.now()-closeAt>400))releaseCloseLock()},true);
const discovery=new MutationObserver(discover);discovery.observe(document.documentElement,{childList:true,subtree:true});discover();
})();

/* Header name and verification: preserve badges, give the name its own flexible text run. */
(function(){
'use strict';
const css=document.createElement('style');css.id='lumo-chat-header-fit-v4';
css.textContent='#chathead #who{box-sizing:border-box;min-width:0!important;gap:6px!important;padding-left:5px!important;padding-right:7px!important;flex:1 1 0%!important}#chathead #who>.av{flex:none!important}#chathead #who>div:last-child{flex:1 1 0%!important;min-width:0!important;overflow:hidden}#chathead #who .nm{min-width:0;max-width:100%;display:flex!important;justify-content:center!important;align-items:center!important;gap:3px!important;overflow:hidden;line-height:1.15}#chathead #who .lmweb-chatname{display:block;flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--lmweb-name-size,15px);line-height:1.12;text-align:center}#chathead #who .lmweb-chatname.lmweb-two-lines{white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}#chathead #who .nm>.vbadge{display:inline-grid!important;place-items:center;flex:0 0 18px!important;width:18px!important;min-width:18px!important;height:18px!important;aspect-ratio:1;border-radius:50%!important;margin:0!important}#chathead #who .nm>.vbadge svg{flex:none!important;width:12px!important;height:12px!important;min-width:12px!important;min-height:12px!important}#chathead #who .nm>.prembadge,#chathead #who .nm>.botbadge,#chathead #who .nm>svg,#chathead #who .nm>.aemo{flex:none!important;margin:0!important;max-width:100%}#chathead #who .nm>.prembadge{font-size:14px;line-height:1}#chathead #who .st{font-size:12px!important;line-height:1.15}@media(max-width:520px){#chathead{gap:5px!important;padding-left:6px!important;padding-right:6px!important}#chathead>#back{width:44px!important;height:44px!important;min-width:44px!important}#chathead #hCall:not(.hidden),#chathead #hCall:not(.hidden)~#hVideo:not(.hidden){width:44px!important;min-width:44px!important;height:46px!important}#chathead #who{gap:5px!important;padding-right:5px!important}#chathead #who>.av{width:40px!important;height:40px!important;min-width:40px!important}#chathead #who .nm>.vbadge{flex-basis:16px!important;width:16px!important;min-width:16px!important;height:16px!important}#chathead #who .nm>.vbadge svg{width:11px!important;height:11px!important;min-width:11px!important;min-height:11px!important}}';
document.head.append(css);
let who=null,watch=null,resize=null,frame=0;
function fit(){
 frame=0;if(!who?.isConnected)return;const nm=who.querySelector('.nm');if(!nm)return;
 let name=nm.querySelector(':scope > .lmweb-chatname');if(!name){const nodes=[];for(const n of nm.childNodes){if(n.nodeType!==3)break;nodes.push(n)}const value=nodes.map(n=>n.textContent).join('').trim();if(!value)return;name=document.createElement('span');name.className='lmweb-chatname';name.textContent=value;nm.insertBefore(name,nodes[0]);nodes.forEach(n=>n.remove());for(const n of [...nm.childNodes])if(n.nodeType===3&&!n.textContent.trim())n.remove()}
 name.classList.remove('lmweb-two-lines');name.style.setProperty('--lmweb-name-size','15px');const available=name.clientWidth,needed=name.scrollWidth;if(available>0&&needed>available+1){const size=Math.max(11.5,Math.min(15,15*available/needed));name.style.setProperty('--lmweb-name-size',size.toFixed(2)+'px');if(name.scrollWidth>name.clientWidth+2&&size<=11.6)name.classList.add('lmweb-two-lines')}
}
function schedule(){if(!frame)frame=requestAnimationFrame(fit)}
function attach(){const n=document.querySelector('#who');if(n===who)return;watch?.disconnect();resize?.disconnect();who=n;if(!who)return;watch=new MutationObserver(schedule);watch.observe(who,{childList:true,subtree:true,characterData:true});if(typeof ResizeObserver!=='undefined'){resize=new ResizeObserver(schedule);resize.observe(who)}schedule()}
new MutationObserver(attach).observe(document.documentElement,{childList:true,subtree:true});window.addEventListener('resize',schedule,{passive:true});attach();
})();
