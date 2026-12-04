/* Read-only financial health and expected cash-flow timeline. */
(()=>{
'use strict';
const A=v=>Array.isArray(v)?v:[];
const valid=d=>/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00Z'))&&new Date(d+'T12:00Z').toISOString().slice(0,10)===d;
const shifted=(d,i)=>new Date(Date.parse(d+'T12:00Z')+i*86400000).toISOString().slice(0,10);
const fx=c=>['SAR','BDT','USD','AED','INR','KWD','QAR'].includes(c)?c:'SAR';
function health(s,date,code,engine,currencyOf){
 if(!valid(date)||!engine)return null;
 const pr=10**engine.places(code),past=date.slice(0,7),moves=engine.snapshot(s,date).moves;
 const links=new Set(moves.map(x=>x.id));let income=0n,expenses=0n;
 for(const r of A(s.transactions)){
  if(!r||!valid(r.date)||r.date>date||!r.date.startsWith(past)||currencyOf(r)!==code||r.type==='expense'&&links.has(r.transferId))continue;
  const unit=engine.amountUnits(r.amount,code);if(unit===null)continue;
  if(r.type==='income')income+=unit;else if(r.type==='expense')expenses+=unit;
 }
 for(const m of moves)if(m.date.startsWith(past)&&m.from.currency===code)expenses+=m.fee;
 const n=Number(date.slice(8)),[y,m]=past.split('-').map(Number),len=new Date(Date.UTC(y,m,0)).getUTCDate();
 const fixed=(a,b)=>Number((a+b/2n)/b);
 return {income:Number(income)/pr,expenses:Number(expenses)/pr,net:Number(income-expenses)/pr,days:n,monthDays:len,
  ratio:income>0n?Number(income-expenses)*100/Number(income):null,
  average:fixed(expenses,BigInt(n))/pr,projected:fixed(expenses*BigInt(len),BigInt(n))/pr,
  buffer:fixed(expenses*BigInt(len)*3n,BigInt(n))/pr,
  split:[fixed(income*50n,100n),fixed(income*30n,100n)].map(x=>x/pr).concat(Number(income)/pr-(fixed(income*50n,100n)+fixed(income*30n,100n))/pr)};
}
function rolling(today,days,plan,code){
 if(!valid(today)||![7,15,30,60].includes(days)||!plan)return null;
 const until=shifted(today,days-1);
 const all=A(plan.rows).filter(x=>x&&x.currency===code&&['in','out'].includes(x.direction)&&Number.isSafeInteger(x.amount)&&x.amount>0&&valid(x.date));
 const selected=all.filter(x=>x.date>=today&&x.date<=until).sort((a,b)=>a.date.localeCompare(b.date));
 const overdue=all.filter(x=>x.direction==='out'&&x.date<today).reduce((s,x)=>s+x.amount,0);
 let out=0,input=0,cash=Number(plan.cash?.get(code)||0),great=null;
 for(const e of selected)if(e.direction==='out'){out+=e.amount;if(!great||e.amount>great.amount)great=e;}else input+=e.amount;
 return {cash,out,input,expected:cash+input-out,overdue,great,selected,until};
}
if(typeof module==='object'&&module.exports){module.exports={health,rolling};return;}
const hub=window.Hisab15, api=window.HisabProAPI;
if(!hub||!api)return;
const {t,esc:e}=hub,word=(bn,en)=>e(t(bn,en));
const report=(obj)=>window.HisabPrint19?.open(obj);
const form=(code,values)=>'<label>'+word('মুদ্রা','Currency')+'<select name="currency">'+values.map(x=>'<option'+(code===x?' selected':'')+'>'+x+'</option>').join('')+'</select></label>';
const money=(n,code)=>new Intl.NumberFormat(document.documentElement.lang==='en'?'en-GB':'bn-BD',{maximumFractionDigits:code==='KWD'?3:2}).format(n)+' '+code;
const kpis=rows=>'<dl class="hp27-stats">'+rows.map(([n,v])=>'<div><dt>'+e(n)+'</dt><dd>'+e(v)+'</dd></div>').join('')+'</dl>';
const values=s=>[...new Set([fx(s.profile?.currency),...A(s.wallets).map(w=>fx(w.currency||s.profile?.currency))])];
hub.register({id:'financehealth',title:['হিসাবের স্বাস্থ্য','Financial health'],summary:['এই মাসের খরচের গতি ও জমানোর তুলনা।','See this month’s spending pace and savings benchmarks.'],noMonth:true,mount(host,c){
 const state=c.api.state(),today=c.today();
 host.innerHTML='<section class="hp20-card hp27-start">'+form(fx(state.profile?.currency),values(state))+'<p>'+word('শুধু আজ পর্যন্ত খাতায় থাকা আয় ও খরচ। পাওনা বেতন এখানে আয় নয়।','Uses income and expenses recorded through today. Pay not received is not income here.')+'</p><div data-hp27-health></div><button type="button" data-hp27-health-pdf>'+word('PDF প্রিভিউ','Preview PDF')+'</button></section>';
 const sel=host.querySelector('select'),out=host.querySelector('[data-hp27-health]'),print=host.querySelector('[data-hp27-health-pdf]');
 let rows=[];
 function paint(){
  const code=fx(sel.value), data=health(state,today,code,window.HisabWallet20,x=>c.api.txnCurrency20(x));
  if(!data){print.disabled=true;return;}
  const m=a=>money(data[a],code),pct=data.ratio==null?'—':new Intl.NumberFormat(document.documentElement.lang==='en'?'en':'bn',{maximumFractionDigits:1}).format(data.ratio)+'%';
  rows=[[t('খাতার মোট আয়','Recorded income'),m('income')],[t('খাতার মোট খরচ','Recorded expense'),m('expenses')],[t('আয় থেকে খরচ বাদে','Income minus spending'),m('net')],[t('আয়ের কত ভাগ বাকি','Share of income left'),pct],[t('প্রতিদিনের গড় খরচ','Average daily spend'),m('average')],[t('মাসশেষের খরচের অনুমান','Estimated month-end spending'),m('projected')]];
  out.innerHTML=kpis(rows)+'<details class="hp27-group"><summary>'+word('আরও: ৩ মাসের খরচ ও ৫০/৩০/২০ ভাগ','More: three-month expense and 50/30/20 split')+'</summary>'+
   kpis([[t('এই গতি থাকলে আনুমানিক ৩ মাসের খরচ','Estimated three months’ expense at this pace'),m('buffer')],
      [t('প্রয়োজন · ৫০%','Needs · 50%'),money(data.split[0],code)],[t('ইচ্ছা · ৩০%','Wants · 30%'),money(data.split[1],code)],[t('অবশিষ্ট · ২০%','Remainder · 20%'),money(data.split[2],code)]])+
   '<p class="hp20-note">'+word('৩ মাস ও ৫০/৩০/২০ কেবল হিসাবের উদাহরণ।','The three-month and 50/30/20 figures are examples, not a payment plan.')+'</p></details>';
 }
 sel.addEventListener('change',paint);paint();
 print.addEventListener('click',()=>rows.length&&report({kind:'report',title:t('হিসাবের স্বাস্থ্য','Financial health'),context:[today,fx(sel.value)],sections:[{title:t('আজ পর্যন্ত','Through today'),columns:[t('বিবরণ','Item'),t('অঙ্ক','Value')],rows}]}));
}});
hub.register({id:'cashahead',title:['আগামী দিনের টাকার হিসাব','Cash ahead'],summary:['বিল ও পাওনা ধরলে সামনে কত থাকতে পারে দেখো।','See how known bills and expected money may affect cash.'],noMonth:true,mount(host,c){
 const state=c.api.state(),today=c.today();
 host.innerHTML='<section class="hp20-card hp27-start"><div class="hp27-form-grid">'+form(fx(state.profile?.currency),values(state))+'<label>'+word('কত দিন সামনে','Look ahead')+
 '<select name="days"><option value="7">'+word('৭ দিন','7 days')+'</option><option value="15">'+word('১৫ দিন','15 days')+'</option><option value="30" selected>'+word('৩০ দিন','30 days')+'</option><option value="60">'+word('৬০ দিন','60 days')+'</option></select></label></div><div data-hp27-ahead></div><button type="button" data-hp27-ahead-pdf>'+word('PDF প্রিভিউ','Preview PDF')+'</button></section>';
 const curr=host.querySelector('[name=currency]'),days=host.querySelector('[name=days]'),out=host.querySelector('[data-hp27-ahead]'),print=host.querySelector('[data-hp27-ahead-pdf]');
 let reportRows=[],calc=null;
 function draw(){
  const code=fx(curr.value),number=Number(days.value),data=rolling(today,number,window.HisabPlanner23?.plan(today,number),code),m=n=>money(n/1000,code);
  calc=data;
  if(!data){out.innerHTML='<p>'+word('এখন হিসাব দেখা যাচ্ছে না।','The projection is unavailable.')+'</p>';print.disabled=true;return;}
  reportRows=[[t('ওয়ালেটে এখন আছে','Current wallet cash'),m(data.cash)],[t('সূচিতে আসতে পারে','Scheduled incoming'),m(data.input)],[t('সূচিতে দিতে হবে','Scheduled outgoing'),m(data.out)],[t('শেষ দিনে থাকতে পারে','Estimated ending cash'),m(data.expected)]];
  const eventRows=data.selected.slice(0,120).map(x=>[x.date,x.name,(x.direction==='in'?'+':'−')+m(x.amount)]);
  out.innerHTML=kpis(reportRows)+'<p class="hp20-note">'+word('এগুলো অনুমান। কোনো লেনদেন নিজে থেকে যোগ হয় না। আগের বাকি নিচে আলাদা।','These are estimates; no transaction is created. Overdue amounts are shown separately.')+'</p>'+
   (data.overdue?'<p><strong>'+word('পেছনের বকেয়া: ','Past due, excluded above: ')+e(m(data.overdue))+'</strong></p>':'')+
   (data.great?'<p>'+word('সবচেয়ে বড় আগামী খরচ: ','Largest upcoming payment: ')+e(data.great.name+' · '+data.great.date+' · '+m(data.great.amount))+'</p>':'')+
   '<details class="hp27-group"><summary>'+word('তারিখ ধরে তালিকা','View timeline')+'</summary><ul class="hp27-list">'+
   (eventRows.length?eventRows.map(x=>'<li>'+e(x.join(' · '))+'</li>').join(''):'<li>'+word('এই সময়ের জন্য কিছু নির্ধারিত নেই।','Nothing is scheduled in this period.')+'</li>')+
   '</ul>'+(data.selected.length>120?'<p>'+word('প্রথম ১২০টি তারিখ দেখানো হয়েছে।','Showing the first 120 items.')+'</p>':'')+'</details>';
  print.disabled=false;
 }
 curr.addEventListener('change',draw);days.addEventListener('change',draw);draw();
 print.addEventListener('click',()=>calc&&report({kind:'report',title:t('আগামী টাকার হিসাব','Cash ahead'),context:[today+' – '+calc.until,fx(curr.value),t('এগুলো অনুমান','Projection, not recorded transactions')],sections:[{title:t('সারাংশ','Summary'),columns:[t('বিবরণ','Item'),t('অঙ্ক','Value')],rows:reportRows}]}));
}});
})();
