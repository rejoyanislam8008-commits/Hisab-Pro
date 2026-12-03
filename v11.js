/* Hisab Pro v1.1 offline enhancement pack.
   Uses the original application's data model and existing localStorage key.
   No network calls; no GitHub Actions or build files changed. */
(() => {
  'use strict';
  const api = window.HisabProAPI;
  if (!api) { console.error('Hisab Pro v1.1 requires app.js v1.1'); return; }
  const el = (q) => document.querySelector(q);
  const html = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const val = (v) => Number.isFinite(Number(v)) ? Math.max(0,Number(v)) : 0;
  const id = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const state = () => api.state();
  const ui = () => api.ui();
  const currency = () => state().profile.currency;
  const amount = (v) => `${api.money(v)} ${currency()}`;
  const monthEntries = (arr, month=ui().month) => (arr||[]).filter(x => String(x.date||'').slice(0,7)===month);
  const txMonth = () => monthEntries(state().transactions);
  const monthTitle = (m) => new Date(m+'-01T12:00:00').toLocaleDateString('bn-BD',{month:'long',year:'numeric'});
  const monthLabel = () => monthTitle(ui().month);
  const timeLabel = d => api.formatDate(d);
  const methodLabel = {'cash':'নগদ','bank':'ব্যাংক','card':'কার্ড','mobile':'মোবাইল ওয়ালেট','other':'অন্যান্য'};
  const typeLabel = {'income':'আয়','expense':'ব্যয়','saving-in':'সঞ্চয় জমা','saving-out':'সঞ্চয় উত্তোলন'};
  const icon = s => `<span aria-hidden="true">${s}</span>`;
  let activeModal = null;

  const section = (name,subtitle,content,right='') => `<section class="v11-panel"><div class="v11-panel-head"><div><div class="v11-eyebrow">HISAB PRO <b>1.1</b></div><h2>${name}</h2>${subtitle?`<p>${subtitle}</p>`:''}</div>${right}</div>${content}</section>`;
  const button = (action,label,extra='',attrs='') => `<button class="v11-btn ${extra}" type="button" data-v11="${action}" ${attrs}>${label}</button>`;
  const empty = (msg) => `<p class="v11-empty">${msg}</p>`;
  const metric = (name,v,sub='') => `<div class="v11-metric"><span>${name}</span><strong>${v}</strong>${sub?`<small>${sub}</small>`:''}</div>`;
  const cardLine = (name,info,badge='',actions='') => `<div class="v11-line"><div class="v11-line-main"><b>${name}</b><small>${info}</small></div>${badge?`<strong>${badge}</strong>`:''}${actions}</div>`;
  const progress = (ratio,color='mint') => `<div class="v11-progress"><span class="${color}" style="width:${Math.max(0,Math.min(100,ratio))}%"></span></div>`;

  function showHome() {
    const s=state(),m=ui().month,t=api.totals(m),limit=s.budgets?.[m]??s.profile.monthlyBudget;
    const owed=s.debts.filter(d=>d.direction==='borrowed').reduce((x,d)=>x+Math.max(0,d.total-d.paid),0);
    const receive=s.debts.filter(d=>d.direction==='lent').reduce((x,d)=>x+Math.max(0,d.total-d.paid),0);
    const savings=s.goals.reduce((x,g)=>x+g.saved,0);
    const last6=Array.from({length:6},(_,i)=>api.monthShift(m,i-5)).map(k=>({month:k, income:api.totals(k).totalIncome,expense:api.totals(k).expenses}));
    const max=Math.max(1,...last6.flatMap(p=>[p.income,p.expense]));
    const bars=last6.map(x=>`<div class="v11-spark-col"><div class="v11-spark-pair"><i class="in" style="height:${Math.max(3,100*x.income/max)}%"></i><i class="out" style="height:${Math.max(3,100*x.expense/max)}%"></i></div><small>${new Date(x.month+'-01T12:00:00').toLocaleDateString('bn-BD',{month:'short'})}</small></div>`).join('');
    const content=`<div class="v11-home-tag"><span class="v11-live-dot"></span> প্রিমিয়াম ফাইন্যান্স ড্যাশবোর্ড <b>V1.1</b></div>
      <div class="v11-top-grid">${metric('মাসের নেট আয়',amount(t.balance),'আয় ও বেতন থেকে খরচ বাদ')}${metric('মাসের বাজেট বাকি',amount(limit-t.expenses),limit>0?`${Math.round(t.expenses/limit*100)}% ব্যবহার`:'বাজেট সেট করুন')}${metric('মোট দেনা',amount(owed),'পাওনা '+amount(receive))}${metric('লক্ষ্যে জমা',amount(savings),s.goals.length+'টি লক্ষ্য')}</div>
      <div class="v11-spark-wrap"><div><b>৬ মাসের আয়–ব্যয়ের প্রবণতা</b><span class="v11-legend"><i></i> আয় <i></i> খরচ</span></div><div class="v11-spark">${bars}</div></div>
      <div class="v11-shortcuts">${button('pdf-month','📄 মাসিক PDF','ghost')}${button('pdf-salary','🧾 বেতন স্লিপ','ghost')}${button('v11-debt','💳 কিস্তি হিসাব','ghost')}${button('v11-budget','🎯 বাজেট','ghost')}</div>`;
    const hero=el('.salary-hero');
    if(hero) hero.insertAdjacentHTML('beforebegin',`<div class="v11-home"><div class="v11-home-inside">${content}</div></div>`);
  }
  function showAttendance(){
    const s=state(),a=monthEntries(s.salaryAdjustments),t=api.totals(ui().month);
    const changes=a.slice().sort((x,y)=>y.date.localeCompare(x.date));
    const body=`<div class="v11-kpis">${metric('মূল বেতন',amount(t.wage||0))}${metric('ওভারটাইম',amount(t.overtimePay||0))}${metric('বোনাস',amount(t.bonus||0))}${metric('কর্তন',amount(t.deduction||0))}</div>
      <div class="v11-main-total"><span>নিট প্রাপ্য বেতন</span><strong>${amount(t.salary)}</strong></div>
      <div class="v11-actions">${button('adjustment-form','＋ বোনাস / কর্তন যোগ')}${button('pdf-salary','⬇ বেতন স্লিপ PDF','muted')}</div>
      <div class="v11-list">${changes.length?changes.map(x=>cardLine(`${x.type==='bonus'?'🟢 বোনাস':'🔴 কর্তন'} · ${html(x.note||'বেতন সমন্বয়')}`,timeLabel(x.date),amount(x.amount),button('adjustment-delete','মুছুন','mini',`data-id="${html(x.id)}"`))).join(''):empty('এই মাসে কোনো বোনাস বা কর্তন নেই।')}</div>
      <p class="v11-footnote">প্রতিদিনের হাজিরা ফর্মে আলাদা দৈনিক বেতনও দিতে পারবেন। বেতন = কাজের দিন + ওভারটাইম + বোনাস − কর্তন।</p>`;
    el('#app-main')?.insertAdjacentHTML('beforeend',section('বেতন ক্যালকুলেশন ও সমন্বয়','অতিরিক্ত আয় ও কর্তনের পরিষ্কার ইতিহাস',body));
  }
  function showLedger(){
    const tx=txMonth().slice().sort((a,b)=>b.date.localeCompare(a.date));
    const byCat={};tx.filter(x=>x.type==='expense').forEach(x=>byCat[x.category]=(byCat[x.category]||0)+x.amount);
    const largest=Object.entries(byCat).sort((a,b)=>b[1]-a[1]).slice(0,5);
    const spent=tx.filter(x=>x.type==='expense').reduce((a,b)=>a+b.amount,0);
    const dates=[...new Set(tx.map(x=>x.date))].sort().reverse();
    const groups=dates.map(d=>{const rows=tx.filter(x=>x.date===d);const sum=rows.reduce((a,x)=>a+(x.type==='income'?x.amount:x.type==='expense'?-x.amount:0),0);
      return `<div class="v11-day"><div class="v11-day-head"><b>${timeLabel(d)}</b><strong class="${sum<0?'v11-negative':'v11-positive'}">${sum>=0?'+':''}${amount(sum)}</strong></div>${rows.map(x=>cardLine(`${html(typeLabel[x.type]||'লেনদেন')} · ${html(x.category)}`,`${html(methodLabel[x.method]||'নগদ')} · ${html(x.party||x.note||'বিস্তারিত নেই')}`,amount(x.amount),button('receipt-view','রসিদ','mini',`data-id="${html(x.id)}"`))).join('')}</div>`}).join('');
    const cats=largest.map(([k,v])=>`<div class="v11-category"><div><strong>${html(k)}</strong><span>${amount(v)}</span></div>${progress(spent?100*v/spent:0,'violet')}</div>`).join('');
    const body=`<div class="v11-split"><div class="v11-subpanel"><h3>খরচের বিভাগ</h3>${cats||empty('এই মাসে খরচ নেই')}</div><div class="v11-subpanel"><h3>দিনভিত্তিক বিস্তারিত খাতা</h3><p class="v11-footnote">তারিখ, পেমেন্ট পদ্ধতি, ব্যক্তি ও নোটসহ রসিদ তৈরি করুন।</p><div class="v11-scroll-list">${groups||empty('এই মাসে লেনদেন নেই')}</div></div></div>
      <div class="v11-actions">${button('pdf-month','⬇ মাসিক হিসাব PDF')}${button('receipt-last','সর্বশেষ লেনদেনের রসিদ','muted')}</div>`;
    el('#app-main')?.insertAdjacentHTML('beforeend',section('বিস্তারিত আয়–ব্যয় বিশ্লেষণ','প্রতিটি লেনদেনের রসিদ ও দিনভিত্তিক বিবরণ',body));
  }
  function showDebts(){
    const s=state();let totalUnpaid=0;let dueCount=0;
    const blocks=s.debts.map(d=>{
      const remaining=Math.max(0,d.total-d.paid);totalUnpaid+=remaining;
      const dueAmount=val(d.installmentAmount);const day=Math.max(1,Math.min(31,Number(d.installmentDay||1)));
      const isDue=remaining>0&&dueAmount>0&&Number(api.todayDate().slice(-2))>=day;
      if(isDue) dueCount++;
      const history=(s.debtPayments||[]).filter(x=>x.debtId===d.id).slice().sort((a,b)=>b.date.localeCompare(a.date));
      return `<div class="v11-debt-card"><div class="v11-debt-top"><div><strong>${html(d.name)}</strong><span class="v11-chip ${d.direction==='lent'?'violet':'amber'}">${d.direction==='lent'?'পাওনা':'আমার দেনা'}</span></div><strong>${amount(remaining)} বাকি</strong></div>
        ${progress(d.total>0?100*d.paid/d.total:100)}<div class="v11-debt-meta"><span>মোট ${amount(d.total)}</span><span>পরিশোধ ${amount(d.paid)}</span></div>
        <div class="v11-debt-schedule"><span>💳 কিস্তি: ${dueAmount?amount(dueAmount):'সেট করা নেই'}</span><span>প্রতি মাসের ${day} তারিখ ${isDue?'<b class="v11-warn">· কিস্তির সময়</b>':''}</span></div>
        <div class="v11-actions">${button('pay-debt','＋ কিস্তি যোগ','',`data-id="${html(d.id)}"`)}${button('pdf-debt','⬇ স্টেটমেন্ট PDF','muted',`data-id="${html(d.id)}"`)}</div>
        <div class="v11-history"><b>কিস্তি পরিশোধের ইতিহাস</b>${history.length?history.map(p=>cardLine(timeLabel(p.date),html(p.note||'পরিশোধ'),amount(p.amount),button('pdf-payment','রসিদ','mini',`data-id="${html(p.id)}"`)+button('remove-payment','✕','mini danger',`data-id="${html(p.id)}"`))).join(''):empty('এখনো নতুন কিস্তির রেকর্ড নেই। আগের পরিশোধের মোট টাকা সংরক্ষিত আছে।')}</div></div>`;
    }).join('');
    const body=`<div class="v11-kpis">${metric('মোট বকেয়া',amount(totalUnpaid))}${metric('কিস্তির সময় এসেছে',`${dueCount}টি`)}</div>${blocks||empty('ধার–দেনা যোগ করুন, এখানে কিস্তির হিসাব আসবে।')}`;
    el('#app-main')?.insertAdjacentHTML('beforeend',section('কিস্তি ট্র্যাকার','কখন কত টাকা দিয়েছেন—সব ইতিহাস ও রসিদ',body));
  }
  function showBudget(){
    const m=ui().month,s=state();const spent=monthEntries(s.transactions,m).filter(x=>x.type==='expense');
    const limit=s.budgets?.[m]??s.profile.monthlyBudget;
    const total=spent.reduce((v,x)=>v+x.amount,0);
    const by={};spent.forEach(x=>by[x.category]=(by[x.category]||0)+x.amount);
    const configured=s.categoryBudgets?.[m]||{};
    const categories=[...new Set([...Object.keys(by),...Object.keys(configured)])].sort();
    const rows=categories.map(c=>{const a=by[c]||0,b=configured[c];return `<div class="v11-category"><div><strong>${html(c)}</strong><span>${amount(a)} ${b!==undefined?`/ ${amount(b)}`:''}</span></div>${progress(b>0?100*a/b:0,a>b&&b!==undefined?'red':'mint')}${b!==undefined?`<small class="${a>b?'v11-warn':''}">${a>b?'সীমা ছাড়িয়েছে':'সীমার মধ্যে'} · ${amount(Math.abs(b-a))}</small>`:''}</div>`}).join('');
    const body=`<div class="v11-kpis">${metric('এই মাসের বাজেট',amount(limit))}${metric('মাসের খরচ',amount(total))}${metric('বাকি',amount(limit-total))}</div>${progress(limit?100*total/limit:0,total>limit?'red':'mint')}
      <div class="v11-actions">${button('budget-month','মাসিক সীমা বদলান')}${button('budget-category','＋ বিভাগভিত্তিক বাজেট','muted')}</div><div class="v11-subpanel"><h3>খাত অনুযায়ী বাজেট</h3>${rows||empty('খাতভিত্তিক বাজেট যোগ করুন।')}</div>`;
    el('#app-main')?.insertAdjacentHTML('beforeend',section('স্মার্ট মাসিক বাজেট','প্রতি মাস ও খাতের জন্য আলাদা সীমা',body));
  }
  function showGoals(){
    const s=state();const history=(s.savingMovements||[]).slice().sort((a,b)=>b.date.localeCompare(a.date));
    const rows=s.goals.map(g=>{const hist=monthEntries(history).filter(x=>x.goalId===g.id);const net=hist.reduce((x,y)=>x+(y.direction==='withdraw'?-y.amount:y.amount),0);
      return `<div class="v11-line"><div class="v11-line-main"><b>${html(g.name)}</b><small>মাসিক প্ল্যান ${amount(g.monthlyPlan||0)} · এই মাসে ${amount(net)}</small></div><strong>${amount(g.saved)}</strong></div>`}).join('');
    const entries=history.slice(0,24).map(x=>{const goal=s.goals.find(g=>g.id===x.goalId);return cardLine(`${x.direction==='withdraw'?'উত্তোলন':'জমা'} · ${html(goal?.name||'পুরোনো লক্ষ্য')}`,`${timeLabel(x.date)} · ${html(x.note||'')}`,`${x.direction==='withdraw'?'-':'+'}${amount(x.amount)}`)}).join('');
    const body=`<div class="v11-subpanel"><h3>লক্ষ্যভিত্তিক মাসিক সঞ্চয়</h3>${rows||empty('এখনো সঞ্চয়ের লক্ষ্য নেই।')}</div><div class="v11-subpanel"><h3>জমা–উত্তোলনের ইতিহাস</h3>${entries||empty('নতুন জমা বা উত্তোলন করলে এখানে তারিখসহ দেখা যাবে।')}</div><div class="v11-actions">${button('pdf-savings','⬇ সঞ্চয় রিপোর্ট PDF')}</div>`;
    el('#app-main')?.insertAdjacentHTML('beforeend',section('সঞ্চয়ের অগ্রগতি','মাসিক পরিকল্পনা, জমা ও উত্তোলনের ইতিহাস',body));
  }
  function showReports(){
    const m=ui().month;
    const t=api.totals(m);
    const income=monthEntries(state().transactions).filter(x=>x.type==='income').length;
    const expenses=monthEntries(state().transactions).filter(x=>x.type==='expense').length;
    const body=`<div class="v11-kpis">${metric('আয়ের লেনদেন',income+'টি')}${metric('খরচের লেনদেন',expenses+'টি')}${metric('প্রাপ্য বেতন',amount(t.salary))}${metric('নিট আয়',amount(t.balance))}</div>
      <div class="v11-actions">${button('pdf-month','📄 মাসিক PDF রিপোর্ট')}${button('pdf-salary','🧾 বেতন স্লিপ PDF','muted')}${button('pdf-savings','🐷 সঞ্চয়ের রিপোর্ট','muted')}</div><p class="v11-footnote">রিপোর্টের PDF অফলাইনেই তৈরি হয়। বাংলা অক্ষর ঠিক রাখতে PDF-এ রিপোর্টের পৃষ্ঠাগুলো ছবির আকারে রাখা হয়।</p>`;
    el('#app-main')?.insertAdjacentHTML('beforeend',section('ডাউনলোডযোগ্য রিপোর্ট','আপনার হিসাবের PDF ফাইল তৈরি করুন',body));
  }
  function showSettings(){
    const body=`<div class="v11-line"><div class="v11-line-main"><b>অ্যাপের সংস্করণ</b><small>Hisab Pro v1.3 · Offline-first</small></div><strong>1.3</strong></div>
      <div class="v11-line"><div class="v11-line-main"><b>আগের হিসাব সংরক্ষিত</b><small>v1.0 থেকে একই ডেটা স্টোরেজ ব্যবহার করা হয়।</small></div><span>✓</span></div>
      <p class="v11-footnote">নতুন কিস্তি, বোনাস, বাজেট ও সঞ্চয়ের রেকর্ড JSON ব্যাকআপে রাখা হয়। ব্রাউজারের ডেটা মুছলে তথ্য হারাতে পারেন; আপডেটের আগে JSON ব্যাকআপ নিন।</p>`;
    el('#app-main')?.insertAdjacentHTML('beforeend',section('v1.1 আপডেট তথ্য','নতুন ফিচার, পুরোনো হিসাব অক্ষত',body));
  }
  const views={home:showHome,attendance:showAttendance,ledger:showLedger,debts:showDebts,budget:showBudget,goals:showGoals,reports:showReports,settings:showSettings};
  function onRender(){
    if(!el('#app-main'))return;
    document.querySelectorAll('.v11-home,.v11-panel').forEach(x=>x.remove());
    try {views[ui().view]?.()} catch(err){console.error('Hisab Pro v1.1 render',err);}
  }

  function modal(title,form){
    closeModal();activeModal=title;
    let root=el('#v11-modal-root');if(!root){root=document.createElement('div');root.id='v11-modal-root';document.body.append(root)}
    root.innerHTML=`<div class="v11-overlay" data-v11="close-modal"><div class="v11-dialog" role="dialog" aria-modal="true" aria-label="${html(title)}"><div class="v11-dialog-head"><h2>${html(title)}</h2>${button('close-modal','✕','mini')}</div>${form}</div></div>`;
    document.body.style.overflow='hidden';
    root.querySelector('input,select,button')?.focus({preventScroll:true});
  }
  function closeModal(){const root=el('#v11-modal-root');if(root)root.innerHTML='';activeModal=null;document.body.style.overflow=''}
  const field=(name,label,value,attrs='')=>`<label class="v11-field"><span>${label}</span><input name="${name}" value="${html(value)}" ${attrs}></label>`;
  function adjustmentForm(){modal('বেতন বোনাস / কর্তন',`<form id="v11-form" data-kind="adjustment" class="v11-form">
    <label class="v11-field"><span>ধরন</span><select name="type"><option value="bonus">বোনাস / অতিরিক্ত আয়</option><option value="deduction">কর্তন / অগ্রিম কাটা</option></select></label>
    ${field('amount','টাকার পরিমাণ','','type="number" min="0.01" step="0.01" required')}${field('date','তারিখ',api.todayDate(),'type="date" required')}${field('note','বিবরণ','','maxlength="180" placeholder="যেমন: উপস্থিতি বোনাস"')}
    <button class="v11-btn" type="submit">✓ বেতনে যোগ করুন</button></form>`)}
  function budgetForm(kind){const m=ui().month;let form='';
    if(kind==='monthly')form=field('limit','মাসের বাজেট',state().budgets?.[m]??state().profile.monthlyBudget,'type="number" min="0" step="0.01" required');
    else form=`<label class="v11-field"><span>খরচের বিভাগ</span><select name="category">${['খাবার','বাজার','বাসা ভাড়া','যাতায়াত','মোবাইল/ইন্টারনেট','পরিবার','স্বাস্থ্য','শিক্ষা','কেনাকাটা','বিল','অন্যান্য'].map(x=>`<option>${x}</option>`).join('')}</select></label>`+field('limit','সীমা',0,'type="number" min="0" step="0.01" required');
    modal(kind==='monthly'?`মাসিক বাজেট · ${monthTitle(m)}`:'খাতভিত্তিক বাজেট',`<form id="v11-form" data-kind="${kind==='monthly'?'budget-month':'budget-category'}" class="v11-form">${form}<p class="v11-footnote">শুধু ${monthTitle(m)} মাসে এই সীমা প্রযোজ্য হবে।</p><button class="v11-btn" type="submit">✓ সেভ করুন</button></form>`);
  }
  function receiptModal(tx){if(!tx)return;
    const body=`<div class="v11-receipt"><div class="v11-receipt-logo">🟢 Hisab <b>Pro</b></div><small>ট্রানজেকশন রসিদ • ${html(tx.reference||tx.id.slice(0,8))}</small><h2>${amount(tx.amount)}</h2>${cardLine('ধরন',html(typeLabel[tx.type]||tx.type))}${cardLine('তারিখ',timeLabel(tx.date))}${cardLine('বিভাগ',html(tx.category))}${cardLine('পদ্ধতি',html(methodLabel[tx.method]||'নগদ'))}${cardLine('কার সাথে',html(tx.party||'—'))}${cardLine('নোট',html(tx.note||'—'))}</div>`;
    modal('হিসাবের রসিদ',`${body}<div class="v11-actions">${button('pdf-tx','⬇ PDF রসিদ','',`data-id="${html(tx.id)}"`)}</div>`);
  }

  // Offline PDF writer: Unicode Bengali text is rasterised on each canvas page;
  // its JPEG is embedded as a standards-compliant PDF image XObject.
  const encodeAscii = str => Uint8Array.from(Array.from(str, ch => ch.charCodeAt(0)&255));
  function makePdf(pages) {
    const enc=encodeAscii,objs=[null];
    const put=(number,parts)=>{objs[number]=parts};
    put(1,[enc('<< /Type /Catalog /Pages 2 0 R >>')]);
    const refs=pages.map((_,i)=>`${3+i*3} 0 R`).join(' ');
    put(2,[enc(`<< /Type /Pages /Kids [${refs}] /Count ${pages.length} >>`)]);
    pages.forEach((canvas,i)=>{
      const n=3+i*3,data=canvas.toDataURL('image/jpeg',.87).split(',')[1];
      const decoded=atob(data);const jpg=new Uint8Array(decoded.length);
      for(let j=0;j<decoded.length;j++)jpg[j]=decoded.charCodeAt(j);
      const stream='q\n595 0 0 842 0 0 cm\n/Im1 Do\nQ\n';
      put(n,[enc(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im1 ${n+2} 0 R >> >> /Contents ${n+1} 0 R >>`)]);
      put(n+1,[enc(`<< /Length ${stream.length} >>\nstream\n`),enc(stream),enc('endstream')]);
      put(n+2,[enc(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`),jpg,enc('\nendstream')]);
    });
    const buffers=[];let offset=0;const offsets=[0];
    const add=(chunk)=>{buffers.push(chunk);offset+=chunk.length};
    add(enc('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'));
    for(let n=1;n<objs.length;n++){
      offsets.push(offset);add(enc(`${n} 0 obj\n`));for(const part of objs[n])add(part);add(enc('\nendobj\n'));
    }
    const xref=offset;add(enc(`xref\n0 ${objs.length}\n0000000000 65535 f \n`));
    for(let n=1;n<objs.length;n++)add(enc(String(offsets[n]).padStart(10,'0')+' 00000 n \n'));
    add(enc(`trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`));
    return new Blob(buffers,{type:'application/pdf'});
  }
  function renderPdfPages({title,subtitle,highlights=[],rows=[],filename='hisab-pro-report'}) {
    // Canvas based PDF: readable in Adobe Acrobat and offline-capable.
    const maxRows=380;
    const firstLimit=Math.max(5,Math.floor((1200-(217+Math.min(highlights.length,4)*41+22+36))/47));
    const sets=[];
    const included=rows.slice(0,maxRows);
    sets.push(included.slice(0,firstLimit));
    for(let i=firstLimit;i<included.length;i+=19)sets.push(included.slice(i,i+19));
    const pages=sets.map((set,index)=>{
      const c=document.createElement('canvas');c.width=900;c.height=1273;
      const g=c.getContext('2d');g.fillStyle='#f5f8f8';g.fillRect(0,0,900,1273);
      g.fillStyle='#06292b';g.fillRect(0,0,900,183);
      g.fillStyle='#62ed9a';g.font='bold 37px system-ui, sans-serif';g.fillText('Hisab Pro',54,72);
      g.font='bold 27px system-ui, sans-serif';g.fillStyle='#ffffff';g.fillText(title,54,119);
      g.font='19px system-ui, sans-serif';g.fillStyle='#d1ece5';g.fillText(subtitle.slice(0,80),54,158);
      let y=217;
      if(index===0){
        highlights.slice(0,4).forEach((line,i)=>{const yy=y+i*41;g.fillStyle='#e7f4f0';g.fillRect(44,yy-26,812,38);g.fillStyle='#113c3b';g.font='bold 21px system-ui, sans-serif';g.fillText(line.slice(0,75),59,yy)});
        y+=highlights.slice(0,4).length*41+22;
      }
      else y+=30;
      g.fillStyle='#144b46';g.font='bold 25px system-ui, sans-serif';g.fillText(`বিস্তারিত হিসাব · পৃষ্ঠা ${index+1}`,54,y);y+=36;
      set.forEach((row,i)=>{
        if(i%2===0){g.fillStyle='#ecf1f2';g.fillRect(44,y-28,812,44)}
        g.fillStyle='#183334';g.font='19px system-ui, sans-serif';
        const label=String(row[0]||'');let short=label;
        while(g.measureText(short).width>540&&short.length>6)short=short.slice(0,-2);
        if(short!==label)short+='…';
        g.fillText(short,60,y);
        g.font='bold 19px system-ui, sans-serif';const value=String(row[1]||'');g.fillText(value.slice(0,25),617,y);
        y+=47;
      });
      g.strokeStyle='#bcd2ce';g.beginPath();g.moveTo(44,1221);g.lineTo(856,1221);g.stroke();
      g.font='17px system-ui, sans-serif';g.fillStyle='#50706a';g.fillText(`Hisab Pro v1.3 · ${new Date().toLocaleDateString('bn-BD')}`,55,1250);
      g.fillText(`${index+1} / ${sets.length}`,785,1250);
      if(index===0&&rows.length>maxRows){g.fillStyle='#ac543b';g.font='17px system-ui, sans-serif';g.fillText(`রেকর্ড বেশি: প্রথম ${maxRows} টি PDF-এ আছে; পূর্ণ তথ্য JSON ব্যাকআপে নিন।`,54,1208);}
      return c;
    });
    return {blob:makePdf(pages),filename};
  }
  async function deliverPdf({blob,filename}) {
    const name=filename.replace(/[^a-zA-Z0-9_.-]/g,'-')+'.pdf';
    const file=new File([blob],name,{type:'application/pdf'});
    try {
      if(window.HisabProNative && navigator.canShare?.({files:[file]})){
        await navigator.share({files:[file],title:'Hisab Pro PDF'});api.toast('PDF শেয়ার করা হয়েছে');return;
      }
      const url=URL.createObjectURL(blob);const anchor=document.createElement('a');anchor.href=url;anchor.download=name;anchor.style.display='none';document.body.append(anchor);anchor.click();anchor.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      api.toast(window.HisabProNative?'PDF ডাউনলোড চেষ্টা হয়েছে। ফোনে না এলে ওয়েব সংস্করণ থেকে PDF সেভ করুন।':'PDF ডাউনলোড শুরু হয়েছে');
    }catch(error){if(error?.name!=='AbortError')api.toast('PDF সেভ করা যায়নি; ওয়েব সংস্করণ ব্যবহার করুন');}
  }
  function getPdf(kind,recordId){const s=state(),m=ui().month,t=api.totals(m),name=html(s.profile.name),cur=currency();let doc=null;
    if(kind==='pdf-month'){
      const rows=[...monthEntries(s.transactions,m)].sort((a,b)=>a.date.localeCompare(b.date)).map(x=>[`${x.date} · ${typeLabel[x.type]} · ${x.category}`,`${api.money(x.amount)} ${cur}`]);
      doc=renderPdfPages({title:'মাসিক আয়–ব্যয় রিপোর্ট',subtitle:`${monthTitle(m)} · ${name}`,highlights:[`মোট আয় ও বেতন: ${amount(t.totalIncome)}`,`মোট খরচ: ${amount(t.expenses)}`,`ব্যালেন্স: ${amount(t.balance)}`,`মোট বেতন: ${amount(t.salary)}`],rows,filename:`hisab-pro-month-${m}`});
    }else if(kind==='pdf-salary'){
      const att=monthEntries(s.attendance,m).sort((a,b)=>a.date.localeCompare(b.date));
      doc=renderPdfPages({title:'বেতন ও হাজিরা স্লিপ',subtitle:`${monthTitle(m)} · ${name}`,highlights:[`মোট কাজ: ${api.money(t.present+t.half*.5)} দিন / ${api.money(t.hours)} ঘণ্টা`,`ওভারটাইম: ${api.money(t.overtime)} ঘণ্টা · ${amount(t.overtimePay)}`,`বোনাস: ${amount(t.bonus||0)} · কর্তন: ${amount(t.deduction||0)}`,`নিট বেতন: ${amount(t.salary)}`],rows:att.map(x=>[`${x.date} · ${x.status} · ${api.money(x.hours)} ঘ.`,`OT ${api.money(x.overtime)} ঘ.`]),filename:`hisab-pro-salary-${m}`});
    }else if(kind==='pdf-savings'){
      doc=renderPdfPages({title:'সঞ্চয় ও লক্ষ্য রিপোর্ট',subtitle:`${monthTitle(m)} · ${name}`,highlights:[`লক্ষ্যে মোট জমা: ${amount(s.goals.reduce((a,g)=>a+g.saved,0))}`,`লক্ষ্য সংখ্যা: ${s.goals.length} টি`],rows:s.goals.map(g=>[`${g.name} · লক্ষ্য ${amount(g.target)}`,amount(g.saved)]).concat(monthEntries(s.savingMovements||[]).map(x=>[`${x.date} · ${x.direction==='withdraw'?'উত্তোলন':'জমা'}`,`${amount(x.amount)}`])),filename:`hisab-pro-savings-${m}`});
    }else if(kind==='pdf-tx'){
      const x=s.transactions.find(t=>t.id===recordId);if(!x){api.toast('লেনদেন পাওয়া যায়নি');return}
      doc=renderPdfPages({title:'হিসাবের রসিদ',subtitle:`রসিদ ${x.reference||x.id.slice(0,8)} · ${name}`,highlights:[`পরিমাণ: ${amount(x.amount)}`,`ধরন: ${typeLabel[x.type]}`,`তারিখ: ${timeLabel(x.date)}`,`পদ্ধতি: ${methodLabel[x.method]||'নগদ'}`],rows:[['বিভাগ',x.category],['যার সাথে',x.party||'—'],['রেফারেন্স',x.reference||'—'],['বিবরণ',x.note||'—']],filename:`hisab-pro-receipt-${x.date}-${x.id.slice(0,8)}`});
    }else if(kind==='pdf-debt'){
      const d=s.debts.find(x=>x.id===recordId);if(!d)return;
      const hist=(s.debtPayments||[]).filter(x=>x.debtId===d.id).sort((a,b)=>a.date.localeCompare(b.date));
      doc=renderPdfPages({title:'ধার–দেনার স্টেটমেন্ট',subtitle:`${d.name} · ${name}`,highlights:[`মোট টাকা: ${amount(d.total)}`,`পরিশোধ: ${amount(d.paid)}`,`বকেয়া: ${amount(Math.max(0,d.total-d.paid))}`,`কিস্তি: ${amount(d.installmentAmount||0)}`],rows:hist.map(x=>[`${x.date} · ${x.note||'কিস্তি পরিশোধ'}`,amount(x.amount)]),filename:`hisab-pro-debt-${d.id.slice(0,8)}`});
    }else if(kind==='pdf-payment'){
      const p=(s.debtPayments||[]).find(x=>x.id===recordId);if(!p)return;const d=s.debts.find(x=>x.id===p.debtId);
      doc=renderPdfPages({title:'কিস্তি পরিশোধের রসিদ',subtitle:`${d?.name||''} · ${name}`,highlights:[`পরিশোধ: ${amount(p.amount)}`,`তারিখ: ${timeLabel(p.date)}`,`অবশিষ্ট: ${amount(Math.max(0,(d?.total||0)-(d?.paid||0)))}`],rows:[['বিবরণ',p.note||'কিস্তি পরিশোধ'],['ধরন',d?.direction==='lent'?'পাওনা আদায়':'ঋণ পরিশোধ']],filename:`hisab-pro-installment-${p.date}`});
    }
    if(doc)deliverPdf(doc);
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-v11]');if(!b)return;
    const action=b.dataset.v11,rec=b.dataset.id;
    if(action==='close-modal'){closeModal();return}
    if(action==='adjustment-form')return adjustmentForm();
    if(action==='adjustment-delete'){
      if(!confirm('এই বোনাস বা কর্তনের রেকর্ড মুছবেন?'))return;
      state().salaryAdjustments=state().salaryAdjustments.filter(x=>x.id!==rec);api.save();api.render();return;
    }
    if(action==='budget-month')return budgetForm('monthly');
    if(action==='budget-category')return budgetForm('category');
    if(action==='receipt-view')return receiptModal(state().transactions.find(x=>x.id===rec));
    if(action==='receipt-last'){const x=txMonth().sort((a,b)=>b.date.localeCompare(a.date))[0];if(x)receiptModal(x);else api.toast('এই মাসে লেনদেন নেই');return}
    if(action==='pay-debt')return api.openModal('debt-payment',rec);
    if(action==='remove-payment'){
      const payment=state().debtPayments?.find(x=>x.id===rec);if(!payment||!confirm('এই কিস্তির রেকর্ড মুছলে পরিশোধিত টাকাও কমবে। নিশ্চিত?'))return;
      const debt=state().debts.find(x=>x.id===payment.debtId);if(debt)debt.paid=Math.max(0,Math.round((debt.paid-payment.amount)*100)/100);
      state().debtPayments=state().debtPayments.filter(x=>x.id!==rec);api.save();api.render();return;
    }
    if(action==='v11-debt')return api.navigate('debts');
    if(action==='v11-budget')return api.navigate('budget');
    if(action.startsWith('pdf-')){getPdf(action,rec);return}
  });
  document.addEventListener('submit',e=>{
    if(e.target.id!=='v11-form')return;
    e.preventDefault();const f=new FormData(e.target),kind=e.target.dataset.kind;
    const v=n=>Number(f.get(n));const text=n=>String(f.get(n)||'').trim();
    if(kind==='adjustment'){
      if(!Number.isFinite(v('amount'))||v('amount')<=0||!/\d{4}-\d{2}-\d{2}/.test(text('date'))){api.toast('পরিমাণ ও তারিখ ঠিক করুন');return}
      state().salaryAdjustments.push({id:id(),type:text('type')==='deduction'?'deduction':'bonus',amount:v('amount'),date:text('date'),note:text('note').slice(0,180)});
    }else if(kind==='budget-month'){
      if(!Number.isFinite(v('limit'))||v('limit')<0){api.toast('সঠিক সীমা লিখুন');return}
      state().budgets[ui().month]=v('limit');
    }else if(kind==='budget-category'){
      if(!Number.isFinite(v('limit'))||v('limit')<0){api.toast('সঠিক সীমা লিখুন');return}
      state().categoryBudgets[ui().month]??={};state().categoryBudgets[ui().month][text('category')]=v('limit');
    }
    closeModal();api.save();api.render();api.toast('নতুন হিসাব সংরক্ষণ হয়েছে ✓');
  });
  document.addEventListener('click',e=>{if(e.target.classList.contains('v11-overlay'))closeModal()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&activeModal)closeModal()});
  window.HisabProV11={onRender,renderPdfPages};
  api.render();
})();
