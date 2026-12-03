/* Hisab Pro 016 — customizable Home and genuinely recorded attendance. */
(() => {
'use strict';
const api = window.HisabProAPI, hook = window.HisabProV17, hub = window.Hisab15;
if (!api || !hook || !hub) return;
const KEY = 'dashboard-016', MAX_PINS = 3;
const t = (bn, en) => window.HisabLanguage14?.t?.(bn, en) ?? bn;
const e = hub.esc;
const sections = {
  welcome:['অভিবাদন ও ঘড়ি','Greeting & clock'],
  wallet:['ওয়ালেট ব্যালেন্স','Wallet balance'],
  cashflow:['মাসের আয় ও খরচ','Monthly income & expenses'],
  tools:['পিন করা টুলস','Pinned tools'],
  auto:['কাজ ও হাজিরার সারাংশ','Work & attendance summary'],
  week:['সাপ্তাহিক হাজিরা','Weekly attendance'],
  recent:['সাম্প্রতিক লেনদেন','Recent transactions'],
  quick:['দ্রুত শর্টকাট','Quick shortcuts'],
  chart:['ছয় মাসের চার্ট','Six-month chart']
};
const defaultOrder = Object.keys(sections);
const defaultPins = ['rent','planner','autoattendance'];
const legacySectionIds = {wallets:'wallet',cashflow:'cashflow',shortcuts:'quick',recent:'recent'};
const fallbackFeatures = [
  ['rent','রুম ও মেস ভাড়া','Room & mess rent'],
  ['planner','মাসের টাকা-প্ল্যান','Monthly money plan'],
  ['autoattendance','স্বয়ংক্রিয় হাজিরা','Automatic attendance'],
  ['salary','বেতন মিলানো','Salary reconciliation'],
  ['bills','বিল ক্যালেন্ডার','Bill calendar'],
  ['alarms','নিজস্ব অ্যালার্ম','Personal alarms'],
  ['report','PDF রিপোর্ট','PDF reports'],
  ['remit','দেশে টাকা পাঠানো','Remittances'],
  ['receivable','ব্যবসার পাওনা','Business receivables'],
  ['backup','ব্যাকআপ ও রিস্টোর','Backup & restore'],
  ['privacy','অ্যাপ লক','App lock']
];
const FEATURE_ID = /^[a-z][a-z0-9_-]{0,59}$/;
function featureList() {
  const listed = typeof hub.listFeatures === 'function' ? hub.listFeatures() : null;
  if (!Array.isArray(listed) || !listed.length)
    return fallbackFeatures.map(([id,bn,en])=>({id,title:[bn,en]}));
  return listed.filter(x=>x&&FEATURE_ID.test(x.id)&&Array.isArray(x.title)&&x.title.length===2&&x.title.every(y=>typeof y==='string')&&x.id!=='dashboard');
}
const main = () => document.getElementById('app-main');
function uniqueAllowed(value, allowed) {
  return Array.isArray(value) ? [...new Set(value.filter(x=>typeof x==='string'&&allowed.has(x)))] : [];
}
function normalize(input, available=featureList().map(f=>f.id)) {
  const value = input && typeof input==='object' ? input : {};
  const permitted = new Set(defaultOrder);
  const order = uniqueAllowed(value.order, permitted);
  const pins = uniqueAllowed(Array.isArray(value.pins) ? value.pins : defaultPins, new Set(available));
  return {version:1, order:[...order,...defaultOrder.filter(id=>!order.includes(id))], hidden:uniqueAllowed(value.hidden, permitted), pins:pins.slice(0,MAX_PINS)};
}
function load() {
  const saved = hub.db(KEY,null);
  if (saved?.version===1) return normalize(saved);
  const old = api.state?.()?.dashboardPrefs;
  const map = x => legacySectionIds[x];
  // Carry older hide choices forward but retain the new, mobile-first section order by default.
  return normalize({hidden:Array.isArray(old?.hidden)?old.hidden.map(map).filter(Boolean):[]});
}
function clone(prefs) {return {...prefs,order:[...prefs.order],hidden:[...prefs.hidden],pins:[...prefs.pins]};}
function move(rows,id,step) {
  const copy=[...rows], idx=copy.indexOf(id), to=idx+step;
  if (idx!==-1 && (step===1||step===-1) && to>=0 && to<copy.length) [copy[idx],copy[to]]=[copy[to],copy[idx]];
  return copy;
}
function priority(ids) {
  const prefs=load();
  const allowed=Array.isArray(ids)?new Set(ids):null;
  return allowed?prefs.pins.filter(id=>allowed.has(id)):prefs.pins;
}
function format(x) {
  if (x==null || !Number.isFinite(Number(x))) return '—';
  return new Intl.NumberFormat(document.documentElement.lang==='en'?'en-GB':'bn-BD',{maximumFractionDigits:2}).format(Number(x));
}
function currencyValue(amount,currency) {
  if (amount==null || !/^[A-Z]{3}$/.test(currency)) return '—';
  return format(amount)+' '+currency;
}
function monthValue() {
  const value = api.ui()?.month;
  const camel = String(value || '');
  return /^\d{4}-(?:0[1-9]|1[0-2])$/.test(camel) ? camel : (api.todayDate?.() || new Date().toISOString().slice(0,10)).slice(0,7);
}
function monthCaption(month) {
  const d=new Date(month+'-15T12:00:00');
  return new Intl.DateTimeFormat(document.documentElement.lang==='en'?'en-GB':'bn-BD',{month:'long',year:'numeric'}).format(d);
}
const iconSvg = (id) => '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+({
  settings:'<path d="M4 6h16M4 12h16M4 18h16"/><path d="M8 3v6m8 0v6m-6 0v6"/>',
  attendance:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4m8-4v4m-7 8 2 2 4-4"/>'
}[id]||'')+'</svg>';
function validCurrency(s, fallback='SAR'){return /^[A-Z]{3}$/.test(String(s||''))?String(s):fallback;}
function summary(month) {
  const old=api.totals?.(month) || {};
  const manualCurrency=validCurrency(api.state?.()?.profile?.currency);
  let report;
  try {report=window.HisabAttendance16?.summary?.(month);} catch(err){console.warn('Attendance could not be summarized',err);}
  if(report&&typeof report==='object'){
    const manualCode=validCurrency(report.manualCurrency,manualCurrency);
    const foreignAmount=manualCode!=='SAR'&&Number.isFinite(Number(report.manualEarnings??report.manualPay))?Number(report.manualEarnings??report.manualPay):0;
    return {
      hours:report.hours??report.recordedHours??null,
      days:report.days??report.recordedDays??null,
      plannedHours:report.plannedHours??null,
      plannedDays:report.plannedDays??null,
      earnings:report.earnings??report.earnedSAR??null,
      currency:'SAR',
      foreignAmount,manualCode,
      enabled:report.enabled===true,
      available:true,
      autoDays:report.autoDays??0
    };
  }
  return {hours:old.hours??null,days:Number(old.present||0)+Number(old.half||0)*.5,
    plannedHours:null,plannedDays:null,earnings:old.salary??null,currency:manualCurrency,enabled:false,available:false,autoDays:0,foreignAmount:0};
}
function attendanceCard(host) {
  let node=host.querySelector('.hp21-attendance-home');
  if(!node){node=document.createElement('section');node.className='hp21-card hp21-attendance-home';node.dataset.hisab15='';host.append(node);}
  const month=monthValue(),s=summary(month);
  const cells=[
    [t('রেকর্ড করা ঘণ্টা','Recorded hours'),format(s.hours)],
    [t('রেকর্ড করা কর্মদিবস','Recorded days worked'),format(s.days)],
    [t('বাকি নির্ধারিত ঘণ্টা','Upcoming planned hours'),s.enabled?format(s.plannedHours):'—'],
    [t('অর্জিত বেতন (হিসাব)','Estimated earned pay'),currencyValue(s.earnings,s.currency)]
  ];
  const fields=cells.map(([label,value])=>'<div><dt>'+e(label)+'</dt><dd>'+e(value)+'</dd></div>').join('');
  const plan=s.enabled && s.plannedDays!=null?'<p class="hp21-data-note">'+e(t('সামনে নির্ধারিত কর্মদিবস: ','Upcoming planned days: ')+format(s.plannedDays))+'</p>':'';
  const foreign=s.foreignAmount?'<p class="hp21-data-note">'+e(t('অন্য মুদ্রায় হাতে-লেখা হিসাব: ','Manual pay in another currency: ')+currencyValue(s.foreignAmount,s.manualCode))+'</p>':'';
  const basis=s.enabled?t('হাতে লেখা ও স্বয়ংক্রিয় হাজিরা মিলিয়ে প্রকৃত রেকর্ড। ভবিষ্যৎ পরিকল্পনা অর্জিত বেতনে যোগ হয়নি।','Recorded manual and automatic attendance. Future planned hours do not count as earned pay.')
    :t('হাতে লেখা হাজিরার রেকর্ড। সময়সূচি চালু করলে ভবিষ্যতের কর্মঘণ্টাও দেখা যাবে।','Based on recorded attendance. Enable a schedule to see future planned hours.');
  const autoRoute = featureList().some(f=>f.id==='autoattendance');
  const openAttr=autoRoute?' data-hp20-open="autoattendance"':' data-nav="attendance"';
  node.innerHTML='<header class="hp21-card-head"><span class="hp21-icon">'+iconSvg('attendance')+'</span><div><p>'+e(monthCaption(month))+'</p><h2>'+e(t(...sections.auto))+'</h2></div></header><dl class="hp21-stat-grid">'+fields+'</dl>'+plan+foreign+'<p class="hp21-data-note">'+e(basis)+'</p><button type="button" class="hp21-plain-button"'+openAttr+'>'+e(autoRoute?t('সময় ও হাজিরা দেখুন','View schedule & attendance'):t('হাজিরা দেখুন','View attendance'))+' <span aria-hidden="true">›</span></button>';
  return node;
}
function toolbar(host) {
  let bar=host.querySelector('.hp21-home-toolbar');
  if(!bar){
    bar=document.createElement('div');bar.className='hp21-home-toolbar';bar.dataset.hisab15='';
    host.prepend(bar);
  }
  bar.innerHTML='<span>'+e(t('হোম ড্যাশবোর্ড','Home dashboard'))+'</span><button type="button" data-nav="customize" class="hp21-outline-button">'+iconSvg('settings')+e(t('হোম সাজান','Customize Home'))+'</button>';
  return bar;
}
function identify(node) {
  if(node.matches('.hp16-hero,.welcome-row'))return 'welcome';
  if(node.matches('.hp16-balance,.salary-hero'))return 'wallet';
  if(node.matches('.hp16-summary,.quick-stats'))return 'cashflow';
  if(node.matches('.hp20-entry.hp20-home'))return 'tools';
  if(node.matches('.hp21-attendance-home'))return 'auto';
  if(node.matches('.hp16-graph'))return 'chart';
  if(node.matches('.hp16-quick'))return 'quick';
  if(node.matches('.hp16-section,.hp16-week,.hp16-recent,.home-lower')){
    if(node.querySelector('.hp16-days,[data-nav="attendance"]'))return 'week';
    if(node.querySelector('.hp16-entry,[data-nav="ledger"]')||node.matches('.hp16-recent,.home-lower'))return 'recent';
  }
  return '';
}
function updateTiles(node,prefs) {
  if (!node || typeof hub.renderLinks !== 'function') return;
  const tiles=node.querySelector('.hp20-tiles');
  if (!tiles) return;
  tiles.innerHTML=hub.renderLinks(prefs.pins);
  node.classList.toggle('hp21-no-pins',prefs.pins.length===0);
  if (!prefs.pins.length){
    const help=document.createElement('p');help.className='hp21-data-note';
    help.textContent=t('এখন কোনো টুল পিন করা নেই। হোম সাজান থেকে টুল বাছুন।','No tools pinned. Choose tools in Customize Home.');
    tiles.append(help);
  }
}
function paintHome(root) {
  const host=root.querySelector('.hp16-home');
  if(!host)return;
  const prefs=load(), bar=toolbar(host);
  attendanceCard(host);
  const groups=new Map();
  for(const element of Array.from(host.children)){
    const key=identify(element);if(!key)continue;
    element.dataset.hp21Section=key;
    element.toggleAttribute('hidden',prefs.hidden.includes(key));
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(element);
  }
  updateTiles(groups.get('tools')?.[0],prefs);
  if(host.firstElementChild!==bar)host.prepend(bar);
  // Group known blocks in the configured order; any unknown blocks remain visible and untouched.
  for(const key of prefs.order)for(const node of groups.get(key)||[])host.append(node);
}
let draft=null,lastView='',tip='';
const arrayAt=(rows, id)=>rows.indexOf(id);
function arrows(scope,id,index,length,caption) {
  const upLabel=t('উপরে নিন: ','Move up: ')+caption,downLabel=t('নিচে নিন: ','Move down: ')+caption;
  const btn=(delta,txt,symbol,disabled)=>'<button class="hp21-move-btn" type="button" data-hp21-move="'+scope+':'+e(id)+':'+delta+'" aria-label="'+e(txt)+'" title="'+e(txt)+'"'+(disabled?' disabled':'')+'>'+symbol+'</button>';
  return '<div class="hp21-row-move">'+btn(-1,upLabel,'↑',index===0)+btn(1,downLabel,'↓',index===length-1)+'</div>';
}
function setup(root, focusId) {
  if(!draft) draft=clone(load());
  const features=featureList(), map=new Map(features.map(f=>[f.id,f]));
  const items=draft.order.map((id,i)=>'<li><label class="hp21-toggle"><input type="checkbox" data-hp21-section-toggle="'+e(id)+'"'+(draft.hidden.includes(id)?'':' checked')+'><span>'+e(t(...sections[id]))+'</span></label>'+arrows('section',id,i,draft.order.length,t(...sections[id]))+'</li>').join('');
  const pinOrder=draft.pins.map((id,i)=>'<li><strong>'+e(t(...(map.get(id)?.title||[id,id])))+'</strong>'+arrows('pin',id,i,draft.pins.length,t(...(map.get(id)?.title||[id,id])))+'</li>').join('');
  const pinList=features.map(f=>'<label class="hp21-toggle"><input type="checkbox" data-hp21-pin-toggle="'+e(f.id)+'"'+(draft.pins.includes(f.id)?' checked':'')+'><span>'+e(t(...f.title))+'</span></label>').join('');
  root.innerHTML='<section class="hp21-config" data-hisab15 data-hp21-config><header class="hp21-config-head"><a href="#" data-hp21-home class="hp21-plain-button">‹ '+e(t('হোমে ফিরুন','Back to Home'))+'</a><span class="hp20-kicker">HISAB PRO · 016</span><h1>'+e(t('নিজের মতো হোম সাজান','Make Home yours'))+'</h1><p>'+e(t('কোন কার্ড দেখবেন, কোথায় থাকবে, আর কোন টুল আগে আসবে তা ঠিক করুন। পরিবর্তনে আপনার হিসাব বদলাবে না।','Choose which cards to show, their order, and the tools to keep closest. Your records do not change.'))+'</p></header><form id="hp21-dashboard-form"><fieldset class="hp21-card"><legend>'+e(t('হোমের অংশগুলো','Home sections'))+'</legend><p class="hp21-data-note">'+e(t('টিক সরালে অংশটি হোম থেকে লুকাবে। তীর দিয়ে উপরে বা নিচে নিন।','Uncheck a section to hide it on Home. Use arrows to move it up or down.'))+'</p><ol class="hp21-controls-list">'+items+'</ol></fieldset><fieldset class="hp21-card"><legend>'+e(t('অগ্রাধিকার টুলস','Priority tools'))+'</legend><p class="hp21-data-note">'+e(t('সর্বোচ্চ ৩টি টুল পিন করুন। সব টুল মেনু থেকেই পাওয়া যাবে।','Pin up to 3 tools. Every tool remains available from the menu.'))+'</p><ol class="hp21-controls-list hp21-pins-order">'+(pinOrder||'<li>'+e(t('কোনো টুল পিন করা নেই।','No pinned tools.'))+'</li>')+'</ol><div class="hp21-pick-grid">'+pinList+'</div></fieldset><p class="hp21-config-status" role="status" aria-live="polite">'+e(tip)+'</p><div class="hp21-config-actions"><button type="submit" class="hp21-save-btn">'+e(t('সাজানো সেভ করুন','Save arrangement'))+'</button><button type="button" class="hp21-outline-button" data-hp21-reset>'+e(t('আগের মতো করুন','Restore defaults'))+'</button></div></form></section>';
  if(focusId)Array.from(root.querySelectorAll('[data-hp21-move],[data-hp21-pin-toggle],[data-hp21-reset]')).find(el=>!el.disabled&&[el.dataset.hp21Move,el.dataset.hp21PinToggle,el.hasAttribute('data-hp21-reset')?'reset':null].includes(focusId))?.focus({preventScroll:true});
}
function status(text) {
  tip=text;const live=main()?.querySelector('.hp21-config-status');if(live)live.textContent=text;
}
function paint() {
  const root=main();if(!root)return;
  const view=api.ui()?.view;
  if(view!=='customize'&&lastView==='customize'){draft=null;tip='';}
  lastView=view;
  // On feature overlays, the hub may leave api.ui().view set to its underlying Home or Settings.
  if(root.querySelector('[data-hp20-screen]'))return;
  if (view==='home') paintHome(root);
  else if(view==='customize') setup(root);
  else if(view==='settings'&&!root.querySelector('.hp21-settings-link')){
    const node=document.createElement('div');node.className='hp21-settings-link';node.dataset.hisab15='';
    node.innerHTML='<button data-nav="customize" type="button" class="hp21-outline-button">'+iconSvg('settings')+e(t('হোম ড্যাশবোর্ড সাজান','Customize Home dashboard'))+'</button>';
    const target=root.querySelector('.hp19-language')||root.querySelector('.page-heading');
    if(target)target.after(node);else root.prepend(node);
  }
}
const previous=hook.onRender;
hook.onRender=function(...args){const result=previous?.apply(this,args);paint();return result;};
document.addEventListener('click',event=>{
  const b=event.target.closest?.('[data-hp21-move],[data-hp21-reset],[data-hp21-home]');
  if(!b||api.ui()?.view!=='customize'||!b.closest('[data-hp21-config]'))return;
  event.preventDefault();
  event.stopPropagation();
  if (b.hasAttribute('data-hp21-home')){api.navigate('home');return;}
  if (b.hasAttribute('data-hp21-reset')){
    draft=normalize({});tip=t('ডিফল্ট সাজানো প্রস্তুত। সেভ করলে হোমে লাগবে।','Defaults restored in this preview. Save to apply them to Home.');
    setup(main(),'reset');return;
  }
  const [scope,id,delta]=b.dataset.hp21Move.split(':');
  if(scope==='section')draft.order=move(draft.order,id,Number(delta));
  if(scope==='pin')draft.pins=move(draft.pins,id,Number(delta));
  const list=scope==='pin'?draft.pins:draft.order;
  const index=arrayAt(list,id), direction=Number(delta);
  const sameAvailable=(direction===-1&&index>0)||(direction===1&&index<list.length-1);
  setup(main(),sameAvailable?b.dataset.hp21Move:[scope,id,-direction].join(':'));
},true);
document.addEventListener('change',event=>{
  if(!draft||api.ui()?.view!=='customize')return;
  const input=event.target;
  if(!input.closest?.('#hp21-dashboard-form'))return;
  if(input.hasAttribute('data-hp21-section-toggle')){
    const id=input.dataset.hp21SectionToggle;
    if(input.checked)draft.hidden=draft.hidden.filter(x=>x!==id);
    else if(!draft.hidden.includes(id))draft.hidden.push(id);
  } else if(input.hasAttribute('data-hp21-pin-toggle')){
    const id=input.dataset.hp21PinToggle;
    if(!input.checked)draft.pins=draft.pins.filter(x=>x!==id);
    else if(!draft.pins.includes(id)){
      if(draft.pins.length>=MAX_PINS){
        input.checked=false;
        status(t('আগে একটি পিন সরান, তারপর নতুন টুলটি বাছুন।','Unpin one tool before selecting another.'));
        return;
      }
      draft.pins.push(id);
    }
    tip='';setup(main(),id);
  }
});
document.addEventListener('submit',event=>{
  if(event.target.id!=='hp21-dashboard-form'||api.ui()?.view!=='customize'||!draft)return;
  event.preventDefault();
  try{
    hub.save(KEY,normalize(draft));
    draft=null;tip='';
    api.navigate('home');
    api.toast?.(t('হোমের সাজানো সেভ হয়েছে।','Home arrangement saved.'));
  }catch(err){
    status(t('সাজানো সেভ করা যায়নি। আবার চেষ্টা করুন।','Could not save the arrangement. Try again.'));
    console.warn(err);
  }
});
window.HisabDashboard16={priority, getPreferences:()=>clone(load()), normalize, move, summary};
paint();
})();
