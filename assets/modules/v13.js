/* Hisab Pro 1.3 — Family, monthly expenses, remittances and reminders.
 * No network dependency, no sample transactions, no background posting.
 * The source-of-truth is the same validated 'hisab-pro-data-v1' JSON as v1.2.2. */
(() => {
  'use strict';
  const api = window.HisabProAPI;
  if (!api) return;
  const s = () => api.state();
  const ui = () => api.ui();
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num = n => Number(n) || 0;
  const round = n => Math.round((Number(n)||0)*100)/100;
  const amt = n => `${api.money(round(n))} ${esc(s().profile.currency)}`;
  const fmt = n => api.money(round(n));
  const id = () => globalThis.crypto?.randomUUID?.() || `hp13-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const today = () => api.todayDate();
  const validDate = x => /^\d{4}-\d{2}-\d{2}$/.test(x) && new Date(`${x}T12:00:00`).toString() !== 'Invalid Date';
  const month = () => ui().month;
  const saved = (message) => {api.save(); api.render(); api.toast(message || 'হিসাব সংরক্ষিত হয়েছে');};
  let tab = 'overview';
  const PATHS = {
    users:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-2a6 6 0 0 1 12 0v2M16 6a3 3 0 0 1 0 6M18 16a4 4 0 0 1 3 4v1"/>',
    repeat:'<path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/>',
    send:'<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    alert:'<path d="m12 3 10 18H2Z"/><path d="M12 9v5m0 3h.01"/>',
    chart:'<path d="M3 18h18M5 14l5-6 4 4 5-8"/>',
    wallet:'<rect x="2" y="5" width="20" height="16" rx="3"/><path d="M2 10h20m-5 5h2"/>',
    plus:'<path d="M12 4v16M4 12h16"/>',
    edit:'<path d="m4 20 4-.7L20 7l-3-3L5 16Z"/>',
    trash:'<path d="M3 6h18M8 6V4h8v2m-10 0 1 15h10l1-15M10 10v7m4-7v7"/>',
    back:'<path d="m15 18-6-6 6-6"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',
    check:'<path d="m4 13 5 5L20 6"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  };
  const ico = (key, size=20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[key] || PATHS.wallet}</svg>`;
  const dateLabel = x => api.formatDate(x, {day:'numeric',month:'short',year:'numeric'});
  const monthLabel = x => api.formatDate(x+'-01',{month:'long',year:'numeric'});
  const card = (name,body,meta='') => `<section class="v13-card"><div class="v13-card-title"><h3>${name}</h3>${meta ? `<small>${meta}</small>`:''}</div>${body}</section>`;
  const empty = (message,extra='') => `<div class="v13-empty">${ico('wallet',25)}<strong>${message}</strong>${extra?`<small>${extra}</small>`:''}</div>`;
  const btn = (action,label,extra='') => `<button class="v13-btn ${extra}" type="button" data-v13="${action}">${label}</button>`;
  const walletChoices = chosen => s().wallets.map(w=>`<option value="${esc(w.id)}" ${w.id===chosen?'selected':''}>${esc(w.name)}</option>`).join('');
  const field = (name,label,value='',type='text',opts='') => `<label class="v13-field"><span>${label}</span><input name="${name}" type="${type}" value="${esc(value)}" ${opts}></label>`;
  const select = (name,label,choices,value) => `<label class="v13-field"><span>${label}</span><select name="${name}" required>${choices.map(([key,text])=>`<option value="${esc(key)}" ${value===key?'selected':''}>${esc(text)}</option>`).join('')}</select></label>`;
  const walletSelect = selected => `<label class="v13-field"><span>ওয়ালেট</span><select name="walletId" required>${walletChoices(selected || s().wallets[0]?.id)}</select></label>`;
  const categories = ['পরিবার','বাজার','খাবার','বাসা ভাড়া','মোবাইল/ইন্টারনেট','স্বাস্থ্য','শিক্ষা','যাতায়াত','বিল','অন্যান্য'];
  const monthDays = key => {const [y,m]=key.split('-').map(Number);return new Date(y,m,0).getDate();};
  const dueDate = (key,day) => `${key}-${String(Math.min(monthDays(key),num(day))).padStart(2,'0')}`;
  const isPaid = (rule,key) => s().transactions.some(t=>t.type==='expense'&&t.reference===`recurring:${rule.id}:${key}`);
  const familyTx = person => s().transactions.filter(t=>t.reference===`family:${person.id}`);
  const byMonth = list => list.filter(x=>x.date?.startsWith(month()));
  const expense = () => byMonth(s().transactions).filter(x=>x.type==='expense').reduce((a,b)=>a+num(b.amount),0);
  const income = () => byMonth(s().transactions).filter(x=>x.type==='income').reduce((a,b)=>a+num(b.amount),0);
  const monthRemittance = () => byMonth(s().remittances).reduce((a,b)=>a+num(b.amount)+num(b.fee),0);
  function billsDue() {
    const m=month(), t=today(); const out=[];
    for(const b of s().bills)if(!b.paidMonths.includes(m))out.push({id:b.id,label:b.name,date:dueDate(m,b.dueDay),amount:b.amount,kind:'bill'});
    for(const rule of s().recurringRules)if(rule.enabled&&!isPaid(rule,m))out.push({id:rule.id,label:rule.title,date:dueDate(m,rule.day),amount:rule.amount,kind:'recurring'});
    for(const d of s().debts)if(d.dueDate&&num(d.total)>num(d.paid)&&d.dueDate.slice(0,7)===m)out.push({id:d.id,label:d.name,date:d.dueDate,amount:num(d.total)-num(d.paid),kind:'debt'});
    return out.sort((a,b)=>a.date.localeCompare(b.date)).map(x=>({...x,status:x.date<t?'overdue':x.date===t?'today':'soon'}));
  }
  const tabs = [
    ['overview','সারাংশ','chart'],['family','পরিবার','users'],['recurring','নিয়মিত','repeat'],
    ['remit','দেশে টাকা','send'],['goals','সঞ্চয়','target'],['alerts','রিমাইন্ডার','alert']
  ];
  function overview(){
    const due=billsDue(),dueNow=due.filter(d=>d.status!=='soon').length;
    const rem=monthRemittance(),tx=api.totals(month()),net=income()-expense();
    const families=s().familyMembers.length;
    return `<div class="v13-summary-grid">
      <div class="v13-metric teal"><small>পরিবারের সদস্য</small><strong>${fmt(families)}</strong><span>${ico('users',20)}</span></div>
      <div class="v13-metric gold"><small>নিয়মিত খরচ</small><strong>${fmt(s().recurringRules.filter(r=>r.enabled).length)}</strong><span>${ico('repeat',20)}</span></div>
      <div class="v13-metric blue"><small>দেশে পাঠানো · ${monthLabel(month())}</small><strong>${amt(rem)}</strong><span>${ico('send',20)}</span></div>
      <div class="v13-metric coral"><small>বকেয়া / আজকের রিমাইন্ডার</small><strong>${fmt(dueNow)}</strong><span>${ico('alert',20)}</span></div>
    </div>
    ${card('এই মাসের হিসাব',`<div class="v13-pair"><div><span>নগদ লেনদেনের আয়</span><strong>${amt(income())}</strong></div><div><span>নগদ লেনদেনের খরচ</span><strong>${amt(expense())}</strong></div><div><span>নগদ নিট পরিবর্তন</span><strong class="${net<0?'v13-bad':'v13-good'}">${amt(net)}</strong></div><div><span>প্রাপ্য বেতন</span><strong>${amt(tx.salary)}</strong></div></div><p class="v13-help">প্রাপ্য বেতন ওয়ালেটে জমা হয়েছে ধরে নেওয়া হয়নি। বেতন হাতে পেলে আলাদা আয় যোগ করুন।</p>`) }
    ${card('দ্রুত কাজ',`<div class="v13-fast">${[['family','পরিবারের খরচ','users'],['recurring','নিয়মিত বিল','repeat'],['remit','দেশে টাকা পাঠান','send'],['alerts','বকেয়া দেখুন','alert']].map(([k,l,i])=>`<button type="button" data-v13-tab="${k}">${ico(i,19)}<span>${l}</span>${ico('arrow',15)}</button>`).join('')}</div>`)}
    ${card('৬ মাসের আয়–ব্যয়',chart())}`;
  }
  function family(){
    const people=s().familyMembers;
    const list=people.map(p=>{const t=familyTx(p),total=byMonth(t).reduce((a,b)=>a+num(b.amount),0);return `<div class="v13-row"><div class="v13-row-icon">${ico('users',21)}</div><div class="v13-row-main"><strong>${esc(p.name)}</strong><small>${esc(p.relation)} · এই মাসে ${fmt(total)} ${esc(s().profile.currency)}</small></div><div class="v13-row-actions"><button type="button" data-v13="family-expense" data-id="${esc(p.id)}" aria-label="খরচ যোগ করুন">${ico('plus',18)}</button><button type="button" data-v13="edit-member" data-id="${esc(p.id)}" aria-label="সম্পাদনা">${ico('edit',17)}</button><button type="button" data-v13="remove-member" data-id="${esc(p.id)}" aria-label="মুছুন">${ico('trash',16)}</button></div></div>`}).join('');
    const tx=byMonth(s().transactions.filter(x=>x.reference?.startsWith('family:'))).slice().sort((a,b)=>b.date.localeCompare(a.date));
    return `${card('পরিবারের সদস্য',`<div class="v13-actionline">${btn('add-member',`${ico('plus',17)} সদস্য যোগ করুন`)}${people.length?btn('family-expense',`${ico('wallet',17)} খরচ লিখুন`,'secondary'):''}</div>${people.length?list:empty('এখনো কোনো সদস্য যোগ করেননি','প্রথমে সদস্যের নাম ও সম্পর্ক লিখুন।')}`,'সদস্যভিত্তিক আলাদা হিসাব')}
    ${card('পরিবারের সাম্প্রতিক খরচ',tx.length?tx.slice(0,20).map(x=>{const p=people.find(p=>`family:${p.id}`===x.reference);return `<div class="v13-line"><span><strong>${esc(x.note||x.category)}</strong><small>${esc(p?.name||'পুরোনো সদস্য')} · ${dateLabel(x.date)}</small></span><b>${amt(x.amount)}</b></div>`}).join(''):empty('এই মাসে পরিবারের খরচ নেই'),'নিয়মিত আয়–ব্যয়ের খাতায়ও যুক্ত হবে')}`;
  }
  function recurring(){
    const active=s().recurringRules.filter(x=>x.enabled),monthly=active.reduce((a,b)=>a+num(b.amount),0);
    const rows=s().recurringRules.map(r=>{const paid=isPaid(r,month());return `<div class="v13-row"><div class="v13-row-icon">${ico('repeat',20)}</div><div class="v13-row-main"><strong>${esc(r.title)}</strong><small>প্রতি মাসের ${fmt(r.day)} তারিখ · ${amt(r.amount)} · ${esc(r.category)}</small><span class="v13-tag ${paid?'good':r.enabled?'warn':'muted'}">${!r.enabled?'বন্ধ':paid?'এই মাসে যোগ হয়েছে':'এই মাসে বাকি'}</span></div><div class="v13-row-actions v13-wrap-actions"><button type="button" data-v13="apply-rule" data-id="${esc(r.id)}" ${!r.enabled||paid?'disabled':''} class="v13-sm-action">${paid?'সম্পন্ন':'খরচ যোগ'}</button><button type="button" data-v13="edit-rule" data-id="${esc(r.id)}" aria-label="নিয়ম সম্পাদনা">${ico('edit',16)}</button><button type="button" data-v13="toggle-rule" data-id="${esc(r.id)}" title="সক্রিয় বা বন্ধ করুন">${r.enabled?'বন্ধ':'চালু'}</button><button type="button" data-v13="remove-rule" data-id="${esc(r.id)}" aria-label="নিয়ম মুছুন">${ico('trash',16)}</button></div></div>`}).join('');
    return `<div class="v13-mini-strip"><span>মাসিক নির্ধারিত খরচ</span><b>${amt(monthly)}</b></div>${card('মাসিক নিয়মিত খরচ',`${btn('add-rule',`${ico('plus',17)} নতুন নিয়ম`)}<p class="v13-help">বিল বা নিয়ম তৈরি করলেই টাকা কাটা হবে না। প্রতিবার <b>খরচ যোগ</b> চাপলে ওই মাসে একবার মাত্র লেনদেন তৈরি হবে।</p>${rows||empty('কোনো নিয়মিত খরচ নেই','বাসাভাড়া, ইন্টারনেট বা অন্য মাসিক খরচ যোগ করুন।')}`)}`;
  }
  function remittance(){
    const rows=s().remittances.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,40);
    const current=byMonth(s().remittances); const total=current.reduce((a,b)=>a+num(b.amount)+num(b.fee),0);
    const bdt=current.reduce((a,b)=>a+num(b.received),0);
    return `<div class="v13-summary-grid two"><div class="v13-metric blue"><small>এই মাসে পাঠানো + ফি</small><strong>${amt(total)}</strong></div><div class="v13-metric teal"><small>বাংলাদেশে পৌঁছেছে</small><strong>${fmt(bdt)} BDT</strong></div></div>
      ${card('দেশে টাকা পাঠানোর হিসাব',`${btn('add-remit',`${ico('plus',17)} নতুন রেমিট্যান্স`)}<p class="v13-help">প্রেরিত টাকা ও ফি নির্বাচিত ওয়ালেট থেকে একবার খরচ হিসেবে কাটা হবে। এখানে আবার আয়–ব্যয় যোগ করবেন না। বিনিময় হার আপনি নিজে লিখবেন।</p>${rows.length?rows.map(r=>`<div class="v13-row"><div class="v13-row-icon">${ico('send',20)}</div><div class="v13-row-main"><strong>${esc(r.recipient||'বাংলাদেশ')}</strong><small>${dateLabel(r.date)} · ${amt(r.amount)} + ফি ${amt(r.fee)}</small><span class="v13-remit-bdt">${fmt(r.received)} BDT · দর ${fmt(r.rate)}</span></div><div class="v13-row-actions"><button type="button" data-v13="edit-remit" data-id="${esc(r.id)}" aria-label="সম্পাদনা">${ico('edit',17)}</button><button type="button" data-v13="remove-remit" data-id="${esc(r.id)}" aria-label="মুছুন">${ico('trash',16)}</button></div></div>`).join(''):empty('এখনো টাকা পাঠানোর হিসাব নেই')}`)}`;
  }
  function goals(){
    const saved=s().goals.reduce((a,g)=>a+num(g.saved),0),target=s().goals.reduce((a,g)=>a+num(g.target),0);
    return `<div class="v13-summary-grid two"><div class="v13-metric teal"><small>মোট লক্ষ্যে জমা</small><strong>${amt(saved)}</strong></div><div class="v13-metric gold"><small>সঞ্চয়ের মোট লক্ষ্য</small><strong>${amt(target)}</strong></div></div>${card('সঞ্চয়ের সব লক্ষ্য',`${btn('go-goals',`${ico('target',17)} লক্ষ্য ও জমা পরিচালনা`)}<p class="v13-help">আপনার আগের সঞ্চয়ের লক্ষ্য ও জমা/উত্তোলনের ইতিহাসই এখানে দেখানো হচ্ছে—নতুন করে হিসাব তৈরি করা হয়নি।</p>${s().goals.length?s().goals.map(g=>`<div class="v13-goal"><div class="v13-goal-head"><b>${esc(g.name)}</b><strong>${amt(g.saved)} / ${amt(g.target)}</strong></div><div class="v13-progress"><i style="width:${Math.min(100,g.target?g.saved/g.target*100:0)}%"></i></div><small>মাসিক পরিকল্পনা: ${amt(g.monthlyPlan||0)} · ${Math.min(100,Math.round(g.target?g.saved/g.target*100:0))}%</small></div>`).join(''):empty('কোনো সঞ্চয়ের লক্ষ্য নেই')}`)}`;
  }
  function alerts(){
    const due=billsDue();
    return `${card('বিল ও কিস্তির রিমাইন্ডার',`<p class="v13-help">এগুলি অ্যাপ খোলার সময় দেখা যায়। ফোন বন্ধ থাকলে ব্যাকগ্রাউন্ড নোটিফিকেশন পাঠানো হয় না। পরিশোধ করলে সংশ্লিষ্ট বিল বা ঋণের পেজে আপডেট করুন।</p>${due.length?due.map(x=>`<div class="v13-alert ${x.status}"><div>${ico('calendar',18)}</div><div><strong>${esc(x.label)}</strong><small>${dateLabel(x.date)} · ${amt(x.amount)}</small></div><span>${x.status==='overdue'?'তারিখ পেরিয়েছে':x.status==='today'?'আজ':'সামনে'}</span><button type="button" data-v13="jump-due" data-id="${esc(x.id)}" data-kind="${x.kind}">${ico('arrow',17)}</button></div>`).join(''):empty('এই মাসে কোনো বকেয়া রিমাইন্ডার নেই')}`)}
    ${card('পরিকল্পনা ও সতর্কতা',`<div class="v13-quick-links"><button data-nav="bills">বিল পরিচালনা ${ico('arrow',17)}</button><button data-nav="debts">ধার–কিস্তি ${ico('arrow',17)}</button><button data-v13-tab="recurring">নিয়মিত খরচ ${ico('arrow',17)}</button></div>`)}`;
  }
  function chart(){
    const values=Array.from({length:6},(_,i)=>{const m=api.monthShift(month(),i-5),r=api.totals(m);return {m,inc:r.totalIncome,exp:r.expenses};});
    const max=Math.max(1,...values.flatMap(r=>[r.inc,r.exp]));
    return `<div class="v13-chart"><div class="v13-chart-legend"><span><i class="income"></i> প্রাপ্য আয়</span><span><i class="expense"></i> খরচ</span></div><div class="v13-chart-row">${values.map(v=>`<div class="v13-chart-item"><div class="v13-bars"><span style="height:${Math.max(2,100*v.inc/max)}%" title="আয় ${amt(v.inc)}"></span><span style="height:${Math.max(2,100*v.exp/max)}%" title="খরচ ${amt(v.exp)}"></span></div><small>${esc(api.formatDate(v.m+'-01',{month:'short'}))}</small></div>`).join('')}</div></div>`;
  }
  function dailySummary(){
    const m=month(); const last=m===today().slice(0,7)?Number(today().slice(-2)):monthDays(m);
    const rows=Array.from({length:Math.min(7,last)},(_,i)=>{
      const d=`${m}-${String(last-i).padStart(2,'0')}`;
      const tx=s().transactions.filter(x=>x.date===d);
      const incoming=tx.filter(x=>x.type==='income').reduce((a,b)=>a+num(b.amount),0);
      const outgoing=tx.filter(x=>x.type==='expense').reduce((a,b)=>a+num(b.amount),0);
      return `<div class="v13-daily"><span><b>${dateLabel(d)}</b><small>আয় ${amt(incoming)} · খরচ ${amt(outgoing)}</small></span><strong class="${incoming-outgoing<0?'v13-bad':'v13-good'}">${amt(incoming-outgoing)}</strong></div>`;
    });
    return rows.join('');
  }
  function analysis(){
    const t=api.totals(month()),cashNet=income()-expense(),accNet=t.totalIncome-t.expenses;
    const familySpent=byMonth(s().transactions.filter(x=>x.reference?.startsWith('family:'))).reduce((a,b)=>a+num(b.amount),0);
    return `<div class="v13-summary-grid two"><div class="v13-metric teal"><small>নগদ লেনদেনের নিট</small><strong>${amt(cashNet)}</strong></div><div class="v13-metric gold"><small>প্রাপ্যসহ মাসিক নিট</small><strong>${amt(accNet)}</strong></div><div class="v13-metric blue"><small>পরিবারের খরচ</small><strong>${amt(familySpent)}</strong></div><div class="v13-metric coral"><small>রেমিট্যান্স + ফি</small><strong>${amt(monthRemittance())}</strong></div></div>
      ${card('গত ৬ মাসের তুলনা',chart())}
      ${card('দৈনিক আয়–ব্যয় · শেষ ৭ দিন',dailySummary())}
      ${card('হিসাব বুঝে নিন',`<p class="v13-help">নগদ নিট = ওয়ালেটে নথিভুক্ত আয় − নথিভুক্ত খরচ। প্রাপ্যসহ নিট = প্রাপ্য বেতন ও অন্যান্য আয় − খরচ। এগুলি আলাদা সূচক; বেতন হাতে পাওয়ার আগে ওয়ালেটের ব্যালেন্সে যোগ হয় না। সঞ্চয়ের স্থানান্তরকে আয় বা খরচের সঙ্গে মেশানো হয়নি।</p>`)}`;
  }
  function render(){
    const nav=tabs.map(([key,label,ic])=>`<button type="button" data-v13-tab="${key}" class="v13-tab ${key===tab?'active':''}" aria-current="${key===tab?'page':'false'}">${ico(ic,17)}<span>${label}</span></button>`).join('');
    const content={overview,family,recurring,remit:remittance,goals,alerts,analysis};
    return `<div class="v13-page"><div class="v13-banner"><span class="v13-version">HISAB PRO · VERSION 1.3</span><h1>জীবন ও হিসাব</h1><p>পরিবার · মাসিক খরচ · দেশে টাকা · সঞ্চয় ও রিমাইন্ডার</p><div class="v13-period"><button type="button" data-v13="month-prev" aria-label="আগের মাস">${ico('back',19)}</button><strong>${monthLabel(month())}</strong><button type="button" data-v13="month-next" aria-label="পরের মাস"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 6 6 6-6 6"/></svg></button></div></div><nav class="v13-tabs" aria-label="জীবন ও হিসাবের ট্যাব">${nav}</nav>${(content[tab]||overview)()}${tab==='overview'?`<div class="v13-subnav">${btn('show-analysis',`${ico('chart',17)} বিস্তারিত আয়–ব্যয় বিশ্লেষণ`,'secondary')}</div>`:''}<p class="v13-footer">সব তথ্য এই ফোনে সংরক্ষিত থাকে। নিয়মিত JSON ব্যাকআপ নিন।</p></div>`;
  }
  function onRender(){
    const main=document.getElementById('app-main');if(!main)return;
    if(ui().view==='familyhub'){main.innerHTML=render();return;}
    if(ui().view==='more'){
      const tile=`<button type="button" class="v13-entry" data-nav="familyhub"><span class="v13-entry-ico">${ico('users',23)}</span><span><strong>জীবন ও পরিকল্পনা</strong><small>পরিবার, বিল, দেশে টাকা, সঞ্চয় ও রিমাইন্ডার</small></span>${ico('arrow',20)}</button>`;
      main.insertAdjacentHTML('afterbegin',tile);
    }
  }
  function open(title,kind,fields,record=''){
    close();
    const modal=document.createElement('div');modal.id='v13-modal';
    modal.innerHTML=`<div class="v13-overlay"><section class="v13-dialog" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h2>${esc(title)}</h2><button type="button" data-v13="close-modal" aria-label="বন্ধ করুন">×</button></header><form id="v13-form" data-kind="${kind}" data-id="${esc(record)}"><div class="v13-form-grid">${fields}</div><footer><button type="button" class="v13-btn secondary" data-v13="close-modal">বাতিল</button><button type="submit" class="v13-btn">${ico('check',17)} সংরক্ষণ</button></footer></form></section></div>`;
    document.body.append(modal);modal.querySelector('input,select')?.focus({preventScroll:true});
  }
  function close(){document.getElementById('v13-modal')?.remove();}
  function memberForm(key=''){
    const old=s().familyMembers.find(x=>x.id===key);
    open(old?'সদস্য সম্পাদনা':'পরিবারের সদস্য','member',field('name','সদস্যের নাম',old?.name||'','text','required maxlength="65"')+field('relation','সম্পর্ক (যেমন মা, বাবা)',old?.relation||'','text','maxlength="50"'),key);
  }
  function expenseForm(key=''){
    if(!s().familyMembers.length){api.toast('আগে পরিবারের একজন সদস্য যোগ করুন');return;}
    const persons=s().familyMembers.map(p=>[p.id,p.name]);
    open('পরিবারের নতুন খরচ','family-expense',select('personId','কার জন্য খরচ',persons,key||persons[0][0])+field('date','তারিখ',today(),'date','required')+field('amount',`পরিমাণ (${esc(s().profile.currency)})`,'','number','required min="0.01" step="0.01"')+select('category','খরচের ধরন',categories.map(x=>[x,x]),'পরিবার')+walletSelect()+field('note','বিবরণ (ঐচ্ছিক)','','text','maxlength="180"'));
  }
  function ruleForm(key=''){
    const old=s().recurringRules.find(x=>x.id===key);
    open(old?'নিয়ম সম্পাদনা':'নতুন নিয়মিত খরচ','rule',field('title','নিয়মের নাম',old?.title||'','text','required maxlength="90"')+field('amount',`মাসিক পরিমাণ (${esc(s().profile.currency)})`,old?.amount||'','number','required min="0.01" step="0.01"')+field('day','মাসের কোন তারিখে',old?.day||1,'number','required min="1" max="31" step="1"')+select('category','খরচের খাত',categories.map(x=>[x,x]),old?.category||'বিল')+walletSelect(old?.walletId)+field('note','মন্তব্য (ঐচ্ছিক)',old?.note||'','text','maxlength="180"'),key);
  }
  function remitForm(key=''){
    const old=s().remittances.find(x=>x.id===key);
    open(old?'টাকা পাঠানোর হিসাব সম্পাদনা':'দেশে টাকা পাঠানোর হিসাব','remit',field('date','তারিখ',old?.date||today(),'date','required')+field('recipient','প্রাপক / নাম',old?.recipient||'','text','required maxlength="80"')+walletSelect(old?.walletId)+field('amount',`পাঠানো টাকা (${esc(s().profile.currency)})`,old?.amount||'','number','required min="0.01" step="0.01"')+field('fee','চার্জ ('+esc(s().profile.currency)+')',old?.fee??0,'number','required min="0" step="0.01"')+field('rate','১ '+esc(s().profile.currency)+' = কত BDT',old?.rate||'','number','required min="0.0001" step="0.0001"')+field('received','প্রাপক পেয়েছেন (BDT; খালি রাখলে স্বয়ংক্রিয়)',old?.received||'','number','min="0" step="0.01"')+field('note','বিবরণ (ঐচ্ছিক)',old?.note||'','text','maxlength="180"'),key);
  }
  function handleClick(e){
    const item=e.target.closest('[data-v13-tab], [data-v13]');if(!item)return;
    e.preventDefault();e.stopPropagation();
    if(item.dataset.v13Tab){tab=item.dataset.v13Tab;api.render();return;}
    const act=item.dataset.v13, key=item.dataset.id;
    switch(act){
      case 'month-prev': ui().month=api.monthShift(ui().month,-1);api.render();break;
      case 'month-next': ui().month=api.monthShift(ui().month,1);api.render();break;
      case 'show-analysis':tab='analysis';api.render();break;
      case 'close-modal':close();break;
      case 'add-member':memberForm();break;
      case 'edit-member':memberForm(key);break;
      case 'family-expense':expenseForm(key);break;
      case 'add-rule':ruleForm();break;
      case 'edit-rule':ruleForm(key);break;
      case 'add-remit':remitForm();break;
      case 'edit-remit':remitForm(key);break;
      case 'go-goals':api.navigate('goals');break;
      case 'jump-due':if(item.dataset.kind==='recurring'){tab='recurring';api.render();}else api.navigate(item.dataset.kind==='debt'?'debts':'bills');break;
      case 'toggle-rule':{
        const r=s().recurringRules.find(x=>x.id===key);if(!r)return;
        r.enabled=!r.enabled;saved(r.enabled?'নিয়ম চালু হয়েছে':'নিয়ম বন্ধ হয়েছে');break;
      }
      case 'remove-member':{
        const p=s().familyMembers.find(x=>x.id===key);if(!p)return;
        if(familyTx(p).length){api.toast('এই সদস্যের পুরোনো হিসাব আছে। আগে নাম পরিবর্তন করুন, মুছবেন না।');return;}
        if(!window.confirm('সদস্যের নাম মুছতে চান?'))return;
        s().familyMembers=s().familyMembers.filter(x=>x.id!==key);saved('সদস্য সরানো হয়েছে');break;
      }
      case 'remove-rule':{
        if(!window.confirm('নিয়মটি মুছবেন? পুরোনো লেনদেন থাকবে।'))return;
        s().recurringRules=s().recurringRules.filter(x=>x.id!==key);saved('নিয়ম সরানো হয়েছে');break;
      }
      case 'apply-rule':{
        const r=s().recurringRules.find(x=>x.id===key);if(!r||!r.enabled||isPaid(r,month()))return;
        if(!window.confirm(`${monthLabel(month())} মাসের ${r.title} খরচ ${amt(r.amount)} যোগ করতে চান?`))return;
        s().transactions.push({id:id(),date:dueDate(month(),r.day),type:'expense',category:r.category,amount:r.amount,note:r.title+(r.note?' · '+r.note:''),party:'',reference:`recurring:${r.id}:${month()}`,method:'cash',walletId:r.walletId,transferId:'',marketItems:[]});
        saved('এই মাসের খরচ একবার যোগ হয়েছে');break;
      }
      case 'remove-remit':{
        const r=s().remittances.find(x=>x.id===key);if(!r)return;
        if(!window.confirm('রেমিট্যান্স ও সংশ্লিষ্ট খরচ দুটোই মুছবেন?'))return;
        s().remittances=s().remittances.filter(x=>x.id!==key);
        s().transactions=s().transactions.filter(x=>x.id!==r.txId);
        saved('রেমিট্যান্স ও সংশ্লিষ্ট খরচ মুছে দেওয়া হয়েছে');break;
      }
    }
  }
  function handleSubmit(e){
    if(e.target.id!=='v13-form')return;
    e.preventDefault();e.stopPropagation();
    const f=new FormData(e.target),key=e.target.dataset.id,kind=e.target.dataset.kind;
    const text=n=>String(f.get(n)||'').trim(),val=n=>Number(f.get(n)),moneyVal=n=>round(val(n));
    try{
      if(kind==='member'){
        const name=text('name'),relation=text('relation')||'পরিবার';if(!name)throw Error('সদস্যের নাম দিন');
        const row=s().familyMembers.find(x=>x.id===key);if(row){row.name=name.slice(0,65);row.relation=relation.slice(0,50);}else s().familyMembers.push({id:id(),name:name.slice(0,65),relation:relation.slice(0,50)});
      }else if(kind==='family-expense'){
        const personId=text('personId'),p=s().familyMembers.find(x=>x.id===personId),amount=val('amount'),date=text('date');
        if(!p||!validDate(date)||!Number.isFinite(amount)||amount<=0||amount>1e12)throw Error('সদস্য, তারিখ ও সঠিক পরিমাণ দিন');
        const walletId=text('walletId');if(!s().wallets.some(w=>w.id===walletId))throw Error('ওয়ালেট নির্বাচন করুন');
        s().transactions.push({id:id(),date,type:'expense',category:text('category'),amount:round(amount),note:text('note')||`${p.name}-এর খরচ`,party:p.name,reference:`family:${p.id}`,method:'cash',walletId,transferId:'',marketItems:[]});
      }else if(kind==='rule'){
        const title=text('title'),amount=val('amount'),day=val('day'),walletId=text('walletId');
        if(!title||!Number.isFinite(amount)||amount<=0||amount>1e12||!Number.isInteger(day)||day<1||day>31||!s().wallets.some(w=>w.id===walletId))throw Error('নাম, টাকা, তারিখ ও ওয়ালেট ঠিক করুন');
        const values={title:title.slice(0,90),amount:round(amount),day,category:text('category'),walletId,note:text('note').slice(0,180)};
        const row=s().recurringRules.find(x=>x.id===key);if(row)Object.assign(row,values);else s().recurringRules.push({id:id(),enabled:true,...values});
      }else if(kind==='remit'){
        const amount=val('amount'),fee=val('fee'),rate=val('rate'),date=text('date'),walletId=text('walletId');
        const given=text('received');const received=given===''?round(amount*rate):val('received');
        if(!validDate(date)||!text('recipient')||!s().wallets.some(w=>w.id===walletId)||![amount,fee,rate,received].every(Number.isFinite)||amount<=0||fee<0||rate<=0||received<0||amount+fee>1e12||received>1e15)throw Error('তারিখ, প্রাপক, বিনিময় হার ও টাকার পরিমাণ ঠিক করুন');
        const existing=s().remittances.find(x=>x.id===key),rid=existing?.id||id(),txId=existing?.txId||id();
        const details={id:rid,date,recipient:text('recipient').slice(0,80),amount:round(amount),fee:round(fee),rate,received:round(received),walletId,txId,note:text('note').slice(0,180)};
        const tx={id:txId,date,type:'expense',category:'দেশে টাকা',amount:round(amount+fee),note:'রেমিট্যান্স'+(details.note?' · '+details.note:''),party:details.recipient,reference:`remittance:${rid}`,method:'bank',walletId,transferId:'',marketItems:[]};
        if(existing){Object.assign(existing,details);const oldTx=s().transactions.find(x=>x.id===txId);if(oldTx)Object.assign(oldTx,tx);else s().transactions.push(tx);}else{s().remittances.push(details);s().transactions.push(tx);}
      }else return;
      close();saved('সঠিকভাবে হিসাব সংরক্ষিত হয়েছে ✓');
    }catch(err){api.toast(err.message||'হিসাব সেভ করা যায়নি');}
  }
  document.addEventListener('click',handleClick,true);
  document.addEventListener('submit',handleSubmit,true);
  document.addEventListener('click',e=>{if(e.target.classList.contains('v13-overlay'))close();},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('v13-modal')){e.stopPropagation();close();}},true);
  window.HisabProV13={onRender};
  api.render();
})();
