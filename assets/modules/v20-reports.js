/* Update 015 • printable monthly reports, multicurrency remittances, receivables */
(() => {
  'use strict';
  const hub = window.Hisab15;
  if (!hub) return;

  const currencies = ['SAR','BDT','AED','QAR','KWD','OMR','BHD','USD','EUR','GBP','INR','PKR','NPR','EGP','MYR','SGD','CAD','AUD','JPY'];
  const validCurrency = code => currencies.includes(code);
  const fraction = code => new Intl.NumberFormat('en', {style:'currency',currency:code}).resolvedOptions().maximumFractionDigits;
  const currencyUnit = code => 10 ** fraction(code);
  const maxMinor = code => 10 ** 9 * currencyUnit(code)-1;
  const value = raw => Number.isFinite(Number(raw)) ? Number(raw) : 0;
  const arr = raw => Array.isArray(raw) ? raw : [];
  const safeDate = date => {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    const d=new Date(date+'T00:00:00Z');
    return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0,10)===date;
  };
  const monthDate = (d,m) => safeDate(d) && d.startsWith(m+'-');
  const cloneHtml = raw => String(raw??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const moneyRaw = (raw,code) => {
    const str=String(raw??'').trim(), places=fraction(code);
    if(!/^\d+(?:\.\d+)?$/.test(str)) return null;
    const [whole,decimal='']=str.split('.');
    if(decimal.length>places || whole.length>9) return null;
    const n=Number(whole)*currencyUnit(code)+Number(decimal.padEnd(places,'0'));
    return Number.isSafeInteger(n)&&n>=0 ? n : null;
  };
  const remitsRead = d => arr(d?.entries).filter(r =>
    r && typeof r.id==='string' && safeDate(r.date) && typeof r.recipient==='string' &&
    validCurrency(r.sentCurrency) && validCurrency(r.receiveCurrency) &&
    Number.isSafeInteger(r.send) && r.send>0 && r.send<=maxMinor(r.sentCurrency) &&
    Number.isSafeInteger(r.fee) && r.fee>=0 && r.fee<=maxMinor(r.sentCurrency) &&
    Number.isSafeInteger(r.receive) && r.receive>0 && r.receive<=maxMinor(r.receiveCurrency)).slice(0,3000)
    .map(r=>({...r,id:r.id.slice(0,90),recipient:r.recipient.slice(0,80),note:String(r.note||'').slice(0,180)}));
  const round2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
  const invoiceAmount = (inv) => {
    const subtotal=round2(arr(inv?.items).reduce((a,l)=>a+value(l?.qty)*value(l?.price),0));
    const total=round2(Math.max(0,subtotal-value(inv?.discount)));
    const paid=round2(Math.max(0,arr(inv?.payments).reduce((a,l)=>a+value(l?.amount),0)));
    return {total,paid,due:round2(Math.max(0,total-paid))};
  };
  const scopeCurrency = state => /^[A-Z]{3}$/.test(String(state?.profile?.currency||'')) ? state.profile.currency : 'SAR';
  const locale = ctx => ctx.t('bn-BD','en-GB');
  const formatted = (ctx,minor,code) => new Intl.NumberFormat(locale(ctx),{style:'currency',currency:code,currencyDisplay:'code'}).format(minor/currencyUnit(code));
  const dateLabel = (ctx, date) => safeDate(date)
    ? new Intl.DateTimeFormat(locale(ctx),{dateStyle:'medium',timeZone:'UTC'}).format(new Date(date+'T00:00:00Z')) : '—';
  function mountRemit(container,ctx) {
    const {t,esc}=ctx, st=ctx.api.state(), month=ctx.month;
    let items=remitsRead(ctx.db('remit',{entries:[]}));
    let editing=null;
    const unitAmount=(minor,code)=> (minor/currencyUnit(code)).toFixed(fraction(code));
    const option=(def)=>currencies.map(c=>'<option value="'+c+'"'+(c===def?' selected':'')+'>'+c+'</option>').join('');
    const minorStep=code=>String(1/currencyUnit(code));
    const defaultSent=validCurrency(scopeCurrency(st))?scopeCurrency(st):'SAR';
    function draw(){
      const r=editing?items.find(p=>p.id===editing):null;
      const sendCode=r?.sentCurrency||defaultSent, receiveCode=r?.receiveCurrency||'BDT';
      const selected=items.filter(x=>monthDate(x.date,month)).sort((a,b)=>b.date.localeCompare(a.date));
      const src=new Map(), dst=new Map();
      for(const x of selected){
        const s=src.get(x.sentCurrency)||[0,0];
        src.set(x.sentCurrency,[s[0]+x.send,s[1]+x.fee]);
        dst.set(x.receiveCurrency,(dst.get(x.receiveCurrency)||0)+x.receive);
      }
      const sentRows=[...src].map(([code,[amount,fee]])=>'<p><strong>'+esc(formatted(ctx,amount,code))+'</strong> · '+t('ফি','Fee')+' '+esc(formatted(ctx,fee,code))+' · '+t('মোট খরচ','Total out')+' '+esc(formatted(ctx,amount+fee,code))+'</p>').join('');
      const receiveRows=[...dst].map(([code,n])=>'<p><strong>'+esc(formatted(ctx,n,code))+'</strong></p>').join('');
      const field=(label,name,type,value='',attrs='')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+attrs+'></label>';
      const legacy=arr(st.remittances).filter(x=>monthDate(x?.date,month)).length;
      const monthStart=month+'-01', today=ctx.today();
      container.innerHTML='<section class="hp20-card"><h3>'+t('এই মাসে পাঠানো ও পাওয়া','Sent and received this month')+'</h3><p class="hp20-note">'+t('মুদ্রাভেদে মোট আলাদা। রেকর্ড যোগ বা সম্পাদনা করলে ওয়ালেট বদলাবে না।','Totals are separate by currency. Adding or editing a record does not change wallets.')+'</p><div class="hp20-grid"><section><h4>'+t('পাঠানো','Sent')+'</h4>'+(sentRows||'<p>—</p>')+'</section><section><h4>'+t('প্রাপক পেয়েছেন','Received')+'</h4>'+(receiveRows||'<p>—</p>')+'</section></div></section>'
      +'<section class="hp20-card"><h3>'+ (r?t('রেকর্ড সম্পাদনা','Edit remittance'):t('নতুন রেমিট্যান্স','New remittance'))+'</h3>'
      +'<form data-hp20-remit-form class="hp20-grid">'+field(t('তারিখ','Date'),'date','date',r?.date||(monthDate(today,month)?today:monthStart),'required')
      +field(t('প্রাপকের নাম','Recipient'),'recipient','text',r?.recipient||'','required maxlength="80"')
      +'<label>'+t('পাঠানোর মুদ্রা','Sent currency')+'<select name="sentCurrency">'+option(sendCode)+'</select></label>'
      +field(t('পাঠানো পরিমাণ','Sent amount'),'send','number',r?unitAmount(r.send,sendCode):'','required inputmode="decimal" min="'+minorStep(sendCode)+'" step="'+minorStep(sendCode)+'"')
      +field(t('পাঠানোর ফি (একই মুদ্রা)','Transfer fee (sent currency)'),'fee','number',r?unitAmount(r.fee,sendCode):'0','required inputmode="decimal" min="0" step="'+minorStep(sendCode)+'"')
      +'<label>'+t('প্রাপ্তির মুদ্রা','Received currency')+'<select name="receiveCurrency">'+option(receiveCode)+'</select></label>'
      +field(t('প্রাপক পেয়েছেন','Actual amount received'),'receive','number',r?unitAmount(r.receive,receiveCode):'','required inputmode="decimal" min="'+minorStep(receiveCode)+'" step="'+minorStep(receiveCode)+'"')
      +field(t('রেফারেন্স / নোট (ঐচ্ছিক)','Reference / note (optional)'),'note','text',r?.note||'','maxlength="180"')
      +'<div class="hp20-actions"><button type="submit">'+t('রেকর্ড সেভ','Save record')+'</button>'
      +(r?'<button type="button" data-remit-cancel>'+t('বাতিল','Cancel')+'</button>':'')
      +'</div><p class="hp20-note" role="status" aria-live="polite" data-remit-message></p></form></section>'
      +'<section class="hp20-card"><h3>'+t('এই মাসের রেকর্ড','This month’s records')+'</h3>'
      +(selected.length?selected.map(x=>'<article class="hp20-card"><strong>'+esc(x.recipient)+'</strong> <small>'+esc(dateLabel(ctx,x.date))+'</small><p>'+t('পাঠানো','Sent')+' '+esc(formatted(ctx,x.send,x.sentCurrency))+' · '+t('ফি','Fee')+' '+esc(formatted(ctx,x.fee,x.sentCurrency))+'<br>'+t('পেয়েছেন','Received')+' '+esc(formatted(ctx,x.receive,x.receiveCurrency))+'</p>'
      +(x.note?'<p class="hp20-note">'+esc(x.note)+'</p>':'')
      +'<div class="hp20-actions"><button type="button" data-remit-edit="'+esc(x.id)+'">'+t('সম্পাদনা','Edit')+'</button><button type="button" data-remit-remove="'+esc(x.id)+'">'+t('রেকর্ড মুছুন','Delete record')+'</button></div></article>').join(''):'<p class="hp20-note">'+t('এই মাসে নতুন রেকর্ড নেই।','No new remittance records this month.')+'</p>')
      +(legacy?'<p class="hp20-note">'+esc(new Intl.NumberFormat(locale(ctx)).format(legacy))+' '+t('পুরোনো রেমিট্যান্স আছে। সেগুলোর ওয়ালেট হিসাব অপরিবর্তিত আছে।','older remittances exist. Their wallet entries are unchanged.')+'</p><button type="button" data-nav="familyhub">'+t('পুরোনো পরিবার ও রেমিট্যান্স খুলুন','Open legacy Family & Remittance')+'</button>':'')+'</section>';
      const f=container.querySelector('[data-hp20-remit-form]'), msg=container.querySelector('[data-remit-message]');
      const live=(text)=>{msg.textContent=text;};
      const updateSteps=()=>{
        const a=f.elements.sentCurrency.value,b=f.elements.receiveCurrency.value;
        f.elements.send.min=f.elements.send.step=minorStep(a);
        f.elements.fee.step=minorStep(a);
        f.elements.receive.min=f.elements.receive.step=minorStep(b);
      };
      f.elements.sentCurrency.addEventListener('change',updateSteps);
      f.elements.receiveCurrency.addEventListener('change',updateSteps);
      f.addEventListener('submit',ev=>{
        ev.preventDefault();
        const data=new FormData(f);
        const get=(k)=>String(data.get(k)||'').trim(), date=get('date'), recipient=get('recipient').slice(0,80), sentCurrency=get('sentCurrency'),receiveCurrency=get('receiveCurrency');
        if(!recipient||!safeDate(date)||!validCurrency(sentCurrency)||!validCurrency(receiveCurrency)){
          live(t('সঠিক তারিখ, প্রাপক আর মুদ্রা বাছাই করুন।','Choose a valid date and currencies, and enter the recipient.'));return;
        }
        const send=moneyRaw(get('send'),sentCurrency),fee=moneyRaw(get('fee'),sentCurrency),receive=moneyRaw(get('receive'),receiveCurrency);
        if(!send||fee===null||!receive){live(t('সঠিক পরিমাণ ও ফি দিন। ফি শূন্য হতে পারে।','Enter valid amounts and a fee. The fee may be zero.'));return;}
        if(!r&&items.length>=3000){live(t('রেমিট্যান্স রেকর্ডের সীমা পূর্ণ।','The remittance record limit was reached.'));return;}
        const row={id:r?.id||ctx.uid(),date,recipient,sentCurrency,receiveCurrency,send,fee,receive,note:get('note').slice(0,180)};
        const next=r?items.map(x=>x.id===r.id?row:x):[row,...items];
        try{
          if(ctx.save('remit',{entries:next})===false)throw Error('storage');
          items=next;editing=null;draw();
          ctx.toast(monthDate(date,month)?t('রেমিট্যান্স রেকর্ড সেভ হয়েছে।','Remittance record saved.'):t('রেকর্ড তারিখ অনুযায়ী অন্য মাসে সেভ হয়েছে।','Record saved in the month of its date.'));
        }catch{live(t('রেকর্ড সেভ করা যায়নি।','The record could not be saved.'));}
      });
      container.querySelector('[data-remit-cancel]')?.addEventListener('click',()=>{editing=null;draw();});
      for(const el of container.querySelectorAll('[data-remit-edit]'))el.addEventListener('click',()=>{editing=el.dataset.remitEdit;draw();container.querySelector('[name=recipient]')?.focus();});
      for(const el of container.querySelectorAll('[data-remit-remove]'))el.addEventListener('click',()=>{
        if(!window.confirm(t('এই রেমিট্যান্স রেকর্ডটি মুছবেন? ওয়ালেট বদলাবে না।','Delete this remittance record? Wallets will not change.')))return;
        const next=items.filter(x=>x.id!==el.dataset.remitRemove);
        try{if(ctx.save('remit',{entries:next})===false)throw Error('storage');items=next;editing=null;draw();ctx.toast(t('রেকর্ড সরানো হয়েছে।','Record deleted.'));}
        catch{ctx.toast(t('রেকর্ড সরানো যায়নি।','The record could not be deleted.'));}
      });
    }
    draw();
  }
  function monthReport(st, month, totals) {
    const cat=new Map(), rows=arr(st.transactions).filter(x=>monthDate(x?.date,month));
    let income=0, expense=0, savingIn=0, savingOut=0;
    for(const r of rows){
      const n=Math.max(0,value(r.amount));
      if(r.type==='income')income+=n;
      else if(r.type==='expense') {
        expense+=n;
        const label=String(r.category||'').slice(0,80);
        cat.set(label,(cat.get(label)||0)+n);
      }
      else if(r.type==='saving-in')savingIn+=n;
      else if(r.type==='saving-out')savingOut+=n;
    }
    const ordered=[...cat].sort((a,b)=>b[1]-a[1]);
    const top=ordered.slice(0,24);
    const remaining=ordered.slice(24).reduce((total,row)=>total+row[1],0);
    return {income:round2(income),expense:round2(expense),net:round2(income-expense),
      savingIn:round2(savingIn),savingOut:round2(savingOut),salary:round2(Math.max(0,value(totals?.salary))),
      hours:round2(Math.max(0,value(totals?.hours))),entries:rows.length,remaining:round2(remaining),cat:top};
  }
  function makeReport(ctx, report, code){
    const {t}=ctx;
    const isBn=locale(ctx)==='bn-BD', lang=isBn?'bn':'en';
    const amount=n=>new Intl.NumberFormat(locale(ctx),{style:'currency',currency:code,currencyDisplay:'code'}).format(n);
    const month= new Intl.DateTimeFormat(locale(ctx),{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(ctx.month+'-01T00:00:00Z'));
    const salaryNote=t('বেতনের হিসাব হাজিরা ও ওভারটাইম থেকে গণনা করা। হাতে পাওয়া নগদ আয়ে এটি দ্বিতীয়বার যোগ করা হয়নি।','Estimated salary is calculated from attendance and overtime. It has not been added to recorded income again.');
    const title=t('মাসিক আর্থিক রিপোর্ট','Monthly finance report'), metric=(label,val)=>'<div><span>'+cloneHtml(label)+'</span><strong>'+cloneHtml(val)+'</strong></div>';
    const optionalRows=report.cat.map(([name,n])=>'<tr><td>'+cloneHtml(name||t('অন্যান্য','Other'))+'</td><td>'+cloneHtml(amount(n))+'</td></tr>').join('')
      +(report.remaining>0?'<tr><td>'+t('অন্যান্য খাতের মোট','Other categories combined')+'</td><td>'+cloneHtml(amount(report.remaining))+'</td></tr>':'');
    const contents='<header><p>HISAB PRO</p><h1>'+title+'</h1><p>'+cloneHtml(month)+' · '+cloneHtml(code)+'</p></header>'
      +'<section class="report-metrics">'+metric(t('রেকর্ড করা আয়','Recorded income'),amount(report.income))
      +metric(t('রেকর্ড করা ব্যয়','Recorded expenses'),amount(report.expense))
      +metric(t('আয় বিয়োগ ব্যয়','Income less expenses'),amount(report.net))
      +metric(t('আনুমানিক বেতন','Estimated salary'),amount(report.salary))
      +metric(t('সঞ্চয়ে জমা','Savings deposits'),amount(report.savingIn))
      +metric(t('সঞ্চয় থেকে তোলা','Savings withdrawals'),amount(report.savingOut))
      +'</section><p class="report-note">'+salaryNote+'</p>'
      +'<p>'+t('লেনদেন সংখ্যা','Transaction count')+': '+new Intl.NumberFormat(locale(ctx)).format(report.entries)
      +' · '+t('কাজের ঘণ্টা','Hours worked')+': '+new Intl.NumberFormat(locale(ctx)).format(report.hours)+'</p>'
      +'<h2>'+t('খরচের খাত','Expense categories')+'</h2>'
      +(optionalRows?'<table><thead><tr><th scope="col">'+t('খাত','Category')+'</th><th scope="col">'+t('মোট','Total')+'</th></tr></thead><tbody>'+optionalRows+'</tbody></table>':'<p>'+t('এই মাসে কোনো খরচ নেই।','There are no recorded expenses this month.')+'</p>')
      +'<footer>'+t('এই রিপোর্টে অ্যাপের নির্বাচিত মুদ্রায় রেকর্ড করা হিসাব দেখানো হয়েছে। এটি ওয়ালেটের ব্যালেন্স নয়।','This report shows records in the app’s selected currency. It is not a wallet balance.')+'</footer>';
    const page='<!doctype html><html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>'+title+' · '+cloneHtml(month)+'</title><style>'
      +'@page{size:A4;margin:15mm}*,*:before,*:after{box-sizing:border-box}body{margin:0;color:#142824;background:#fff;font:14px/1.5 system-ui,sans-serif}.sheet{max-width:800px;margin:auto;padding:18px}header{border-bottom:2px solid #185d4c;padding-bottom:10px;margin-bottom:17px}header p{margin:0;color:#38534d}h1{margin:4px 0 4px;font-size:28px}h2{font-size:17px}.report-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.report-metrics>div{padding:10px;border:1px solid #bed1c9;border-radius:7px;break-inside:avoid;min-width:0}.report-metrics span{display:block;font-size:11px;color:#314d43}.report-metrics strong{font-size:16px;overflow-wrap:anywhere}table{width:100%;border-collapse:collapse;text-align:left}tr{break-inside:avoid}thead{display:table-header-group}th,td{padding:7px 10px;border-bottom:1px solid #c8d4d1;overflow-wrap:anywhere}th:last-child,td:last-child{text-align:right}footer,.report-note{font-size:11px;color:#3d554d}footer{margin-top:18px;border-top:1px solid;padding-top:9px}.report-print{font:700 14px system-ui;color:#fff;background:#185d4c;border:0;border-radius:8px;padding:10px 15px;margin-bottom:12px}@media print{.sheet{padding:0}.report-print{display:none}}</style></head><body><main class="sheet">'+contents+'</main></body></html>';
    return {contents,page,title};
  }
  function downloadReport(ctx, html) {
    const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
    const anchor=document.createElement('a');anchor.href=url;anchor.download='Hisab-Pro-'+ctx.month+'-report.html';
    document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function currentStatement(ctx,data,code){
    const {t}=ctx, fmt=n=>new Intl.NumberFormat(locale(ctx),{style:'currency',currency:code,currencyDisplay:'code'}).format(n);
    const month=new Intl.DateTimeFormat(locale(ctx),{month:'long',year:'numeric',timeZone:'UTC'})
      .format(new Date(ctx.month+'-01T00:00:00Z'));
    const overview=[
      [t('রেকর্ড করা আয়','Recorded income'),fmt(data.income)],
      [t('রেকর্ড করা খরচ','Recorded expenses'),fmt(data.expense)],
      [t('আয় বিয়োগ খরচ','Income less expenses'),fmt(data.net)],
      [t('আনুমানিক বেতন','Estimated salary'),fmt(data.salary)],
      [t('সঞ্চয়ে জমা','Savings deposits'),fmt(data.savingIn)],
      [t('সঞ্চয় থেকে তোলা','Savings withdrawals'),fmt(data.savingOut)],
      [t('লেনদেন সংখ্যা','Transaction count'),new Intl.NumberFormat(locale(ctx)).format(data.entries)],
      [t('কাজের ঘণ্টা','Hours worked'),new Intl.NumberFormat(locale(ctx)).format(data.hours)]
    ];
    const expenses=data.cat.map(([name,value])=>[name||t('অন্যান্য','Other'),fmt(value)]);
    if(data.remaining>0)expenses.push([t('অন্যান্য খাতের মোট','Other categories combined'),fmt(data.remaining)]);
    const sections=[{title:t('সারাংশ','Summary'),columns:[t('খাত','Item'),t('পরিমাণ','Value')],rows:overview}];
    if(expenses.length)sections.push({title:t('খরচের খাত','Expense categories'),columns:[t('ক্যাটাগরি','Category'),t('মোট','Total')],rows:expenses});
    return {kind:'report',title:t('মাসিক আর্থিক রিপোর্ট','Monthly finance report'),context:[month+' · '+code,
      t('আনুমানিক বেতন রেকর্ড করা আয়ের মধ্যে দ্বিতীয়বার যোগ হয়নি।','Estimated pay is not added again to recorded income.')],sections};
  }
  function mountReport(container,ctx){
    const {t}=ctx, st=ctx.api.state();
    const data=monthReport(st,ctx.month,ctx.api.totals(ctx.month)), code=scopeCurrency(st);
    const prepared=makeReport(ctx,data,code);
    container.innerHTML='<div class="hp20-card"><div class="hp20-actions"><button type="button" data-hp20-print-report>'+t('প্রিন্ট / PDF','Print / PDF')+'</button></div><p class="hp20-note">'+t('আগে রিপোর্ট দেখে নাও; তারপর প্রিন্ট, PDF সেভ বা শেয়ার বেছে নাও।','Review the statement, then choose print, save PDF, or share.')+'</p></div><article class="hp20-card hp20-report-preview">'+prepared.contents+'</article>';
    container.querySelector('[data-hp20-print-report]').addEventListener('click',()=>{
      if(typeof window.HisabPrint19?.open==='function'){
        window.HisabPrint19.open(currentStatement(ctx,data,code));return;
      }
      // Legacy fallback when this release's view preview has not loaded.
      try {
        if(typeof window.HisabPrivacy15?.printReport==='function'){
          window.HisabPrivacy15.printReport(prepared.page);
          return;
        }
        const tab=window.open('','_blank');
        if(!tab){
          downloadReport(ctx,prepared.page);
          ctx.toast(t('প্রিন্ট উইন্ডো খোলেনি; প্রিন্টযোগ্য HTML ডাউনলোডের অনুরোধ করা হয়েছে।','The print window was blocked; a printable HTML download was requested.'));
          return;
        }
        tab.opener=null;
        tab.document.open();
        tab.document.write(prepared.page);
        tab.document.close();
        const button=tab.document.createElement('button');
        button.type='button';button.className='report-print';button.textContent=t('প্রিন্ট / PDF সেভ','Print / save as PDF');
        button.addEventListener('click',()=>tab.print());
        tab.document.querySelector('.sheet')?.prepend(button);
      }catch{ctx.toast(t('এই ডিভাইসে প্রিন্ট খোলা যায়নি।','Printing could not be opened on this device.'));}
    });
  }
  function openSales(st, today) {
    const parties=new Map(arr(st.businessParties).map(p=>[p.id,p?.name]));
    return arr(st.businessInvoices).filter(x=>x?.kind==='sale').map(inv=>{
      const amount=invoiceAmount(inv),duedate=safeDate(inv.dueDate)?inv.dueDate:'';
      return {inv,name:String(parties.get(inv.partyId)||''),duedate,amount,status:!duedate?'undated':duedate<today?'overdue':duedate===today?'today':'future'};
    }).filter(x=>x.amount.due>0)
      .sort((a,b)=>(a.duedate||'9999-12-31').localeCompare(b.duedate||'9999-12-31')||String(b.inv.date||'').localeCompare(String(a.inv.date||'')));
  }
  function mountReceivable(container,ctx){
    const {t,esc}=ctx, st=ctx.api.state(), sales=openSales(st,ctx.today());
    const code=scopeCurrency(st), outstanding=sales.reduce((sum,x)=>sum+x.amount.due,0);
    const overdue=sales.filter(x=>x.status==='overdue').reduce((sum,x)=>sum+x.amount.due,0);
    const statuses={undated:t('তারিখ নেই','No due date'),overdue:t('মেয়াদ পেরিয়েছে','Overdue'),today:t('আজ দিতে হবে','Due today'),future:t('সামনে আছে','Upcoming')};
    const format=n=>esc(ctx.money(round2(n),code));
    const limit=40;
    let visible=limit;
    container.innerHTML='<section class="hp20-card"><h3>'+t('সব খোলা বিক্রির ইনভয়েস','All open sales invoices')+'</h3>'
      +'<p>'+t('মোট পাওনা','Total outstanding')+' <strong>'+format(outstanding)+'</strong> · '+t('তারিখ পেরিয়েছে','Overdue')+' <strong>'+format(overdue)+'</strong></p><p class="hp20-note">'+t('সব মাসের বাকি এখানে আছে। পেমেন্ট দিতে ইনভয়েস খুলুন; এই তালিকা নিজে ওয়ালেট বদলায় না।','Outstanding invoices from all months are shown. Open the original invoice to record a payment; this list does not change wallets.')+'</p><div class="hp20-grid">'
      +'<label>'+t('নাম বা ইনভয়েস নম্বর খুঁজুন','Search customer or invoice')+'<input type="search" data-hp20-sale-search maxlength="80"></label>'
      +'<label>'+t('অবস্থা','Status')+'<select data-hp20-sale-status><option value="">'+t('সব','All')+'</option><option value="overdue">'+statuses.overdue+'</option><option value="today">'+statuses.today+'</option><option value="future">'+statuses.future+'</option><option value="undated">'+statuses.undated+'</option></select></label>'
      +'</div><div class="hp20-actions"><button type="button" data-nav="business">'+t('ব্যবসার খাতা খুলুন','Open business ledger')+'</button></div>'
      +'</section><div data-hp20-sale-list></div>';
    const results=container.querySelector('[data-hp20-sale-list]'), search=container.querySelector('[data-hp20-sale-search]'), status=container.querySelector('[data-hp20-sale-status]');
    function list(){
      const q=search.value.trim().toLocaleLowerCase();
      const docs=sales.filter(r=>(!status.value||r.status===status.value)&&(!q||(r.name+' '+String(r.inv.number||'')).toLocaleLowerCase().includes(q)));
      results.innerHTML=docs.length?docs.slice(0,visible).map(x=>'<article class="hp20-card"><h3>'+esc(x.name||t('নামবিহীন কাস্টমার','Unnamed customer'))+'</h3><p>'+t('ইনভয়েস','Invoice')+' <strong>'+esc(x.inv.number)+'</strong> · '+statuses[x.status]+(x.duedate?' · '+esc(dateLabel(ctx,x.duedate)):'')+'</p>'
          +'<p>'+t('মোট','Total')+' '+format(x.amount.total)+' · '+t('পরিশোধ','Paid')+' '+format(x.amount.paid)+' · '+t('বাকি','Outstanding')+' <strong>'+format(x.amount.due)+'</strong></p>'
          +'<button type="button" data-hp15="invoice-detail" data-id="'+esc(x.inv.id)+'">'+t('ইনভয়েস ও পেমেন্ট দেখুন','View invoice and payments')+'</button></article>').join('')
          +(docs.length>visible?'<button type="button" data-hp20-sale-more>'+t('আরও দেখুন','Show more')+'</button>':'')
          :'<p class="hp20-card">'+t('এই ফিল্টারে কোনো বকেয়া ইনভয়েস নেই।','No outstanding invoices match this filter.')+'</p>';
      results.querySelector('[data-hp20-sale-more]')?.addEventListener('click',()=>{visible+=limit;list();});
    }
    search.addEventListener('input',()=>{visible=limit;list();});
    status.addEventListener('change',()=>{visible=limit;list();});
    list();
  }
  hub.register({id:'report',title:['মাসিক PDF রিপোর্ট','Monthly PDF report'],summary:['আয়, ব্যয়, সঞ্চয় ও বেতন একসঙ্গে','Income, expenses, savings and salary at a glance'],glyph:'▤',mount:mountReport});
  hub.register({id:'remit',title:['দেশে টাকা পাঠানো','Remittance tracker'],summary:['পাঠানো টাকা, ফি ও প্রাপ্তি দুই মুদ্রায়','Track amount sent, fee and amount received by currency'],glyph:'⇄',mount:mountRemit});
  hub.register({id:'receivable',title:['ব্যবসার বাকি আদায়','Business collections'],summary:['কার কাছে কত পাবেন ও কবে দিতে হবে','Customer balances and due dates'],glyph:'▣',mount:mountReceivable});
})();
