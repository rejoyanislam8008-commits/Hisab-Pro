/* 019 · Review current visible data before printing; never read finance storage. */
(() => {
'use strict';
const t=(bn,en)=>window.HisabLanguage14?.t?.(bn,en)??(document.documentElement.lang==='en'?en:bn);
const lang=()=>document.documentElement.lang==='en'?'en':'bn';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=(x,max=360)=>typeof x==='string'?x.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'').replace(/\s+/g,' ').trim().slice(0,max):'';
const HIDE='[hidden],[aria-hidden="true"],[inert],.sr-only,.visually-hidden,.hp24-dialog,[data-print-exclude]';
const SKIP='script,style,template,canvas,svg,form,input,textarea,select,button,a,nav,.record-actions,.hp20-actions,[role="button"]';
const MAX_ROWS=500, MAX_TEXT=120000, MAX_COLS=10;
const SUMMARY=['সারাংশ','Summary'], DETAILS=['বিবরণ','Details'], LABEL=['খাত','Item'], AMOUNT=['পরিমাণ','Amount'];
const translated=a=>Array.isArray(a)?t(...a):String(a||'');
const outSection=(title,columns,rows)=>({title:translated(title),columns:columns.map(translated),rows});
const main=()=>document.getElementById('app-main');
let activeDialog=null;

function normalize(input){
  if(!input||typeof input!=='object'||!Array.isArray(input.sections))throw Error('invalid');
  const title=clean(input.title,140);
  if(!title||input.sections.length>50)throw Error('large');
  const context=(Array.isArray(input.context)?input.context:[input.context]).map(x=>clean(x,180)).filter(Boolean).slice(0,6);
  const sections=[];let count=0, chars=title.length+context.join('').length;
  for(const segment of input.sections){
    if(!segment||typeof segment!=='object'||!Array.isArray(segment.rows))continue;
    const header=clean(segment.title,140);
    const columns=Array.isArray(segment.columns)?segment.columns.map(x=>clean(x,80)):null;
    if(columns&&columns.length>MAX_COLS)throw Error('large');
    if(segment.rows.length>MAX_ROWS-count)throw Error('large');
    const rows=[];
    for(const row of segment.rows){
      if(!Array.isArray(row)||row.length===0)continue;
      if(row.length>MAX_COLS||columns?.length&&columns.length!==row.length)throw Error('invalid');
      const cells=row.map(s=>clean(s));
      if(!cells.some(Boolean))continue;
      chars+=cells.join('').length;
      if(chars>MAX_TEXT)throw Error('large');
      rows.push(cells);count++;
    }
    if(rows.length){sections.push({title:header,columns:columns||[],rows});}
  }
  if(!sections.length)throw Error('empty');
  return {title,context,sections};
}
function displayReader(){
  const visibility=new WeakMap();
  function visible(el){
    if(!el||el.nodeType!==1)return false;
    if(visibility.has(el))return visibility.get(el);
    const css=window.getComputedStyle?.(el), folded=el.parentElement?.closest('details:not([open])');
    const summary=folded&&Array.from(folded.children).find(child=>child.tagName==='SUMMARY');
    const ok=!el.matches(HIDE)&&(!folded||summary?.contains(el))
      &&(!css||css.display!=='none'&&css.visibility!=='hidden'&&css.visibility!=='collapse'&&css.opacity!=='0'&&css.contentVisibility!=='hidden')
      &&(!el.parentElement||visible(el.parentElement));
    visibility.set(el,ok);return ok;
  }
  function text(el){
    if(!el||!visible(el))return '';
    function crawl(node,base){
      if(node.nodeType===3)return node.nodeValue||'';
      if(node.nodeType!==1||!visible(node)||(!base&&node.matches(SKIP)))return '';
      return Array.from(node.childNodes,n=>crawl(n,false)).join(' ');
    }
    return clean(crawl(el,true));
  }
  const many=(root,selector)=>Array.from(root?.querySelectorAll(selector)||[]).filter(visible);
  const one=(root,selector)=>root?.querySelector(selector);
  const get=(root,selector)=>text(one(root,selector));
  const selectText=element=>visible(element)&&element.selectedIndex>=0?clean(element.options.item(element.selectedIndex)?.textContent):'';
  return {visible,text,many,one,get,selectText};
}

function buildCapture(view,scope,r,ui) {
  const {text,many,one,get,selectText,visible}=r,sections=[],context=[];
  function add(title,columns,rows){
    const data=rows.filter(row=>row.some(Boolean));
    if(data.length)sections.push(outSection(title,columns,data));
  }
  function map(root,route,selectors){
    return many(root,route).map(row=>selectors.map(p=>typeof p==='function'?p(row):get(row,p))).filter(cells=>cells[0]&&cells.slice(1).some(Boolean));
  }
  const smallDate=(el,sel)=>get(el,sel).split(/\s+·\s+/)[0].trim();
  const moneyOnly=(el,sel)=>get(el,sel).split(/\s+·\s+/)[0].trim();
  const summary=()=>add(SUMMARY,[LABEL,AMOUNT],map(scope,'.summary-pills > .summary-pill',['.label','.value']));
  const ledger=(selector)=>add(['লেনদেন','Transactions'],[['ক্যাটাগরি','Category'],['তারিখ','Date'],AMOUNT],map(scope,selector,['.activity-name',r=>smallDate(r,'.activity-date'),'.activity-amount']));
  const month=get(scope,'.hp20-month > strong,.month-strip > strong,.v13-period > strong');
  const legacyView=scope===main();
  const validMonth=/^\d{4}-(0[1-9]|1[0-2])$/.test(ui?.month||'');
  function fallbackMonth(){
    return validMonth?new Intl.DateTimeFormat(lang()==='en'?'en-GB':'bn-BD',{timeZone:'UTC',month:'long',year:'numeric'})
      .format(new Date(ui.month+'-12T12:00:00Z')):'';
  }
  const monthViews=['home','ledger','attendance','reports','bills','budget','planner','salary','remit'];
  if(monthViews.includes(view)&&(month||legacyView&&fallbackMonth())){
    context.push(t('নির্বাচিত মাস: ','Selected month: ')+(month||fallbackMonth()));
  }
  const labeledGroups=groups=>{
    groups.filter(x=>visible(x)).forEach(group=>{
      const name=get(group,':scope > h3');
      add(name,[['রেকর্ড','Record'],['তারিখ ও ধরন','Date and type'],AMOUNT],
        map(group,':scope > .hp20-grid > article.hp20-card',[':scope > h4',':scope > small',':scope > p']));
    });
  };
  if(view==='home'){
    const wallet=map(scope,'.hp16-home .hp16-balance',['.hp16-balance-label',':scope > strong:not(.hp18-mask)']);
    const flow=map(scope,'.hp16-home .hp16-summary > div',[':scope > span',':scope > strong']);
    const work=map(scope,'.hp21-attendance-home .hp21-stat-grid > div',['dt','dd']);
    add(['ওয়ালেট','Wallet'],[LABEL,AMOUNT],wallet);
    add(['মাসের হিসাব','Monthly overview'],[LABEL,AMOUNT],flow);
    add(['কাজ ও হাজিরা','Work and attendance'],[LABEL,AMOUNT],work);
  }else if(view==='ledger'){
    const select=one(scope,'.filters [data-filter].active,.filters [data-filter].is-active,.filters [data-filter][aria-pressed="true"]');
    const active=text(select), filter=active?select.dataset.filter:ui?.filter;
    if(active)context.push(t('ফিল্টার: ','Filter: ')+active);
    const q=one(scope,'#ledger-search');
    if(visible(q)&&q.value?.trim())context.push(t('খোঁজ ফিল্টার চালু','Search filter active'));
    // Monthly totals do not follow a transaction filter; only print the selected rows.
    if((!filter||filter==='all')&&!(visible(q)&&q.value?.trim()))summary();
    ledger('.records .activity-row');
  }else if(view==='find'){
    const filters=['from','to'].map(k=>{
      const f=one(scope,'input[data-v12filter="'+k+'"]');
      return visible(f)&&/^\d{4}-\d{2}-\d{2}$/.test(f.value)?f.value:'';
    });
    if(filters.some(Boolean))context.push(t('তারিখ: ','Dates: ')+(filters[0]||'…')+' – '+(filters[1]||'…'));
    for(const [key,caption] of [['type',['ধরন: ','Type: ']],['wallet',['ওয়ালেট: ','Wallet: ']]]){
      const f=one(scope,'select[data-v12filter="'+key+'"]'), v=selectText(f);
      if(v&&f.value!=='all')context.push(translated(caption)+v);
    }
    const head=get(scope,'.v12-result-head > span');
    if(head)context.push(head);
    add(['খোঁজার ফলাফল','Search results'],[['লেনদেন','Transaction'],['তারিখ','Date'],AMOUNT],
      map(scope,'#v12-search-results .v12-results .v12-row',['.v12-row-main > strong',r=>smallDate(r,'.v12-row-main > small'),':scope > b']));
  }else if(view==='attendance'){
    summary();
    add(['রেকর্ড করা হাজিরা','Recorded attendance'],[['তারিখ','Date'],['অবস্থা','Status']],
      map(scope,'.month-full-grid .calendar-square:is(.is-present,.is-half,.is-absent,.is-leave)',['.calendar-date','.calendar-status']));
    add(DETAILS,[['রেকর্ড','Record'],['সময়','Time']],map(scope,'.record-card',['.record-title','.record-subtitle']));
  }else if(view==='reports'){
    summary();
    add(['খরচের বিভাগ','Expense categories'],[LABEL,AMOUNT],
      map(scope,'.category-row-head',[':scope > strong',':scope > span']));
    add(['কাজের হিসাব','Work summary'],[LABEL,AMOUNT],map(scope,'.info-two > .info-item',[':scope > small',':scope > strong']));
    add(['সঞ্চয় ও বাজেট','Savings and budgets'],[LABEL,AMOUNT],map(scope,'.panel .setting-line',[':scope > span',':scope > strong']));
  }else if(view==='debts'||view==='bills'&&legacyView||view==='goals'){
    summary();
    if(view==='debts')add(DETAILS,[LABEL,['বাকি','Balance'],DETAILS],
      map(scope,'.panel .mini-card',[':scope > h3',':scope > .split > .large-number',':scope > .split.muted']));
    if(view==='bills')add(DETAILS,[LABEL,AMOUNT,DETAILS],map(scope,'.panel .mini-card',[':scope > h3',':scope > .large-number',':scope > p']));
    if(view==='goals')add(DETAILS,[LABEL,AMOUNT,DETAILS],
      map(scope,'.panel .mini-card',[':scope > h3',':scope > .split > .large-number',':scope > .split > .muted']));
  }else if(view==='budget'){
    add(SUMMARY,[LABEL,AMOUNT],map(scope,'.summary-pills > .summary-pill',['.label','.value']));
    ledger('.activity-list .activity-row');
  }else if(view==='wallets'){
    add(SUMMARY,[LABEL,AMOUNT],map(scope,'.v12-hero',[':scope > span',':scope > strong']));
    add(['ওয়ালেটের ব্যালেন্স','Wallet balances'],[LABEL,AMOUNT],map(scope,'.v12-wallet-grid .v12-wallet-info',[':scope > small',':scope > strong']));
  }else if(view==='business'){
    const active=get(scope,'.hp15-business-tabs [aria-current="page"],.hp15-business-tabs .active');
    if(active)context.push(t('বিভাগ: ','Tab: ')+active);
    add(SUMMARY,[LABEL,AMOUNT],map(scope,'.hp15-kpis .hp15-kpi',[':scope > span',':scope > strong']));
    add(['ইনভয়েস','Invoices'],[['নম্বর','Number'],DETAILS,AMOUNT],
      map(scope,'.hp15-invoice-row',['.hp15-invoice-copy > b','.hp15-invoice-copy > small','.hp15-invoice-money']));
  }else if(view==='planner'||view==='salary'){
    add(SUMMARY,[LABEL,AMOUNT],map(scope,'#hp20-content > .hp20-grid > .hp20-card',[':scope > small',':scope > strong']));
    if(view==='salary'){
      const groups=many(scope,'#hp20-content > section.hp20-card');
      if(groups[0])add(['চাকরি অনুযায়ী','By job'],[LABEL,DETAILS],
        map(groups[0],':scope > .hp20-card',[':scope > strong',':scope > p']));
      if(groups[1])add(['প্রাপ্তির তালিকা','Receipt history'],[LABEL,AMOUNT],
        map(groups[1],':scope > .hp20-card',[':scope > strong',r=>moneyOnly(r,':scope > p')]));
    }
  }else if(view==='bills'){
    labeledGroups(many(scope,'#hp20-content > section.hp20-card'));
  }else if(view==='remit'){
    add(['পাঠানোর তালিকা','Remittance records'],[['প্রাপক','Recipient'],['তারিখ','Date'],DETAILS],
      map(scope,'#hp20-content > section.hp20-card > article.hp20-card',[':scope > strong',':scope > small',':scope > p:not(.hp20-note)']));
  }else if(view==='receivable'){
    const selected=selectText(one(scope,'select[data-hp20-sale-status]'));
    if(selected)context.push(t('অবস্থা: ','Status: ')+selected);
    const q=one(scope,'input[data-hp20-sale-search]');
    if(visible(q)&&q.value?.trim())context.push(t('খোঁজ ফিল্টার চালু','Search filter active'));
    add(['পাওনার তালিকা','Receivables'],[['কাস্টমার','Customer'],['ইনভয়েস ও তারিখ','Invoice and date'],AMOUNT],
      map(scope,'[data-hp20-sale-list] > article.hp20-card',[':scope > h3',':scope > p:nth-of-type(1)',':scope > p:nth-of-type(2)']));
  }
  return {context,sections};
}

const CORE=new Set(['home','ledger','find','attendance','reports','debts','bills','goals','budget','wallets','business']);
const HUB=new Set(['planner','salary','bills','remit','receivable']);
const EXISTING='[data-hp20-print-report],[data-hp15="export-pdf"],[data-hp15="invoice-pdf"]';
const PRIVATE=new Set(['privacy','settings','backup','customize']);
function current(){
  const root=main();if(!root)return null;
  const feature=root.querySelector('.hp20-screen[data-hp20-feature]');
  const ui=window.HisabProAPI?.ui?.(), view=feature?.dataset.hp20Feature||ui?.view||'';
  return {root,ui,view,scope:feature||root,isHub:!!feature};
}
function editOverlay(r){
  return Array.from(document.querySelectorAll('[role="dialog"]:not(.hp24-dialog),dialog[open]:not(.hp24-dialog)')).some(r.visible);
}
function readablePage(){
  const page=current();if(!page||PRIVATE.has(page.view))return null;
  const r=displayReader();
  if(!r.visible(page.scope)||editOverlay(r))return null;
  return {...page,r};
}
function rootTitle(page){
  if(page.view==='home')return t('হোমের দৃশ্যমান সারাংশ','Visible home summary');
  return page.r.get(page.scope,page.isHub?'.hp20-title':'.page-heading h1,.v12-page-head h1,.hp15-business-banner h1,h1')
    ||t('হিসাবের সারাংশ','Finance summary');
}
function alertUser(message){
  const toast=window.HisabProAPI?.toast;
  if(typeof toast==='function')toast(message);else window.alert(message);
}
const limited=()=>t('এই ভিউতে প্রিন্ট করার জন্য অনেক তথ্য আছে। ফিল্টার ছোট করে আবার চেষ্টা করুন।','This view is too large to print. Narrow the filter and retry.');
const noRows=()=>t('এই ভিউতে প্রিন্ট করার মতো দৃশ্যমান রেকর্ড নেই।','There are no visible records to print in this view.');
function sheet(doc){
  const sections=doc.sections.map(s=>
    '<section>'+(s.title?'<h2>'+esc(s.title)+'</h2>':'')
      +'<table>'+(s.columns.length?'<thead><tr>'+s.columns.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')+'</tr></thead>':'')
      +'<tbody>'+s.rows.map(row=>'<tr>'+row.map(cell=>'<td>'+esc(cell)+'</td>').join('')+'</tr>').join('')+'</tbody></table></section>').join('');
  const context=doc.context.length?'<ul class="hp24-context">'+doc.context.map(c=>'<li>'+esc(c)+'</li>').join('')+'</ul>':'';
  return '<article class="hp24-sheet"><header class="hp24-sheet-head"><p>HISAB PRO</p><h1>'+esc(doc.title)+'</h1>'+context+'</header>'
    +sections+'<footer>'+esc(t('এই বিবরণে প্রিন্টের জন্য দেখানো তথ্যই আছে।','This statement contains only the information shown for printing.'))+'</footer></article>';
}
const PAGE_CSS='@page{size:A4;margin:14mm}*,*:before,*:after{box-sizing:border-box}html,body{margin:0;color:#263529;background:#fff}body{font:11pt/1.42 system-ui,sans-serif}.hp24-sheet{max-width:190mm;margin:auto}.hp24-sheet-head{margin:0 0 5mm;border-bottom:1.5pt solid #285b40;padding-bottom:3mm;break-inside:avoid}.hp24-sheet-head p{margin:0;color:#285b40;font-size:8.5pt;font-weight:800;letter-spacing:.14em}.hp24-sheet-head h1{margin:1mm 0 0;font-size:20pt;overflow-wrap:anywhere}.hp24-context{margin:2mm 0 0;padding:0;list-style:none;color:#41564a;font-size:9.5pt}.hp24-sheet section{margin:0 0 5mm}.hp24-sheet h2{font-size:13pt;margin:0 0 2mm;break-after:avoid;page-break-after:avoid}.hp24-sheet table{width:100%;border-collapse:collapse;table-layout:fixed;text-align:left;font-size:9.5pt}.hp24-sheet thead{display:table-header-group}.hp24-sheet tr{break-inside:avoid;page-break-inside:avoid}.hp24-sheet th,.hp24-sheet td{vertical-align:top;padding:1.8mm 2mm;border:0.55pt solid #afc0b6;overflow-wrap:anywhere}.hp24-sheet th{background:#ebf3ed;color:#23472f}.hp24-sheet footer{border-top:0.55pt solid #afc0b6;padding-top:2mm;color:#41564a;font-size:8.5pt}';
function printDocument(title,content){
  return '<!doctype html><html lang="'+lang()+'"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer">'
    +'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><meta name="viewport" content="width=device-width, initial-scale=1">'
    +'<title>'+esc(title)+'</title><style>'+PAGE_CSS+'</style></head><body>'+content+'</body></html>';
}
function webPrint(html){
  // The browser prints only this isolated escaped document, even if app CSS failed to load.
  const tab=window.open?.('','_blank');
  if(tab){
    try{
      tab.opener=null;
      tab.document.open();
      tab.document.write(html);
      tab.document.close();
      const style=tab.document.createElement('style');
      style.textContent='.hp24-web-print{margin:12px 0;padding:8px 13px}@media print{.hp24-web-print{display:none!important}}';
      tab.document.head.append(style);
      const retry=tab.document.createElement('button');
      retry.type='button';retry.className='hp24-web-print';retry.textContent=t('প্রিন্ট / PDF সেভ','Print / save PDF');
      retry.addEventListener('click',()=>tab.print());
      tab.document.body.prepend(retry);
      try{tab.focus();tab.print();}catch{}
      return;
    }catch{
      try{tab.close();}catch{}
    }
  }
  const frame=document.createElement('iframe');
  frame.title=t('প্রিন্টের বিবরণ','Printable statement');
  frame.setAttribute('sandbox','allow-same-origin allow-modals');
  frame.setAttribute('aria-hidden','true');
  frame.style.cssText='position:fixed;inset:auto 0 0 auto;width:1px;height:1px;border:0;pointer-events:none;';
  frame.srcdoc=html;
  frame.addEventListener('load',()=>{
    try{
      frame.contentWindow.addEventListener('afterprint',()=>frame.remove(),{once:true});
      frame.contentWindow.print();
    }catch{
      frame.remove();alertUser(t('ব্রাউজারের প্রিন্ট খোলা যায়নি।','The browser print window could not open.'));
    }
  },{once:true});
  document.body.append(frame);
  setTimeout(()=>frame.remove(),90000);
}
function closeDialog(refocus=true){
  const old=activeDialog;
  if(!old)return;
  activeDialog=null;
  const node=old.node;
  if(node.open&&typeof node.close==='function')try{node.close();}catch{}
  node.remove();
  document.body.classList.remove('hp24-printing');
  if(old.shell&&!old.inertBefore)old.shell.removeAttribute('inert');
  if(refocus&&old.focus?.isConnected)old.focus.focus({preventScroll:true});
}
function open(input){
  const page=readablePage();
  if(!page)return false;
  let doc;
  try { doc=normalize(input); } catch(ex){alertUser(ex.message==='large'?limited():noRows());return false;}
  const content=sheet(doc), html=printDocument(doc.title,content);
  if(html.length>640000){alertUser(limited());return false;}
  closeDialog(false);
  const focus=document.activeElement, shell=document.querySelector('.app-shell'), inertBefore=!!shell?.hasAttribute('inert');
  const node=document.createElement('dialog');
  node.className='hp24-dialog';
  node.setAttribute('aria-label',t('প্রিন্টের পূর্বরূপ','Print preview'));
  node.setAttribute('aria-modal','true');
  node.setAttribute('data-hisab15','');
  node.innerHTML='<div class="hp24-preview-head"><h2>'+esc(t('প্রিন্টের পূর্বরূপ','Print preview'))+'</h2>'
    +'<div class="hp24-preview-actions"><button type="button" data-hp24-close>'+esc(t('বন্ধ করুন','Close'))+'</button>'
    +'<button type="button" data-hp24-commit>'+esc(t('প্রিন্ট / PDF সেভ','Print / save PDF'))+'</button></div></div>'
    +'<div class="hp24-preview-scroll"><p class="hp24-preview-hint">'+esc(t('যা সেভ বা প্রিন্ট হবে, নিচে দেখে নিন।','Review the information below before printing or saving.'))+'</p>'+content+'</div>';
  document.body.append(node);
  document.body.classList.add('hp24-printing');
  if(shell)shell.setAttribute('inert','');
  activeDialog={node,focus,shell,inertBefore,view:page.view};
  function dismiss(){closeDialog();}
  node.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  node.addEventListener('close',dismiss);
  node.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss();}
  });
  const close=node.querySelector('[data-hp24-close]'), commit=node.querySelector('[data-hp24-commit]');
  close.addEventListener('click',dismiss);
  commit.addEventListener('click',()=>{
    if(activeDialog?.node!==node)return;
    const latest=current();
    if(!latest||latest.view!==page.view||PRIVATE.has(latest.view)){
      closeDialog();return;
    }
    try{
      const native=window.HisabPrivacy15;
      if(typeof native?.printReport==='function'){native.printReport(html);return;}
      webPrint(html);return;
    }catch{}
    alertUser(t('এই ডিভাইসে প্রিন্ট খোলা যায়নি।','Printing could not be opened on this device.'));
  });
  try{
    if(typeof node.showModal==='function')node.showModal();else node.setAttribute('open','');
  }catch{node.setAttribute('open','');}
  close.focus({preventScroll:true});
  return true;
}

