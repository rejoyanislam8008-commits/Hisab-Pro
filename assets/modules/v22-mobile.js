(() => {
 'use strict';
 const TOP=44, DOWN=24, UP=13;
 function track(s,y,eligible){
   if(!eligible||y<=TOP)return {last:y,delta:0,hidden:false};
   const jump=y-Math.max(TOP,s.last);
   let delta=jump&&Math.sign(jump)!==Math.sign(s.delta)?jump:s.delta+jump;
   if(Math.abs(jump)>600)delta=0;
   let hidden=s.hidden;
   if(delta>=DOWN){hidden=true;delta=0;}else if(delta<=-UP){hidden=false;delta=0;}
   return {last:y,delta,hidden};
 }
 if(typeof module==='object'&&module.exports){module.exports=track;return;}
 const main=document.getElementById('app-main'), nav=document.getElementById('bottom-nav');
 if(!main||!nav)return;
 let state={last:0,delta:0,hidden:false}, scheduled=false;
 const y=()=>Math.max(0,Math.min(window.scrollY,(document.scrollingElement?.scrollHeight||0)-window.innerHeight));
 const set=next=>{state=next;nav.classList.toggle('hp22-nav-away',state.hidden);};
 const eligible=()=>main.dataset.hp21View==='home'&&!main.querySelector('[data-hp20-screen]')
   &&!nav.contains(document.activeElement)
   &&!document.querySelector('.modal-overlay,.v13-overlay,.v14-overlay,#v15-dialog,[aria-modal="true"]');
 function tick(){scheduled=false;set(track(state,y(),eligible()));}
 const onScroll=()=>{if(!scheduled){scheduled=true;window.requestAnimationFrame(tick);}};
 const reset=()=>set(track(state,y(),false));
 window.addEventListener('scroll',onScroll,{passive:true});
 window.addEventListener('resize',reset,{passive:true});
 window.addEventListener('pageshow',reset);
 nav.addEventListener('focusin',reset);
 new MutationObserver(()=>{
   if(!eligible())reset();
   else state={...state,last:y(),delta:0};
 }).observe(main,{attributes:true,attributeFilter:['data-hp21-view'],childList:true});
})();
