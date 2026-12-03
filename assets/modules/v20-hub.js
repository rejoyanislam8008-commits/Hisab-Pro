/* Hisab Pro 018: dynamic feature registry and dashboard compatibility. */
(() => {
'use strict';
const api=window.HisabProAPI,hook=window.HisabProV17;
if(!api||!hook)return;
const prefix='hisab-pro-015:', features=new Map(), owned=new Set();
const priority=['rent','autoattendance','planner','salary','bills','alarms','report','remit','receivable','backup','privacy'];
const ids=()=>[...new Set([...priority,...features.keys()])].filter(id=>features.has(id));
const t=(bn,en)=>window.HisabLanguage14?.t?.(bn,en)??bn;
const lang=()=>document.documentElement.lang==='en'?'en':'bn';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const keyOk=k=>typeof k==='string'&&/^[a-zA-Z0-9_.-]{1,80}$/.test(k)&&!/^__/.test(k);
function db(key,fallback){if(!keyOk(key))return fallback;owned.add(key);try {const x=localStorage.getItem(prefix+key);return x===null?fallback:JSON.parse(x);}catch{return fallback;}}
function save(key,data){if(!keyOk(key))throw Error('Invalid storage key');owned.add(key);localStorage.setItem(prefix+key,JSON.stringify(data));return true;}
const uid=()=>crypto.randomUUID?.()??('id-'+Date.now().toString(36)+'-'+Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,'0')).join(''));
const today=()=>api.todayDate?.()||new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
const validMonth=s=>typeof s==='string'&&/^(19|20|21)\d\d-(0[1-9]|1[0-2])$/.test(s);
function monthShift(s,delta){if(typeof s!=='string'||!validMonth(s))s=today().slice(0,7);const [y,m]=s.split('-').map(Number),d=new Date(y,m-1+Number(delta||0),15);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');}
function money(amount,currency){const v=Number(amount);if(!Number.isFinite(v))return '—';return new Intl.NumberFormat(lang()==='en'?'en-GB':'bn-BD',{maximumFractionDigits:2,minimumFractionDigits:0}).format(v)+(currency?' '+currency:'');}
const root=()=>document.getElementById('app-main');
const monthTitle=m=>new Intl.DateTimeFormat(lang()==='en'?'en-GB':'bn-BD',{month:'long',year:'numeric'}).format(new Date(m+'-15T12:00:00'));
function getRoute(){return location.hash.match(/^#hisab-015-([a-z0-9_-]+)$/)?.[1]||'';}
let month=null, lastView='', lastFocus=null, contextId='';
function register(f){
 if(!f||!keyOk(f.id)||!Array.isArray(f.title)||typeof f.mount!=='function')throw Error('Invalid Hisab 015 feature');
 features.set(f.id,f);
}
function seen(){
 try{const s=JSON.parse(localStorage.getItem(prefix+'ui-seen')||'[]');return Array.isArray(s)?s:[];}catch{return [];}
}
function mark(id){const s=seen();if(!s.includes(id))try{localStorage.setItem(prefix+'ui-seen',JSON.stringify([...s,id]));}catch{}}
function toast(msg){api.toast(String(msg??''));}
function leave({back=false}={}){
 if(!getRoute())return;
 if(back&&history.state?.hisab015)history.back();
 else{history.replaceState(null,'',location.pathname+location.search);api.render();lastFocus?.focus({preventScroll:true});}
}
function open(id){
 if(!features.has(id)&&id!=='all')return;
 if(getRoute()===id)return;
 lastFocus=document.activeElement;
 if(!getRoute()){month=validMonth(api.ui()?.month)?api.ui().month:today().slice(0,7);history.pushState({hisab015:true},'','#hisab-015-'+id);}
 else history.replaceState({hisab015:!!history.state?.hisab015},'','#hisab-015-'+id);
 if(id!=='all')mark(id);
 api.render();window.scrollTo({top:0,behavior:'instant'});
 root()?.querySelector('.hp20-title')?.focus({preventScroll:true});
}
const glyphs={
 autoattendance:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4m8-4v4m-7 9 2 2 4-4"/>',alarms:'<circle cx="12" cy="13" r="8"/><path d="M12 8v5l3 2M3 4l3-2m15 2-3-2M6 20l-2 2m14-2 2 2"/>',
 rent:'<path d="M3 10.5 12 3l9 7.5V21H3zM9 21v-7h6v7"/>',planner:'<path d="M4 19h16M6 15l4-5 4 3 4-7"/><circle cx="18" cy="6" r="1"/>',
 salary:'<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="12" cy="12" r="3"/>',bills:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4m8-4v4m-7 9 2 2 4-4"/>',
 report:'<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 13h6m-6 4h6"/>',remit:'<path d="M3 8h16m-4-4 4 4-4 4M21 16H5m4-4-4 4 4 4"/>',
 receivable:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12h18m-10 0v2h2v-2"/>',
 backup:'<path d="M4 16v4h16v-4M12 3v12m-4-4 4 4 4-4"/>',privacy:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>'
};
function icon(id){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(glyphs[id]||glyphs.planner)+'</svg>';}
function links(ids){
 const list=seen();
 return ids.filter(x=>features.has(x)).map(id=>{const f=features.get(id);return '<button type="button" class="hp20-tile" data-hp20-open="'+esc(id)+'"><span class="hp20-tile-icon">'+icon(id)+'</span><span class="hp20-tile-copy"><b>'+esc(t(...f.title))+'</b><small>'+esc(t(...(f.summary||['',''])))+'</small></span>'+(list.includes(id)?'':'<span class="hp20-new">NEW</span>')+'</button>';}).join('');
}
function featureList(type){
 const compact=type==='home';
 const node=document.createElement('section');node.className='hp20-entry hp20-'+type;node.dataset.hp20Entry='';node.dataset.hisab15='';
 node.innerHTML='<div class="hp20-entry-head"><div><span class="hp20-kicker">HISAB PRO · 018</span><h2>'+t('নতুন হিসাবের টুল','New money tools')+'</h2></div>'+(compact?'<button class="hp20-link" type="button" data-hp20-open="all">'+t('সব দেখুন','View all')+' ›</button>':'')+'</div><div class="hp20-tiles'+(compact?'':' hp20-menu-grid')+'">'+links(compact?(window.HisabDashboard16?.priority?.(ids())??ids().slice(0,3)):(window.HisabDashboard16?.orderTools?.(ids())??ids()))+'</div>';
 return node;
}
function paint(){
 const main=root();if(!main)return;
 const route=getRoute(), view=api.ui()?.view;
 if(!route){
   contextId='';
   if(view==='home'&&!main.querySelector('[data-hp20-entry]')&&features.size){
     const home=main.querySelector('.hp16-home');
     const balance=home?.querySelector('.hp16-summary')||home?.querySelector('.hp16-balance');
     if(balance)balance.after(featureList('home'));else main.prepend(featureList('home'));
   }else if(view==='more'&&!main.querySelector('[data-hp20-entry]')&&features.size)main.prepend(featureList('more'));
   else if(view==='settings'&&!main.querySelector('[data-hp20-entry]')&&features.has('backup')){
     const node=document.createElement('section');node.dataset.hp20Entry='';node.dataset.hisab15='';node.className='hp20-entry';node.innerHTML='<div class="hp20-tiles">'+links(['backup','privacy'])+'</div>';
     (main.querySelector('.hp19-language')||main.querySelector('.page-heading'))?.after(node);
   }
   return;
 }
 const f=features.get(route);
 if(!f&&route!=='all')return;
 contextId=route;
 if(!validMonth(month))month=today().slice(0,7);
 const noMonth=route==='all'||f?.noMonth;
 main.innerHTML='<section class="hp20-screen" data-hisab15 data-hp20-screen data-hp20-feature="'+esc(route)+'"><button type="button" class="hp20-back" data-hp20-back>‹ '+t('ফিরে যান','Back')+'</button><div class="hp20-screen-head"><div><span class="hp20-kicker">HISAB PRO · 018</span><h1 class="hp20-title" tabindex="-1">'+esc(f?t(...f.title):t('নতুন হিসাবের টুল','New money tools'))+'</h1>'+(f?.summary?'<p>'+esc(t(...f.summary))+'</p>':'')+'</div><span class="hp20-feature-icon">'+icon(route)+'</span></div>'+
 (!noMonth?'<div class="hp20-month"><button type="button" data-hp20-month="-1" aria-label="'+t('আগের মাস','Previous month')+'">‹</button><strong>'+esc(monthTitle(month))+'</strong><button type="button" data-hp20-month="1" aria-label="'+t('পরের মাস','Next month')+'">›</button></div>':'')+
 '<div id="hp20-content"></div></section>';
 const content=main.querySelector('#hp20-content');
 if(!f){content.innerHTML='<div class="hp20-tiles hp20-menu-grid">'+(window.HisabDashboard16?.renderAllTools?.()??links(ids()))+'</div>';return;}
 const ctx={t,esc,month,api,today,money,uid,monthShift,db,save,refresh:paint,toast,open,close:leave};
 try{f.mount(content,ctx);}catch(e){console.error('Hisab Pro feature',route,e);content.innerHTML='<p class="hp20-note" role="alert">'+t('এই অংশটি এখন খুলতে পারিনি। আগের হিসাব অপরিবর্তিত।','This feature could not open. Existing records are unchanged.')+'</p>';}
}
const prev=hook.onRender;
hook.onRender=function(...a){
 const out=prev?.apply(this,a);
 if(lastView&&lastView!==api.ui()?.view&&getRoute())leave();
 lastView=api.ui()?.view;paint();return out;
};
document.addEventListener('click',e=>{
 const found=e.target.closest?.('[data-hp20-open],[data-hp20-back],[data-hp20-month]');
 if(!found)return;
 e.preventDefault();e.stopPropagation();
 if(found.hasAttribute('data-hp20-open'))open(found.dataset.hp20Open);
 else if(found.hasAttribute('data-hp20-back'))leave({back:true});
 else{month=monthShift(month,Number(found.dataset.hp20Month));paint();}
},true);
window.addEventListener('popstate',()=>{api.render();if(!getRoute())lastFocus?.focus({preventScroll:true});});
window.Hisab15={register,t,esc,db,save,open,leave,paint,uid,prefix,knownKeys:()=>[...owned],listFeatures:()=>ids().map(id=>features.get(id)).map(({id,title,summary})=>({id,title,summary})),renderLinks:links};
document.addEventListener('DOMContentLoaded',()=>api.render(),{once:true});
})();
