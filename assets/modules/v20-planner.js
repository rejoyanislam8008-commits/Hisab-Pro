/* Hisab Pro 015: cash planning, payroll reconciliation, and dated commitments. */
(() => {
 'use strict';
 const hub=window.Hisab15;
 if(!hub?.register)return;
 const A=x=>Array.isArray(x)?x:[];
 const owns=(x,k)=>!!x&&Object.prototype.hasOwnProperty.call(x,k);
 const n=x=>Number.isFinite(Number(x))&&Math.abs(Number(x))<=1e12?Number(x):0;
 const cents=x=>Math.round(n(x)*1000); // universal mill units; KWD uses a third decimal
 const major=x=>x/1000;
 const sum=(a,fn)=>a.reduce((s,x)=>s+fn(x),0);
 const mon=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(s);
 const valid=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
 const monthOf=s=>String(s||'').slice(0,7);
 const addDays=(s,d)=>new Date(Date.parse(s+'T12:00:00Z')+d*864e5).toISOString().slice(0,10);
 const daysIn=m=>{const [yy,mm]=m.split('-').map(Number);return new Date(Date.UTC(yy,mm,0)).getUTCDate();};
 const due=(m,d)=>m+'-'+String(Math.min(daysIn(m),Math.max(1,Math.trunc(n(d))||1))).padStart(2,'0');
 const last=m=>due(m,31);
 const left=x=>Math.max(0,cents(x.total)-cents(x.paid));
 const nonce=s=>{
   let a=2166136261,b=2246822519;
   for(const ch of Array.from(String(s||''))){const c=ch.codePointAt(0);a=Math.imul(a^c,16777619);b=Math.imul(b^c,3266489917);}
   return (a>>>0).toString(36)+'-'+(b>>>0).toString(36);
 };
 const billRef=(id,m)=>'bill-v20:'+nonce(id)+':'+m;
 const recurringRef=(id,m)=>'recurring:'+id+':'+m;
 const route={bill:'bills',recurring:'familyhub',debt:'debts',invoice:'business'};
 const asDate=(c,s)=>{
   if(!valid(s))return '—';
   return new Intl.DateTimeFormat(c.t('bn-BD','en-GB'),{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(s+'T12:00:00Z'));
 };
 const asMonth=(c,m)=>new Intl.DateTimeFormat(c.t('bn-BD','en-GB'),{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(m+'-01T12:00:00Z'));
 const label=(c,bi)=>c.t(bi[0],bi[1]);
 const state=c=>c.api.state();
 const currency=s=>/^[A-Z]{3}$/.test(s.profile?.currency||'')?s.profile.currency:'SAR';
 const walletCode=(s,id)=>{const code=A(s.wallets).find(w=>String(w.id)===String(id))?.currency;return /^[A-Z]{3}$/.test(code||'')?code:currency(s);};
 const txnCode=(s,x)=>/^[A-Z]{3}$/.test(x.currency||'')?x.currency:walletCode(s,x.walletId);
 const SAR_JOB='hisab-attendance20-hourly-sar';
 const metric=(c,name,value)=>'<div class="hp20-card"><small>'+label(c,name)+'</small><strong>'+c.esc(value)+'</strong></div>';
 const balance=(c,amt,cur)=>cur==='KWD'?new Intl.NumberFormat(c.t('bn-BD','en-GB'),{maximumFractionDigits:3}).format(major(amt))+' KWD':c.money(major(amt),cur);
 const wrap=(c,name,contents)=>'<section class="hp20-card"><h3>'+label(c,name)+'</h3>'+contents+'</section>';
 const fold=(c,name,contents)=>'<details class="hp20-card hp22-work-fold"><summary>'+label(c,name)+'</summary><div class="hp20-grid">'+contents+'</div></details>';
 const btn=(key,name,attrs='')=>'<button type="button" data-p20="'+key+'" '+attrs+'>'+name+'</button>';
 const empty=c=>'<p class="hp20-note">'+c.t('এখানে কিছু নেই।','Nothing here yet.')+'</p>';
 const period=(_container,c)=>mon(c.month)?c.month:monthOf(c.today());
 function cashWallets(s,today){
   const engine=window.HisabWallet20,cur=currency(s);
   try{
     if(typeof engine?.snapshot==='function'){
       const report=engine.snapshot(s,today);
       const values=new Map([...report.groups.entries()].map(([code,minor])=>[code,cents(engine.numberOf(minor,code))]));
       const map=new Map([...report.balances.entries()].filter(([id])=>walletCode(s,id)===cur)
        .map(([id,minor])=>[id,cents(engine.numberOf(minor,cur))]));
       return {total:values.get(cur)||0,map,values};
     }
   }catch{}
   // Wallet API unavailable: use profile-currency records only and skip unverified cross-currency moves.
   const map=new Map(A(s.wallets).filter(w=>walletCode(s,w.id)===cur).map(w=>[String(w.id),cents(w.openingBalance)]));
   const base=map.has('wallet-cash')?'wallet-cash':map.keys().next().value;
   for(const tr of A(s.transactions)){
    if(!valid(tr.date)||tr.date>today||txnCode(s,tr)!==cur)continue;
    const id=map.has(String(tr.walletId))?String(tr.walletId):base;
    if(!map.has(id))continue;
    const sign=['income','saving-out'].includes(tr.type)?1:['expense','saving-in'].includes(tr.type)?-1:0;
    map.set(id,map.get(id)+sign*cents(tr.amount));
   }
   for(const tr of A(s.transfers)){
    if(!valid(tr.date)||tr.date>today)continue;
    // Legacy transfer fees are already posted as wallet-linked expense transactions.
    const from=String(tr.fromId),to=String(tr.toId),amount=cents(tr.amount);
    if(walletCode(s,from)!==walletCode(s,to))continue;
    if(map.has(from))map.set(from,map.get(from)-amount);
    if(map.has(to))map.set(to,map.get(to)+amount);
   }
   return {total:sum([...map.values()],x=>x),map,values:new Map([[cur,sum([...map.values()],x=>x)]])};
 }
 function salaryDetails(s,m,receipts,today){
   const prof=s.profile||{}, cur=currency(s), names=new Map();
   names.set('',null);names.set(SAR_JOB,null);
   for(const j of A(s.jobs))names.set(String(j.id),String(j.name||''));
   const bucket=new Map();
   const ensure=id=>{
    if(!bucket.has(id))bucket.set(id,{id,name:names.get(id)||null,basic:0,ot:0,bonus:0,deduction:0,advance:0,received:0});
    return bucket.get(id);
   };
   ensure('');
   const jobs=new Map(A(s.jobs).map(j=>[String(j.id),j]));
   const activeDay=x=>valid(x.date)&&monthOf(x.date)===m&&x.date<=today;
   for(const a of A(s.attendance)){
    if(!activeDay(a)||!['present','half'].includes(a.status))continue;
    const id=String(a.jobId||''),j=jobs.get(id)||prof;
    let parts;try{parts=window.HisabProAPI?.attendancePayParts?.(a);}catch{}
    if(parts?.currency){
      if(parts.currency===cur){const row=ensure(id);row.basic+=Number(parts.regularPay)||0;row.ot+=Number(parts.overtimePay)||0;}
      continue;
    }
    const rate=n(a.wageOverride)>0?n(a.wageOverride):n(j.dailyWage);
    const row=ensure(id);row.basic+=rate*(a.status==='half'?.5:1);
    row.ot+=Math.max(0,n(a.overtime))*rate/Math.max(.5,n(j.workHours)||9)*(Math.max(1,n(j.otMultiplier)||1.5));
   }
   for(const a of A(s.salaryAdjustments))if(activeDay(a)){
    if(a.type==='bonus')ensure('').bonus+=cents(a.amount);
    if(a.type==='deduction')ensure('').deduction+=cents(a.amount);
   }
   for(const a of A(s.salaryAdvances))if(activeDay(a))ensure(String(a.jobId||'')).advance+=cents(a.amount);
   if(cur==='SAR'){
     let auto;try{auto=window.HisabAttendance20?.month?.(m)?.scoped;}catch{}
     if(auto?.days>0&&Number.isFinite(auto.earnings)){const row=ensure(SAR_JOB);row.basic+=Number.isFinite(auto.regularPay)?auto.regularPay:auto.earnings;row.ot+=Number(auto.overtimePay)||0;}
   }
   for(const r of A(receipts))if(r.month===m&&r.currency===cur&&valid(r.date)&&r.date<=today)ensure(String(r.jobId||'')).received+=cents(r.amount);
   const rows=[...bucket.values()].map(r=>{
    r.basic=cents(r.basic);r.ot=cents(r.ot);
    r.net=r.basic+r.ot+r.bonus-r.deduction-r.advance;r.diff=r.net-r.received;
    return r;
   });
   const total={};
   for(const p of ['basic','ot','bonus','deduction','advance','received','net','diff'])total[p]=sum(rows,r=>r[p]);
   // A shortfall in one job should not be hidden by an unrelated overpayment.
   total.unreceived=sum(rows,r=>Math.max(0,r.diff));
   return {rows,total,currency:cur};
 }
 function commitments(s,months,today,oldDated){
   const set=new Set(months), periods=[...set].sort(),rows=[];
   const tx=A(s.transactions);
   const refs=new Set(tx.filter(x=>x.type==='expense'&&x.date<=today).map(x=>String(x.reference||'')));
   const put=x=>{if(x.amount>0&&valid(x.date))rows.push({...x,currency:x.currency||currency(s),key:x.kind+':'+nonce(x.id)+':'+x.month});};
   for(const m of set){
    for(const b of A(s.bills)){
     if(A(b.paidMonths).includes(m)||refs.has(billRef(b.id,m)))continue;
     put({id:String(b.id),name:String(b.name),date:due(m,b.dueDay),amount:cents(b.amount),kind:'bill',month:m,direction:'out'});
    }
    for(const rule of A(s.recurringRules)){
     if(rule.enabled===false||refs.has(recurringRef(rule.id,m)))continue;
     put({id:String(rule.id),name:String(rule.title),date:due(m,rule.day),amount:cents(rule.amount),kind:'recurring',month:m,direction:'out',currency:walletCode(s,rule.walletId)});
    }
   }
   for(const d of A(s.debts)){
    let residual=left(d);
    if(!residual)continue;
    const primary=valid(d.dueDate)?d.dueDate:'';
    const direction=d.direction==='lent'?'in':'out';
    const add=(m,date,amt)=>put({id:String(d.id),name:String(d.name),date,amount:amt,kind:'debt',month:m,direction});
    const m=monthOf(primary);
    if(primary&&oldDated&&primary<today&&m<periods[0]){
     add(m,primary,residual);continue;
    }
    for(const period of periods){
     if(!residual||(primary&&m<period))break;
     if(primary&&m===period){add(m,primary,residual);break;}
     if(cents(d.installmentAmount)<=0)continue;
     const paidThisMonth=sum(A(s.debtPayments).filter(p=>String(p.debtId)===String(d.id)&&monthOf(p.date)===period&&p.date<=today),p=>cents(p.amount));
     const amount=Math.min(residual,Math.max(0,cents(d.installmentAmount)-paidThisMonth));
     add(period,due(period,d.installmentDay),amount);
     residual-=amount;
    }
   }
   const parties=new Map(A(s.businessParties).map(p=>[p.id,p.name]));
   for(const i of A(s.businessInvoices)){
    const date=i.dueDate,m=monthOf(date);
    if(!valid(date)||!valid(i.date)||i.date>today||(!set.has(m)&&!(oldDated&&date<today&&m<months[0])))continue;
    const total=cents(sum(A(i.items),r=>n(r.qty)*n(r.price)))-cents(i.discount);
    const paid=sum(A(i.payments).filter(p=>valid(p.date)&&p.date<=today),p=>cents(p.amount));
    put({id:String(i.id),name:[parties.get(i.partyId),i.number].filter(Boolean).join(' · '),date,amount:total-paid,kind:'invoice',month:m,direction:i.kind==='purchase'?'out':'in'});
   }
   return rows.sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name));
 }
 function forecast(s,m,today,receipts,settings){
   const wallet=cashWallets(s,today);
   if(m!==monthOf(today))return {current:false,wallet};
   const rows=commitments(s,[m],today,true);
   const local=rows.filter(x=>x.currency===currency(s));
   const costs=sum(local.filter(x=>x.direction==='out'),x=>x.amount);
   const incoming=sum(local.filter(x=>x.direction==='in'),x=>x.amount);
   const goals=sum(A(s.goals),g=>{
    const savedThisMonth=sum(A(s.savingMovements).filter(d=>String(d.goalId)===String(g.id)&&monthOf(d.date)===m&&d.date<=today),d=>(d.direction==='withdraw'?-1:1)*cents(d.amount));
    return Math.max(0,Math.min(cents(g.target)-cents(g.saved),cents(g.monthlyPlan)-Math.max(0,savedThisMonth)));
   });
   const available=wallet.total-costs-goals;
   const days=Math.max(1,daysIn(m)-Number(today.slice(8))+1);
   const tick=currency(s)==='KWD'?1:10;
   const safeDaily=Math.floor(Math.max(0,available)/days/tick)*tick;
   const pay=salaryDetails(s,m,receipts,today).total.unreceived;
   const date=settings?.date;
   const forecastPay=valid(date)&&monthOf(date)===m&&date>=today?pay:0;
   const future=available+incoming+forecastPay;
   return {current:true,wallet,costs,incoming,goals,available,days,safeDaily,forecastPay,pay,future,rows};
 }
 function viewOriginal(c,target,id,period,kind){
   if(typeof c.close==='function')c.close();
   // The older pages use a shared month selector.
   if(mon(period))c.api.ui().month=period;
   c.api.navigate(target);
   if(target==='familyhub'){
    const btn=document.querySelector('[data-v13-tab="recurring"],[data-v13="tab"][data-id="recurring"]');
    btn?.click();
   }
   if(id){
    const selector=kind==='invoice'?'[data-v15][data-id]':'[data-id]';
    const match=[...document.querySelectorAll(selector)].find(el=>el.dataset.id===id);
    match?.scrollIntoView({block:'center'});match?.focus({preventScroll:true});
   }
 }
 function renderPlanner(container,c){
   const m=period(container,c),s=state(c),cur=currency(s),today=c.today(),saved=c.db('paydayPlan',{}),receipts=c.db('salaryReceipts',[]);
   const info=forecast(s,m,today,receipts,saved[m]);
   const monthly=info.current?[
    metric(c,['বাকি বিল ও দেনা','Bills and debts still due'],balance(c,info.costs,cur)),
    metric(c,['সঞ্চয়ের জন্য রাখা','Reserved for savings'],balance(c,info.goals,cur)),
    metric(c,['বেতন এখনো পাইনি','Pay not yet received'],balance(c,info.pay,cur)),
    metric(c,['আসতে পারে (মোট)','Expected incoming (total)'],balance(c,info.incoming+info.forecastPay,cur))
   ].join(''):'';
   const others=info.wallet.values?[...info.wallet.values.entries()].filter(([code])=>code!==cur):[];
   const otherCards=others.map(([code,total])=>metric(c,['ওয়ালেটের টাকা · '+code,'Wallet cash · '+code],balance(c,total,code))).join('');
   const currentCash=metric(c,['ওয়ালেটে এখন আছে','Wallet cash now'],balance(c,info.wallet.total,cur));
   const daily=metric(c,['দিনে খরচের পরামর্শ','Suggested daily spending'],balance(c,info.safeDaily,cur));
   const projected=metric(c,['মাস শেষে থাকতে পারে','Projected month-end cash'],balance(c,info.future,cur));
   const emptyWallet=!A(s.wallets).length;
   container.innerHTML='<div class="hp20-grid hp22-work-key">'+currentCash+(info.current?daily:'')+'</div>'+
    '<p class="hp20-note">'+(emptyWallet?c.t('শুরু করতে ওয়ালেট খুলে হাতে থাকা টাকা লিখুন।','Start by opening Wallets and entering the money you already have.'):(info.current?c.t('বিল, দেনা ও সঞ্চয়ের টাকা বাদ দিয়ে আজ থেকে মাসের বাকি দিনের খরচের পরামর্শ। না-পাওয়া টাকা এতে নেই।','The daily figure spreads current cash across the rest of this month after known bills, debts and savings. It does not count money you have not received.'):c.t('ওয়ালেটের অঙ্কটি আজকের। দিনের খরচ ও মাসশেষের অনুমান চলতি মাসে দেখুন।','This is today’s wallet cash. Switch to the current month for daily spending and projections.')))+'</p>'+
    '<div class="hp20-actions">'+btn('wallets',c.t('ওয়ালেট খুলুন','Open Wallets'),emptyWallet?'class="hp20-primary"':'')+btn('goals',c.t('সঞ্চয়ের লক্ষ্য দেখুন','See savings goals'))+'</div>'+
    (info.current?'<section class="hp20-card hp22-work-forecast"><h3>'+c.t('মাসশেষের অনুমান','Month-end estimate')+'</h3>'+
    '<div class="hp20-grid">'+projected+'</div><p class="hp20-note">'+(info.available<0?c.t('আজকের টাকা থেকে ঘাটতি: ','Shortfall from cash now: ')+c.esc(balance(c,-info.available,cur))+'. ':'')+
    c.t('নিশ্চিত টাকা নয়। নতুন আয় বা খরচ এখনো লেখা না থাকলে এখানে ধরা হয় না।','This is not guaranteed cash. Unrecorded income and expenses are not included.')+'</p></section>'+
    fold(c,['অনুমান কীভাবে হলো?','How is this estimated?'],'<p class="hp20-note">'+c.t('এই হিসাব শুধু প্রোফাইলের মুদ্রায়। অন্য মুদ্রার ওয়ালেট নিচে আলাদা আছে।','This estimate uses only your profile currency. Wallets in other currencies are shown separately.')+'</p><div class="hp20-grid hp22-work-metrics">'+monthly+'</div>')+
    fold(c,['বেতন পাওয়ার সম্ভাব্য তারিখ','Expected payday'],'<form data-p20-form="payday"><p class="hp20-note">'+c.t('এই মাসের তারিখ দিন। না-পাওয়া বেতন শুধু অনুমানে যোগ হবে, ওয়ালেটে নয়।','Choose a date this month. Unpaid earnings go into the estimate only, never into your wallet.')+'</p><label>'+c.t('তারিখ','Date')+' <input name="date" type="date" value="'+c.esc(saved[m]?.date||'')+'" min="'+today+'" max="'+last(m)+'"></label><div class="hp20-actions"><button class="hp20-primary">'+c.t('তারিখ সেভ করুন','Save date')+'</button>'+btn('clear-payday',c.t('তারিখ সরান','Clear date'))+'</div></form>'):'')+
    (otherCards?fold(c,['অন্য মুদ্রার ওয়ালেট','Wallets in other currencies'],'<div class="hp20-grid hp22-work-metrics">'+otherCards+'</div>'):'');
   container.querySelector('[data-p20-form="payday"]')?.addEventListener('submit',e=>{
    e.preventDefault();
    const date=String(new FormData(e.target).get('date')||'');
    if(!valid(date)||date<today||monthOf(date)!==m){c.toast(c.t('চলতি মাসের সঠিক তারিখ দিন।','Choose a valid date in this month.'));return;}
    c.save('paydayPlan',{...c.db('paydayPlan',{}),[m]:{date}});renderPlanner(container,c);
    c.toast(c.t('সম্ভাব্য তারিখ সেভ হয়েছে।','Expected payday saved.'));
   });
   for(const key of ['clear-payday','wallets','goals'])container.querySelector('[data-p20="'+key+'"]')?.addEventListener('click',()=>{
    if(key==='clear-payday'){const runs={...c.db('paydayPlan',{})};delete runs[m];c.save('paydayPlan',runs);renderPlanner(container,c);}
    else viewOriginal(c,key);
   });
 }
 function renderSalary(container,c){
   const m=period(container,c),s=state(c),cur=currency(s),today=c.today();
   const saved=A(c.db('salaryReceipts',[])), detailed=salaryDetails(s,m,saved,today), r=detailed.total;
   const fmt=x=>balance(c,x,cur), txt=(bn,en)=>c.t(bn,en);
   const summary=[metric(c,['পাওয়ার কথা','Expected after advances'],fmt(r.net)),metric(c,['পেয়েছি','Logged as received'],fmt(r.received)),
    metric(c,[r.diff<0?'বেশি পেয়েছি':r.diff===0?'বাকি নেই':'এখনো পাইনি',r.diff<0?'Received extra':r.diff===0?'No difference':'Still due'],fmt(Math.abs(r.diff)))].join('');
   const extras=[metric(c,['মূল বেতন','Base pay'],fmt(r.basic)),metric(c,['ওভারটাইম','Overtime'],fmt(r.ot)),metric(c,['বোনাস থেকে কাটতি বাদ','Bonus minus deductions'],fmt(r.bonus-r.deduction)),metric(c,['অগ্রিম','Advances'],fmt(r.advance))].join('');
   const options=(cur==='SAR'?'<option value="'+SAR_JOB+'">'+txt('রুটিনের ঘণ্টাভিত্তিক বেতন','Hourly pay from the routine')+'</option>':'')+A(s.jobs).map(j=>'<option value="'+c.esc(j.id)+'">'+c.esc(j.name)+'</option>').join('');
   const rows=detailed.rows.filter(x=>x.basic||x.ot||x.advance||x.received||x.bonus||x.deduction).map(j=>'<div class="hp20-card"><strong>'+c.esc(j.name||(j.id===SAR_JOB?txt('রুটিনের ঘণ্টাভিত্তিক বেতন','Hourly pay from the routine'):j.id?txt('পুরোনো চাকরি','Archived job'):txt('প্রধান চাকরি','Main job')))+'</strong><p>'+txt('পাওনা','Expected')+': '+c.esc(fmt(j.net))+' · '+txt('পেয়েছি','Received')+': '+c.esc(fmt(j.received))+' · '+(j.diff<0?txt('বেশি','Overpaid'):txt('বাকি','Due'))+': '+c.esc(fmt(Math.abs(j.diff)))+'</p></div>').join('');
   const history=saved.filter(j=>j.month===m).sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(j=>'<div class="hp20-card"><strong>'+c.esc(asDate(c,j.date))+' · '+c.esc(j.jobId===SAR_JOB?txt('রুটিনের ঘণ্টাভিত্তিক বেতন','Hourly pay from the routine'):j.jobId?(A(s.jobs).find(i=>String(i.id)===j.jobId)?.name||txt('পুরোনো চাকরি','Archived job')):txt('প্রধান চাকরি','Main job'))+'</strong><p>'+c.esc(c.money(n(j.amount),/^[A-Z]{3}$/.test(j.currency||'')?j.currency:cur))+(j.note?' · '+c.esc(j.note):'')+'</p><div class="hp20-actions">'+btn('receipt-remove',txt('এন্ট্রি সরান','Remove receipt'),'data-p20-id="'+c.esc(j.id)+'"')+'</div></div>').join('');
   container.innerHTML='<div class="hp20-grid hp22-work-key">'+summary+'</div>'+
    '<p class="hp20-note">'+txt('পাওয়ার কথা: হাজিরার বেতন থেকে অগ্রিম বাদ। পেয়েছি: নিচে আপনি যা লিখেছেন। এখানে লিখলে ওয়ালেটে টাকা যোগ হয় না। টাকা ওয়ালেটে দেখাতে আয়–খরচের খাতায় আয় লিখুন।','Expected pay uses saved attendance and pay rules, minus advances. Received means what you log below. To add money to a wallet, record the income in the ledger.')+'</p>'+
    (!rows?'<p class="hp20-note">'+txt('এই মাসে বেতনের হিসাব নেই। আগে হাজিরা লিখুন, অথবা টাকা পেয়ে থাকলে নিচে লিখুন।','No pay figures for this month yet. Record attendance first, or log a payment below if you already received it.')+'</p>':'')+
    '<form data-p20-form="receipt" class="hp20-card hp22-work-receipt"><h3>'+txt('কত বেতন পেয়েছেন?','How much pay did you receive?')+'</h3><p>'+c.esc(asMonth(c,m))+' · '+c.esc(cur)+'</p><div class="hp20-grid hp22-work-metrics"><label>'+txt('পাওয়া টাকা','Amount received')+' <input type="number" name="amount" min=".01" max="100000000" step=".01" required inputmode="decimal"></label><label>'+txt('পাওয়ার তারিখ','Date received')+' <input type="date" name="date" required value="'+today+'" max="'+today+'"></label><label>'+txt('কোন চাকরির বেতন','Which job')+' <select name="job"><option value="">'+txt('প্রধান চাকরি','Main job')+'</option>'+options+'</select></label><label>'+txt('নোট (না দিলেও হবে)','Note (optional)')+' <input name="note" maxlength="160"></label></div><div class="hp20-actions"><button class="hp20-primary">'+txt('পাওয়া বেতন সেভ করুন','Save received pay')+'</button></div></form>'+
    fold(c,['বেতন কীভাবে হলো?','How is pay calculated?'],'<div class="hp20-grid hp22-work-metrics">'+extras+'</div>'+wrap(c,['চাকরি অনুযায়ী','By job'],rows||empty(c)))+
    fold(c,['আগে যা পেয়েছেন','Saved pay receipts'],history||'<p class="hp20-note">'+txt('কোনো পাওয়া বেতন লেখা হয়নি। প্রথমটি উপরের ফর্মে লিখুন।','No payments logged yet. Add your first payment above.')+'</p>')+
    '<div class="hp20-actions"><button type="button" class="hp20-link" data-hp20-open="autoattendance">'+txt('হাজিরা খুলুন','Open attendance')+'</button>'+btn('salary-ledger',txt('আয়–খরচের খাতা খুলুন','Open income and expense ledger'))+btn('jobmanager',txt('চাকরি ও অগ্রিম দেখুন','See jobs and advances'))+'</div>';
   container.querySelector('[data-p20-form="receipt"]').addEventListener('submit',e=>{
    e.preventDefault();const f=new FormData(e.target),jobId=String(f.get('job')||''),date=String(f.get('date')||''),amount=cents(f.get('amount'));
    if((jobId&&!(jobId===SAR_JOB&&cur==='SAR')&&!A(state(c).jobs).some(j=>String(j.id)===jobId))||!valid(date)||date>today||amount<=0||amount>1e11){c.toast(txt('বেতনের তথ্য ঠিক করে দিন।','Check the receipt details.'));return;}
    const latest=A(c.db('salaryReceipts',[]));
    if(latest.length>=5000){c.toast(txt('লগ পূর্ণ। আগে ব্যাকআপ নিন।','The receipt log is full. Back it up first.'));return;}
    if(latest.some(j=>j.month===m&&j.date===date&&j.jobId===jobId&&j.currency===cur&&cents(j.amount)===amount)&&!confirm(txt('একই রকম প্রাপ্তি আগে আছে। আরেকটি আলাদা প্রাপ্তি সেভ করবেন?','A matching receipt exists. Save this only if it is a separate payment?')))return;
    c.save('salaryReceipts',[...latest,{id:c.uid(),jobId,date,amount:major(amount),month:m,currency:cur,note:String(f.get('note')||'').trim().slice(0,160)}]);renderSalary(container,c);
    c.toast(txt('পাওয়া বেতন সেভ হয়েছে। ওয়ালেটের টাকা বদলায়নি।','Received pay saved. Wallet cash is unchanged.'));
   });
   for(const node of container.querySelectorAll('[data-p20="receipt-remove"]'))node.addEventListener('click',()=>{
    if(!confirm(txt('এই সমন্বয়ের এন্ট্রি সরাবেন? ওয়ালেটের টাকা বদলাবে না।','Remove this receipt? Wallet cash is not affected.')))return;
    c.save('salaryReceipts',A(c.db('salaryReceipts',[])).filter(x=>String(x.id)!==node.dataset.p20Id));renderSalary(container,c);
   });
   container.querySelector('[data-p20="salary-ledger"]').addEventListener('click',()=>viewOriginal(c,'ledger',null,m));
   container.querySelector('[data-p20="jobmanager"]').addEventListener('click',()=>viewOriginal(c,'jobmanager',null,m));
 }
 function reply(action){try{const r=action();return typeof r==='string'?JSON.parse(r):r||{};}catch{return {};}}
 function nativeBill(){return window.HisabBill15;}
 function reminderDate(d,today){
   if(d<today)return '';
   return d;
 }
 function nativeTimeFuture(d){
   const when=new Date(d+'T09:00:00').getTime();
   return Number.isFinite(when)&&when>Date.now();
 }
 const defaultCoreKey='hisab-pro-data-v1';
 function corePersist(s,api,predicate){
   try{api.save();return !!predicate(JSON.parse(localStorage.getItem(defaultCoreKey)||'null'));}catch {return false;}
 }
 function setManagedBill(c,form){
   const s=state(c),data=new FormData(form),name=String(data.get('billName')||'').trim().slice(0,80),amount=cents(data.get('amount')),day=Number(data.get('day')),category=c.t('বিল','Bills');
   if(!name||amount<=0||amount>1e11||!Number.isInteger(day)||day<1||day>31)return false;
   if(A(s.bills).some(b=>String(b.name).toLocaleLowerCase()===name.toLocaleLowerCase()&&cents(b.amount)===amount&&Number(b.dueDay)===day)){
    c.toast(c.t('একই নামে ও পরিমাণে বিল আগে আছে। মূল বিলটি ব্যবহার করুন।','A bill with the same name, date and amount exists. Use the original.'));return false;
   }
   const id=c.uid(), row={id,name,amount:major(amount),dueDay:day,category,paidMonths:[]}, previous=s.bills;
   s.bills=[...A(previous),row];
   if(!corePersist(s,c.api,stored=>stored?.bills?.some(b=>b.id===id))){s.bills=previous;return false;}
   try{c.save('managedBills',{...c.db('managedBills',{}),[id]:true});}
   catch{c.toast(c.t('বিল সেভ, তবে লেজারে সরাসরি যোগের অপশন সেভ হয়নি।','Bill saved. Direct ledger posting could not be enabled.'));}
   return true;
 }
 function possiblePrior(s,b,m){
   return A(s.transactions).some(x=>x.type==='expense'&&(
     String(x.reference||'')===billRef(b.id,m)||
     (cents(x.amount)===cents(b.amount)&&monthOf(x.date)===m&&
     (x.category===b.category||String((x.note||'')+' '+(x.party||'')).toLocaleLowerCase().includes(String(b.name).toLocaleLowerCase())))));
 }
 function postManaged(c,row,wallet,date){
   const s=state(c),b=A(s.bills).find(x=>String(x.id)===row.id),ref=b&&billRef(b.id,row.month);
   if(!b||!owns(c.db('managedBills',{}),b.id)||!valid(date)||date>c.today()||
     !A(s.wallets).some(w=>String(w.id)===wallet&&walletCode(s,w.id)===currency(s))||cents(b.amount)<=0)return 'invalid';
   if(A(b.paidMonths).includes(row.month)||A(s.transactions).some(x=>x.reference===ref))return 'already';
   if(possiblePrior(s,b,monthOf(date))||possiblePrior(s,b,row.month))return 'match';
   // A previous tab may already have made this posting; never author a second one.
   let onDisk;
   try{onDisk=JSON.parse(localStorage.getItem(defaultCoreKey)||'null');}catch{return 'reload';}
   if(onDisk?.transactions?.some(x=>x.reference===ref)||onDisk?.bills?.find(x=>x.id===b.id)?.paidMonths?.includes(row.month))return 'already';
   if(onDisk&&(JSON.stringify(onDisk.transactions)!==JSON.stringify(s.transactions)||JSON.stringify(onDisk.bills)!==JSON.stringify(s.bills)))return 'reload';
   const record={id:c.uid(),date,type:'expense',category:b.category||'বিল',amount:major(cents(b.amount)),
      note:b.name,method:'other',party:'',reference:ref,walletId:wallet,currency:currency(s),transferId:'',marketItems:[]};
   const oldTx=s.transactions,oldPaid=b.paidMonths;
   s.transactions=[...A(s.transactions),record];
   b.paidMonths=[...A(b.paidMonths),row.month];
   if(!corePersist(s,c.api,d=>d?.transactions?.some(x=>x.reference===ref&&x.id===record.id)&&d.bills?.find(x=>x.id===b.id)?.paidMonths?.includes(row.month))){
     s.transactions=oldTx;b.paidMonths=oldPaid;return 'storage';
   }
   return 'ok';
 }
 function trackedStillDue(s,row,today){
   const rowMonth=monthOf(row.date);
   if(!mon(rowMonth)||row.date<today)return false;
   return commitments(s,[rowMonth],today,false).some(x=>x.key===row.key&&x.date===row.date);
 }
 function reconcileReminders(talk=false){
   const a=window.HisabProAPI, today=a?.todayDate?.();
   if(!valid(today))return;
   const prefs=hub.db('billReminders',{});
   const next={...Object(prefs)}, s=a.state();let change=false;
   for(const [id,item] of Object.entries(next)){
    if(!item||!valid(item.date)||!trackedStillDue(s,{...item,key:id},today)){
     if(item?.native){
      if(!nativeBill()||reply(()=>nativeBill().cancel(id)).ok!==true)continue;
     }
     delete next[id];change=true;
    }
   }
   if(change)try{hub.save('billReminders',next);}catch{}
   if(!talk)return;
   const active=Object.values(next).filter(row=>row&&row.date===today).length;
   if(!active)return;
   try{
    const key='hisab-p20-bills-toast';
    if(sessionStorage.getItem(key)===today)return;
    sessionStorage.setItem(key,today);
   }catch{}
   a.toast(hub.t('আজকের বিল ক্যালেন্ডারে রিমাইন্ডার আছে।','You have reminders in today’s bill calendar.'));
 }
 function listBills(container,c){
   const m=period(container,c),s=state(c),today=c.today(),cur=currency(s),active=monthOf(today)===m;
   const end=active?addDays(today,6):last(m);
   const months=active&&monthOf(end)!==m?[m,monthOf(end)]:[m];
   const rows=commitments(s,months,today,active).filter(x=>x.month===m||active&&x.date<=end);
   const attrs=o=>'data-p20-key="'+c.esc(o.key)+'"';
   const reminderPrefs=c.db('billReminders',{}),managed=c.db('managedBills',{});
   const bridge=nativeBill(),status=bridge?reply(()=>bridge.status()):{};
   const format=(o)=>{
    const names={bill:['মাসিক বিল','Monthly bill'],recurring:['নিয়মিত খরচ','Recurring expense'],debt:['কিস্তি / ধার–দেনা','Installment / debt'],invoice:['ইনভয়েস','Invoice']};
    const enabled=owns(reminderPrefs,o.key),allow=!!reminderDate(o.date,today);
    const reminderLabel=enabled?reminderPrefs[o.key]?.native?c.t('Android-এ রিমাইন্ডার সেট আছে','Android reminder armed'):c.t('অ্যাপের রিমাইন্ডার চালু','In-app reminder enabled'):'';
    return '<article class="hp20-card"><small>'+label(c,names[o.kind])+' · '+c.esc(asDate(c,o.date))+'</small><h4>'+c.esc(o.name)+'</h4><p><strong>'+c.esc(balance(c,o.amount,o.currency))+'</strong> · '+(o.direction==='out'?c.t('দিতে হবে','To pay'):c.t('পেতে হবে','To receive'))+'</p>'+(reminderLabel?'<small>'+reminderLabel+'</small>':'')+'<div class="hp20-actions">'+
      btn('original',c.t('মূল রেকর্ড খুলুন','Open original'),attrs(o))+
      (o.kind==='bill'&&owns(managed,o.id)?btn('post-start',c.t('পরিশোধ লিখুন','Record payment'),attrs(o)):'')+
      (allow||enabled?btn(enabled?'reminder-stop':'reminder-start',enabled?c.t('রিমাইন্ডার বন্ধ','Turn reminder off'):c.t('রিমাইন্ডার দিন','Set reminder'),attrs(o)):'')+'</div></article>';
   };
   const group=(name,items)=>wrap(c,name,items.length?'<div class="hp20-grid">'+items.map(format).join('')+'</div>':empty(c));
   const groups=active?
    group(['সময় পেরিয়েছে','Overdue'],rows.filter(x=>x.date<today))+
    group(['আজ থেকে ৭ দিন','Next 7 days'],rows.filter(x=>x.date>=today&&x.date<=end))+
    group(['মাসের বাকি দিন','Rest of the month'],rows.filter(x=>x.month===m&&x.date>end)):
    group(['নির্বাচিত মাসের বাকি রেকর্ড','Outstanding records in this month'],rows);
   container.innerHTML='<p class="hp20-note">'+c.t('বাকি বিল, কিস্তি ও ইনভয়েস। পুরোনো রেকর্ড তার নিজের পরিশোধ স্ক্রিনে খুলবে।','Outstanding bills, installments and invoices. Existing records open their original payment screen.')+
    (bridge?' '+c.t('Android রিমাইন্ডার সাধারণত নির্ধারিত দিনের সকাল ৯টায়, ফোন দেরি করাতে পারে।','Android reminders target 9:00 AM on the due date; your phone may delay them.'):
     ' '+c.t('এই সংস্করণে রিমাইন্ডার শুধু অ্যাপ খোলা থাকলে দেখা যাবে।','In this version, reminders appear in the app only.'))+'</p>'+
    (bridge&&status.notifications===false?'<div class="hp20-actions">'+btn('permissions',c.t('বিলের নোটিফিকেশন অনুমতি','Allow bill notifications'))+'</div>':'')+
    '<form data-p20-form="new-bill" class="hp20-card"><h3>'+c.t('মাসিক বিল যোগ করুন','Add a monthly bill')+'</h3><div class="hp20-grid"><label>'+c.t('বিলের নাম','Bill name')+' <input name="billName" maxlength="80" required></label><label>'+c.t('পরিমাণ','Amount')+' <input name="amount" type="number" min=".01" max="100000000" step=".01" required></label><label>'+c.t('মাসে কত তারিখ','Day of month')+' <input name="day" type="number" min="1" max="31" required></label></div><div class="hp20-actions"><button>'+c.t('বিল সেভ','Save bill')+'</button></div></form><div data-p20-pay-area></div>'+groups;
   const chosen=key=>rows.find(x=>x.key===key);
   container.querySelector('[data-p20-form="new-bill"]').addEventListener('submit',e=>{
    e.preventDefault();
    if(setManagedBill(c,e.currentTarget)){c.toast(c.t('বিল সেভ হয়েছে।','Bill saved.'));listBills(container,c);}
    else c.toast(c.t('বিল সেভ হয়নি বা আগে থেকেই আছে।','The bill could not be saved or already exists.'));
   });
   for(const item of container.querySelectorAll('[data-p20]'))item.addEventListener('click',()=>{
    const k=item.dataset.p20,o=chosen(item.dataset.p20Key);
    if(k==='permissions'){try{bridge?.permission();}catch{}return;}
    if(!o)return;
    if(k==='original'){viewOriginal(c,route[o.kind],o.id,o.month,o.kind);return;}
    if(k==='reminder-start'||k==='reminder-stop'){
     try{
      const all={...c.db('billReminders',{})};
      if(k==='reminder-stop'){
       if(all[o.key]?.native&&reply(()=>bridge?.cancel(o.key)).ok!==true){c.toast(c.t('Android রিমাইন্ডার বন্ধ করা যায়নি।','Could not cancel the Android reminder.'));return;}
       delete all[o.key];c.save('billReminders',all);
       c.toast(c.t('রিমাইন্ডার বন্ধ।','Reminder removed.'));
      }else{
       const date=reminderDate(o.date,today);
       if(!date||Object.keys(all).length>=100){c.toast(c.t('রিমাইন্ডার দেওয়া যায়নি।','This reminder could not be added.'));return;}
       const useNative=bridge&&nativeTimeFuture(date);
       let nativeOk=false;
       if(useNative)nativeOk=reply(()=>bridge.set(JSON.stringify({id:o.key,date,name:o.name.slice(0,100),time:'09:00',lang:c.t('bn','en')}))).ok===true;
       try{c.save('billReminders',{...all,[o.key]:{date,name:o.name,native:nativeOk}});}
       catch(error){if(nativeOk)reply(()=>bridge.cancel(o.key));throw error;}
       c.toast(nativeOk?c.t('Android রিমাইন্ডার সেভ।','Android reminder saved.'):c.t('শুধু অ্যাপে রিমাইন্ডার সেভ।','In-app reminder saved only.'));
      }
      listBills(container,c);
     }catch{c.toast(c.t('রিমাইন্ডার সেভ হয়নি।','The reminder was not saved.'));}
     return;
    }
    if(k==='post-start'){
     const area=container.querySelector('[data-p20-pay-area]'),b=A(state(c).bills).find(x=>String(x.id)===o.id);
     if(!b)return;
     area.innerHTML='<form class="hp20-card" data-p20-form="post"><h3>'+c.esc(o.name)+' · '+c.esc(asMonth(c,o.month))+'</h3><p>'+c.esc(balance(c,o.amount,cur))+'</p><p class="hp20-note">'+c.t('শুধু নতুন করে টাকা দিয়ে থাকলে লিখুন। খাতায় আগেই লিখে থাকলে মূল বিল খুলে পরিশোধ চিহ্নিত করুন।','Post only a newly made payment. If it is already in your ledger, mark it paid in the original bill instead.')+'</p><div class="hp20-grid"><label>'+c.t('ওয়ালেট','Wallet')+' <select required name="wallet"><option value="">'+c.t('নির্বাচন করুন','Select')+'</option>'+A(state(c).wallets).filter(w=>walletCode(state(c),w.id)===cur).map(w=>'<option value="'+c.esc(w.id)+'">'+c.esc(w.name)+'</option>').join('')+'</select></label><label>'+c.t('পরিশোধের তারিখ','Payment date')+' <input name="date" type="date" value="'+today+'" max="'+today+'" required></label></div><label><input type="checkbox" name="checked" required> '+c.t('এই পেমেন্ট আগে খাতায় লিখিনি।','I have not already recorded this payment.')+'</label><div class="hp20-actions"><button>'+c.t('খরচ যোগ ও পরিশোধ চিহ্নিত','Post expense and mark paid')+'</button><button type="button" data-p20-dismiss>'+c.t('বাতিল','Cancel')+'</button></div></form>';
     area.scrollIntoView({block:'nearest'});area.querySelector('select')?.focus({preventScroll:true});
     area.querySelector('[data-p20-dismiss]').addEventListener('click',()=>{area.innerHTML='';});
     area.querySelector('form').addEventListener('submit',event=>{
      event.preventDefault();
      const f=new FormData(event.currentTarget);
      if(!f.has('checked'))return;
      const result=postManaged(c,o,String(f.get('wallet')||''),String(f.get('date')||''));
      if(result==='ok'){
       reconcileReminders();
       c.toast(c.t('খরচ একবার যোগ হয়েছে ও বিল পরিশোধ করা হয়েছে।','Expense posted once and bill marked paid.'));
       c.api.render();
      }else c.toast(result==='already'||result==='match'?
       c.t('আগে পরিশোধ করা বা মিলতে পারে এমন খরচ আছে। মূল বিল ও খাতা দেখুন।','This bill is paid or a matching expense exists. Check the original bill and ledger.'):
       c.t('পরিশোধ সেভ হয়নি। অ্যাপ আবার খুলে চেষ্টা করুন।','Payment was not saved. Reopen the app and try again.'));
     });
    }
   });
 }
 for(const [name,initial] of [['salaryReceipts',[]],['paydayPlan',{}],['billReminders',{}],['managedBills',{}]])hub.db(name,initial);
 hub.register({id:'planner',title:['মাসের খরচের প্ল্যান','Monthly spending plan'],summary:['ওয়ালেটে এখন কত আর দিনে কত খরচ করা যাবে দেখুন।','See wallet cash now and a suggested daily spending amount.'],glyph:'◈',mount:renderPlanner});
 hub.register({id:'salary',title:['বেতন মিলিয়ে দেখুন','Check your pay'],summary:['পাওয়ার কথা কত, পেয়েছেন কত, আর বাকি কত দেখুন।','Compare expected pay, received pay and what is still due.'],glyph:'≋',mount:renderSalary});
 hub.register({id:'bills',title:['বিল ক্যালেন্ডার','Bill calendar'],summary:['বিল, কিস্তি ও ইনভয়েস তারিখ ধরে দেখুন।','See bills, installments and invoices by date.'],glyph:'▦',mount:listBills});
 window.HisabPlanner23={
  plan(today,days){
   if(!valid(today)||![7,15,30,60].includes(days))return null;
   const until=addDays(today,days-1),month=monthOf(today),months=[...new Set(Array.from({length:days},(_,i)=>monthOf(addDays(today,i))))];
   const s=window.HisabProAPI.state(),p=hub.db('paydayPlan',{}),receipts=hub.db('salaryReceipts',[]);
   const rows=commitments(s,months,today,true);
   for(const m of months){
    const date=p[m]?.date;
    if(!valid(date)||date<today||date>until||monthOf(date)!==m)continue;
    const amount=salaryDetails(s,m,receipts,today).total.unreceived;
    if(amount>0)rows.push({name:hub.t('এখনো না-পাওয়া বেতন','Pay not yet received'),date,currency:currency(s),amount,direction:'in',kind:'expectedPay'});
   }
   return {cash:cashWallets(s,today).values,rows};
  }
 };
 document.addEventListener('DOMContentLoaded',()=>reconcileReminders(true),{once:true});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reconcileReminders(true);});
 document.addEventListener('click',e=>{if(e.target.closest?.('[data-action="bill-toggle"],[data-action="delete-bill"],[data-v13="apply-rule"],[data-v15][data-id]'))setTimeout(()=>reconcileReminders(),0);},true);
})();
