/* Lumo Web — temporary profile island transition when server module is unavailable. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const rect=n=>{if(!n?.isConnected)return null;const r=n.getBoundingClientRect();return r.width>2&&r.height>2?{left:r.left,top:r.top,width:r.width,height:r.height}:null};
let root=null,watch=null,discovery=null,shown=false,flight=null,bypass=false,edge=null,server=false;
function serverHasMotion(){return [...document.head.querySelectorAll('style')].some(s=>s.textContent.includes('.lmpf-root.lmpf-island-motion'))}
const css=document.createElement('style');css.textContent='#info.lmweb-island{animation:none!important;transform-origin:0 0;backface-visibility:hidden}#info.lmweb-island-running{will-change:transform,clip-path,opacity}#info.lmweb-island-closing>*{pointer-events:none}';document.head.append(css);
function isProfile(){return root?.isConnected&&!root.classList.contains('hidden')&&root.classList.contains('lmpf-root')&&root.classList.contains('lmpf-profile-view')}
function cancel(){const f=flight;flight=null;if(f){clearTimeout(f.timer);try{f.a.cancel()}catch{}}root?.classList.remove('lmweb-island-running','lmweb-island-closing')}
function clear(){cancel();root?.classList.remove('lmweb-island')}
function animate(closing,done){
 if(!isProfile()||reduced()||typeof root.animate!=='function')return false;
 const src=rect($('#who'));if(!src)return false;
 let interrupted=null;if(closing&&flight){const c=getComputedStyle(root);interrupted={transform:c.transform,clipPath:c.clipPath,opacity:c.opacity}}
 cancel();root.classList.add('lmweb-island');const full=rect(root);if(!full||src.width>full.width*1.05){clear();return false}
 const scale=Math.min(1,src.width/full.width),dx=src.left-full.left,dy=src.top-full.top,bottom=Math.max(0,full.height-src.height/scale);
 const capsule={transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')',clipPath:'inset(0px 0px '+bottom+'px 0px round '+Math.min(src.height/2,28)/scale+'px)',opacity:.12};
 const expanded={transform:'translate(0px,0px) scale(1)',clipPath:'inset(0px 0px 0px 0px round 0px)',opacity:1};
 const mid={transform:'translate('+(dx*.15)+'px,'+(dy*.15)+'px) scale('+(scale+(1-scale)*.78)+')',clipPath:'inset(0px 0px '+bottom*.11+'px 0px round 20px)',opacity:.96};
 const frames=closing?[{...(interrupted||expanded),offset:0},{...capsule,offset:1}]:[{...capsule,offset:0},{...mid,offset:.58},{...expanded,offset:1}];
 root.classList.add('lmweb-island-running');root.classList.toggle('lmweb-island-closing',closing);let a;try{a=root.animate(frames,{duration:closing?340:420,easing:closing?'cubic-bezier(.36,.02,.28,1)':'cubic-bezier(.18,.78,.26,1)',fill:'both'})}catch{clear();return false}
 const f={a,closing,timer:null};flight=f;const finish=()=>{if(flight!==f)return;flight=null;clearTimeout(f.timer);if(closing&&isProfile())done?.();try{a.cancel()}catch{}root?.classList.remove('lmweb-island-running','lmweb-island-closing');if(closing)root?.classList.remove('lmweb-island')};f.timer=setTimeout(finish,650);Promise.resolve(a.finished).then(finish,finish);return true
}
function sync(){if(serverHasMotion()){server=true;clear();watch?.disconnect();discovery?.disconnect();return}const now=isProfile();if(now&&!shown){shown=true;animate(false)}else if(!now&&shown){shown=false;clear()}}
function discover(){const n=$('#info');if(!n||root===n)return;if(root){clear();watch?.disconnect()}root=n;shown=false;watch=new MutationObserver(sync);watch.observe(root,{attributes:true,attributeFilter:['class']});sync();discovery?.disconnect()}
function returnToIsland(button){if(server||bypass||!isProfile()||!button||reduced())return false;if(flight?.closing)return true;return animate(true,()=>{if(!button.isConnected)return;bypass=true;try{button.click()}finally{bypass=false}})}
document.addEventListener('click',e=>{if(server||bypass||!isProfile())return;const b=root.querySelector('.lmpf-nav button:first-child');if(b&&b.contains(e.target)&&returnToIsland(b)){e.preventDefault();e.stopImmediatePropagation()}},true);
document.addEventListener('touchstart',e=>{edge=null;if(server||!isProfile()||e.touches.length!==1||!root.contains(e.target))return;const t=e.touches[0];if(t.clientX<22)edge={x:t.clientX,y:t.clientY}},{capture:true,passive:true});
document.addEventListener('touchcancel',()=>{edge=null},{capture:true,passive:true});
document.addEventListener('touchend',e=>{const start=edge;edge=null;if(server||!start||!isProfile())return;const t=e.changedTouches[0];if(t&&t.clientX-start.x>90&&Math.abs(t.clientY-start.y)<50&&returnToIsland(root.querySelector('.lmpf-nav button:first-child'))){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}},{capture:true,passive:false});
discovery=new MutationObserver(discover);discovery.observe(document.body,{childList:true,subtree:true});discover();
})();
