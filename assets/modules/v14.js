/* Hisab Pro v1.4: native Back-friendly screen history and multi-job payroll.
 * User financial data remains in the existing hisab-pro-data-v1 store. */
(()=>{
  'use strict';
  const api=window.HisabProAPI;
  if(!api)return;
  const state=()=>api.state(),ui=()=>api.ui();
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const round=x=>Math.round(Number(x||0)*100)/100;
  const amount=x=>`${api.money(x)} ${esc(state().profile.currency||'SAR')}`;
  const id=()=>crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const date=()=>api.todayDate();
  const month=()=>ui().month;
  const byMonth=a=>(a||[]).filter(x=>String(x.date||'').startsWith(month()));
  const active=(a)=>a.filter(x=>x.active!==false);
  const mainJob=()=>({id:'',name:'প্রধান চাকরি',dailyWage:state().profile.dailyWage,workHours:state().profile.workHours,otMultiplier:state().profile.otMultiplier});
  const jobs=()=>[mainJob(),...(state().jobs||[])];
  const jobById=key=>jobs().find(x=>x.id===key)||mainJob();
  const ico=(name)=>{
    const shapes={briefcase:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12h18"/>',
      salary:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18m-5 5h2"/>',
      calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
      plus:'<path d="M12 4v16M4 12h16"/>',
      arrow:'<path d="m9 5 7 7-7 7"/>',
      edit:'<path d="M12 20h9M17 4l3 3L9 18H5v-4z"/>',
      check:'<path d="m5 12 4 4L19 6"/>',
      clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      arrowdown:'<path d="M12 3v17m-7-7 7 7 7-7"/>'};
    return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name]||shapes.briefcase}</svg>`;
  };
  function earnings(job){
    const entries=byMonth(state().attendance).filter(a=>String(a.jobId||'')===job.id);
    let basic=0,ot=0,hours=0,days=0,leave=0;
    for(const a of entries){
      if(a.status==='leave'){leave++;continue;}
      if(a.status!=='present'&&a.status!=='half')continue;
      const rate=Number(a.wageOverride)>0?Number(a.wageOverride):job.dailyWage;
      basic+=rate*(a.status==='half'?.5:1);
      ot+=(Number(a.overtime)||0)*rate/Math.max(.5,job.workHours)*job.otMultiplier;
      hours+=Number(a.hours)||0;days+=a.status==='half'?.5:1;
    }
    const advances=byMonth(state().salaryAdvances).filter(a=>a.jobId===job.id).reduce((s,x)=>s+Number(x.amount||0),0);
    return {basic:round(basic),ot:round(ot),gross:round(basic+ot),advances:round(advances),net:round(basic+ot-advances),hours,days,leave};
  }
  function jobCard(job){
    const e=earnings(job);
    const edit=job.id?`<button type="button" data-v14="edit-job" data-id="${esc(job.id)}" class="v14-icon-action" aria-label="চাকরি সম্পাদনা">${ico('edit')}</button>`:`<button type="button" data-nav="settings" class="v14-icon-action" aria-label="প্রধান চাকরির বেতন পরিবর্তন">${ico('edit')}</button>`;
    return `<article class="v14-job-card">
      <div class="v14-job-top"><div class="v14-job-symbol">${ico('briefcase')}</div><div class="v14-job-identity"><h3>${esc(job.name)}</h3><small>দৈনিক ${amount(job.dailyWage)} · ${api.money(job.workHours)} ঘণ্টা</small></div>${edit}</div>
      <div class="v14-job-finances"><div><small>এই মাসের অর্জিত</small><strong>${amount(e.gross)}</strong></div><div><small>অগ্রিম সমন্বয়ের পর</small><strong class="${e.net<0?'v14-negative':''}">${amount(e.net)}</strong></div></div>
      <div class="v14-job-stats"><span>${ico('calendar')} ${api.money(e.days)} দিন</span><span>${ico('clock')} ${api.money(e.hours)} ঘণ্টা</span><span>ছুটি ${e.leave} দিন</span></div>
      <div class="v14-job-actions"><button type="button" data-v14="attendance" data-id="${esc(job.id)}">${ico('plus')} হাজিরা / ছুটি</button><button type="button" data-v14="advance" data-id="${esc(job.id)}">${ico('salary')} অগ্রিম</button></div>
    </article>`;
  }
  function renderJobs(){
    const all=jobs(),earned=all.reduce((s,j)=>s+earnings(j).gross,0),adv=all.reduce((s,j)=>s+earnings(j).advances,0);
    const list=byMonth(state().salaryAdvances).slice().sort((a,b)=>b.date.localeCompare(a.date));
    return `<div class="v14-jobs-page"><div class="v14-heading"><div><span class="v14-overline">HISAB PRO · JOB MANAGER</span><h1>চাকরি ও বেতন</h1><p>একাধিক চাকরি, হাজিরা, ছুটি ও বেতন অগ্রিম</p></div><button type="button" data-v14="new-job" class="v14-btn-primary">${ico('plus')} নতুন চাকরি</button></div>
      <div class="v14-summary"><div><small>এই মাসে অর্জিত</small><strong>${amount(earned)}</strong></div><div><small>বেতন অগ্রিম</small><strong>${amount(adv)}</strong></div><div><small>সমন্বয়ের পর</small><strong>${amount(earned-adv)}</strong></div></div>
      <p class="v14-explainer">এখানের অগ্রিম বেতনের পাওনা সমন্বয় করে; ওয়ালেটে নতুন টাকা যোগ করে না। প্রকৃত টাকা হাতে পেলে আলাদা আয় লেনদেন লিখুন, যাতে দুবার গণনা না হয়।</p>
      <div class="v14-heading sub"><h2>আমার চাকরি</h2><span>${all.length}টি</span></div><div class="v14-job-list">${all.map(jobCard).join('')}</div>
      <section class="v14-advances"><div class="v14-heading sub"><h2>অগ্রিমের ইতিহাস</h2><span>${list.length}টি</span></div>${list.length?list.map(a=>`<div class="v14-advance"><span class="v14-advance-icon">${ico('arrowdown')}</span><span><strong>${esc(jobById(a.jobId).name)}</strong><small>${esc(a.date)}${a.note?' · '+esc(a.note):''}</small></span><b>${amount(a.amount)}</b><button type="button" data-v14="delete-advance" data-id="${esc(a.id)}" aria-label="অগ্রিম মুছুন">×</button></div>`).join(''):'<p class="v14-explainer">এই মাসে কোনো অগ্রিম নেই।</p>'}</section></div>`;
  }
  function dialog(title,body){
    document.getElementById('v14-dialog')?.remove();
    const shell=document.createElement('div');shell.id='v14-dialog';shell.innerHTML=`<div class="v14-backdrop"><section class="v14-dialog" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="v14-dialog-head"><h2>${esc(title)}</h2><button type="button" data-v14="close-dialog" aria-label="বন্ধ করুন">×</button></div>${body}</section></div>`;
    document.body.append(shell);shell.querySelector('input,select')?.focus({preventScroll:true});
    if(history.state?.hpScreen&&!history.state?.hpModal){try{history.pushState({...history.state,hpModal:true},'');}catch(_){}}
  }
  const close=()=>document.getElementById('v14-dialog')?.remove();
  function jobDialog(key=''){
    const j=state().jobs.find(x=>x.id===key)||{};
    dialog(j.name?'চাকরির তথ্য পরিবর্তন':'নতুন চাকরি যোগ',`<form id="v14-job-form" data-id="${esc(key)}" class="v14-form">
      <label>কোম্পানি / চাকরির নাম<input name="name" maxlength="90" required value="${esc(j.name||'')}" placeholder="যেমন: কোম্পানি A"></label>
      <div class="v14-two"><label>দৈনিক বেতন (${esc(state().profile.currency)})<input name="wage" type="number" min="0" max="10000000" step="0.01" required value="${j.dailyWage??0}"></label><label>দৈনিক ঘণ্টা<input name="hours" type="number" min="0.5" max="24" step="0.5" required value="${j.workHours??9}"></label></div>
      <label>ওভারটাইম গুণক<input name="ot" type="number" min="1" max="5" step="0.1" required value="${j.otMultiplier??1.5}"></label>
      <button type="submit" class="v14-btn-primary v14-full">${ico('check')} চাকরি সংরক্ষণ করুন</button></form>`);
  }
  function advanceDialog(jobId=''){
    dialog('বেতন অগ্রিম লিখুন',`<form id="v14-advance-form" class="v14-form">
      <label>কোন চাকরি?<select name="jobId">${jobs().map(j=>`<option value="${esc(j.id)}" ${j.id===jobId?'selected':''}>${esc(j.name)}</option>`).join('')}</select></label>
      <div class="v14-two"><label>অগ্রিমের পরিমাণ<input name="amount" type="number" min="0.01" max="10000000" step="0.01" required placeholder="0"></label><label>তারিখ<input name="date" type="date" required value="${date()}"></label></div>
      <label>নোট (ঐচ্ছিক)<input name="note" maxlength="180" placeholder="কোন মাসের অগ্রিম"></label>
      <button type="submit" class="v14-btn-primary v14-full">${ico('check')} অগ্রিম সংরক্ষণ করুন</button></form>`);
  }
  function onRender(){
    const main=document.getElementById('app-main');if(!main)return;
    if(ui().view==='jobmanager'){main.innerHTML=renderJobs();}
    if(ui().view==='more'){
      const target=main.querySelector('.ed-menu-section');
      if(target&&!main.querySelector('[data-nav="jobmanager"]')){
        const tile=document.createElement('button');tile.type='button';tile.className='ed-menu-card v14-menu-card';tile.dataset.nav='jobmanager';
        tile.innerHTML=`<span class="ed-menu-card-icon">${ico('briefcase')}</span><span class="ed-menu-card-copy"><b>চাকরি ও বেতন ম্যানেজার</b><small>একাধিক চাকরি · ছুটি · বেতন অগ্রিম</small></span><span class="v14-arrow">${ico('arrow')}</span>`;
        const grid=target.querySelector('.ed-menu-grid')||target.querySelector('.ed-menu-cards');
        if(grid)grid.prepend(tile);else target.append(tile);
      }
    }
  }
  document.addEventListener('click',e=>{
    const btn=e.target.closest('[data-v14]');if(!btn)return;
    e.preventDefault();const act=btn.dataset.v14, key=btn.dataset.id||'';
    if(act==='new-job')jobDialog();
    if(act==='edit-job')jobDialog(key);
    if(act==='advance')advanceDialog(key);
    if(act==='attendance')api.openModal('attendance','',{date:date(),jobId:key});
    if(act==='close-dialog')close();
    if(act==='delete-advance'){
      if(!confirm('এই অগ্রিমের রেকর্ড মুছে ফেলবেন?'))return;
      state().salaryAdvances=state().salaryAdvances.filter(a=>a.id!==key);api.save();api.render();api.toast('অগ্রিমের হিসাব মুছে দেওয়া হয়েছে');
    }
  });
  document.addEventListener('submit',e=>{
    if(!['v14-job-form','v14-advance-form'].includes(e.target.id))return;
    e.preventDefault();const data=new FormData(e.target),get=n=>String(data.get(n)||'').trim(),num=n=>Number(data.get(n));
    if(e.target.id==='v14-job-form'){
      const name=get('name'),wage=num('wage'),hours=num('hours'),ot=num('ot');
      if(!name||![wage,hours,ot].every(Number.isFinite)||wage<0||wage>10000000||hours<.5||hours>24||ot<1||ot>5){api.toast('সঠিক চাকরি ও বেতনের তথ্য দিন');return;}
      const old=state().jobs.find(j=>j.id===e.target.dataset.id);
      if(old)Object.assign(old,{name,dailyWage:round(wage),workHours:hours,otMultiplier:ot});
      else{if(state().jobs.length>=30){api.toast('৩০টির বেশি চাকরি রাখা যাবে না');return;}state().jobs.push({id:id(),name,dailyWage:round(wage),workHours:hours,otMultiplier:ot,active:true});}
      api.save();close();api.render();api.toast('চাকরি সংরক্ষিত হয়েছে');
    }else{
      const jobId=get('jobId'),amount=num('amount'),day=get('date');
      if(!jobs().some(j=>j.id===jobId)||!Number.isFinite(amount)||amount<=0||amount>10000000||!/^\d{4}-\d{2}-\d{2}$/.test(day)){api.toast('সঠিক অগ্রিম ও তারিখ লিখুন');return;}
      state().salaryAdvances.push({id:id(),jobId,date:day,amount:round(amount),note:get('note').slice(0,180)});
      api.save();close();api.render();api.toast('অগ্রিম সংরক্ষিত হয়েছে');
    }
  });
  document.addEventListener('click',e=>{if(e.target.classList.contains('v14-backdrop'))close()});

  // Android's WebView MainActivity uses canGoBack()/goBack(). SPA route changes
  // must create web history entries, otherwise hardware Back exits the app.
  try{history.replaceState({...history.state,hpScreen:'home',hpModal:false},'');}catch(_){ }
  let restoringRoute=false;
  const originalNavigate=api.navigate.bind(api);
  // Extra modules sometimes change screens directly instead of data-nav clicks.
  // Record those route changes too so Android Back returns to the prior screen.
  api.navigate=function(view){
    if(!restoringRoute && ui().view!==view && history.state?.hpScreen!==view){
      try{history.pushState({hpScreen:view,hpModal:false},'');}catch(_){ }
    }
    return originalNavigate(view);
  };
  window.addEventListener('click',event=>{
    const node=event.target.closest('[data-nav]');if(!node)return;
    const to=node.dataset.nav;
    if(!to||ui().view===to)return;
    try{history.pushState({hpScreen:to,hpModal:false},'');}catch(_){ }
  },true);
  // The original app contains four modal systems. Add a history entry only
  // when an actual dialog opens, and consume it when the dialog closes.
  const modalOpen=()=>Boolean(document.querySelector(
    '#modal-root .modal-overlay, #v11-modal-root .v11-overlay, #v12-modal .v12-shade, #v13-modal .v13-overlay, #v14-dialog .v14-backdrop, #v15-dialog .hp15-backdrop')); 
  let modalBackPending=false;
  function synchronizeModalHistory(){
    if(modalOpen()&&!history.state?.hpModal){
      try{history.pushState({...history.state,hpModal:true},'');}catch(_){ }
    }else if(!modalOpen()&&history.state?.hpModal&&!modalBackPending){
      modalBackPending=true;
      try{history.back();}catch(_){modalBackPending=false;}
    }
  }
  window.addEventListener('click',()=>setTimeout(synchronizeModalHistory,0),true);
  window.addEventListener('submit',()=>setTimeout(synchronizeModalHistory,0),true);
  function dismissOverlays(){
    document.getElementById('v15-dialog')?.remove();
    close();
    const v13=document.querySelector('#v13-modal [data-v13="close-modal"]');if(v13)v13.click();
    const v12=document.querySelector('#v12-modal [data-v12="close-modal"]');if(v12)v12.click();
    const v11=document.querySelector('#v11-modal-root [data-v11="close-modal"]');if(v11)v11.click();
    api.closeModal();
  }
  window.addEventListener('popstate',event=>{
    modalBackPending=false;
    const back=event.state||{},target=back.hpScreen||'home';
    dismissOverlays();
    if(ui().view!==target){restoringRoute=true;try{api.navigate(target);}finally{restoringRoute=false;}}
  });
  window.HisabProV14={onRender,earnings};
  api.render();
})();
