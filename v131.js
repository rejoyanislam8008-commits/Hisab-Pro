/* Hisab Pro v1.3.1 | Modern Editorial redesign.
   View-only changes: never writes, deletes, or migrates stored financial data.
   All v1.1 - v1.3 feature modules remain loaded. */
(() => {
  'use strict';
  const api = window.HisabProAPI;
  if (!api) return;
  const e = str => String(str ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const art = {
    home:'<path d="m3 10 9-7 9 7v10H4z"/><path d="M9 21v-7h6v7"/>',
    accounts:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 10h18m-5 5h2"/>',
    plus:'<path d="M12 4v16M4 12h16"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    chevron:'<path d="m9 5 7 7-7 7"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    exchange:'<path d="M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    wallet:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18m-5 5h2"/>',
    box:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 4v16"/>',
    users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 11a3 3 0 0 0 0-6m1 15h3v-2a6 6 0 0 0-3-5"/>',
    credit:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18"/>',
    cart:'<path d="M2 4h3l3 11h12l2-8H6M9 20h.01M19 20h.01"/>',
    graph:'<path d="M3 20h18M5 16l5-5 4 3 5-8"/>',
    shield:'<path d="M12 2 4 6v6c0 5 3 8 8 10 5-2 8-5 8-10V6Z"/><path d="m8 12 3 3 5-5"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    briefcase:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12h18"/>',
    document:'<path d="M6 2h8l5 5v15H6zM14 2v6h5M9 13h7m-7 4h7"/>',
    repeat:'<path d="m17 2 4 4-4 4M3 10V8a2 2 0 0 1 2-2h16M7 22l-4-4 4-4m14 0v2a2 2 0 0 1-2 2H3"/>',
    bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
    receipt:'<path d="M5 3h14v18l-4-2-3 2-3-2-4 2ZM8 9h8M8 13h8"/>',
    search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3m-17-7 2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/>',
    pig:'<path d="M5 10a7 7 0 0 1 12-3h3v5l-2 1v5h-3v-2H9v2H6v-3a7 7 0 0 1-1-5M2 10h3m8-7 3-1"/>',
    card:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18m-14 6h5"/>'
  };
  const ic = (name,size=20) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${art[name]||art.box}</svg>`;
  const st = () => api.state();
  const ui = () => api.ui();
  const amt = v => api.money(v);
  const cur = () => e(st().profile.currency || 'SAR');
  const cash = v => `${amt(v)} <small>${cur()}</small>`;
  const date = s => new Date(`${s}T12:00:00`);
  const mkDate = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const dateBN = d => d.toLocaleDateString('bn-BD',{day:'numeric',month:'long',year:'numeric'});
  let weekOffset = 0;
  const navs = [
    ['home','হোম','home'],['ledger','হিসাব','accounts'],['add','যোগ করুন','plus'],['attendance','হাজিরা','calendar'],['more','মেনু','grid']
  ];
  function nav() {
    return navs.map(([key,label,icon])=>{
      const active = key===ui().view || (key==='more'&&!['home','ledger','attendance'].includes(ui().view));
      return `<button type="button" class="ed-nav-item ${active?'is-active':''} ${key==='add'?'ed-nav-add':''}" ${key==='add'?'data-modal="quick"':`data-nav="${key}"`} aria-label="${label}" ${active?'aria-current="page"':''}><span class="ed-nav-icon">${ic(icon,key==='add'?24:20)}</span><span>${label}</span></button>`;
    }).join('');
  }
  function week() {
    const d = date(api.todayDate());
    d.setDate(d.getDate()-d.getDay()+weekOffset*7);
    const map=new Map((st().attendance||[]).map(a=>[a.date,a.status]));
    const weekdays=['রবি','সোম','মঙ্গল','বুধ','বৃহঃ','শুক্র','শনি'];
    return `<div class="ed-days">${weekdays.map((lbl,i)=>{
      const day=new Date(d);day.setDate(d.getDate()+i);
      const key=mkDate(day);const status=map.get(key)||'';
      return `<button type="button" class="ed-day ${key===api.todayDate()?'ed-today':''} ${status?'ed-'+e(status):''}" data-action="select-day" data-date="${key}" aria-label="${e(dateBN(day))} হাজিরা ${status?'দেওয়া হয়েছে':'যোগ করুন'}"><span>${lbl}</span><strong>${amt(day.getDate())}</strong><i></i></button>`;
    }).join('')}</div>`;
  }
  function bars(){
    const current=ui().month;
    const months=Array.from({length:8},(_,i)=>api.monthShift(current,i-7));
    const data=months.map(m=>({m,t:api.totals(m)}));
    const max=Math.max(0,...data.map(x=>Math.max(x.t.totalIncome,x.t.expenses)));
    if(max===0)return `<div class="ed-chart-empty">${ic('graph',20)}<span>হিসাব যোগ করলে এখানে মাসিক গ্রাফ দেখাবে</span></div>`;
    return `<div class="ed-chart" role="img" aria-label="৮ মাসের আয় ও খরচের তুলনা">${data.map(({m,t})=>`<div class="ed-chart-month"><div class="ed-chart-pair"><i title="আয় ${e(api.amountText(t.totalIncome))}" style="height:${Math.max(2,t.totalIncome/max*100)}%"></i><i title="খরচ ${e(api.amountText(t.expenses))}" style="height:${Math.max(2,t.expenses/max*100)}%"></i></div><span>${e(api.formatDate(m+'-01',{month:'short'}))}</span></div>`).join('')}</div>`;
  }
  function transaction(row){
    const expense=row.type==='expense'||row.type==='saving-in';
    return `<button type="button" class="ed-transaction" data-edit="transaction" data-id="${e(row.id)}"><span class="ed-transaction-ico">${ic(expense?'receipt':'wallet',18)}</span><span class="ed-transaction-name"><strong>${e(row.category||'হিসাব')}</strong><small>${e(row.date)}${row.note?' · '+e(row.note):''}</small></span><span class="ed-transaction-value ${expense?'negative':'positive'}">${expense?'−':'+'}${cash(row.amount)}</span></button>`;
  }
  function home() {
    const s=st(), m=ui().month, totals=api.totals(m), records=[...(s.transactions||[])].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3);
    const totalWallet=typeof window.HisabProV12?.walletTotal==='function'?window.HisabProV12.walletTotal():null;
    const name=e(s.profile.name||'ব্যবহারকারী');
    const greeting=new Date().getHours()<12?'শুভ সকাল':new Date().getHours()<17?'শুভ বিকাল':'শুভ সন্ধ্যা';
    return `<div class="ed-home">
      <header class="ed-greet"><div><div class="ed-date">${e(dateBN(new Date()))} <span class="ed-date-dot">·</span> PERSONAL SPACE</div><h1>${greeting}<span class="ed-greet-spark">✳</span></h1><p>${name}, আজকের হিসাব এক নজরে।</p></div><button type="button" class="ed-profile" data-nav="settings" aria-label="প্রোফাইল খুলুন"><img src="./assets/avatar.svg" alt="" /></button></header>
      <section class="ed-hero" aria-label="আর্থিক সারাংশ"><div class="ed-hero-top"><span class="ed-eyebrow">FINANCIAL OVERVIEW</span>${ic('graph',22)}</div><div class="ed-overview-label">ওয়ালেটের বর্তমান ব্যালেন্স</div><div class="ed-balance">${totalWallet===null?'—':amt(totalWallet)} <small>${cur()}</small></div><div class="ed-overview-sub">${(s.wallets||[]).length}টি ওয়ালেট · প্রাপ্য বেতন ব্যালেন্সে যোগ হয়নি</div>${bars()}<div class="ed-hero-foot"><span><i class="ed-key ed-income"></i> আয়</span><span><i class="ed-key ed-expense"></i> ব্যয়</span><button type="button" data-nav="reports">পূর্ণ রিপোর্ট ${ic('arrow',14)}</button></div></section>
      <div class="ed-action-row"><button data-modal="transaction" type="button" class="ed-primary-action">${ic('plus',19)} নতুন হিসাব</button><button data-nav="wallets" type="button" class="ed-secondary-action">${ic('exchange',19)} ওয়ালেট</button></div>
      <section class="ed-section"><div class="ed-section-head"><h2>এই মাসের সারাংশ</h2><button type="button" data-nav="reports">বিস্তারিত ${ic('chevron',14)}</button></div><div class="ed-metrics"><button class="ed-metric" type="button" data-nav="ledger"><small>মোট আয়</small><strong>${cash(totals.totalIncome)}</strong><span>বেতনসহ</span></button><button class="ed-metric" type="button" data-nav="ledger"><small>মোট ব্যয়</small><strong>${cash(totals.expenses)}</strong><span>এই মাস</span></button><button class="ed-metric" type="button" data-nav="attendance"><small>প্রাপ্য বেতন</small><strong>${cash(totals.salary)}</strong><span>${amt(totals.present+totals.half*.5)} দিন কাজ</span></button></div></section>
      <section class="ed-section"><div class="ed-section-head"><h2>আমার হাজিরা</h2><button type="button" data-nav="attendance">পূর্ণ ক্যালেন্ডার ${ic('chevron',14)}</button></div><div class="ed-attendance"><div class="ed-attendance-summary"><span>${ic('calendar',18)} ${amt(totals.present+totals.half*.5)} দিন উপস্থিত</span><div><button type="button" data-ed-week="prev" aria-label="আগের সপ্তাহ">‹</button><button type="button" data-ed-week="next" aria-label="পরের সপ্তাহ">›</button></div></div>${week()}</div></section>
      <section class="ed-section ed-last"><div class="ed-section-head"><h2>সাম্প্রতিক হিসাব</h2><button type="button" data-nav="ledger">সব দেখুন ${ic('chevron',14)}</button></div><div class="ed-transaction-list">${records.length?records.map(transaction).join(''):`<div class="ed-empty">${ic('receipt',23)}<span>এখনো কোনো লেনদেন নেই। নতুন হিসাব যোগ করে শুরু করুন।</span></div>`}</div></section>
    </div>`;
  }
  const menuGroups=[
    ['হিসাব পরিচালনা',[
      ['wallets','wallet','ওয়ালেট','ব্যালেন্স ও ট্রান্সফার'],['ledger','accounts','আয়–ব্যয়ের খাতা','সকল লেনদেন'],['market','cart','বাজারের হিসাব','পণ্য ও খরচ'],['find','search','স্মার্ট সার্চ','ফিল্টার ও খোঁজ']
    ]],
    ['জীবন ও পরিকল্পনা',[
      ['familyhub','users','পরিবার ও পরিকল্পনা','পরিবার, নিয়মিত খরচ, দেশে টাকা'],['attendance','calendar','হাজিরা ও বেতন','কাজ, ছুটি, ওভারটাইম'],['debts','exchange','ধার–দেনা','পাওনা ও কিস্তি'],['goals','target','সঞ্চয়ের লক্ষ্য','জমা ও অগ্রগতি']
    ]],
    ['আরও প্রয়োজনীয় টুলস',[
      ['bills','bell','মাসিক বিল','বিলের সময়সূচি'],['budget','graph','বাজেট','খরচের সীমা'],['reports','document','রিপোর্ট ও রসিদ','PDF ও মাসিক বিশ্লেষণ'],['calculator','box','ক্যালকুলেটর','দ্রুত যোগ–বিয়োগ'],['backup','shield','ব্যাকআপ ও রিস্টোর','আপনার তথ্য নিরাপদে'],['customize','settings','ড্যাশবোর্ড সেটিংস','পছন্দমতো সাজান']
    ]]
  ];
  function menu(){
    return `<div class="ed-menu"><div class="ed-menu-intro"><span>PERSONAL FINANCE TOOLS</span><h1>আপনার সব হিসাব,<br>একটি গোছানো জায়গায়।</h1><p>প্রয়োজনীয় ফাংশন বেছে নিন। আপনার আগের সব তথ্য এবং হিসাব অপরিবর্তিত থাকবে।</p></div>${menuGroups.map(([title,rows])=>`<section class="ed-menu-section"><h2>${title}</h2><div class="ed-menu-grid">${rows.map(([id,icon,title,sub])=>`<button type="button" class="ed-menu-card" data-nav="${id}"><span class="ed-menu-card-icon">${ic(icon,22)}</span><strong>${title}</strong><small>${sub}</small>${ic('chevron',14)}</button>`).join('')}</div></section>`).join('')}<button class="ed-settings-row" data-nav="settings" type="button">${ic('settings',19)} সেটিংস ও প্রোফাইল ${ic('chevron',16)}</button><p class="ed-disclaimer">Hisab Pro · ব্যক্তিগত হিসাব আপনার ডিভাইসে সংরক্ষিত থাকে। নিয়মিত ব্যাকআপ রাখুন।</p></div>`;
  }
  function onRender(){
    const root=document.getElementById('app-main');
    if(!root)return;
    const bar=document.getElementById('bottom-nav');
    if(bar){bar.innerHTML=nav();bar.className='bottom-nav ed-bottom-nav';}
    if(ui().view==='home')root.innerHTML=home();
    else if(ui().view==='more')root.innerHTML=menu();
    document.documentElement.classList.add('ed-editorial');
  }
  document.addEventListener('click',event=>{
    const target=event.target.closest('[data-ed-week]');
    if(!target)return;
    weekOffset=Math.max(-52,Math.min(52,weekOffset+(target.dataset.edWeek==='prev'?-1:1)));
    api.render();
  });
  window.HisabProV131={onRender};
  api.render();
})();