function attach(){
  const page=current();if(!page)return;
  const eligible=(page.isHub?HUB:CORE).has(page.view)&&!page.scope.querySelector(EXISTING);
  const old=page.root.querySelector('[data-hp24-print]');
  if(!eligible&&old){old.remove();return;}
  if(!eligible||old)return;
  const r=displayReader();
  let where=page.scope.querySelector(page.isHub?'.hp20-screen-head':'.hp21-home-toolbar,.page-heading,.v12-page-head,.hp15-business-banner');
  if(!r.visible(where))where=page.scope;
  const button=document.createElement('button');
  button.type='button';
  button.className='hp24-print-action';
  button.setAttribute('data-hp24-print','');
  button.setAttribute('data-hisab15','');
  button.textContent=t('প্রিন্ট / PDF','Print / PDF');
  if(where===page.scope)where.prepend(button);else where.after(button);
  button.addEventListener('click',()=>{
    const at=readablePage();
    if(!at||at.view!==page.view||at.scope!==page.scope)return;
    const doc=buildCapture(at.view,at.scope,at.r,at.ui);
    open({title:rootTitle(at),...doc});
  });
}

window.HisabPrint19={open};
let queued=false;
function update(){
  if(queued)return;queued=true;
  queueMicrotask(()=>{
    queued=false;
    if(activeDialog){const now=current();if(!now||now.view!==activeDialog.view||PRIVATE.has(now.view))closeDialog(false);}
    attach();
  });
}
function start(){
  const root=main();if(!root)return;
  new MutationObserver(update).observe(root,{subtree:true,childList:true});
  window.addEventListener('popstate',()=>{closeDialog(false);update();});
  window.addEventListener('hashchange',()=>{closeDialog(false);update();});
  attach();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
