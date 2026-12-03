/* Hisab Pro v1.5 — reference-inspired Light/Dark UI and offline business ledger.
   Keeps the existing hisab-pro-data-v1 store and manual APK workflow. */
(() => {
  'use strict';
  const api = window.HisabProAPI;
  if (!api) return;
  const st = () => api.state(), ui = () => api.ui();
  const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = v => api.money(v), cur = () => e(st().profile.currency || 'SAR');
  const money = v => `${fmt(v)} <small>${cur()}</small>`;
  const val = v => Number.isFinite(Number(v)) ? Math.max(0,Number(v)) : 0;
  const round = v => Math.round(Number(v || 0)*100)/100;
  const uid = () => (window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const today = () => api.todayDate();
  const ICON = {
    home:'<path d="m3 10 9-7 9 7v10H4z"/><path d="M9 21v-7h6v7"/>',
    ledger:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 10h18m-5 5h2"/>',
    plus:'<path d="M12 4v16M4 12h16"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    wallet:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18m-5 5h2"/>',
    arrows:'<path d="M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4"/>',
    report:'<path d="M4 20V11m6 9V4m6 16v-8m5 8H2"/>',
    line:'<path d="M3 18 9 12l4 3 8-10M16 5h5v5"/>',
    right:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    list:'<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
    up:'<path d="M12 20V4m-6 6 6-6 6 6"/>',
    down:'<path d="M12 4v16m-6-6 6 6 6-6"/>',
    shop:'<path d="M3 10h18l-2-6H5l-2 6ZM5 10v11h14V10M9 21v-7h6v7"/>',
    people:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 11a3 3 0 0 0 0-6m1 15h3v-2a6 6 0 0 0-3-5"/>',
    invoice:'<path d="M5 3h14v18l-4-2-3 2-3-2-4 2ZM8 9h8M8 13h8"/>',
    pay:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 10h18M7 16h5"/>',
    trash:'<path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14M10 11v7m4-7v7"/>',
    edit:'<path d="m4 20 4.5-1 11-11-3.5-3.5L5 15zM14 7l3 3"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
    search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
    check:'<path d="m4 12 5 5L20 6"/>',
    close:'<path d="M5 5l14 14M19 5 5 19"/>',
    bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>'
  };
  const icon = (key,sz=22) => `<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[key] || ICON.wallet}</svg>`;
  const dateBN = d => d.toLocaleDateString('bn-BD',{day:'numeric',month:'long',year:'numeric'});
  const greeting = () => {let h=new Date().getHours();return h<12?'শুভ সকাল':h<17?'শুভ বিকাল':'শুভ রাত';};
  const dayKey = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const navs=[['home','হোম','home'],['ledger','হিসাব','ledger'],['add','যোগ করুন','plus'],['attendance','হাজিরা','calendar'],['more','মেনু','grid']];
  function nav(){return navs.map(([id,label,symbol]) => {
    const selected = ui().view===id || (id==='more'&&!['home','ledger','attendance'].includes(ui().view));
    return `<button type="button" class="hp15-nav-item ${selected?'active':''} ${id==='add'?'hp15-add':''}" ${id==='add'?'data-modal="quick"':`data-nav="${id}"`} aria-label="${label}" ${selected?'aria-current="page"':''}><span class="hp15-nav-symbol">${icon(symbol,id==='add'?31:24)}</span><span>${label}</span></button>`;
  }).join('');}
  let weekOffset=0;
  function days(){
    const now=new Date(`${today()}T12:00:00`);now.setDate(now.getDate()-now.getDay()+weekOffset*7);
    const statuses=new Map((st().attendance||[]).map(a=>[a.date,a.status]));
    return `<div class="hp15-week">${['রবি','সোম','মঙ্গল','বুধ','বৃহঃ','শুক্র','শনি'].map((label,index)=>{
      const d=new Date(now);d.setDate(now.getDate()+index);const key=dayKey(d);const status=statuses.get(key)||'';
      return `<button type="button" class="hp15-day ${key===today()?'today':''} ${status?'status-'+e(status):''}" data-action="select-day" data-date="${key}" aria-label="${e(dateBN(d))}; হাজিরা যোগ করুন"><span>${label}</span><strong>${fmt(d.getDate())}</strong><i></i></button>`;
    }).join('')}</div>`;
  }
  const allTx=()=>(st().transactions||[]).slice().sort((a,b)=>b.date.localeCompare(a.date));
  function activity(row){
    const out=row.type==='expense'||row.type==='saving-in';
    const title=e(row.category||'হিসাব');
    return `<button type="button" class="hp15-activity" data-edit="transaction" data-id="${e(row.id)}"><span class="hp15-activity-icon ${out?'out':'in'}">${icon(out?'down':'up',19)}</span><span class="hp15-activity-copy"><b>${title}</b><small>${e(row.date)}${row.note?' · '+e(row.note.slice(0,45)):''}</small></span><strong class="${out?'out':'in'}">${out?'−':'+'}${fmt(row.amount)} <small>${cur()}</small></strong><span class="hp15-chevron">›</span></button>`;
  }
  function home(){
    const s=st(), current=api.totals(ui().month), wallet=(window.HisabProV12?.walletTotal?.() ?? 0);
    const transactions=allTx().slice(0,3);
    const monthNames=['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
    return `<div class="hp15-home">
      <section class="hp15-welcome"><div class="hp15-welcome-copy"><span class="hp15-date">${e(dateBN(new Date()))}</span><h1>${greeting()} <span class="hp15-spark">✦</span></h1><p>${e(s.profile.name||'ব্যবহারকারী')}, আজকের হিসাব এক নজরে।</p></div><button class="hp15-avatar" type="button" data-nav="settings" aria-label="প্রোফাইল খুলুন"><img src="./assets/avatar.svg" alt="" /></button><svg class="hp15-mosque" viewBox="0 0 280 160" aria-hidden="true"><path d="M2 152h275M45 152V78l5-9 5 9v74m-7-82 2-9 2 9M219 152V63l5-9 5 9v89m-7-97 2-10 2 10M93 152v-42c0-27 10-43 43-51 33 8 44 24 44 51v42M124 58l12-19 12 19M132 39v-14"/><path d="M120 152v-37q16-17 32 0v37M77 152V96l11-10 11 10v56M185 152V96l11-10 11 10v56"/></svg><div class="hp15-leaf" aria-hidden="true">✳</div></section>
      <section class="hp15-balance" aria-label="মোট ব্যালেন্স"><div class="hp15-balance-top"><span>${icon('line',21)} মোট ব্যালেন্স</span><button type="button" data-nav="wallets">বিস্তারিত ${icon('right',16)}</button></div><div class="hp15-balance-number">${fmt(wallet)} <small>${cur()}</small></div><p>${s.wallets.length}টি ওয়ালেট · প্রাপ্য বেতন এখনো ব্যালেন্সে যোগ হয়নি</p><div class="hp15-wallet-art" aria-hidden="true">${icon('wallet',96)}</div><div class="hp15-wave" aria-hidden="true"></div></section>
      <div class="hp15-quick" aria-label="দ্রুত কাজ"><button type="button" data-modal="transaction"><span class="hp15-quick-icon green">${icon('plus',25)}</span><b>নতুন<br>হিসাব</b></button><button type="button" data-nav="familyhub"><span class="hp15-quick-icon blue">${icon('arrows',25)}</span><b>টাকা<br>পাঠানো</b></button><button type="button" data-nav="wallets"><span class="hp15-quick-icon orange">${icon('wallet',25)}</span><b>ওয়ালেট</b></button><button type="button" data-nav="reports"><span class="hp15-quick-icon purple">${icon('report',25)}</span><b>রিপোর্ট</b></button></div>
      <section class="hp15-home-section"><div class="hp15-section-head"><h2>${icon('calendar',20)} এই মাসের হাজিরা</h2><button type="button" data-nav="attendance">পুরো মাস দেখুন ${icon('right',15)}</button></div>${days()}</section>
      <section class="hp15-home-section hp15-recent"><div class="hp15-section-head"><h2>${icon('list',20)} সাম্প্রতিক হিসাব</h2><button type="button" data-nav="ledger">সব দেখুন ${icon('right',15)}</button></div><div class="hp15-activity-list">${transactions.length?transactions.map(activity).join(''):`<div class="hp15-empty">${icon('invoice',21)} এখনো কোনো হিসাব নেই। নিজের প্রথম হিসাব যোগ করুন।</div>`}</div></section>
      <div class="hp15-monthline">${e(monthNames[Number(ui().month.slice(5))-1])} ${e(ui().month.slice(0,4))} · মোট আয় ${money(current.totalIncome)} · মোট খরচ ${money(current.expenses)}</div>
    </div>`;
  }

  /* Business ledger — invoices are accrual records. Only payments add cash transactions. */
  let tab='overview';
  const parties=()=>st().businessParties||[];
  const invoices=()=>st().businessInvoices||[];
  const party=id=>parties().find(p=>p.id===id);
  const subtotal=inv=>round((inv.items||[]).reduce((total,line)=>total+val(line.qty)*val(line.price),0));
  const total=inv=>round(Math.max(0,subtotal(inv)-val(inv.discount)));
  const paid=inv=>round((inv.payments||[]).reduce((sum,x)=>sum+val(x.amount),0));
  const due=inv=>round(Math.max(0,total(inv)-paid(inv)));
  const stats=()=>invoices().reduce((s,x)=>{
    const n=total(x),p=paid(x),d=due(x);
    if(x.kind==='sale'){s.sales+=n;s.received+=p;s.receivable+=d;}
    else{s.purchases+=n;s.paid+=p;s.payable+=d;}
    return s;
  },{sales:0,purchases:0,received:0,paid:0,receivable:0,payable:0});
  const stateName={sale:'বিক্রি',purchase:'কেনাকাটা'};
  const empty=msg=>`<div class="hp15-business-empty">${icon('shop',26)}<span>${e(msg)}</span></div>`;
  function kpi(title,value,subtitle='',color=''){
    return `<div class="hp15-kpi ${color}"><span>${title}</span><strong>${money(value)}</strong><small>${subtitle}</small></div>`;
  }
  function invoiceRow(x){
    const p=party(x.partyId);
    return `<button type="button" class="hp15-invoice-row" data-hp15="invoice-detail" data-id="${e(x.id)}"><span class="hp15-invoice-type ${x.kind}">${icon(x.kind==='sale'?'up':'down',20)}</span><span class="hp15-invoice-copy"><b>${e(x.number)}</b><small>${e(p?.name||'অনামা')} · ${e(x.date)} · ${stateName[x.kind]}</small></span><span class="hp15-invoice-money"><b>${money(total(x))}</b><small>${due(x)?`বাকি ${fmt(due(x))}`:'পরিশোধ সম্পন্ন'}</small></span></button>`;
  }
  function overview(){const s=stats();return `<div class="hp15-kpis">${kpi('মোট বিক্রি',s.sales,'সব ইনভয়েস','green')}${kpi('কেনাকাটা',s.purchases,'সব ইনভয়েস','blue')}${kpi('কাস্টমারের পাওনা',s.receivable,'পরিশোধ বাকি','orange')}${kpi('সাপ্লায়ার বকেয়া',s.payable,'দিতে হবে','purple')}</div><p class="hp15-business-help">বিক্রি ও কেনাকাটার হিসাব ইনভয়েসে থাকে। টাকা পাওয়া বা দেওয়ার সময়ই সংশ্লিষ্ট ওয়ালেটে আয়/ব্যয়ের লেনদেন একবার যোগ হয়।</p><h2>সাম্প্রতিক ইনভয়েস</h2>${invoices().length?invoices().slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8).map(invoiceRow).join(''):empty('এখনো কোনো ব্যবসার ইনভয়েস নেই।')}`;}
  function people(role){
    const list=parties().filter(x=>x.role===role);
    return `<div class="hp15-business-toolbar"><p>${role==='customer'?'কাস্টমারদের নাম, যোগাযোগ ও বকেয়ার হিসাব':'সাপ্লায়ারদের নাম, কেনাকাটা ও পরিশোধের হিসাব'}</p><button type="button" data-hp15="new-party" data-role="${role}">${icon('plus',16)} নতুন ${role==='customer'?'কাস্টমার':'সাপ্লায়ার'}</button></div><div class="hp15-party-list">${list.length?list.map(p=>{
      const bills=invoices().filter(x=>x.partyId===p.id),balance=round(bills.reduce((s,x)=>s+due(x),0));
      return `<article class="hp15-party"><div class="hp15-party-mark">${icon('people',21)}</div><div><strong>${e(p.name)}</strong><small>${e(p.phone||p.note||'যোগাযোগ দেওয়া হয়নি')} · ${bills.length}টি ইনভয়েস</small><span>বকেয়া ${money(balance)}</span></div><button type="button" data-hp15="edit-party" data-id="${e(p.id)}" aria-label="সম্পাদনা">${icon('edit',18)}</button></article>`;
    }).join(''):empty('তালিকা খালি। নতুন নাম যোগ করুন।')}</div>`;
  }
  function allInvoices(){const rows=invoices().slice().sort((a,b)=>b.date.localeCompare(a.date));return `<div class="hp15-business-toolbar"><p>বিক্রি ও কেনাকাটার বিল, পরিশোধ ও বকেয়া</p><button type="button" data-hp15="new-invoice">${icon('plus',16)} নতুন ইনভয়েস</button></div>${rows.length?rows.map(invoiceRow).join(''):empty('এখনো কোনো ইনভয়েস নেই।')}`;}
  function reports(){const s=stats();const margin=round(s.sales-s.purchases);return `${kpi('বিক্রি − কেনাকাটা',margin,'এটি চূড়ান্ত লাভ নয়; অন্যান্য খরচ/স্টক বাদ নেই')}
    <div class="hp15-report-list"><div><span>বিক্রির মোট বিল</span><b>${money(s.sales)}</b></div><div><span>পাওয়া নগদ/ব্যাংক পেমেন্ট</span><b>${money(s.received)}</b></div><div><span>কেনাকাটার মোট বিল</span><b>${money(s.purchases)}</b></div><div><span>পরিশোধ করা হয়েছে</span><b>${money(s.paid)}</b></div><div><span>কাস্টমার থেকে পাওনা</span><b>${money(s.receivable)}</b></div><div><span>সাপ্লায়ারকে দিতে হবে</span><b>${money(s.payable)}</b></div></div>
    <div class="hp15-export-actions"><button type="button" data-hp15="export-csv">${icon('download',17)} Excel/CSV রিপোর্ট</button><button type="button" data-hp15="export-pdf">${icon('invoice',17)} PDF রিপোর্ট</button></div><p class="hp15-business-help">CSV Excel-এ খোলা যায়। Android WebView-তে PDF/CSV সেভ ও শেয়ার ফোনভেদে ভিন্ন হতে পারে।</p>`;}
  function business(){const tabs=[['overview','সারাংশ'],['customer','কাস্টমার'],['supplier','সাপ্লায়ার'],['invoices','ইনভয়েস'],['reports','রিপোর্ট']];return `<div class="hp15-business"><div class="hp15-business-banner"><span>HISAB PRO · VERSION 1.5</span><h1>${icon('shop',28)} ব্যবসার হিসাব</h1><p>ছোট ব্যবসা, কাস্টমার–সাপ্লায়ার, ইনভয়েস ও পাওনা</p><div class="hp15-business-actions"><button type="button" data-hp15="new-invoice">${icon('plus',17)} নতুন ইনভয়েস</button><button type="button" data-hp15="new-party" data-role="customer">${icon('people',17)} নতুন কাস্টমার</button></div></div><nav class="hp15-business-tabs" aria-label="ব্যবসার বিভাগ">${tabs.map(([k,n])=>`<button type="button" data-hp15-tab="${k}" class="${tab===k?'active':''}">${n}</button>`).join('')}</nav><div class="hp15-business-content">${tab==='overview'?overview():tab==='customer'?people('customer'):tab==='supplier'?people('supplier'):tab==='invoices'?allInvoices():reports()}</div><div class="hp15-business-notice">সব হিসাব এই ফোনে থাকে এবং JSON ব্যাকআপে সংরক্ষিত হয়। প্রয়োজনে নিয়মিত ব্যাকআপ নিন।</div></div>`;}
  function showDialog(title,form){
    document.getElementById('v15-dialog')?.remove();
    const el=document.createElement('div');el.id='v15-dialog';el.innerHTML=`<div class="hp15-backdrop"><section class="hp15-dialog" role="dialog" aria-modal="true" aria-label="${e(title)}"><div class="hp15-dialog-head"><h2>${e(title)}</h2><button type="button" data-hp15="close-dialog" aria-label="বন্ধ">${icon('close',18)}</button></div>${form}</section></div>`;
    document.body.append(el);el.querySelector('input,select')?.focus({preventScroll:true});
  }
  const closeDialog=()=>document.getElementById('v15-dialog')?.remove();
  function partyDialog(id='',role='customer'){
    const p=parties().find(x=>x.id===id)||{role};
    showDialog(id?'যোগাযোগ সংশোধন':'নতুন কাস্টমার / সাপ্লায়ার',`<form id="hp15-party-form" data-id="${e(id)}" class="hp15-form"><label>ধরন<select name="role"><option value="customer" ${p.role==='customer'?'selected':''}>কাস্টমার</option><option value="supplier" ${p.role==='supplier'?'selected':''}>সাপ্লায়ার</option></select></label><label>নাম<input name="name" maxlength="90" required value="${e(p.name||'')}" placeholder="ব্যক্তি বা প্রতিষ্ঠানের নাম"></label><label>ফোন (ঐচ্ছিক)<input name="phone" maxlength="45" value="${e(p.phone||'')}" placeholder="মোবাইল নম্বর"></label><label>নোট<textarea name="note" maxlength="200" placeholder="ঠিকানা বা বিবরণ">${e(p.note||'')}</textarea></label><button type="submit" class="hp15-submit">${icon('check',18)} সংরক্ষণ</button></form>`);
  }
  const walletChoices=()=>st().wallets.map(w=>`<option value="${e(w.id)}">${e(w.name)}</option>`).join('');
  const partyChoices=role=>parties().filter(p=>p.role===role).map(p=>`<option value="${e(p.id)}">${e(p.name)}</option>`).join('');
  function line(){return `<div class="hp15-item-row"><input name="item-name" placeholder="পণ্য/সেবার নাম" maxlength="110" required><input name="item-qty" type="number" inputmode="decimal" min="0.01" max="100000" step="0.01" value="1" required aria-label="পরিমাণ"><input name="item-price" type="number" inputmode="decimal" min="0" max="100000000" step="0.01" placeholder="দাম" required aria-label="একক মূল্য"><button type="button" data-hp15="remove-line" aria-label="লাইন মুছুন">×</button></div>`;}
  function invoiceDialog(){
    if(!parties().length){api.toast('আগে কাস্টমার বা সাপ্লায়ার যোগ করুন');partyDialog();return;}
    showDialog('নতুন বিক্রি / কেনাকাটার বিল',`<form id="hp15-invoice-form" class="hp15-form"><label>বিলের ধরন<select name="kind" id="hp15-kind"><option value="sale">বিক্রি (কাস্টমার)</option><option value="purchase">কেনাকাটা (সাপ্লায়ার)</option></select></label><label>কাস্টমার/সাপ্লায়ার<select name="partyId" id="hp15-party-select" required>${partyChoices('customer')}</select></label><div class="hp15-form-pair"><label>বিলের তারিখ<input type="date" name="date" required value="${today()}"></label><label>পরিশোধের শেষ দিন<input type="date" name="dueDate"></label></div><label>পণ্য বা সেবা</label><div id="hp15-lines">${line()}</div><button type="button" class="hp15-link-btn" data-hp15="add-line">${icon('plus',16)} আরও পণ্য</button><label>ডিসকাউন্ট (${cur()})<input name="discount" type="number" inputmode="decimal" value="0" min="0" max="100000000" step="0.01"></label><div class="hp15-live-total">মোট বিল <b id="hp15-live-price">0 ${cur()}</b></div><label>নোট (ঐচ্ছিক)<textarea name="note" maxlength="250"></textarea></label><p class="hp15-business-help">বিল তৈরি করলে এখনই ওয়ালেটে টাকা যোগ/বিয়োগ হবে না। টাকা পাওয়ার বা দেওয়ার সময় “পেমেন্ট” যোগ করবেন।</p><button type="submit" class="hp15-submit">${icon('check',17)} বিল তৈরি করুন</button></form>`);
    updatePrice();
  }
  function updatePrice(){const f=document.getElementById('hp15-invoice-form');if(!f)return;const lines=[...f.querySelectorAll('.hp15-item-row')].reduce((s,row)=>s+val(row.querySelector('[name="item-qty"]').value)*val(row.querySelector('[name="item-price"]').value),0);const discount=val(f.querySelector('[name="discount"]').value);const el=document.getElementById('hp15-live-price');if(el)el.textContent=`${fmt(Math.max(0,lines-discount))} ${cur()}`;}
  function invoiceDetail(id){
    const x=invoices().find(z=>z.id===id);if(!x)return;
    const list=x.items.map(item=>`<div class="hp15-detail-line"><span>${e(item.name)} × ${fmt(item.qty)}</span><b>${money(round(item.qty*item.price))}</b></div>`).join('');
    const history=(x.payments||[]).map(p=>`<div class="hp15-detail-line"><span>${e(p.date)} · ${e(st().wallets.find(w=>w.id===p.walletId)?.name||'ওয়ালেট')}</span><b>${money(p.amount)}</b><button type="button" data-hp15="remove-payment" data-id="${e(x.id)}" data-payment="${e(p.id)}" aria-label="পেমেন্ট সংশোধন করুন" class="hp15-reverse-payment">${icon('trash',15)}</button></div>`).join('');
    showDialog(`ইনভয়েস ${x.number}`,`<div class="hp15-detail"><p><strong>${e(stateName[x.kind])}</strong> · ${e(party(x.partyId)?.name||'অজানা')} · ${e(x.date)}</p>${list}<div class="hp15-detail-line"><span>ডিসকাউন্ট</span><b>− ${money(x.discount)}</b></div><div class="hp15-detail-total"><span>মোট</span><strong>${money(total(x))}</strong></div><div class="hp15-detail-line"><span>পরিশোধ</span><b>${money(paid(x))}</b></div><div class="hp15-detail-line"><span>বাকি</span><b>${money(due(x))}</b></div><h3>পেমেন্টের ইতিহাস</h3>${history||'<p>এখনো কোনো পেমেন্ট নেই।</p>'}${x.note?`<p>${e(x.note)}</p>`:''}<div class="hp15-detail-buttons">${due(x)>0?`<button type="button" data-hp15="pay-invoice" data-id="${e(x.id)}">${icon('pay',16)} পেমেন্ট যোগ</button>`:''}<button type="button" data-hp15="invoice-pdf" data-id="${e(x.id)}">${icon('invoice',16)} PDF রসিদ</button>${paid(x)===0?`<button type="button" data-hp15="delete-invoice" data-id="${e(x.id)}" class="danger">${icon('trash',16)} মুছুন</button>`:''}</div></div>`);
  }
  function paymentDialog(id){
    const inv=invoices().find(x=>x.id===id);if(!inv)return;
    showDialog('ইনভয়েস পেমেন্ট',`<form id="hp15-payment-form" data-id="${e(id)}" class="hp15-form"><p>বাকি: <b>${money(due(inv))}</b> · ${e(inv.number)}</p><label>পরিমাণ<input name="amount" type="number" inputmode="decimal" min="0.01" max="${due(inv)}" step="0.01" required value="${due(inv)}"></label><label>তারিখ<input name="date" type="date" required value="${today()}"></label><label>ওয়ালেট<select name="walletId">${walletChoices()}</select></label><p class="hp15-business-help">${inv.kind==='sale'?'পেমেন্টটি ওয়ালেটে আয় হিসেবে যোগ হবে।':'পেমেন্টটি ওয়ালেটে খরচ হিসেবে কাটা হবে।'}</p><button type="submit" class="hp15-submit">${icon('check',17)} পেমেন্ট নিশ্চিত করুন</button></form>`);
  }
  function download(blob,filename){
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function csv(){
    const rows=[['বিল নম্বর','তারিখ','ধরন','পার্টি','মোট','পরিশোধ','বাকি','মুদ্রা'],...invoices().map(x=>[x.number,x.date,stateName[x.kind],party(x.partyId)?.name||'',total(x),paid(x),due(x),st().profile.currency])];
    const safeCell=v=>{let text=String(v);if(/^[\s]*[=+@-]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';};
    const content='\ufeff'+rows.map(r=>r.map(safeCell).join(',')).join('\r\n');
    download(new Blob([content],{type:'text/csv;charset=utf-8'}),'hisab-pro-business-invoices.csv');api.toast('CSV ফাইল সেভ করার চেষ্টা হয়েছে');
  }
  async function exportPdf(inv){
    try{
      const n=inv?total(inv):null,s=stats(),title=inv?`${stateName[inv.kind]} ইনভয়েস`:'ব্যবসার হিসাব রিপোর্ট';
      const doc=window.HisabProV11?.renderPdfPages({title,subtitle:inv?`${inv.number} · ${party(inv.partyId)?.name||''}`:`তারিখ: ${today()}`,
        highlights:inv?[`মোট বিল ${fmt(n)} ${st().profile.currency}`,`পরিশোধ: ${fmt(paid(inv))} ${st().profile.currency}`,`বাকি: ${fmt(due(inv))} ${st().profile.currency}`]:[`মোট বিক্রি ${fmt(s.sales)} ${st().profile.currency}`,`মোট কেনাকাটা ${fmt(s.purchases)} ${st().profile.currency}`,`কাস্টমারের বকেয়া ${fmt(s.receivable)} ${st().profile.currency}`,`সাপ্লায়ার বকেয়া ${fmt(s.payable)} ${st().profile.currency}`],
        rows:inv?inv.items.map(x=>[`${x.name} × ${fmt(x.qty)}`,`${fmt(round(x.qty*x.price))} ${st().profile.currency}`]):invoices().map(x=>[`${x.number} · ${party(x.partyId)?.name||''}`,`${fmt(total(x))} ${st().profile.currency}`]),filename:inv?`hisab-pro-invoice-${inv.number}`:'hisab-pro-business-report'});
      if(!doc){api.toast('PDF মডিউল পাওয়া যায়নি');return;}
      const name=doc.filename+'.pdf',file=new File([doc.blob],name,{type:'application/pdf'});
      if(window.HisabProNative&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'Hisab Pro'});return;}
      download(doc.blob,name);api.toast('PDF সেভের চেষ্টা হয়েছে; WebView-তে না হলে ওয়েব সংস্করণ ব্যবহার করুন');
    }catch(err){if(err?.name!=='AbortError')api.toast('PDF তৈরি বা সেভ করা যায়নি');}
  }
  function onRender(){
    const main=document.getElementById('app-main');if(!main)return;
    const bottom=document.getElementById('bottom-nav');if(bottom){bottom.className='bottom-nav hp15-bottom';bottom.innerHTML=nav();}
    if(ui().view==='home')main.innerHTML=home();
    if(ui().view==='business')main.innerHTML=business();
    if(ui().view==='more'&&!main.querySelector('[data-nav="business"]')){
      const grid=main.querySelector('.ed-menu-section .ed-menu-grid');
      if(grid){const button=document.createElement('button');button.className='ed-menu-card hp15-business-link';button.type='button';button.dataset.nav='business';button.innerHTML=`<span class="ed-menu-card-icon">${icon('shop',22)}</span><strong>ব্যবসার খাতা</strong><small>কাস্টমার, বিল ও বকেয়া</small>${icon('right',14)}`;grid.prepend(button);}
    }
    document.documentElement.classList.add('hp15-theme');
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-hp15], [data-hp15-tab]');if(!button)return;
    if(button.dataset.hp15Tab){tab=button.dataset.hp15Tab;api.render();return;}
    const action=button.dataset.hp15,id=button.dataset.id;
    if(action==='new-party')partyDialog('',button.dataset.role||'customer');
    if(action==='edit-party')partyDialog(id);
    if(action==='new-invoice')invoiceDialog();
    if(action==='invoice-detail')invoiceDetail(id);
    if(action==='pay-invoice')paymentDialog(id);
    if(action==='close-dialog')closeDialog();
    if(action==='add-line'){document.getElementById('hp15-lines')?.insertAdjacentHTML('beforeend',line());updatePrice();}
    if(action==='remove-line'){const list=document.querySelectorAll('#hp15-lines .hp15-item-row');if(list.length>1)button.closest('.hp15-item-row')?.remove();updatePrice();}
    if(action==='remove-payment'){
      const inv=invoices().find(x=>x.id===id),payment=inv?.payments.find(x=>x.id===button.dataset.payment);
      if(!payment)return;
      if(confirm('এই পেমেন্ট বাতিল করলে সংশ্লিষ্ট আয়/ব্যয় লেনদেনও মুছে যাবে। নিশ্চিত?')){
        st().transactions=st().transactions.filter(x=>x.id!==payment.txId);inv.payments=inv.payments.filter(x=>x.id!==payment.id);
        api.save();closeDialog();api.render();api.toast('পেমেন্ট ও সংশ্লিষ্ট লেনদেন সংশোধিত');
      }
    }
    if(action==='invoice-pdf')exportPdf(invoices().find(x=>x.id===id));
    if(action==='export-pdf')exportPdf(null);
    if(action==='export-csv')csv();
    if(action==='delete-invoice'){
      const inv=invoices().find(x=>x.id===id);
      if(!inv||paid(inv)>0){api.toast('পেমেন্ট আছে, বিল মুছতে পারবেন না');return;}
      if(confirm('পরিশোধবিহীন ইনভয়েসটি মুছবেন?')){st().businessInvoices=st().businessInvoices.filter(x=>x.id!==id);api.save();closeDialog();api.render();api.toast('ইনভয়েস মুছে গেছে');}
    }
  });
  document.addEventListener('input',event=>{if(event.target.closest('#hp15-invoice-form'))updatePrice();});
  document.addEventListener('change',event=>{
    if(event.target.id!=='hp15-kind')return;
    const target=document.getElementById('hp15-party-select');if(target){target.innerHTML=partyChoices(event.target.value==='purchase'?'supplier':'customer');}
  });
  document.addEventListener('submit',event=>{
    if(!['hp15-party-form','hp15-invoice-form','hp15-payment-form'].includes(event.target.id))return;
    event.preventDefault();const form=event.target,f=new FormData(form),get=k=>String(f.get(k)||'').trim();
    if(form.id==='hp15-party-form'){
      const id=form.dataset.id,name=get('name'),role=get('role');if(!name||name.length>90||!['customer','supplier'].includes(role)){api.toast('সঠিক নাম লিখুন');return;}
      const prev=parties().find(p=>p.id===id);
      if(prev&&prev.role!==role&&invoices().some(x=>x.partyId===id)){api.toast('ইনভয়েস আছে, ধরন বদলানো যাবে না');return;}
      const values={name,role,phone:get('phone').slice(0,45),note:get('note').slice(0,200)};
      if(prev)Object.assign(prev,values);else st().businessParties.push({id:uid(),...values});
      api.save();closeDialog();api.render();api.toast('যোগাযোগ সেভ হয়েছে');return;
    }
    if(form.id==='hp15-invoice-form'){
      const kind=get('kind'),partyId=get('partyId'),date=get('date'),dueDate=get('dueDate');
      const p=party(partyId),role=kind==='purchase'?'supplier':'customer';
      if(!['sale','purchase'].includes(kind)||!p||p.role!==role||!/^\d{4}-\d{2}-\d{2}$/.test(date)||dueDate&&!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)){api.toast('বিলের ধরন, পার্টি ও তারিখ ঠিক করুন');return;}
      const items=[...form.querySelectorAll('.hp15-item-row')].map(row=>({name:row.querySelector('[name="item-name"]').value.trim().slice(0,110),qty:Number(row.querySelector('[name="item-qty"]').value),price:Number(row.querySelector('[name="item-price"]').value)}));
      if(!items.length||items.length>75||items.some(item=>!item.name||!Number.isFinite(item.qty)||item.qty<=0||item.qty>100000||!Number.isFinite(item.price)||item.price<0||item.price>100000000)){api.toast('পণ্য, পরিমাণ ও দাম ঠিক করুন');return;}
      const discount=Number(get('discount')||0),before=items.reduce((sum,i)=>sum+i.qty*i.price,0);
      if(!Number.isFinite(discount)||discount<0||discount>before){api.toast('ডিসকাউন্ট বিলের চেয়ে বেশি হতে পারে না');return;}
      const id=uid(),number=`${kind==='sale'?'S':'P'}-${date.replace(/-/g,'')}-${id.slice(-6).replace(/[^a-z0-9]/gi,'').toUpperCase()}`;
      st().businessInvoices.push({id,number,kind,partyId,date,dueDate,discount:round(discount),items:items.map(i=>({...i,qty:round(i.qty),price:round(i.price)})),note:get('note').slice(0,250),payments:[]});
      api.save();closeDialog();tab='invoices';api.render();api.toast('ইনভয়েস সেভ হয়েছে');return;
    }
    if(form.id==='hp15-payment-form'){
      const inv=invoices().find(x=>x.id===form.dataset.id),amount=Number(get('amount')),date=get('date'),walletId=get('walletId');
      if(!inv||!Number.isFinite(amount)||amount<=0||round(amount)>due(inv)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!st().wallets.some(w=>w.id===walletId)){api.toast('পেমেন্টের তথ্য ঠিক করুন');return;}
      const txId=uid(),type=inv.kind==='sale'?'income':'expense';
      // Financial invariant: One cash-flow transaction per registered business payment.
      st().transactions.push({id:txId,date,type,category:type==='income'?'ব্যবসা':'ব্যবসা কেনাকাটা',amount:round(amount),walletId,method:'cash',party:party(inv.partyId)?.name||'',reference:inv.number,note:`ব্যবসার ইনভয়েস ${inv.number}`,transferId:'',marketItems:[]});
      inv.payments.push({id:uid(),date,amount:round(amount),walletId,txId});
      api.save();closeDialog();api.render();api.toast('পেমেন্ট ও ওয়ালেট হিসাব সংরক্ষিত');return;
    }
  });
  document.addEventListener('click',ev=>{if(ev.target.classList.contains('hp15-backdrop'))closeDialog();});
  window.HisabProV15={onRender,stats};
  api.render();
})();
