/* Update 022: route-wide, accessible scroll behavior for the bottom navigation. */
(() => {
 'use strict';
 const TOP=44, DOWN=24, UP=13;
 function track(s,y,eligible){
   if(!eligible||y<=TOP)return {last:y,delta:0,hidden:false};
   const jump=y-Math.max(TOP,s.last);
   let delta=jump&&Math.sign(jump)!==Math.sign(s.delta)?jump:s.delta+jump;
   let hidden=s.hidden;
   // Ignore discontinuous downward moves (restoration/geometry), but never trap the nav after a large scroll up.
   if(jump>600)delta=0;
   else if(delta>=DOWN){hidden=true;delta=0;}
   else if(delta<=-UP){hidden=false;delta=0;}
   return {last:y,delta,hidden};
 }
 if(typeof module==='object'&&module.exports){module.exports=track;return;}

 const main=document.getElementById('app-main'), nav=document.getElementById('bottom-nav');
 if(!main||!nav)return;
 const shell=main.closest('.app-shell');
 const PAGE_SCROLL='[data-hp20-screen],#hp20-content,[data-hp22-page-scroll]';
 const OVERLAY='.modal-overlay,.v11-modal,.v12-modal,.v13-overlay,.v14-overlay,.v14-backdrop,#v15-dialog,.hp15-backdrop,dialog[open],[aria-modal="true"]';
 const FOCUSABLE='button,a[href],input,select,textarea,[tabindex]';
 const EDITABLE='input:not([type=button],[type=checkbox],[type=radio],[type=submit],[type=reset]),select,textarea,[contenteditable]:not([contenteditable="false"])';
 const overlays=new WeakSet();
 let points=new WeakMap(), lastSource=null, queuedSource=null, frame=false;
 let hidden=false, modal=false, view=routeKey(), width=window.innerWidth, height=window.innerHeight;
 let pointerCandidate=null, pointerAt=0, pointerOwnedFocus=null;

 function root(){
   return document.scrollingElement||document.documentElement;
 }
 function routeKey(){
   const actual=window.HisabProAPI?.ui?.()?.view||main.dataset.hp21View||'';
   const hub=main.querySelector('[data-hp20-feature]')?.dataset.hp20Feature||'';
   return actual+'|'+hub+'|'+(window.location?.hash||'');
 }
 function visibleOverlays(){
   let open=false;
   for(const el of document.querySelectorAll(OVERLAY)){
     overlays.add(el);
     if(el.closest('[hidden],[aria-hidden="true"],dialog:not([open])'))continue;
     if(!el.getClientRects().length)continue;
     const css=window.getComputedStyle(el);
     if(css.visibility!=='hidden'&&css.visibility!=='collapse'&&css.display!=='none')open=true;
   }
   return open;
 }
 function scrollSample(scroller){
   const isRoot=scroller===root();
   const viewport=isRoot?(document.documentElement.clientHeight||window.innerHeight):scroller.clientHeight;
   const max=Math.max(0,Number(scroller.scrollHeight)-Number(viewport))||0;
   const raw=isRoot?(window.scrollY??scroller.scrollTop):scroller.scrollTop;
   return {y:Math.max(0,Math.min(Number(raw)||0,max)),max};
 }
 const scrollingContainer=node=>node===main||node===shell
     ||(node?.nodeType===1&&main.contains(node)&&node.matches(PAGE_SCROLL));
 function chooseSource(event){
   const node=event.target;
   if(node===window||node===document||node===root())return root();
   // Isolated lists, tables, text areas and sheets are not the page viewport.
   return scrollingContainer(node)?node:null;
 }
 function show(isHidden){
   hidden=isHidden;
   nav.classList.toggle('hp22-nav-away',hidden);
 }
 function seed(){
   points=new WeakMap();
   for(const node of [root(),main,shell,...main.querySelectorAll(PAGE_SCROLL)]){
     if(node)points.set(node,{last:scrollSample(node).y,delta:0,hidden:false});
   }
   lastSource=null;
 }
 function reset(){
   queuedSource=null;
   seed();
   show(false);
 }
 function synchronize(force=false){
   const nextView=routeKey(), nextModal=visibleOverlays();
   const changed=force||view!==nextView||modal!==nextModal;
   view=nextView;modal=nextModal;
   nav.classList.toggle('hp22-nav-modal',modal);
   if(changed)reset();
   return changed;
 }
 function actionableFocus(){
   const active=document.activeElement;
   return !!active&&nav.contains(active)&&active!==pointerOwnedFocus;
 }
 function imeActive(){
   const active=document.activeElement, visual=window.visualViewport;
   return !!(visual&&active?.closest(EDITABLE)&&window.innerHeight-visual.height>=110);
 }
 function flush(){
   frame=false;
   const scroller=queuedSource;
   queuedSource=null;
   if(!scroller||synchronize())return;
   if(scroller!==root()&&!scrollingContainer(scroller))return;
   const sample=scrollSample(scroller);
   let prior=points.get(scroller)||{last:sample.y,delta:0,hidden};
   if(lastSource&&lastSource!==scroller)prior={...prior,delta:0};
   const next=track({...prior,hidden},sample.y,!modal&&!actionableFocus()&&!imeActive()&&sample.max>TOP+DOWN);
   points.set(scroller,next);
   lastSource=scroller;
   show(next.hidden);
 }
 function onScroll(event){
   const scroller=chooseSource(event);
   if(!scroller)return;
   queuedSource=scroller;
   if(!frame){frame=true;window.requestAnimationFrame(flush);}
 }
 function notePointer(event){
   const node=event.target.closest?.(FOCUSABLE);
   // Mark the focused button from a tap, not every focus that follows recent pointer input.
   pointerCandidate=node&&nav.contains(node)?node:null;
   pointerAt=Date.now();
   if(pointerCandidate===document.activeElement)pointerOwnedFocus=pointerCandidate;
 }
 function onNavFocus(event){
   const target=event.target;
   const isPointer=pointerCandidate&&(pointerCandidate===target||pointerCandidate.contains(target))
       &&Date.now()-pointerAt<=600;
   pointerOwnedFocus=isPointer?target:null;
   if(!isPointer){synchronize();reset();}
 }
 function onKey(event){
   if(!/^(Tab|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Home|End|PageUp|PageDown|Enter| |Escape)$/.test(event.key))return;
   pointerCandidate=null;pointerOwnedFocus=null;
   if(actionableFocus()){synchronize();reset();}
 }
 function onResize(){
   const nextWidth=window.innerWidth, nextHeight=window.innerHeight;
   const substantial=Math.abs(nextWidth-width)>=2||Math.abs(nextHeight-height)>=100;
   if(substantial||scrollSample(lastSource||root()).max<=TOP+DOWN){width=nextWidth;height=nextHeight;synchronize(true);}
 }
 function hasOverlay(node){
   return node?.nodeType===1&&(overlays.has(node)||node.matches(OVERLAY)||!!node.querySelector(OVERLAY));
 }

 const passive={passive:true};
 window.addEventListener('scroll',onScroll,passive);
 document.addEventListener('scroll',onScroll,{capture:true,passive:true});
 window.addEventListener('resize',onResize,passive);
 for(const event of ['pageshow','popstate','hashchange'])window.addEventListener(event,()=>synchronize(true));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)synchronize(true);});
 document.addEventListener('keydown',onKey,true);
 if('PointerEvent' in window)document.addEventListener('pointerdown',notePointer,{capture:true,passive:true});
 else{
   document.addEventListener('touchstart',notePointer,{capture:true,passive:true});
   document.addEventListener('mousedown',notePointer,{capture:true,passive:true});
 }
 nav.addEventListener('focusin',onNavFocus);
 nav.addEventListener('focusout',event=>{
   if(!nav.contains(event.relatedTarget)){pointerOwnedFocus=null;seed();}
 });
 // Legacy tabs and hub features both replace direct children in main. Incidental
 // rerenders (clocks, locale text, totals) do not reset the navigation's direction.
 new MutationObserver(()=>{
   if(!synchronize()&&hidden&&lastSource
       &&((lastSource!==root()&&!scrollingContainer(lastSource))||scrollSample(lastSource).max<=TOP+DOWN))
     reset();
 }).observe(main,{attributes:true,attributeFilter:['data-hp21-view'],childList:true});
 new MutationObserver(records=>{
   if(records.some(record=>record.type==='attributes'?hasOverlay(record.target):
     Array.from(record.addedNodes).some(hasOverlay)||Array.from(record.removedNodes).some(hasOverlay)))
     synchronize();
 }).observe(document.body,{subtree:true,childList:true,attributes:true,
   attributeFilter:['open','aria-modal','aria-hidden','hidden','class','style']});
 synchronize(true);
})();
