/* Hisab Pro 1.2.1 — compact premium home, visual-only enhancement.
   Works on the existing v1 / v1.1 / v1.2 local data without writing, wiping,
   or migrating any financial record. */
(() => {
  'use strict';
  const api=window.HisabProAPI;
  if(!api) return;
  const paths={
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/><path d="m9 16 2 2 4-4"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    wallet:'<rect x="3" y="6" width="18" height="15" rx="3"/><path d="M4 10h17M16 15h2"/>',
    salary:'<rect x="2.5" y="6" width="19" height="14" rx="3"/><path d="M7 6V4h10v2M12 10v6m-2-4.5c0-.8 4-.8 4 0s-4 .9-4 1.8 4 1 4 0"/>',
    expense:'<path d="M3 5h2l2.3 10h11.8L21 8H6"/><circle cx="9" cy="19" r="1"/><circle cx="18" cy="19" r="1"/>',
    piggy:'<path d="M5 11a7 7 0 0 1 7-5 8 8 0 0 1 5 2h3v4l-2 1c-.3 2-1.5 3.2-3 4v2h-3v-2H9v2H6v-3c-2-1-3-3-3-5a6 6 0 0 1 2-4"/><path d="M13 5c0-1 1-2 2-2M15 10h.01"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    chevronLeft:'<path d="m15 18-6-6 6-6"/>',
    chevronRight:'<path d="m9 18 6-6-6-6"/>',
    menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
    dot:'<circle cx="12" cy="12" r="7"/><path d="m9 12 2 2 4-4"/>',
    edit:'<path d="M12 20h9M14 4l6 6-11 11-4 1 1-4L17 3a2 2 0 0 1 3 3"/>',
    spark:'<path d="m12 2 2 7 7 3-7 2-2 8-3-8-7-2 7-3 3-7z"/>',
    download:'<path d="M12 3v13m-5-5 5 5 5-5M4 18v3h16v-3"/>',
    receipt:'<path d="M5 3h14v18l-3-2-3 2-3-2-3 2-2-2zM8 8h8M8 12h8"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
    shield:'<path d="M12 2 4 5v7c0 5 3 8 8 10 5-2 8-5 8-10V5z"/><path d="m8 12 3 3 5-6"/>',
    alert:'<path d="M12 3 2 21h20L12 3zM12 9v5M12 18h.01"/>',
    up:'<path d="M4 16 10 10l4 4 6-7"/>'
  };
  const icon=(name,size=19)=>`<svg class="hp-icon" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${paths[name]||paths.spark}</svg>`;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=n=>api.money(Number(n)||0);
  const sum=(rows,fn)=>rows.reduce((x,v)=>x+fn(v),0);
  const monthString=m=>new Date(m+'-01T12:00:00').toLocaleDateString('bn-BD',{month:'long',year:'numeric'});
  const curr=()=>esc(api.state().profile.currency||'SAR');
  const amount=n=>`${fmt(n)} <small>${curr()}</small>`;
  const getMonthDays=(m)=>{
    const [year,mon]=m.split('-').map(Number);
    const days=new Date(year,mon,0).getDate();
    const offset=new Date(year,mon-1,1).getDay();
    return {days,offset};
  };
  const statusMap={present:'present',half:'half',absent:'absent',leave:'leave'};
  function calendarMarkup(){
    const s=api.state(),u=api.ui(),{days,offset}=getMonthDays(u.month),items=new Map(s.attendance.map(a=>[a.date,a]));
    const heads=['রবি','সোম','মঙ্গল','বুধ','বৃহঃ','শুক্র','শনি'].map(x=>`<span class="hp-week-head">${x}</span>`).join('');
    const blanks=Array(offset).fill('<span class="hp-cal-blank" aria-hidden="true"></span>').join('');
    let cells='';
    for(let d=1;d<=days;d++){
      const date=`${u.month}-${String(d).padStart(2,'0')}`;
      const a=items.get(date);
      const label=a?({'present':'উপস্থিত','half':'অর্ধদিবস','leave':'ছুটি','absent':'অনুপস্থিত'}[a.status]||'হাজিরা'):'হাজিরা লিখুন';
      const status=statusMap[a?.status]||'none';
      cells+=`<button type="button" class="hp-cal-day hp-day-${status} ${date===api.todayDate()?'hp-today':''} ${date===u.selectedDate?'hp-picked':''}" data-action="select-day" data-date="${date}" aria-label="${esc(date)}, ${label}"><span>${fmt(d)}</span>${a?'<i class="hp-status-dot"></i>':''}</button>`;
    }
    return `<section class="hp-calendar hp-surface" aria-label="হাজিরা ক্যালেন্ডার"><div class="hp-section-title"><div><span class="hp-title-icon">${icon('calendar',21)}</span><div><h2>হাজিরা ক্যালেন্ডার</h2><small>দিনে চাপ দিয়ে হাজিরা লিখুন</small></div></div><button type="button" data-nav="attendance" class="hp-view-all">সব দেখুন ${icon('arrow',15)}</button></div><div class="hp-month-row"><button type="button" data-action="month-prev" aria-label="আগের মাস">${icon('chevronLeft',19)}</button><strong>${monthString(u.month)}</strong><button type="button" data-action="month-next" aria-label="পরের মাস">${icon('chevronRight',19)}</button></div><div class="hp-calendar-grid">${heads}${blanks}${cells}</div><div class="hp-calendar-legend"><span><i class="hp-dot green"></i>কাজ</span><span><i class="hp-dot yellow"></i>অর্ধদিবস</span><span><i class="hp-dot coral"></i>অনুপস্থিত</span><span><i class="hp-dot gray"></i>ছুটি</span></div></section>`;
  }
  const smallTile=(ic,label,value,extra,cls,target)=>`<button type="button" class="hp-hero-tile ${cls}" data-nav="${target}"><span class="hp-tile-icon">${icon(ic,24)}</span><span class="hp-tile-copy"><span>${label}</span><strong>${value}</strong><small>${extra}</small></span></button>`;
  const financeTile=(ic,name,val,cls,target)=>`<button type="button" class="hp-finance-tile ${cls}" data-nav="${target}"><span class="hp-finance-ico">${icon(ic,20)}</span><span><small>${name}</small><strong>${val}</strong></span><span class="hp-finance-arrow">${icon('chevronRight',17)}</span></button>`;
  function renderHome(){
    const s=api.state(),u=api.ui(),t=api.totals(u.month),m=u.month;
    const attMonth=(s.attendance||[]).filter(a=>a.date.slice(0,7)===m),daysInMonth=getMonthDays(m).days;
    const usedWallet=window.HisabProV12?.walletTotal?window.HisabProV12.walletTotal():0;
    const limit=s.budgets?.[m]??s.profile.monthlyBudget??0;
    const debt=sum(s.debts||[],d=>d.direction==='borrowed'?Math.max(0,d.total-d.paid):0);
    const hourDay=Number(s.profile.workHours||9);
    const dateText=api.formatDate(api.todayDate(),{day:'numeric',month:'long',year:'numeric'});
    const hour=new Date().getHours(),greeting=hour<12?'সুপ্রভাত':hour<17?'শুভ বিকাল':'শুভ সন্ধ্যা';
    const name=esc(s.profile.name);
    const notice=s.demo?`<div class="hp-demo">${icon('alert',17)} <span>এখন নমুনা হিসাব দেখছেন।</span><button type="button" data-action="clear-demo">নিজের হিসাব শুরু</button></div>`:'';
    const recent=(s.transactions||[]).slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3);
    return `<div class="hp121-home">
      <div class="hp-top-profile"><div class="hp-profile-left"><img src="./assets/avatar.svg" class="hp-profile-avatar" alt="প্রোফাইল ছবি"/><div><span class="hp-greeting">${greeting}</span><h1>${name} <span class="hp-verified" aria-label="প্রোফাইল">${icon('dot',14)}</span></h1><p>${icon('calendar',14)} ${dateText}</p></div></div><div class="hp-quote"><span>সঠিক হিসাব</span><span>সফল জীবনের চাবিকাঠি</span><i></i></div></div>
      ${notice}
      <div class="hp-pay-tiles">
      ${smallTile('calendar','উপস্থিত',`${fmt(t.present+t.half*.5)} দিন`,`এই মাসে ${fmt(daysInMonth)} দিন`,'hp-blue','attendance')}
      ${smallTile('clock','কাজ',`${fmt(t.hours)} ঘণ্টা`,`প্রতি দিন ${fmt(hourDay)} ঘণ্টা`,'hp-teal','attendance')}
      ${smallTile('salary','বেতন',amount(t.salary),`দৈনিক ${fmt(s.profile.dailyWage)} ${curr()}`,'hp-gold','attendance')}
      </div>
      ${calendarMarkup()}
      <section class="hp-money"><div class="hp-section-title"><div><span class="hp-title-icon">${icon('wallet',20)}</span><div><h2>আমার হিসাব</h2><small>আপনার অর্থের সংক্ষিপ্ত চিত্র</small></div></div><button type="button" data-nav="more" class="hp-view-all">সব ফাংশন ${icon('arrow',15)}</button></div><div class="hp-finance-grid">
        ${financeTile('up','মোট আয়',amount(t.totalIncome),'hp-blue','ledger')}
        ${financeTile('expense','মোট খরচ',amount(t.expenses),'hp-green','ledger')}
        ${financeTile('piggy','সঞ্চয়',amount(t.savings),'hp-violet','goals')}
        ${financeTile('clock','ওভারটাইম',`${fmt(t.overtime)} <small>ঘণ্টা</small>`,'hp-amber','attendance')}
      </div></section>
      <section class="hp-glance hp-surface"><div class="hp-section-title"><div><span class="hp-title-icon">${icon('spark',20)}</span><div><h2>দ্রুত সারাংশ</h2><small>বিস্তারিত হিসাব মেনুতে</small></div></div></div><div class="hp-glance-row"><button type="button" data-v12nav="wallets"><span class="hp-miniicon">${icon('wallet',19)}</span><span>ওয়ালেট</span><strong>${amount(usedWallet)}</strong></button><button type="button" data-nav="budget"><span class="hp-miniicon">${icon('target',19)}</span><span>বাজেট বাকি</span><strong>${amount(limit-t.expenses)}</strong></button><button type="button" data-nav="debts"><span class="hp-miniicon">${icon('receipt',19)}</span><span>মোট দেনা</span><strong>${amount(debt)}</strong></button></div></section>
      <section class="hp-history hp-surface"><div class="hp-section-title"><div><span class="hp-title-icon">${icon('receipt',20)}</span><div><h2>সাম্প্রতিক লেনদেন</h2><small>সর্বশেষ ৩টি হিসাব</small></div></div><button type="button" data-v12nav="find" class="hp-view-all">সব দেখুন ${icon('arrow',15)}</button></div>${recent.length?recent.map(r=>`<button type="button" class="hp-history-item" data-edit="transaction" data-id="${esc(r.id)}"><span class="hp-entry-ico ${r.type==='expense'?'out':'in'}">${icon(r.type==='expense'?'expense':'up',17)}</span><span><b>${esc(r.category)}</b><small>${esc(r.date)}</small></span><strong class="${r.type==='expense'?'hp-neg':'hp-pos'}">${r.type==='expense'?'-':'+'}${amount(r.amount)}</strong></button>`).join(''):`<p class="hp-empty">হিসাব যোগ করলে এখানে দেখা যাবে।</p>`}</section>
      <button class="hp-tools-open" type="button" data-nav="more">${icon('menu',20)} সব টুলস ও সেটিংস খুলুন ${icon('arrow',17)}</button>
    </div>`;
  }
  function decoratePage(){
    // Existing forms, buttons and data handlers remain intact on all pages.
    const main=document.querySelector('#app-main');
    if(!main)return;
    // Move v1.2 extensions into the "More" menu instead of duplicating in ledgers/settings.
    if(['ledger','settings'].includes(api.ui().view))main.querySelector('.v12-tools-panel')?.remove();
    const iconWords=[['💳','wallet'],['🛒','expense'],['🔎','search'],['🔍','search'],['🛡️','shield'],['🛡','shield'],['✨','spark'],['⚙️','edit'],['⚙','edit']];
    main.querySelectorAll('.v12-wallet-icon').forEach(el=>{
      const old=el.textContent.trim();
      el.innerHTML=icon(old==='💵'?'salary':old==='🏦'?'wallet':old==='📱'?'wallet':'wallet',23);
    });
    main.querySelectorAll('.v12-btn,.v12-page-head h1,.v12-card-head h2,.tool-title').forEach(el=>{
      // Only replace a leading decorative emoji; do not mutate numeric values or form fields.
      const node=[...el.childNodes].find(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim());
      if(!node)return;
      const raw=node.textContent,trim=raw.trimStart();
      for(const [emoji,key] of iconWords){if(trim.startsWith(emoji)){
        node.textContent=raw.replace(emoji,'');
        el.insertAdjacentHTML('afterbegin',`<span class="hp-inline-icon">${icon(key,17)}</span>`);
        break;
      }}
    });
  }
  function onRender(){
    const main=document.querySelector('#app-main');if(!main)return;
    if(api.ui().view==='home')main.innerHTML=renderHome();
    else decoratePage();
  }
  window.HisabProV121={onRender};
  api.render();
})();
