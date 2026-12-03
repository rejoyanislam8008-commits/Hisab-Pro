/* Hisab Pro 1.2.2 — clean-start finance home and mobile navigation.
   Presentation only. Does not delete or overwrite existing records. */
(() => {
  'use strict';
  const api = window.HisabProAPI;
  if (!api) return;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const paths = {
    home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m5 5-2 2-1-1"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    money:'<rect x="2.5" y="6" width="19" height="13" rx="3"/><path d="M12 9v7m-2-5c0-.7 4-.7 4 .2s-4 .8-4 1.8 4 .9 4 0M5 3h14"/>',
    coins:'<circle cx="10" cy="10" r="7"/><path d="M10 6v8M7 8h6m-6 4h6M15 17l3 3 4-4"/>',
    minus:'<path d="M4 12h16"/>',
    chart:'<rect x="3" y="11" width="4" height="10" rx="1"/><rect x="10" y="6" width="4" height="15" rx="1"/><rect x="17" y="2" width="4" height="19" rx="1"/>',
    plus:'<path d="M12 4v16M4 12h16"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
    arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
    left:'<path d="m15 18-6-6 6-6"/>',
    right:'<path d="m9 18 6-6-6-6"/>',
    wallet:'<rect x="3" y="6" width="18" height="15" rx="3"/><path d="M4 10h17M16 15h2"/>',
    pig:'<path d="M4 10a7 7 0 0 1 8-5c3 0 5 2 6 4h3v4l-2 1c0 3-2 4-4 4v2h-3v-2H9v2H6v-3c-2-1-3-3-3-5a6 6 0 0 1 1-2Z"/><path d="M14 5c0-1 1-2 2-2M15 11h.01"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    briefcase:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M9 7V4h6v3M3 12h18"/>',
    shield:'<path d="M12 2 4 5v7c0 5 3 8 8 10 5-2 8-5 8-10V5Z"/><path d="m8 12 3 3 5-6"/>',
    gift:'<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M12 9v12M3 13h18m-6-4c5-3 3-7 0-6-2 1-3 6-3 6s-1-5-3-6C6 2 4 6 9 9"/>'
  };
  const icon = (key, size=19) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[key]||paths.grid}</svg>`;
  const monthName = date => date.toLocaleDateString('bn-BD',{month:'long',year:'numeric'});
  const dateLong = date => date.toLocaleDateString('bn-BD',{day:'numeric',month:'long',year:'numeric'});
  const fmt = n => api.money(Number(n)||0);
  const curr = () => esc(api.state().profile.currency||'SAR');
  const money = n => `${fmt(n)} <small>${curr()}</small>`;
  const fromYmd = d => new Date(`${d}T12:00:00`);
  const dateYmd = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  let weekOffset=0;
  const navs=[['home','হোম','home'],['attendance','হাজিরা','calendar'],['add','যোগ করুন','plus'],['reports','রিপোর্ট','chart'],['more','মেনু','grid']];
  function navMarkup(){
    const view=api.ui().view;
    return navs.map(([id,label,ic])=>{
      const active=id===view||(id==='more'&&!['home','attendance','reports'].includes(view));
      return `<button type="button" class="hp122-nav-item ${active?'is-active':''} ${id==='add'?'hp122-nav-add':''}" ${id==='add'?'data-modal="quick"':`data-nav="${id}"`} aria-label="${label}" ${active?'aria-current="page"':''}>
        <span class="hp122-nav-icon">${icon(ic,id==='add'?25:21)}</span><span class="hp122-nav-label">${label}</span></button>`;
    }).join('');
  }
  function banner(){
    const s=api.state(),now=new Date(),g=now.getHours()<12?'সুপ্রভাত':now.getHours()<17?'শুভ বিকাল':'শুভ সন্ধ্যা';
    return `<section class="hp122-banner"><div class="hp122-profile"><img src="./assets/avatar.svg" alt="" class="hp122-avatar"/><div class="hp122-profile-copy"><span>${g} <span class="hp122-emoji">✦</span></span><strong>${esc(s.profile.name||'ব্যবহারকারী')}</strong><small>${icon('calendar',12)} ${dateLong(now)}</small></div></div><div class="hp122-motto"><b>সঠিক হিসাব</b><span>সুন্দর আগামী</span><i></i></div></section>`;
  }
  function stats(){
    const t=api.totals(api.ui().month),s=api.state();
    const rows=[
      ['calendar','উপস্থিত',`${fmt(t.present+t.half*.5)} দিন`,'attendance','sea'],
      ['clock','কাজ',`${fmt(t.hours)} ঘণ্টা`,'attendance','cyan'],
      ['money','প্রাপ্য বেতন',money(t.salary),'attendance','gold']
    ];
    return `<section class="hp122-stats" aria-label="চলতি মাসের চাকরির হিসাব">${rows.map(([ic,l,v,link,cl])=>`<button type="button" class="hp122-stat ${cl}" data-nav="${link}"><span class="hp122-stat-icon">${icon(ic,18)}</span><span class="hp122-stat-label">${l}</span><strong>${v}</strong></button>`).join('')}</section>`;
  }
  function weekStrip(){
    const cur=fromYmd(api.todayDate());
    // Start the displayed week on Sunday; the daily records are never edited here.
    cur.setDate(cur.getDate()-cur.getDay()+weekOffset*7);
    const last=new Date(cur);last.setDate(cur.getDate()+6);
    const byDate=new Map((api.state().attendance||[]).map(a=>[a.date,a]));
    const labels=['রবি','সোম','মঙ্গল','বুধ','বৃহঃ','শুক্র','শনি'];
    const days=Array.from({length:7},(_,i)=>{
      const d=new Date(cur);d.setDate(cur.getDate()+i);
      const key=dateYmd(d),att=byDate.get(key);
      const names={present:'উপস্থিত',half:'অর্ধদিবস',leave:'ছুটি',absent:'অনুপস্থিত'};
      const cls=att?.status||'none';
      return `<button type="button" class="hp122-week-day hp122-${cls} ${key===api.todayDate()?'today':''}" data-action="select-day" data-date="${key}" aria-label="${esc(dateLong(d))}, ${names[att?.status]||'হাজিরা যোগ করুন'}"><span>${labels[i]}</span><strong>${fmt(d.getDate())}</strong><i></i></button>`;
    }).join('');
    return `<section class="hp122-week hp122-surface"><div class="hp122-section-heading"><div class="hp122-title-symbol">${icon('calendar',19)}</div><div class="hp122-title-copy"><h2>হাজিরা ক্যালেন্ডার</h2><small>তারিখে চাপ দিয়ে হাজিরা লিখুন</small></div><button type="button" data-nav="attendance" class="hp122-small-link">পুরো মাস ${icon('arrow',14)}</button></div>
      <div class="hp122-week-controls"><button type="button" data-hp122-week="prev" aria-label="আগের সপ্তাহ">${icon('left',18)}</button><span>${monthName(cur)}${cur.getMonth()===last.getMonth()?'':' — '+monthName(last)}</span><button type="button" data-hp122-week="next" aria-label="পরের সপ্তাহ">${icon('right',18)}</button></div>
      <div class="hp122-week-grid">${days}</div>
      <div class="hp122-week-foot"><span><i class="hp122-mark green"></i>উপস্থিত</span><span><i class="hp122-mark yellow"></i>অর্ধদিবস</span><span><i class="hp122-mark red"></i>অনুপস্থিত</span><span><i class="hp122-mark gray"></i>ছুটি</span></div>
    </section>`;
  }
  function finance(){
    const t=api.totals(api.ui().month);
    const rows=[
      ['wallet','মোট আয়',money(t.totalIncome),'ledger','blue'],
      ['minus','মোট খরচ',money(t.expenses),'ledger','green'],
      ['pig','সঞ্চয়',money(t.savings),'goals','violet'],
      ['clock','ওভারটাইম',`${fmt(t.overtime)} <small>ঘণ্টা</small>`,'attendance','amber']
    ];
    return `<section class="hp122-finance"><div class="hp122-section-heading"><div class="hp122-title-symbol">${icon('wallet',19)}</div><div class="hp122-title-copy"><h2>আমার হিসাব</h2><small>সকল হিসাব আপনার নিয়ন্ত্রণে</small></div><button type="button" data-nav="more" class="hp122-small-link">আরও ${icon('arrow',14)}</button></div><div class="hp122-fin-grid">${rows.map(([ic,l,v,link,cl])=>`<button type="button" class="hp122-fin-card ${cl}" data-nav="${link}"><span class="hp122-fin-symbol">${icon(ic,19)}</span><span class="hp122-fin-text"><small>${l}</small><strong>${v}</strong></span>${icon('right',13)}</button>`).join('')}</div></section>`;
  }
  function recent(){
    const entries=(api.state().transactions||[]).slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,2);
    return `<section class="hp122-recent hp122-surface"><div class="hp122-section-heading"><div class="hp122-title-symbol">${icon('coins',18)}</div><div class="hp122-title-copy"><h2>সাম্প্রতিক হিসাব</h2><small>আপনার সর্বশেষ লেনদেন</small></div><button type="button" data-nav="ledger" class="hp122-small-link">সব দেখুন ${icon('arrow',14)}</button></div>
    ${entries.length?entries.map(t=>`<button type="button" class="hp122-entry" data-edit="transaction" data-id="${esc(t.id)}"><span class="hp122-entry-icon">${icon(t.type==='expense'?'minus':'wallet',17)}</span><span class="hp122-entry-name"><b>${esc(t.category)}</b><small>${esc(t.date)} · ${esc(t.note||'লেনদেন')}</small></span><strong class="${t.type==='expense'?'negative':'positive'}">${t.type==='expense'?'-':'+'}${money(t.amount)}</strong></button>`).join(''):`<div class="hp122-zero"><div>${icon('wallet',22)}</div><span>এখনো কোনো লেনদেন নেই</span><button type="button" data-modal="transaction">${icon('plus',13)} নতুন হিসাব</button></div>`}
    </section>`;
  }
  function demoNotice(){
    if(!api.state().demo)return '';
    // Legacy demo records are NOT auto-deleted because the user may have edited them.
    return `<div class="hp122-legacy" role="note"><span>পুরোনো নমুনা তথ্য রয়েছে। নিজের হিসাব থাকলে আগে ব্যাকআপ নিন।</span><button type="button" data-action="clear-demo">নমুনা পরিষ্কার</button></div>`;
  }
  function renderHome(){
    return `<div class="hp122-home">${banner()}${demoNotice()}${stats()}${weekStrip()}${finance()}${recent()}<button type="button" data-nav="more" class="hp122-more-btn">${icon('grid',18)} সব ফাংশন ও সেটিংস ${icon('arrow',16)}</button></div>`;
  }
  function onRender(){
    const nav=document.getElementById('bottom-nav');
    if(nav){nav.classList.add('hp122-dock');nav.innerHTML=navMarkup();}
    const main=document.getElementById('app-main');
    if(main&&api.ui().view==='home')main.innerHTML=renderHome();
  }
  document.addEventListener('click',event=>{
    const control=event.target.closest('[data-hp122-week]');
    if(!control)return;
    weekOffset=Math.max(-53,Math.min(53,weekOffset+(control.dataset.hp122Week==='prev'?-1:1)));
    api.render();
  });
  window.HisabProV122={onRender};
  api.render();
})();
