/* Update 023 · four local tools; existing accounting stores remain authoritative. */
(()=>{
'use strict';
const asArr=x=>Array.isArray(x)?x:[];
const digits=s=>String(s??'').normalize('NFC').replace(/[০-৯٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)-(c>='০'&&c<='৯'?0x9e6:c>='٠'&&c<='٩'?0x660:0x6f0))).replace(/٫/g,'.').replace(/٬/g,',').replace(/[−–]/g,'-');
const compact=s=>digits(s).normalize('NFC').toLocaleLowerCase().replace(/\s+/g,' ').trim();
const codes=['SAR','BDT','USD','AED','INR','KWD','QAR'];
const fx=c=>codes.includes(c)?c:'SAR';
const fraction=c=>fx(c)==='KWD'?3:2;
const cap=200;
const SOFTMAX=1000000000000;
const clean=(x,n=140)=>String(x??'').trim().slice(0,n);
const dayValid=d=>/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00Z'))&&new Date(d+'T12:00Z').toISOString().slice(0,10)===d;
const idOk=i=>typeof i==='string'&&/^[\w-]{1,100}$/.test(i)&&!['constructor','__proto__','prototype'].includes(i);
const smartLimit=80;
function minor(raw,code){
 const value=digits(raw).trim(),p=fraction(code);
 if(!/^\d{1,9}(?:\.\d{1,3})?$/.test(value))return null;
 const [a,b='']=value.split('.');
 if(b.length>p)return null;
 const n=Number(a)*10**p+Number(b.padEnd(p,'0'));
 return n>0&&Number.isSafeInteger(n)&&n<SOFTMAX?n:null;
}
function decimal(n,code){return (n/10**fraction(code)).toFixed(fraction(code));}
const currWords=[['SAR',/\b(?:sar|riyal|riyals)\b|রিয়াল|রিয়াল|ريال/i],['BDT',/\b(?:bdt|taka)\b|টাকা|৳/i],['USD',/\b(?:usd|dollar|dollars)\b|\$/i],['KWD',/\bkwd\b/i],['AED',/\baed\b/i],['QAR',/\bqar\b/i],['INR',/\binr\b|₹/i]];
const rentWords=/ভাড়া|ভাড়া|\brent\b/i,payWords=/দিল(?:েন|ো)?(?=\s|$)|দিয়েছেন|দিয়েছেন|দিয়েছে|দিয়েছে|\b(?:paid|payment)\b/i;
const inWords=/বেতন|আয়|আয়|পেলাম|ইনকাম|বোনাস|জমা|\b(?:income|salary|bonus|received)\b/i;
const outWords=/খরচ|ব্যয়|ব্যয়|বাজার|খাবার|মেস|ভাড়া|ভাড়া|দিলাম|কিনলাম|বিল|\b(?:expense|food|rent|spent|bought|bill)\b/i;
const timeMask=/\b(?:\d{4}[\/.-]\d{1,2}[\/.-]\d{1,2}|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}|\d{1,2}:\d{2}(?::\d{2})?)\b/g;
function parseNote(raw,currency,members=[]){
 return String(raw??'').slice(0,11000).split(/\r?\n/).map(x=>clean(x,220)).filter(Boolean).slice(0,smartLimit).map(line=>{
  const norm=digits(line),dateFree=norm.replace(timeMask,' '),declared=currWords.filter(([code,rx])=>rx.test(dateFree)&&(code!=='BDT'||/[৳]|\b(?:bdt|taka)\b/i.test(dateFree)||!currWords.some(([c,r])=>c!=='BDT'&&r.test(dateFree))));
  // In Bengali, 'টাকা' is also a generic amount word. It is BDT only with explicit BDT/৳.
  const explicit=declared.filter(([c])=>c!=='BDT'||/[৳]|\b(?:bdt|taka)\b/i.test(dateFree));
  let code=explicit[0]?.[0]||fx(currency);
  if(explicit.length>1)return {line,error:'currency'};
  if(/\b(?:split|each)\b|ভাগ|জনপ্রতি/i.test(dateFree))return {line,error:'split'};
  const rest=dateFree.trim(),last=[...rest.matchAll(/(?:^|[^\p{L}\p{N}.,])([+-]?\s*(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)(?![\p{L}\p{N}.,])/gu)].at(-1);
  if(!last)return {line,error:'number'};
  const token=last[1].replace(/\s/g,'');
  if(token.replace(/\D/g,'').length>12)return {line,error:'number'};
  const amount=minor(token.replace(/^[+-]/,'').replace(/,/g,''),code);
  if(amount===null)return {line,error:'number'};
  const possibleRent=rentWords.test(norm)&&payWords.test(norm)&&!/^[-+]/.test(token);
  if(/(?:তারিখ|\bdate\b)/i.test(rest)&&!inWords.test(rest)&&!outWords.test(rest)&&!explicit.length)return {line,error:'number'};
  if(possibleRent){
   const names=asArr(members).filter(m=>!m?.archived&&m?.name&&compact(norm).includes(compact(m.name)));
   return {line,amount,code,type:'rent',name:names.length===1?clean(names[0].name,60):'',memberId:names.length===1&&idOk(names[0].id)?names[0].id:''};
  }
  const isIn=inWords.test(norm),isOut=outWords.test(norm);
  const type=token.startsWith('+')?'income':token.startsWith('-')?'expense':isIn&&!isOut?'income':isOut&&!isIn?'expense':'review';
  return {line,amount,code,type};
 });
}
function queryIndex(core,rent,split,q,limit=70){
 const terms=compact(q).split(' ').filter(Boolean);
 if(terms.join('').length<2)return [];
 const sources=[
  ['tx',asArr(core?.transactions).slice(-4500),x=>[x.category,x.party,x.reference,x.note,x.date,x.amount,x.id,x.currency]],
  ['resident',asArr(rent?.residents),x=>[x.name,x.room,x.id]],
  ['invoice',asArr(rent?.invoices),x=>[x.code,x.name,x.room,x.month,x.issuedOn,x.outstanding/100]],
  ['business',asArr(core?.businessInvoices),x=>[x.number,x.date,x.dueDate,x.id]],
  ['debt',asArr(core?.debts),x=>[x.name,x.note,x.total,x.dueDate]],
  ['goal',asArr(core?.goals),x=>[x.name,x.note,x.target]],
  ['repeat',asArr(core?.recurringRules),x=>[x.title,x.note,x.amount]],
  ['attendance',asArr(core?.attendance).slice(-4500),x=>[x.date,x.hours,x.note,x.status]],
  ['split',asArr(split),x=>[x.title,x.on,x.total,x.code,...asArr(x.people).map(p=>p?.name)]]
 ];
 const found=[];
 // Limit each group so one popular query does not bury other types.
 const per=Math.max(6,Math.ceil(limit/sources.length));
 for(const [kind,rows,fields] of sources){
  let taken=0;
  for(let i=rows.length-1;i>=0&&taken<per;i--){
   const row=rows[i];if(!row||typeof row!=='object')continue;
   const key=compact(fields(row).join(' '));
   if(terms.every(t=>key.includes(t))){found.push({kind,row});taken++;}
  }
 }
 return found.slice(0,limit);
}
function shareEqual(total,n){
 if(!Number.isSafeInteger(total)||total<1||total>=SOFTMAX||!Number.isInteger(n)||n<2||n>40)return null;
 const value=Math.floor(total/n),extra=total%n;
 return Array.from({length:n},(_,i)=>value+Number(i<extra));
}
function directions(shares,paid){
 if(!Array.isArray(shares)||!Array.isArray(paid)||shares.length!==paid.length||!shares.every(n=>Number.isSafeInteger(n)&&n>=0)||!paid.every(n=>Number.isSafeInteger(n)&&n>=0)||
    shares.reduce((a,b)=>a+b,0)!==paid.reduce((a,b)=>a+b,0))return [];
 const plus=[],minus=[],out=[];
 for(let i=0;i<shares.length;i++){
  const d=paid[i]-shares[i];if(d>0)plus.push([i,d]);else if(d<0)minus.push([i,-d]);
 }
 for(let i=0,j=0;i<minus.length&&j<plus.length;){
  const [from,pay]=minus[i],[to,receive]=plus[j],amount=Math.min(pay,receive);
  out.push({from,to,amount});
  minus[i][1]-=amount;plus[j][1]-=amount;
  if(!minus[i][1])i++;if(!plus[j][1])j++;
 }
 return out;
}
const ZIKR=['subhan','hamd','akbar','custom'];
const tBlank=()=>({v:1,series:'subhan',target:33,count:0,rounds:0,last:null,days:{},vibrate:false});
function checkTasbih(s){
 const bounded=(x,m)=>Number.isInteger(x)&&x>=0&&x<=m;
 return s&&s.v===1&&ZIKR.includes(s.series)&&bounded(s.target,1000)&&s.target>0&&bounded(s.count,s.target-1)&&bounded(s.rounds,1e7)&&
  typeof s.vibrate==='boolean'&&s.days&&typeof s.days==='object'&&!Array.isArray(s.days)&&Object.entries(s.days).length<=cap&&Object.entries(s.days).every(([d,n])=>dayValid(d)&&bounded(n,1e7))&&
  (s.last===null||s.last&&dayValid(s.last.day)&&bounded(s.last.count,s.target-1)&&bounded(s.last.rounds,1e7));
}
function stepTasbih(s,day,act){
 if(!dayValid(day)||!checkTasbih(s))return s;
 const x={...s,days:{...s.days}};
 if(act==='undo'){
  if(s.last?.day!==day||!x.days[day])return s;
  x.count=s.last.count;x.rounds=s.last.rounds;x.days[day]--;x.last=null;
 }else if(act==='reset'){
  x.count=x.rounds=0;x.last=null;
 }else{
  if((x.days[day]||0)>=1e7||x.rounds>=1e7)return s;
  x.days[day]=(x.days[day]||0)+1;x.last={day,count:s.count,rounds:s.rounds};
  x.count++;
  if(x.count===x.target){x.rounds++;x.count=0;}
 }
 x.days=Object.fromEntries(Object.entries(x.days).sort(([a],[b])=>a.localeCompare(b)).slice(-cap));
 return x;
}
const splitKey='split-settle-023',tasbihKey='tasbih-023';
function validSplits(rows){
 return Array.isArray(rows)&&rows.length<=100&&new Set(rows.map(x=>x?.id)).size===rows.length&&rows.every(g=>
  g&&idOk(g.id)&&typeof g.title==='string'&&g.title.length<=80&&g.title.trim()&&dayValid(g.on)&&codes.includes(g.code)&&
  Number.isSafeInteger(g.total)&&g.total>0&&g.total<SOFTMAX&&Array.isArray(g.people)&&g.people.length>=2&&g.people.length<=40&&
  g.people.every(p=>p&&typeof p.name==='string'&&p.name.trim()&&p.name.length<=60&&typeof p.paid==='boolean'&&Number.isSafeInteger(p.share)&&p.share>=0)&&
  g.people.reduce((a,b)=>a+b.share,0)===g.total&&
  (g.expenses===undefined||Array.isArray(g.expenses)&&g.expenses.length>0&&g.expenses.length<=180&&new Set(g.expenses.map(e=>e?.id)).size===g.expenses.length&&g.expenses.every(e=>e&&idOk(e.id)&&
     Number.isInteger(e.payer)&&g.people[e.payer]&&Number.isSafeInteger(e.amount)&&e.amount>0&&e.amount<SOFTMAX&&dayValid(e.on)&&typeof e.note==='string'&&e.note.length<=100)&&
     g.expenses.reduce((a,b)=>a+b.amount,0)===g.total));
}
if(typeof module==='object'&&module.exports){module.exports={digits,minor,decimal,parseNote,queryIndex,shareEqual,directions,checkTasbih,stepTasbih,tBlank,validSplits};return;}
const hub=window.Hisab15,api=window.HisabProAPI;
if(!hub||!api)return;
const {t,esc:e}=hub, T=(b,en)=>e(t(b,en)), E=e;
const register=(id,title,summary,mount)=>hub.register({id,title,summary,mount,noMonth:true});
const money=(n,code)=>new Intl.NumberFormat(document.documentElement.lang==='en'?'en-GB':'bn-BD',{minimumFractionDigits:fraction(code),maximumFractionDigits:fraction(code)}).format(n/10**fraction(code))+' '+code;
const stats=items=>'<dl class="hp27-stats">'+items.map(([label,val])=>'<div><dt>'+label+'</dt><dd>'+E(val)+'</dd></div>').join('')+'</dl>';
const button=(label,key,attrs='')=>'<button type="button" data-hp27-action="'+key+'" '+attrs+'>'+label+'</button>';
const notice=(ctx,b,en)=>ctx.toast(t(b,en));
function sameCurrencyForm(result,ctx){
 ctx.api.openModal('transaction','',{type:result.type});
 const form=document.querySelector('#entity-form[data-kind="transaction"]'),select=form?.querySelector('[name=walletId]'),amount=form?.querySelector('[name=amount]'),typ=form?.querySelector('[name=type]');
 if(!form||typ?.value!==result.type||form.dataset.id)return;
 if(!select||ctx.api.walletCurrency20?.(select.value)!==result.code){
  const option=[...select?.options||[]].find(v=>ctx.api.walletCurrency20?.(v.value)===result.code);
  if(!option){notice(ctx,'এই মুদ্রার ওয়ালেট নেই। অঙ্ক বসানো হয়নি।','No wallet in that currency. Amount not filled.');return;}
  select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));
 }
 if(amount&&!amount.value){amount.value=decimal(result.amount,result.code);amount.dispatchEvent(new Event('input',{bubbles:true}));}
 const note=form.querySelector('[name=note]');if(note&&!note.value)note.value=result.line;
}
function smartMount(host,c){
 const cur=fx(c.api.state()?.profile?.currency);
 let rows=[];
 const labels={income:['আয়','Income'],expense:['খরচ','Expense'],rent:['মেস ভাড়া','Mess rent'],review:['ধরন বেছে নাও','Choose a type']};
 host.innerHTML='<section class="hp20-card hp27-start"><p>'+T('প্রতি লাইনে একটি হিসাব লেখো। যেমন: বেতন ৩৫০০ বা বাজার ১২০। আগে মিলিয়ে দেখো; কিছু নিজে থেকে সেভ হয় না।','Write one entry per line, e.g. Salary 3500 or Food 120. Review first; nothing is saved automatically.')+'</p><label>'+T('তোমার নোট','Your note')+'<textarea maxlength="11000" rows="5" data-hp27-note></textarea></label><div class="hp27-actions">'+button(T('নোট যাচাই করো','Review note'),'parse')+'</div></section><div data-hp27-out></div>';
 const input=host.querySelector('[data-hp27-note]'),out=host.querySelector('[data-hp27-out]');
 function draw(){
  if(!rows.length){out.innerHTML='<p class="hp20-note">'+T('যাচাই করার জন্য একটি লাইন লেখো।','Write a line to review.')+'</p>';return;}
  const errors={split:T('ভাগের জন্য খরচ ভাগ করো খুলে নাও।','Open Split expenses for this line.'),number:T('পরিষ্কার অঙ্ক পাওয়া যায়নি।','No valid amount found.'),currency:T('এক লাইনে একটি মুদ্রা ব্যবহার করো।','Use one currency per line.')};
  out.innerHTML='<section class="hp20-card"><h2>'+T('সেভের আগে মিলিয়ে নাও','Check before saving')+'</h2><ol class="hp27-list">'+rows.map((x,i)=>'<li><div><b>'+E(x.line)+'</b><small>'+(x.error?errors[x.error]:E(t(...labels[x.type]))+' · '+E(money(x.amount,x.code))+(x.name?' · '+E(x.name):''))+'</small></div>'+
   (!x.error?'<div class="hp27-actions">'+(x.type==='rent'?button(T('মেসে যাচাই করো','Review in mess ledger'),'rent','data-row="'+i+'"'):
    button(T('আয়ের ফর্ম','Income form'),'income','data-row="'+i+'"')+button(T('খরচের ফর্ম','Expense form'),'expense','data-row="'+i+'"'))+'</div>':'')+'</li>').join('')+'</ol>'+
   (rows.some(x=>x.amount)?'<div class="hp27-actions">'+button(T('নোটের PDF প্রিভিউ','Preview note PDF'),'pdf')+'</div>':'')+'</section>';
 }
 host.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-hp27-action]');if(!b)return;
  const k=b.dataset.hp27Action;
  if(k==='parse'){
   rows=parseNote(input.value,cur,hub.db('rent.v1',{})?.residents);draw();return;
  }
  if(k==='rent'){
   const r=rows[Number(b.dataset.row)];
   if(r?.code==='SAR'&&r.memberId&&window.HisabRent15?.openPaymentDraft?.(r.memberId,r.amount))return;
   c.open('rent');return;
  }
  if(k==='pdf'){
   if(!window.HisabPrint19?.open)return;
   window.HisabPrint19.open({kind:'general',title:t('স্মার্ট নোট · খসড়া','Smart note · Draft'),context:[t('খাতায় যোগ করা হয়নি','Not posted to the ledger')],sections:[{title:t('নোট থেকে পড়া অঙ্ক','Amounts from this note'),columns:[t('লাইন','Line'),t('অঙ্ক','Amount')],rows:rows.filter(x=>x.amount).map(x=>[x.line,money(x.amount,x.code)])}]});return;
  }
  const r=rows[Number(b.dataset.row)];if(r&&r.amount&&r.type!=='rent'&&['income','expense'].includes(k))sameCurrencyForm({...r,type:k},c);
 });
}
function searchMount(host,c){
 const map={
 tx:[['লেনদেন','Transaction'],'ledger',x=>clean(x.category,55)||clean(x.party,55),x=>[x.date,Number.isFinite(x.amount)?c.money(x.amount,c.api.txnCurrency20?.(x)||fx(x.currency)):null]],
 resident:[['মেস সদস্য','Mess member'],'rent',x=>clean(x.name,60)||'—',x=>[clean(x.room,30)]],
 invoice:[['মেস ইনভয়েস','Rent invoice'],'rent',x=>clean(x.code,40),x=>[x.name,x.month]],
 business:[['ব্যবসার ইনভয়েস','Business invoice'],'business',x=>x.number,x=>[x.date]],
 debt:[['ধার','Debt'],'debts',x=>x.name,x=>[]],goal:[['সঞ্চয়','Savings'],'goals',x=>x.name,x=>[]],
 repeat:[['নিয়মিত খরচ','Recurring expense'],'familyhub',x=>x.title,x=>[]],
 attendance:[['হাজিরা','Attendance'],'attendance',x=>x.date,x=>[]],split:[['ভাগ করা খরচ','Split expense'],'splitsettle',x=>x.title,x=>[x.on]]
 };
 host.innerHTML='<section class="hp20-card hp27-start"><label>'+T('নাম, তারিখ, অঙ্ক বা ইনভয়েস নম্বর','Name, date, amount or invoice number')+'<input type="search" maxlength="80" data-hp27-query></label><p>'+T('শুধু এই ফোনে রাখা হিসাব খোঁজা হবে।','Searches records saved on this device only.')+'</p></section><p data-hp27-status role="status" class="hp20-note"></p><div data-hp27-results></div>';
 const field=host.querySelector('[data-hp27-query]'),out=host.querySelector('[data-hp27-results]'),status=host.querySelector('[data-hp27-status]');
 let found=[];
 function draw(){
  const value=compact(field.value);
  found=queryIndex(c.api.state(),hub.db('rent.v1',{}),hub.db(splitKey,[]),value);
  status.textContent=value.length<2?t('অন্তত দুইটি অক্ষর বা সংখ্যা লেখো।','Enter at least two letters or digits.'):found.length?t('যা পাওয়া গেছে','Matching records')+' · '+found.length:t('কোনো মিল নেই। অন্যভাবে খুঁজে দেখো।','No matches. Try another search.');
  out.innerHTML=found.length?'<ul class="hp27-list hp20-card">'+found.map(({kind,row},i)=>{
   const [labels,,name,info]=map[kind];return '<li><div><b>'+E(name(row)||'—')+'</b><small>'+E([t(...labels),...info(row)].filter(Boolean).join(' · '))+'</small></div>'+button(T('খোলো','Open'),'go','data-row="'+i+'"')+'</li>';
  }).join('')+'</ul>':'';
 }
 field.addEventListener('input',draw);draw();
 host.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-hp27-action="go"]'),r=b&&found[Number(b.dataset.row)];if(!r)return;
  const route=map[r.kind][1];
  if(r.kind==='resident'||r.kind==='invoice'){window.HisabRent15?.openTab(r.kind==='invoice'?'invoices':'members');return;}
  if(r.kind==='split'){c.open(route);return;}
  c.close();c.api.navigate(route);
  // Open the precise ledger record where the existing editor supports it.
  if(r.kind==='tx'&&r.row.id)c.api.openModal('transaction',r.row.id);
 });
}
function splitMount(host,c){
 const source=()=>hub.db(splitKey,[]),defaultCur=fx(c.api.state()?.profile?.currency);
 if(!validSplits(source())){host.innerHTML='<p class="hp20-note" role="alert">'+T('ভাগের ডেটা পড়া যায়নি। আগের রেকর্ড বদলানো হয়নি।','Could not read saved splits. Existing records were not changed.')+'</p>';return;}
 host.innerHTML='<section class="hp20-card hp27-start"><p>'+T('বাজার বা ভ্রমণের খরচ নাম ধরে ভাগ করো। এটি ওয়ালেটে কোনো লেনদেন যোগ করে না।','Split shopping or travel costs by name. This does not create wallet transactions.')+'</p><form class="hp27-form-grid" data-hp27-split>'+
 '<label>'+T('খরচের নাম','Expense name')+'<input name="title" maxlength="80" required></label><label>'+T('মোট অঙ্ক','Total amount')+'<input name="total" inputmode="decimal" maxlength="15" required></label>'+
 '<label>'+T('মুদ্রা','Currency')+'<select name="code">'+codes.map(code=>'<option'+(code===defaultCur?' selected':'')+'>'+code+'</option>').join('')+'</select></label>'+
 '<label class="hp27-full">'+T('নামগুলো একেক লাইনে','One person per line')+'<textarea maxlength="2800" name="people" rows="3" required></textarea></label>'+
 '<label class="hp27-full">'+T('প্রথম খরচ কে দিয়েছে? (ঐচ্ছিক, তালিকার নাম)','Who paid first? (optional, use a name above)')+'<input name="payer" maxlength="60"></label>'+
 '<p class="hp27-full hp20-note" role="status" data-hp27-review></p><div class="hp27-full hp27-actions"><button type="submit">'+T('ভাগ সেভ করো','Save split')+'</button></div></form></section><div data-hp27-groups></div>';
 const form=host.querySelector('[data-hp27-split]'),out=host.querySelector('[data-hp27-groups]'),review=host.querySelector('[data-hp27-review]');
 function draft(){
  const read=new FormData(form),code=fx(read.get('code')),title=clean(read.get('title'),80),total=minor(read.get('total'),code);
  const people=String(read.get('people')||'').split(/\r?\n/).map(s=>clean(s,60)).filter(Boolean);
  const shares=shareEqual(total,people.length);
  if(!shares||new Set(people.map(compact)).size!==people.length)return null;
  const payer=compact(read.get('payer')),find=payer?people.findIndex(name=>compact(name)===payer):-1;
  if(payer&&find<0)return null;
  return {title,total,code,payer:find,people:people.map((name,i)=>({name,share:shares[i],paid:false}))};
 }
 function update(){
  const d=draft();
  if(!d){review.textContent=t('সঠিক অঙ্ক ও ২–৪০টি আলাদা নাম দাও।','Enter a valid total and 2–40 distinct names.');return;}
  const amounts=[...new Set(d.people.map(p=>p.share))];
  review.textContent=t('জনপ্রতি: ','Per person: ')+amounts.map(x=>money(x,d.code)).join(' / ')+(amounts.length>1?t(' · মোট ঠিক রাখতে একটি ক্ষুদ্র একক ভাগ হয়েছে।',' · One minor unit is distributed to keep the total exact.'):'');
 }
 function payerMath(g){
  const amounts=g.people.map(()=>0);
  for(const e of g.expenses||[])amounts[e.payer]+=e.amount;
  return {amounts,plan:directions(g.people.map(p=>p.share),amounts)};
 }
 function paint(){
  const rows=source();if(!validSplits(rows))return;
  out.innerHTML=rows.slice().reverse().map((g,i)=>{
   const {amounts,plan}=payerMath(g),multi=Array.isArray(g.expenses);
   const due=multi?plan.reduce((a,b)=>a+b.amount,0):g.people.reduce((a,p)=>a+(p.paid?0:p.share),0);
   return '<details class="hp20-card hp27-group"'+(i===0?' open':'')+'><summary><b>'+E(g.title)+'</b><small>'+E(g.on+' · '+money(g.total,g.code))+'</small></summary>'+
   stats([[T('মোট','Total'),money(g.total,g.code)],[T('বাকি','Outstanding'),money(due,g.code)]])+
   '<ul class="hp27-list">'+g.people.map((p,j)=>'<li><div><b>'+E(p.name)+'</b><small>'+E(money(p.share,g.code))+
   (multi?' · '+T('আগে দিয়েছে','Paid upfront')+' '+E(money(amounts[j],g.code)):'')+'</small></div>'+
   (multi?'':button(p.paid?T('জমা হয়েছে','Paid'):T('জমা চিহ্নিত করো','Mark paid'),'mark','data-group="'+E(g.id)+'" data-person="'+j+'" aria-pressed="'+p.paid+'"'))+'</li>').join('')+'</ul>'+
   (multi?'<p class="hp20-note"><b>'+T('কে কাকে ফেরত দেবে','Who pays whom')+'</b></p><ul class="hp27-list">'+
     (plan.length?plan.map(x=>'<li>'+E(g.people[x.from].name+' → '+g.people[x.to].name+' · '+money(x.amount,g.code))+'</li>').join(''):'<li>'+T('ভাগ মিলে গেছে।','Everyone is settled.')+'</li>')+'</ul>'+
     '<details class="hp27-group"><summary>'+T('একই ভাগে আরও খরচ যোগ করো','Add an expense to this split')+'</summary>'+
     '<form class="hp27-form-grid" data-hp27-expense="'+E(g.id)+'"><label>'+T('কে দিয়েছে','Who paid')+'<select name="payer">'+g.people.map((p,j)=>'<option value="'+j+'">'+E(p.name)+'</option>').join('')+
     '</select></label><label>'+T('অঙ্ক','Amount')+'<input name="amount" inputmode="decimal" maxlength="15" required></label><label class="hp27-full">'+T('বিবরণ','Description')+
     '<input name="note" maxlength="100"></label><button type="submit">'+T('খরচ রাখো','Add expense')+'</button></form></details>':'')+
   '<div class="hp27-actions">'+button(T('PDF প্রিভিউ','Preview PDF'),'split-pdf','data-group="'+E(g.id)+'"')+button(T('ভাগ সরাও','Remove split'),'remove','data-group="'+E(g.id)+'"')+'</div></details>';
  }).join('');
 }
 function save(rows){if(!validSplits(rows))throw Error('data');hub.save(splitKey,rows);paint();}
 form.addEventListener('input',update);form.addEventListener('change',update);update();paint();
 form.addEventListener('submit',ev=>{
  ev.preventDefault();const d=draft();
  if(!d||!d.title){notice(c,'নাম, মোট আর সদস্যের নাম ঠিক করে দাও।','Check the title, total and member names.');return;}
  const old=source();
  if(!validSplits(old)||old.length>=100){notice(c,'পুরোনো একটি ভাগ সরিয়ে আবার চেষ্টা করো।','Remove an old split before adding another.');return;}
  try{const {payer,...entry}=d;
   if(payer>=0)entry.expenses=[{id:c.uid(),payer,amount:d.total,note:d.title,on:c.today()}];
   save([...old,{...entry,id:c.uid(),on:c.today()}]);form.reset();update();notice(c,'ভাগ সেভ হয়েছে।','Split saved.');}catch{notice(c,'সেভ হয়নি। আগের হিসাব বদলায়নি।','Could not save. Existing records are unchanged.');}
 });
 host.addEventListener('submit',ev=>{
  const f=ev.target,id=f.dataset.hp27Expense;if(!id)return;
  ev.preventDefault();const rows=source();
  if(!validSplits(rows))return;
  const g=rows.find(a=>a.id===id),values=new FormData(f);if(!g?.expenses||g.expenses.length>=180)return;
  const payer=Number(values.get('payer')),amount=minor(values.get('amount'),g.code),total=g.total+(amount||0);
  const shares=shareEqual(total,g.people.length);
  if(!g.people[payer]||!amount||!shares){notice(c,'সঠিক অঙ্ক ও নাম বেছে নাও।','Choose a valid amount and payer.');return;}
  try{save(rows.map(x=>x.id!==id?x:{...g,total,people:g.people.map((p,i)=>({...p,share:shares[i]})),expenses:[...g.expenses,{id:c.uid(),payer,amount,note:clean(values.get('note'),100),on:c.today()}]}));}
  catch{notice(c,'সেভ হয়নি।','Could not save.');}
 });
 host.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-group]');if(!b)return;
  const list=source(),g=list.find?.(x=>x.id===b.dataset.group);if(!g||!validSplits(list))return;
  const action=b.dataset.hp27Action;
  if(action==='split-pdf'){
   const {amounts,plan}=payerMath(g);
   if(g.expenses){
    window.HisabPrint19?.open({kind:'general',title:g.title,context:[g.on,t('ওয়ালেট লেনদেন নয়','Not a wallet transaction')],sections:[
     {title:t('ভাগ ও জমা','Shares and payments'),columns:[t('নাম','Name'),t('তার ভাগ','Share'),t('আগে দিয়েছে','Paid upfront')],rows:g.people.map((p,i)=>[p.name,money(p.share,g.code),money(amounts[i],g.code)])},
     {title:t('কে কাকে ফেরত দেবে','Who pays whom'),columns:[t('দেবে','From'),t('পাবে','To'),t('অঙ্ক','Amount')],rows:plan.map(x=>[g.people[x.from].name,g.people[x.to].name,money(x.amount,g.code)])}
    ]});return;
   }
   window.HisabPrint19?.open({kind:'general',title:g.title,context:[g.on,t('ওয়ালেট লেনদেন নয়','Not a wallet transaction')],sections:[{title:t('খরচের ভাগ','Shares'),columns:[t('নাম','Name'),t('অঙ্ক','Amount'),t('অবস্থা','Status')],rows:g.people.map(p=>[p.name,money(p.share,g.code),p.paid?t('জমা','Paid'):t('বাকি','Due')])}]});return;
  }
  try{
   if(action==='remove'&&window.confirm(t('শুধু এই ভাগের রেকর্ডটি সরাবে?','Remove only this split record?'))){save(list.filter(x=>x.id!==g.id));return;}
   if(action==='mark'&&!g.expenses){
    const i=Number(b.dataset.person);if(!Number.isInteger(i)||!g.people[i])return;
    const pick=list.map(x=>x.id===g.id?{...x,people:x.people.map((p,j)=>j===i?{...p,paid:!p.paid}:p)}:x);
    save(pick);
    const next=Array.from(out.querySelectorAll('[data-hp27-action="mark"]')).find(x=>x.dataset.group===g.id&&Number(x.dataset.person)===i);
    const detail=next?.closest('details');if(detail)detail.open=true;next?.focus({preventScroll:true});
   }
  }catch{notice(c,'সেভ হয়নি।','Could not save.');}
 });
}
function tasbihMount(host,c){
 let state=hub.db(tasbihKey,tBlank());
 if(!checkTasbih(state)){host.innerHTML='<p class="hp20-note" role="alert">'+T('আগের তসবিহ পড়া যায়নি। কিছু মুছিনি।','Saved tasbih data could not be read. Nothing was cleared.')+'</p>';return;}
 const presets=[['সুবহানাল্লাহ','Subhanallah'],['আলহামদুলিল্লাহ','Alhamdulillah'],['আল্লাহু আকবার','Allahu Akbar'],['নিজের জিকির','Custom dhikr']];
 const number=n=>new Intl.NumberFormat(document.documentElement.lang==='en'?'en-GB':'bn-BD').format(n);
 function paint(focus){
  const today=c.today();
  host.innerHTML='<section class="hp20-card hp27-start"><p>'+T('একবার চাপলে এক গণনা। লক্ষ্য পূর্ণ হলে নতুন রাউন্ড শুরু হবে।','One tap counts once. A new round starts when you reach the target.')+'</p>'+
   stats([[T('এই রাউন্ড','This round'),number(state.count)+' / '+number(state.target)],[T('পূর্ণ রাউন্ড','Rounds'),number(state.rounds)],[T('আজ মোট','Today'),number(state.days[today]||0)]])+
   '<button type="button" class="hp27-count" data-hp27-action="count" aria-label="'+T('এক যোগ করো','Add one')+'">'+number(state.count)+' <small>'+T('চাপ দিয়ে গণনা করো','Tap to count')+'</small></button>'+
   '<div class="hp27-actions">'+button(T('শেষ গণনা ফেরাও','Undo last count'),'undo',state.last?.day===today?'':'disabled')+button(T('রাউন্ড রিসেট','Reset rounds'),'reset')+'</div>'+
   '<details class="hp27-group"><summary>'+T('জিকির ও লক্ষ্য বদলাও','Change dhikr and target')+'</summary><form class="hp27-form-grid" data-hp27-tasbih>'+
   '<label>'+T('জিকির','Dhikr')+'<select name="series">'+presets.map(([b,en],i)=>'<option value="'+ZIKR[i]+'"'+(state.series===ZIKR[i]?' selected':'')+'>'+T(b,en)+'</option>').join('')+'</select></label>'+
   '<label>'+T('প্রতি রাউন্ডে','Target per round')+'<input name="target" type="number" min="1" max="1000" step="1" value="'+state.target+'" required></label>'+
   '<label class="hp27-check"><input type="checkbox" name="vibrate"'+(state.vibrate?' checked':'')+'> '+T('কম্পন','Vibration')+'</label><div class="hp27-actions"><button type="submit">'+T('সেভ','Save')+'</button></div></form></details></section>';
  if(focus)host.querySelector('[data-hp27-action="'+focus+'"]')?.focus({preventScroll:true});
 }
 function save(next,focus){if(!checkTasbih(next))return;try{hub.save(tasbihKey,next);state=next;paint(focus);}catch{notice(c,'সেভ হয়নি।','Could not save.');}}
 host.addEventListener('click',ev=>{
  const key=ev.target.closest('[data-hp27-action]')?.dataset.hp27Action;
  if(!['count','undo','reset'].includes(key))return;
  if(key==='reset'&&!window.confirm(t('এই রাউন্ড ও পূর্ণ রাউন্ড রিসেট করবে? আজকের মোট থাকবে।','Reset round counters? Today’s total stays.')))return;
  const day=c.today(),next=stepTasbih(state,day,key);
  if(next===state)return;
  if(key==='count'&&state.vibrate)try{navigator.vibrate?.(12);}catch{}
  save(next,key==='undo'?'count':key);
 });
 host.addEventListener('submit',ev=>{
  if(!ev.target.matches('[data-hp27-tasbih]'))return;
  ev.preventDefault();const f=new FormData(ev.target),target=Number(f.get('target')),series=String(f.get('series'));
  if(!ZIKR.includes(series)||!Number.isInteger(target)||target<1||target>1000)return;
  const reset=target!==state.target||series!==state.series;
  if(reset&&(state.count||state.rounds)&&!window.confirm(t('নতুন সেটিংসে রাউন্ড শূন্য থেকে শুরু হবে। চালাবে?','New settings start fresh round counters. Continue?')))return;
  save({...state,series,target,vibrate:f.has('vibrate'),...(reset?{count:0,rounds:0,last:null}:{})},'count');
 });
 paint();
}
window.HisabTools23={validSplits,checkTasbih,splitKey,tasbihKey};
register('smartnote',['নোট থেকে হিসাব','Smart note'],['লিখে অঙ্ক খুঁজে ফর্মে নাও।','Turn written notes into reviewed draft entries.'],smartMount);
register('globalsearch',['সব হিসাব খোঁজো','Search all accounts'],['খাতা, মেস, ইনভয়েস ও আরও হিসাব খুঁজে নাও।','Search ledger entries, rent, invoices and other accounts.'],searchMount);
register('splitsettle',['খরচ ভাগ করো','Split expenses'],['নাম ধরে ভাগ করো ও কার জমা হয়েছে দেখো।','Split costs by name and track who paid.'],splitMount);
register('tasbih',['তসবিহ','Tasbih counter'],['গণনা, রাউন্ড ও আজকের মোট।','Count dhikr, rounds and today’s total.'],tasbihMount);
})();
