/* Keep the sheet inside the displayed viewport, including older WebViews when the keyboard pans it. */
(()=>{
'use strict';
const root=document.getElementById('modal-root');
if(!root)return;
const keyboardHeight=215;
const viewport=window.visualViewport;
const fieldBody='[data-hp28-fields]';
let queued=false;
function reveal(field){
 if(!field?.matches?.('input:not([type=hidden]),select,textarea,button,summary'))return;
 const body=field.closest(fieldBody);
 if(!body)return;
 const box=body.getBoundingClientRect(), item=field.getBoundingClientRect();
 if(box.height<25||item.height<1)return;
 const p=8,min=box.top+p,max=box.bottom-p;
 if(item.bottom>max&&item.top>=min)body.scrollTop+=Math.min(item.bottom-max,item.top-min);
 else if(item.top<min)body.scrollTop+=item.top-min;
}
function sync(){
 queued=false;
 const sheet=root.querySelector('[data-hp28-sheet]');if(!sheet)return;
 const h=viewport?.height||window.innerHeight;
 const w=viewport?.width||window.innerWidth;
 if(Number.isFinite(h)&&h>0)sheet.style.setProperty('--hp28-vv-height',h+'px');
 if(Number.isFinite(w)&&w>0)sheet.style.setProperty('--hp28-vv-width',w+'px');
 for(const [varName,value] of [['--hp28-vv-top',viewport?.offsetTop],['--hp28-vv-left',viewport?.offsetLeft]])
  sheet.style.setProperty(varName,(Number.isFinite(value)?Math.max(0,value):0)+'px');
 sheet.toggleAttribute('data-hp28-short',h<keyboardHeight);
 const focused=document.activeElement;
 if(focused&&sheet.contains(focused))reveal(focused);
}
function queue(){
 if(queued)return;
 queued=true;window.requestAnimationFrame(sync);
}
if(typeof MutationObserver==='function')new MutationObserver(queue).observe(root,{childList:true});
for(const kind of ['resize','orientationchange'])window.addEventListener(kind,queue,{passive:true});
for(const kind of ['scroll','resize'])viewport?.addEventListener(kind,queue,{passive:true});
root.addEventListener('focusin',queue);
root.addEventListener('input',event=>{
 const error=event.target.closest?.(fieldBody)?.closest('form')?.querySelector('[data-hp28-error]');
 if(error){error.hidden=true;error.textContent='';}
});
root.addEventListener('invalid',event=>window.requestAnimationFrame(()=>reveal(event.target)),true);
queue();
})();
