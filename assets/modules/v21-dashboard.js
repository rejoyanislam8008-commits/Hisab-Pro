/* Hisab Pro 018 — ordered Home sections, dashboard tools and opt-in Mess totals. */
(() => {
'use strict';
const api = window.HisabProAPI, hook = window.HisabProV17, hub = window.Hisab15;
if (!api || !hook || !hub) return;
const KEY = 'dashboard-016', MAX_TOOLS = 128;
const t = (bn, en) => window.HisabLanguage14?.t?.(bn, en) ?? bn;
const e = hub.esc;
const sections = {
  welcome:['অভিবাদন ও ঘড়ি','Greeting & clock'],
  wallet:['ওয়ালেট ব্যালেন্স','Wallet balance'],
  cashflow:['মাসের আয় ও খরচ','Monthly income & expenses'],
  rentSummary:['মেসের ভাড়ার সারাংশ','Mess rent summary'],
  auto:['কাজ ও হাজিরার সারাংশ','Work & attendance summary'],
  week:['সাপ্তাহিক হাজিরা','Weekly attendance'],
  recent:['সাম্প্রতিক লেনদেন','Recent transactions'],
  quick:['দ্রুত শর্টকাট','Quick shortcuts'],
  chart:['ছয় মাসের চার্ট','Six-month chart']
};
const defaultOrder = Object.keys(sections);
const legacyInitial = ['rent','planner','autoattendance'];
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
  ['privacy','অ্যাপ লক','App lock'],
  ['quickhisab','দ্রুত হিসাব','Quick Hisab']
];
const FEATURE_ID = /^[a-z][a-z0-9_-]{0,59}$/;
const coreTools = [
  ['ledger','আয়–ব্যয়ের খাতা','Income & expense ledger','◈'],
  ['wallets','ওয়ালেট ও ট্রান্সফার','Wallets & transfers','▤'],
  ['attendance','হাজিরা ও বেতন','Attendance & salary','✓'],
  ['goals','সঞ্চয় ও লক্ষ্য','Savings goals','◎'],
  ['debts','ধার–দেনা','Debts & loans','↔'],
  ['bills','পুরোনো মাসিক বিল','Original monthly bills','▣'],
  ['budget','বাজেট','Budget','▥'],
  ['calculator','ক্যালকুলেটর','Calculator','＋'],
  ['reports','পুরোনো রিপোর্ট','Original reports','▥'],
  ['market','বাজারের তালিকা','Shopping list','♧'],
  ['find','লেনদেন খুঁজুন','Find transactions','⌕'],
  ['backup','পুরোনো ব্যাকআপ','Original backup','↓'],
  ['familyhub','পরিবার ও নিয়মিত খরচ','Family & recurring costs','♡'],
  ['jobmanager','চাকরি ও অগ্রিম','Jobs & advances','▤'],
  ['business','ব্যবসা ও ইনভয়েস','Business & invoices','▣'],
  ['prayer','নামাজের সময়','Prayer times','◷'],
  ['settings','সেটিংস','Settings','⚙'],
  ['customize','হোম সাজান','Customize Home','☷'],
  ['notifications','নোটিফিকেশন','Notifications','◌','notifications']
];
function featureList() {
  const listed = typeof hub.listFeatures === 'function' ? hub.listFeatures() : null;
  const source = Array.isArray(listed) ? listed : fallbackFeatures.map(([id,bn,en])=>({id,title:[bn,en]}));
  return source.filter(x=>x&&FEATURE_ID.test(x.id)&&Array.isArray(x.title)&&x.title.length===2&&x.title.every(y=>typeof y==='string')&&x.id!=='dashboard'&&!x.id.startsWith('core-'));
}
function toolCatalog() {
  return [...featureList(),...coreTools.map(([route,bn,en,glyph,action])=>({id:'core-'+route,route,glyph,action,title:[bn,en]}))];
}
const main = () => document.getElementById('app-main');
function uniqueAllowed(value, allowed) {
  return Array.isArray(value) ? [...new Set(value.filter(x=>typeof x==='string'&&allowed.has(x)))] : [];
}
function uniqueTools(value) {
  return Array.isArray(value)?[...new Set(value.filter(x=>typeof x==='string'&&FEATURE_ID.test(x)))].slice(0,MAX_TOOLS):[];
}
function normalize(input, available=toolCatalog().map(f=>f.id)) {
  const value = input && typeof input==='object' ? input : {};
  const permitted = new Set(defaultOrder);
  const order = uniqueAllowed(value.order, permitted);
  const hidden = uniqueAllowed(value.hidden, permitted);
  // Rent figures are opt-in on Home; an old version cannot have opted in.
  if(value.version!==2&&value.version!==3&&!hidden.includes('rentSummary'))hidden.push('rentSummary');
  const rawPins=uniqueTools(value.pins);
  const older=value.version!==3, current=value.version===2||!older;
  const oldVisible=current?uniqueTools(value.visibleTools):rawPins.slice();
  const sameDefaults=oldVisible.length===legacyInitial.length&&legacyInitial.every(id=>oldVisible.includes(id)&&rawPins.includes(id));
  const visibleTools=older&&(sameDefaults||(Array.isArray(value.hidden)&&value.hidden.includes('tools')))?[]:oldVisible;
  const toolOrder=uniqueTools(current?value.toolOrder:rawPins);
  for(const id of uniqueTools([...visibleTools,...rawPins,...available]))if(!toolOrder.includes(id)&&toolOrder.length<MAX_TOOLS)toolOrder.push(id);
  return {version:3,order:[...order,...defaultOrder.filter(id=>!order.includes(id))],hidden,
    pins:rawPins.filter(id=>visibleTools.includes(id)),visibleTools,toolOrder};
}
function load() {
  const saved = hub.db(KEY,null);
  if (saved?.version===1 || saved?.version===2 || saved?.version===3) return normalize(saved);
  const old = api.state?.()?.dashboardPrefs;
  const map = x => legacySectionIds[x];
  const oldOrder=Array.isArray(old?.order)&&old.order.join(',')!=='wallets,cashflow,budget,shortcuts,recent'?old.order:[];
  return normalize({
    order:oldOrder.map(map).filter(Boolean),
    hidden:Array.isArray(old?.hidden)?old.hidden.map(map).filter(Boolean):[]
  });
}
function clone(prefs) {return {...prefs,order:[...prefs.order],hidden:[...prefs.hidden],pins:[...prefs.pins],visibleTools:[...prefs.visibleTools],toolOrder:[...prefs.toolOrder]};}
function move(rows,id,step) {
  const copy=[...rows], idx=copy.indexOf(id), to=idx+step;
  if (idx!==-1 && (step===1||step===-1) && to>=0 && to<copy.length) [copy[idx],copy[to]]=[copy[to],copy[idx]];
  return copy;
}
function orderedTools(prefs,available,homeOnly=false) {
  const allowed=new Set(available),shown=new Set(prefs.visibleTools),pinned=new Set(prefs.pins);
  const ordered=prefs.toolOrder.filter(id=>allowed.has(id)&&(!homeOnly||shown.has(id)));
  return [...ordered.filter(id=>pinned.has(id)),...ordered.filter(id=>!pinned.has(id))];
}
function reorderTool(prefs,id,step,available) {
  if(step!==1&&step!==-1)return prefs.toolOrder;
  const belongs=prefs.pins.includes(id),group=orderedTools(prefs,available).filter(x=>prefs.pins.includes(x)===belongs);
  const i=group.indexOf(id);if(i<0||i+step<0||i+step>=group.length)return prefs.toolOrder;
  const other=group[i+step],list=prefs.toolOrder.slice(),a=list.indexOf(id),b=list.indexOf(other);
  [list[a],list[b]]=[list[b],list[a]];return list;
}
function priority(ids) { return orderedTools(load(),Array.isArray(ids)?ids:toolCatalog().map(x=>x.id),true); }
function orderTools(ids) { return orderedTools(load(),Array.isArray(ids)?ids:toolCatalog().map(x=>x.id)); }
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
  rent:'<path d="m3 10 9-7 9 7M5 9v12h14V9M10 21v-7h4v7"/>',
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
function readRent(month) {
  if(typeof window.HisabRent15?.summary!=='function')return null;
  let r;
  try{r=window.HisabRent15.summary(month);}catch(err){console.warn('Mess could not be summarized',err);return null;}
  if(!r||r.currency!=='SAR'||(r.month&&r.month!==month)) return null;
  const valid=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0?x:null;
  return {resident:valid(r.assignedResidents),charged:valid(r.charged),paid:valid(r.paid),outstanding:valid(r.outstanding),credit:valid(r.credit),prior:valid(r.priorOutstanding)};
}
function rentCard(host) {
  let node=host.querySelector('.hp21-rent-home');
  if(!node){node=document.createElement('section');node.className='hp21-card hp21-rent-home';node.dataset.hisab15='';host.append(node);}
  const month=monthValue(),r=readRent(month);
  const cells=r?[
    [t('ভাড়া ধরা হয়েছে যাঁদের','Residents with rent'),format(r.resident)],
    [t('মাসের ধার্য ভাড়া','Rent charged'),currencyValue(r.charged,'SAR')],
    [t('এই মাসের ভাড়ায় জমা','Payments against this month'),currencyValue(r.paid,'SAR')],
    [t('বাকি ভাড়া','Outstanding rent'),currencyValue(r.outstanding,'SAR')]
  ]:[];
  const fields=cells.map(([label,value])=>'<div><dt>'+e(label)+'</dt><dd>'+e(value)+'</dd></div>').join('');
  const tails=r?[
    ...(r.credit>0?[t('বাড়তি জমা: ','Credit: ')+currencyValue(r.credit,'SAR')]:[]),
    ...(r.prior>0?[t('আগের মাসের বাকি: ','Prior months outstanding: ')+currencyValue(r.prior,'SAR')]:[])
  ]:[];
  const hasRent=featureList().some(f=>f.id==='rent');
  node.innerHTML='<header class="hp21-card-head"><span class="hp21-icon">'+iconSvg('rent')+'</span><div><p>'+e(monthCaption(month))+'</p><h2>'+e(t(...sections.rentSummary))+'</h2></div></header>'+
    (r?'<dl class="hp21-stat-grid">'+fields+'</dl><p class="hp21-data-note">'+e(t('নির্বাচিত ভাড়ার মাসের হিসাবে; ওয়ালেট বা নগদপ্রবাহ নয়।','For the selected rent month; not a wallet balance or a cash-flow total.'))+'</p>':
      '<p class="hp21-data-note">'+e(t('এই মাসের মেস হিসাব এখন দেখা যাচ্ছে না।','Mess figures for this month are not available.'))+'</p>')+
    tails.map(x=>'<p class="hp21-data-note">'+e(x)+'</p>').join('')+
    (hasRent?'<button type="button" class="hp21-plain-button" data-hp20-open="rent">'+e(t('মেসের হিসাব খুলুন','Open Mess accounts'))+' <span aria-hidden="true">›</span></button>':'');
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
  if(node.matches('.hp21-attendance-home'))return 'auto';
  if(node.matches('.hp21-rent-home'))return 'rentSummary';
  if(node.matches('.hp16-graph'))return 'chart';
  if(node.matches('.hp16-quick'))return 'quick';
  if(node.matches('.hp16-section,.hp16-week,.hp16-recent,.home-lower')){
    if(node.querySelector('.hp16-days,[data-nav="attendance"]'))return 'week';
    if(node.querySelector('.hp16-entry,[data-nav="ledger"]')||node.matches('.hp16-recent,.home-lower'))return 'recent';
  }
  return '';
}
function tile(tool) {
  if(!tool)return '';
  if(!tool.route)return typeof hub.renderLinks==='function'?hub.renderLinks([tool.id]):'';
  return '<button type="button" class="hp20-tile" '+(tool.action?'data-action="'+e(tool.action)+'"':'data-nav="'+e(tool.route)+'"')+'><span class="hp20-tile-icon hp21-old-glyph" aria-hidden="true">'+e(tool.glyph)+'</span><span class="hp20-tile-copy"><b>'+e(t(...tool.title))+'</b></span></button>';
}
function renderAllTools() {
  const catalog=toolCatalog(),map=new Map(catalog.map(f=>[f.id,f]));
  return orderedTools(load(),[...map.keys()]).map(id=>tile(map.get(id))).join('');
}
const controlsSvg='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18m-12 0v11"/></svg>';
const previewSymbols={
  ledger:'<path d="M4 5h16v15H4zM4 10h16M9 5v15M12 14h5m-5 3h5"/>',
  wallets:'<path d="M20 8H5a2 2 0 0 1 0-4h13M3 7v12a1 1 0 0 0 1 1h16V8m0 5h-5a2 2 0 0 0 0 4h5m-5-2h.01"/>',
  attendance:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4m8-4v4m-7 8 2 2 4-4"/>',
  goals:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  calculator:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8m-8 5h2m4 0h2m-8 4h2m4 0h2"/>',
  reports:'<path d="M5 3h9l5 5v13H5zM13 3v6h6m-10 4h6m-6 4h6"/>',
  find:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
  prayer:'<path d="M19 14A7 7 0 0 1 10 5a8 8 0 1 0 9 9zM19 4v5m-2.5-2.5h5"/>',
  notifications:'<path d="M18 10a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6zm-8 9a2 2 0 0 0 4 0"/>'
};
const corePreviewIcon=id=>previewSymbols[id]?'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+previewSymbols[id]+'</svg>':controlsSvg;
const pinSvg='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m15 3 6 6-3 1-3 4v3l-2 2-4-4-5 5m5-5-4-4 2-2h3l4-3z"/></svg>';
function activeTool(root) {
  const route=root.querySelector('[data-hp20-feature]')?.dataset.hp20Feature;
  if(route)return toolCatalog().find(x=>x.id===route);
  return toolCatalog().find(x=>x.id==='core-'+api.ui()?.view&&!x.action&&x.route!=='customize');
}
function decorate(root){
  if(!root)return;
  const tool=activeTool(root);
  const selector='[data-hp25-feature-actions]';
  const existing=root.querySelector(selector);
  if(!tool){existing?.remove();return;}
  const feature=root.querySelector('[data-hp20-feature]');
  const anchor=feature?feature.querySelector('.hp20-screen-head'):root.querySelector('.page-heading,.hp25-wallet-hero,.v12-page-head,.hp15-business-banner');
  const prefs=load(),shown=prefs.visibleTools.includes(tool.id),pinned=prefs.pins.includes(tool.id);
  const toolsName=t('ড্যাশবোর্ডে দেখান','Show on dashboard');
  const wrap=existing||document.createElement('div');
  wrap.dataset.hp25FeatureActions=tool.id;wrap.dataset.hisab15='';
  const key=tool.id+':'+shown+':'+pinned+':'+document.documentElement.lang;
  if(existing?.dataset.hp25State===key)return;
  wrap.dataset.hp25State=key;
  wrap.innerHTML='<button type="button" data-hp25-set="show" aria-pressed="'+shown+'">'+controlsSvg+e(shown?t('ড্যাশবোর্ড থেকে লুকান','Hide from dashboard'):toolsName)+'</button>'
    +'<button type="button" data-hp25-set="pin" aria-pressed="'+pinned+'">'+pinSvg+e(pinned?t('পিন খুলুন','Unpin'):t('উপরে পিন করুন','Pin to top'))+'</button>';
  if(!existing){if(anchor)anchor.after(wrap);else root.prepend(wrap);}
}
function nextAlarm(){
  try{
    const a=window.HisabPersonalAlarm?.getNext?.();
    return a&&Number.isSafeInteger(a.when)&&a.when>Date.now()&&typeof a.label==='string'?a:null;
  }catch{return null;}
}
function countdown(when,now=Date.now(),lang=document.documentElement.lang){
  const rem=Math.max(0,Math.ceil((when-now)/1000));
  const fmt=new Intl.NumberFormat(lang==='en'?'en-GB':'bn-BD',{minimumIntegerDigits:2,useGrouping:false});
  return [Math.floor(rem/3600),Math.floor(rem/60)%60,rem%60].map(n=>fmt.format(n)).join(':');
}
function describe(tool,month,alarm,prefs){
  if(tool.id==='alarms')return alarm?[t('পরের অ্যালার্ম','Next alarm')+' · '+alarm.label, countdown(alarm.when)]:[t('সক্রিয় অ্যালার্ম নেই','No active alarm registered')];
  if(tool.id==='rent'&&!prefs.hidden.includes('rentSummary')){
    const r=readRent(month);
    if(r?.outstanding!=null)return [monthCaption(month),t('বাকি ভাড়া: ','Rent due: ')+currencyValue(r.outstanding,'SAR')];
  }
  if(tool.id==='autoattendance'||tool.id==='core-attendance'){
    const s=summary(month);
    if(s.hours!=null)return [monthCaption(month),format(s.hours)+' '+t('ঘণ্টা রেকর্ড হয়েছে','hours recorded')];
  }
  if(tool.id==='core-wallets'){
    const rows=Array.isArray(api.state?.()?.wallets)?api.state().wallets:[];
    return [t('মুদ্রাভিত্তিক ব্যালেন্স ও ট্রান্সফার','Currency balances and transfers'),format(rows.length)+' '+t('ওয়ালেট','wallets')];
  }
  return [tool.summary?t(...tool.summary):t('টুলটি খুলুন','Open this tool')];
}
let previewTimer=0, lastAlarmCheck=0, observedAlarm=null, alarmKnown=false;
function drawAlarmPreview(){
  const copy=main()?.querySelector('[data-hp25-alarm-label]'),counter=main()?.querySelector('[data-hp25-alarm-count]');
  if(!counter||!copy||document.hidden)return;
  const now=Date.now();
  if(!alarmKnown||now-lastAlarmCheck>=5000||(observedAlarm?.when<=now)){
    lastAlarmCheck=now;alarmKnown=true;observedAlarm=nextAlarm();
  }
  copy.textContent=observedAlarm?t('পরের অ্যালার্ম','Next alarm')+' · '+observedAlarm.label:t('সক্রিয় অ্যালার্ম নেই','No active alarm registered');
  const stamp=observedAlarm?countdown(observedAlarm.when,now):'';
  if(counter.textContent!==stamp)counter.textContent=stamp;
  counter.hidden=!observedAlarm;
}
function previewGroup(host,prefs,bar){
  host.querySelector('.hp25-previews')?.remove();
  clearInterval(previewTimer);previewTimer=0;
  const map=new Map(toolCatalog().map(x=>[x.id,x])),visible=orderedTools(prefs,[...map.keys()],true);
  if(!visible.length)return;
  const month=monthValue(),clock=visible.includes('alarms');
  const cards=document.createElement('section');cards.className='hp25-previews';cards.dataset.hisab15='';
  cards.setAttribute('aria-label',t('আপনার রাখা ড্যাশবোর্ড কার্ড','Your dashboard cards'));
  cards.innerHTML=visible.map(id=>{
    const tool=map.get(id),title=e(t(...tool.title)),isAlarm=id==='alarms',a=describe(tool,month,null,prefs);
    const route=tool.action?'data-action="'+e(tool.action)+'"':tool.route?'data-nav="'+e(tool.route)+'"':'data-hp20-open="'+e(id)+'"';
    return '<button class="hp25-preview" type="button" '+route+'><span class="hp25-preview-icon">'+
      (tool.route?corePreviewIcon(tool.route):hub.icon(id))+'</span><span class="hp25-preview-copy"><b>'+title+'</b><small'+(isAlarm?' data-hp25-alarm-label':'')+'>'+e(a[0])+'</small>'+
      (isAlarm?'<span class="hp25-preview-clock" aria-live="off" data-hp25-alarm-count hidden></span>':(a[1]?'<strong>'+e(a[1])+'</strong>':''))+'</span><span class="hp25-preview-tail" aria-hidden="true">'+(prefs.pins.includes(id)?pinSvg:'›')+'</span></button>';
  }).join('');
  bar.after(cards);
  if(clock){drawAlarmPreview();previewTimer=window.setInterval(drawAlarmPreview,1000);}
}
window.addEventListener('hisab:personal-alarm-changed',()=>{alarmKnown=false;drawAlarmPreview();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){alarmKnown=false;drawAlarmPreview();}});
function paintHome(root) {
  const host=root.querySelector('.hp16-home');
  if(!host)return;
  const prefs=load(), bar=toolbar(host);
  attendanceCard(host);
  if(!prefs.hidden.includes('rentSummary'))rentCard(host);
  const groups=new Map();
  for(const element of Array.from(host.children)){
    const key=identify(element);if(!key)continue;
    element.dataset.hp21Section=key;
    element.toggleAttribute('hidden',prefs.hidden.includes(key));
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(element);
  }
  if(host.firstElementChild!==bar)host.prepend(bar);
  // Group known blocks in the configured order; any unknown blocks remain visible and untouched.
  for(const key of prefs.order)for(const node of groups.get(key)||[])host.append(node);
  previewGroup(host,prefs,bar);
}
let draft=null,lastView='',tip='',filter='';
const arrayAt=(rows, id)=>rows.indexOf(id);
function arrows(scope,id,index,length,caption) {
  const upLabel=t('উপরে নিন: ','Move up: ')+caption,downLabel=t('নিচে নিন: ','Move down: ')+caption;
  const btn=(delta,txt,symbol,disabled)=>'<button class="hp21-move-btn" type="button" data-hp21-move="'+scope+':'+e(id)+':'+delta+'" aria-label="'+e(txt)+'" title="'+e(txt)+'"'+(disabled?' disabled':'')+'>'+symbol+'</button>';
  return '<div class="hp21-row-move">'+btn(-1,upLabel,'↑',index===0)+btn(1,downLabel,'↓',index===length-1)+'</div>';
}
function applyFilter(root,query) {
  filter=String(query||'').slice(0,100);
  const q=filter.trim().toLocaleLowerCase(),list=root.querySelector('.hp21-all-tools');
  if(!list)return;
  list.classList.toggle('hp21-filtering',!!q);
  let matches=0;
  for(const item of list.querySelectorAll('.hp21-tool-row')){
    const match=!q||String(item.dataset.hp21Search||'').toLocaleLowerCase().includes(q);
    item.hidden=!match;if(match)matches++;
  }
  const empty=root.querySelector('[data-hp21-no-results]');if(empty)empty.hidden=matches!==0;
}
function setup(root, focusId) {
  if(!root)return;
  if(!draft)draft=clone(load());
  const catalog=toolCatalog(),map=new Map(catalog.map(f=>[f.id,f])),available=[...map.keys()];
  const items=draft.order.map((id,i)=>'<li><label class="hp21-toggle"><input type="checkbox" data-hp21-section-toggle="'+e(id)+'"'+(draft.hidden.includes(id)?'':' checked')+'><span>'+e(t(...sections[id]))+'</span></label>'+arrows('section',id,i,draft.order.length,t(...sections[id]))+'</li>').join('');
  const ordered=orderedTools(draft,available),pinned=ordered.filter(id=>draft.pins.includes(id)),unpinned=ordered.filter(id=>!draft.pins.includes(id));
  const pinCaption=t('পিন','Pin'),showCaption=t('দেখান','Show');
  const toolList=ordered.map(id=>{
    const f=map.get(id),caption=t(...f.title),group=draft.pins.includes(id)?pinned:unpinned,shown=draft.visibleTools.includes(id);
    return '<li class="hp21-tool-row" data-hp21-search="'+e(f.title.join(' '))+'"><strong>'+e(caption)+'</strong>'+
      '<div class="hp21-tool-toggles"><label class="hp21-toggle"><input type="checkbox" data-hp21-show-toggle="'+e(id)+'" aria-label="'+e(showCaption+': '+caption)+'"'+(shown?' checked':'')+'><span>'+e(showCaption)+'</span></label>'+
      '<label class="hp21-toggle"><input type="checkbox" data-hp21-pin-toggle="'+e(id)+'" aria-label="'+e(pinCaption+': '+caption)+'"'+(draft.pins.includes(id)?' checked':'')+'><span>'+e(pinCaption)+'</span></label></div>'+
      arrows('tool',id,group.indexOf(id),group.length,caption)+'</li>';
  }).join('');
  root.innerHTML='<section class="hp21-config" data-hisab15 data-hp21-config><header class="hp21-config-head"><a href="#" data-hp21-home class="hp21-plain-button">‹ '+e(t('হোমে ফিরুন','Back to Home'))+'</a><span class="hp20-kicker">HISAB PRO · 020</span><h1>'+e(t('নিজের মতো হোম সাজান','Make Home yours'))+'</h1><p>'+e(t('কার্ড বা টুল সাজালে হিসাব বদলায় না। সেটিংস থেকে এই পেজ সব সময় খুলতে পারবেন।','Rearranging Home does not change your records. You can always reopen this page from Settings.'))+'</p><button type="submit" form="hp21-dashboard-form" class="hp21-save-btn hp21-save-top">'+e(t('সাজানো সেভ করুন','Save arrangement'))+'</button></header>'+
    '<form id="hp21-dashboard-form"><fieldset class="hp21-card"><legend>'+e(t('হোমের অংশগুলো','Home sections'))+'</legend><p class="hp21-data-note">'+e(t('টিক সরালে অংশ লুকাবে। তীর দিয়ে উপর-নিচে নিন। মেসের সারাংশ শুধু চাইলে চালু করুন।','Uncheck to hide a section. Use arrows to move it. Turn on the Mess summary only if you want it.'))+'</p><ol class="hp21-controls-list">'+items+'</ol></fieldset>'+
    '<fieldset class="hp21-card"><legend>'+e(t('হোমে কোন টুল থাকবে','Choose your Home tools'))+'</legend><p class="hp21-data-note">'+e(t('দেখান চালু করলে আলাদা প্রিভিউ কার্ড আসবে। পিন করা কার্ড আগে থাকবে। সব টুল মেনুতে থাকবে।','Show adds a separate preview card. Pinned cards appear first. Every tool remains available in the menu.'))+'</p>'+
    '<label class="hp21-tool-search">'+e(t('টুল খুঁজুন','Find a tool'))+'<input type="search" aria-label="'+e(t('টুল খুঁজুন','Search tools'))+'" data-hp21-filter maxlength="100" value="'+e(filter)+'"></label>'+
    '<ol class="hp21-controls-list hp21-all-tools">'+toolList+'</ol><p class="hp21-data-note" data-hp21-no-results hidden>'+e(t('কোনো টুল মেলেনি।','No matching tools.'))+'</p></fieldset>'+
    '<p class="hp21-config-status" role="status" aria-live="polite">'+e(tip)+'</p><div class="hp21-config-actions"><button type="submit" class="hp21-save-btn">'+e(t('সাজানো সেভ করুন','Save arrangement'))+'</button><button type="button" class="hp21-outline-button" data-hp21-reset>'+e(t('আগের মতো করুন','Restore defaults'))+'</button></div></form></section>';
  applyFilter(root,filter);
  if(focusId)Array.from(root.querySelectorAll('[data-hp21-move],[data-hp21-pin-toggle],[data-hp21-show-toggle],[data-hp21-section-toggle],[data-hp21-reset]')).find(el=>!el.disabled&&[
    el.dataset.hp21Move,el.dataset.hp21PinToggle&&'pin:'+el.dataset.hp21PinToggle,el.dataset.hp21ShowToggle&&'show:'+el.dataset.hp21ShowToggle,
    el.dataset.hp21SectionToggle&&'section:'+el.dataset.hp21SectionToggle,el.hasAttribute('data-hp21-reset')?'reset':null].includes(focusId))?.focus({preventScroll:true});
}
function status(text) {
  tip=text;const live=main()?.querySelector('.hp21-config-status');if(live)live.textContent=text;
}
function paint() {
  const root=main();if(!root)return;
  const view=api.ui()?.view;
  if(view!=='customize'&&lastView==='customize'){draft=null;tip='';filter='';}
  lastView=view;
  // On feature overlays, the hub may leave api.ui().view set to its underlying Home or Settings.
  decorate(root);
  if(view!=='home'||root.querySelector('[data-hp20-screen]')){clearInterval(previewTimer);previewTimer=0;}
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
function changeVisibility(prefs,id,action){
  const next=clone(prefs);
  const set=(arr,on)=>on?(arr.includes(id)?arr:[...arr,id]):arr.filter(x=>x!==id);
  const shown=next.visibleTools.includes(id),pinned=next.pins.includes(id);
  if(action==='show'){
    next.visibleTools=set(next.visibleTools,!shown);
    if(shown)next.pins=set(next.pins,false);
  }else if(action==='pin'){
    next.pins=set(next.pins,!pinned);
    if(!pinned)next.visibleTools=set(next.visibleTools,true);
  }
  return normalize(next);
}
document.addEventListener('click',event=>{
  const btn=event.target.closest?.('[data-hp25-set]'),wrap=btn?.closest('[data-hp25-feature-actions]');
  const root=main(),tool=root&&activeTool(root);
  if(!tool||tool.id!==wrap?.dataset.hp25FeatureActions)return;
  event.preventDefault();event.stopPropagation();
  const action=btn.dataset.hp25Set;
  if(!['show','pin'].includes(action))return;
  try{
    const newPrefs=changeVisibility(load(),tool.id,action);
    hub.save(KEY,newPrefs);
    decorate(root);
    wrap.querySelector('[data-hp25-set="'+action+'"]')?.focus({preventScroll:true});
    api.toast?.(newPrefs.visibleTools.includes(tool.id)?t('ড্যাশবোর্ডে দেখা যাবে।','Visible on dashboard.'):t('ড্যাশবোর্ড থেকে লুকানো হয়েছে।','Hidden from dashboard.'));
  }catch(error){api.toast?.(t('পরিবর্তন সেভ করা যায়নি।','Could not save this change.'));console.warn(error);}
},true);
window.HisabDashboard20={decorate,changeVisibility,countdown};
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
  const available=toolCatalog().map(f=>f.id);
  if(scope==='section')draft.order=move(draft.order,id,Number(delta));
  if(scope==='tool')draft.toolOrder=reorderTool(draft,id,Number(delta),available);
  const list=scope==='tool'?orderedTools(draft,available).filter(x=>draft.pins.includes(x)===draft.pins.includes(id)):draft.order;
  const index=arrayAt(list,id), direction=Number(delta);
  const sameAvailable=(direction===-1&&index>0)||(direction===1&&index<list.length-1);
  setup(main(),sameAvailable?b.dataset.hp21Move:[scope,id,-direction].join(':'));
},true);
document.addEventListener('input',event=>{
  const input=event.target;
  if(!draft||api.ui()?.view!=='customize'||!input.matches?.('[data-hp21-filter]')||!input.closest?.('#hp21-dashboard-form'))return;
  applyFilter(main(),input.value);
});
document.addEventListener('change',event=>{
  if(!draft||api.ui()?.view!=='customize')return;
  const input=event.target;
  if(!input.closest?.('#hp21-dashboard-form'))return;
  if(input.hasAttribute('data-hp21-section-toggle')){
    const id=input.dataset.hp21SectionToggle;
    if(!Object.prototype.hasOwnProperty.call(sections,id))return;
    if(input.checked)draft.hidden=draft.hidden.filter(x=>x!==id);
    else if(!draft.hidden.includes(id))draft.hidden.push(id);
    
  }else if(input.hasAttribute('data-hp21-show-toggle')||input.hasAttribute('data-hp21-pin-toggle')){
    const isPin=input.hasAttribute('data-hp21-pin-toggle'),id=isPin?input.dataset.hp21PinToggle:input.dataset.hp21ShowToggle;
    if(!toolCatalog().some(f=>f.id===id))return;
    const add=(a,k)=>a.includes(k)?a:[...a,k],remove=(a,k)=>a.filter(x=>x!==k);
    if(isPin){
      draft.pins=input.checked?add(draft.pins,id):remove(draft.pins,id);
      if(input.checked)draft.visibleTools=add(draft.visibleTools,id);
    }else{
      draft.visibleTools=input.checked?add(draft.visibleTools,id):remove(draft.visibleTools,id);
      if(!input.checked)draft.pins=remove(draft.pins,id);
    }
    tip='';setup(main(),(isPin?'pin:':'show:')+id);
  }
});
document.addEventListener('submit',event=>{
  if(event.target.id!=='hp21-dashboard-form'||api.ui()?.view!=='customize'||!draft)return;
  event.preventDefault();
  try{
    hub.save(KEY,normalize(draft));
    draft=null;tip='';filter='';
    api.navigate('home');
    api.toast?.(t('হোমের সাজানো সেভ হয়েছে।','Home arrangement saved.'));
  }catch(err){
    status(t('সাজানো সেভ করা যায়নি। আবার চেষ্টা করুন।','Could not save the arrangement. Try again.'));
    console.warn(err);
  }
});
window.HisabDashboard18=window.HisabDashboard16={priority,orderTools,renderAllTools,getPreferences:()=>clone(load()),normalize,move,reorderTool,summary};
paint();
})();
