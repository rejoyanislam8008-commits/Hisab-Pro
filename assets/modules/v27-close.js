/* Update 023 · Review a month, reconcile a wallet, save a local snapshot. */
(()=>{
'use strict';
const hub=typeof window!=='undefined'?window.Hisab15:null;
const KEY='monthClose23',LIMIT=180,BYTES=262144,MAX_ROWS=500;
const A=x=>Array.isArray(x)?x:[],str=x=>String(x??''),plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const currency=x=>typeof x==='string'&&/^[A-Z]{3}$/.test(x);
const month=x=>typeof x==='string'&&/^(19|20|21)\d{2}-(0[1-9]|1[0-2])$/.test(x);
const date=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x+'T12:00:00Z'))&&new Date(x+'T12:00:00Z').toISOString().slice(0,10)===x;
const iso=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const last=m=>{const [y,n]=m.split('-').map(Number);return new Date(Date.UTC(y,n,0)).toISOString().slice(0,10);};
const minor=x=>typeof x==='string'&&/^-?(?:0|[1-9]\d{0,23})$/.test(x);
const count=x=>Number.isSafeInteger(x)&&x>=0;
const normal=x=>str(x).normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
const other=new Set(['','other','others','uncategorized','uncategorised','অন্যান্য','বিবিধ','أخرى','غير مصنف']);
const short=(x,max)=>typeof x==='string'&&x.length>0&&x.length<=max;
const fingerprint=x=>typeof x==='string'&&/^[a-f\d]{16}$/.test(x);
const rules=(keys,allowed)=>Object.keys(keys).every(k=>allowed.includes(k));
function validate(input){
 if(!Array.isArray(input)||input.length>LIMIT)return false;
 const active=new Map(),ids=new Set();
 return input.every(x=>{
  if(!plain(x)||!month(x.month)||!iso(x.at)||!short(x.id,90)||ids.has(x.id)||!['close','reopen','balance'].includes(x.kind))return false;
  ids.add(x.id);
  const common=['id','kind','month','at'];
  if(x.kind==='close'){
   if(active.has(x.month)||!rules(x,[...common,'through','as','fingerprint','counts','groups'])||x.through!==last(x.month)||!fingerprint(x.fingerprint)||!short(x.as,12)||!['reviewed','warnings'].includes(x.as))return false;
   if(!plain(x.counts)||!rules(x.counts,['entries','duplicates','categories','period','walletWarnings','balanceChecks'])||Object.keys(x.counts).length!==6||!Object.values(x.counts).every(count))return false;
   if(!Array.isArray(x.groups)||x.groups.length>30||new Set(x.groups.map(g=>g?.currency)).size!==x.groups.length||!x.groups.every(g=>plain(g)&&rules(g,['currency','minor'])&&currency(g.currency)&&minor(g.minor)))return false;
   active.set(x.month,x.id);return true;
  }
  if(x.kind==='reopen'){
   if(!rules(x,[...common,'closeId','reason'])||!short(x.reason,240)||!x.reason.trim()||!short(x.closeId,90)||active.get(x.month)!==x.closeId)return false;
   active.delete(x.month);return true;
  }
  return rules(x,[...common,'walletId','through','currency','actual','expected','fingerprint'])&&short(x.walletId,90)&&date(x.through)&&x.through.startsWith(x.month+'-')&&currency(x.currency)&&minor(x.actual)&&minor(x.expected)&&fingerprint(x.fingerprint);
 });
}
function digest(parts){
 let a=2166136261,b=2246822519;
 for(const item of parts){
  const s=JSON.stringify(item)+'\n';
  for(let i=0;i<s.length;i++){const n=s.charCodeAt(i);a=Math.imul(a^n,16777619);b=Math.imul(b^n,3266489917);}
 }
 return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0');
}
function preflight(s,m,today,engine,hasReceipt){
 if(!month(m)||!date(today)||!engine?.snapshot||!engine?.amountUnits)return null;
 const end=last(m),through=today<end?today:end;
 const snapshot=engine.snapshot(s,through), groups=[...snapshot.groups].map(([c,n])=>({currency:c,minor:String(n)})).sort((a,b)=>a.currency.localeCompare(b.currency));
 const period=[],categories=[],dups=new Map(), entries=[], receiptIds=new Set();
 const walletList=[...snapshot.wallets], first=walletList[0]?.[0],fallback=snapshot.wallets.has('wallet-cash')?'wallet-cash':first;
 const dated=x=>typeof x?.date==='string'&&x.date.startsWith(m+'-');
 for(const x of A(s?.transactions)){
  if(!dated(x))continue;
  if(!date(x.date)||x.date>through){period.push(x);continue;}
  entries.push(x);
  if(x.type==='expense'&&x.id&&typeof hasReceipt==='function'&&hasReceipt(x.id)===true)receiptIds.add(x.id);
  if(!['income','expense'].includes(x.type))continue;
  const wallet=x.walletId||fallback,w=snapshot.wallets.get(wallet),code=w?.currency,units=code?engine.amountUnits(x.amount,code):null;
  if(other.has(normal(x.category)))categories.push(x);
  if(units===null||!w||x.currency&&x.currency!==code)continue;
  const key=JSON.stringify([x.date,x.type,wallet,code,String(units),normal(x.category),normal(x.note)]);
  if(!dups.has(key))dups.set(key,[]);dups.get(key).push(x);
 }
 for(const x of [...A(s?.transfers),...A(s?.walletAdjustments)])if(dated(x)&&(!date(x.date)||x.date>through))period.push(x);
 const duplicates=[...dups.values()].filter(g=>g.length>1);
 const available=through.startsWith(m+'-');
 // Fingerprint a deterministic view of measured balances and in-scope source rows.
 // This is a local change detector, not a signature or an accounting lock.
 const significant=x=>[x.id,x.date,x.type,x.amount,x.currency,x.category,x.note,x.walletId,x.method,x.party,x.reference,x.transferId,x.marketItems??null];
 const parts=[
  ['end',m,through],
  ...walletList.map(([id,w])=>[id,w.name,w.currency,String(w.opening),String(snapshot.balances.get(id))]).map(JSON.stringify).sort(),
  ...[...entries,...period].map(x=>JSON.stringify(significant(x))).sort(),
  ...snapshot.moves.filter(x=>x.date.startsWith(m+'-')).map(x=>JSON.stringify(['transfer',x.id,x.date,x.from.id,x.to.id,String(x.sent),String(x.received),String(x.fee),x.note])).sort(),
  ...snapshot.corrections.filter(x=>x.date.startsWith(m+'-')).map(x=>JSON.stringify(['correction',x.id,x.date,x.w.id,x.direction,String(x.units),x.note])).sort(),
  ...[...snapshot.warnings].sort(),
  ...[...receiptIds].sort().map(id=>['receipt',id])
 ];
 return {month:m,end,through,available,snapshot,groups,entries,categories,period,duplicates,receiptCount:typeof hasReceipt==='function'?receiptIds.size:null,
  duplicateCount:duplicates.reduce((n,g)=>n+g.length-1,0),walletWarnings:[...snapshot.warnings.values()].reduce((n,v)=>n+v,0),fingerprint:digest(parts)};
}
const digits=x=>str(x).replace(/[০-৯]/g,c=>String(c.charCodeAt(0)-2534)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/٫/g,'.');
function amount(value,c,engine,allowZero=true){
 const s=digits(value).trim(),m=s.match(/^([+-]?)(\d{1,13})(?:\.(\d+))?$/),dec=engine.places(c);
 if(!m||m[3]?.length>dec)return null;
 const units=engine.amountUnits(m[2]+(m[3]?'.'+m[3]:''),c);
 return units===null||(!allowZero&&units===0n)?null:m[1]==='-'?-units:units;
}
const parseError=code=>Object.assign(new Error(code),{code});
function csv(text,delimiter){
 const lines=[];let cell='',row=[],quoted=false,ended=false,lineNo=1,start=1;
 const put=()=>{row.push(cell.trim());cell='';ended=false;};
 const finish=()=>{put();if(row.some(Boolean))lines.push({line:start,cells:row});row=[];};
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(quoted){
   if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}
   else if(ch==='"'){quoted=false;ended=true;}
   else {cell+=ch;if(ch==='\n')lineNo++;}
  }else if(ch===delimiter)put();
  else if(ch==='\r'||ch==='\n'){if(ch==='\r'&&text[i+1]==='\n')i++;finish();start=++lineNo;}
  else if(ended){if(ch!==' '&&ch!=='\t')throw parseError('format');}
  else if(ch==='"'){if(cell.trim())throw parseError('format');cell='';quoted=true;}
  else cell+=ch;
  if(row.length>40||lines.length>MAX_ROWS+1||cell.length>4000)throw parseError('size');
 }
 if(quoted)throw parseError('format');finish();
 if(lines.length>MAX_ROWS+1)throw parseError('size');
 return lines;
}
const aliases={
 date:['date','transactiondate','valuedate','posteddate','তারিখ','تاريخ','التاريخ'],
 description:['description','details','narration','memo','note','বিবরণ','الوصف','بيان'],
 amount:['amount','transactionamount','value','পরিমাণ','المبلغ'],debit:['debit','withdrawal','مدين','خصم'],
 credit:['credit','deposit','دائن','ايداع','إيداع'],type:['type','transactiontype','drcr','dc','نوع'],currency:['currency','مুদ্রা','العملة']
};
const header=x=>normal(x).replace(/[ _-]/g,'');
function statement(text,code,m,through,engine){
 if(typeof text!=='string'||text.length>BYTES||new TextEncoder().encode(text).length>BYTES)throw parseError('size');
 if(!currency(code)||!month(m)||!date(through))throw parseError('format');
 const data=text.replace(/^\uFEFF/,'');let invalid=null;
 for(const delim of [',',';','\t']){
  let lines;try{lines=csv(data,delim);}catch(e){invalid=e;continue;}
  if(!lines.length)continue;
  const names=lines[0].cells.map(header),pick=k=>names.map((v,i)=>aliases[k].includes(v)?i:-1).filter(i=>i>=0);
  const lists=Object.fromEntries(Object.keys(aliases).map(k=>[k,pick(k)]));
  if(lists.date.length!==1||Object.values(lists).some(a=>a.length>1))continue;
  const index=Object.fromEntries(Object.entries(lists).map(([k,a])=>[k,a[0]??-1]));
  if((index.amount<0&&index.debit<0&&index.credit<0)||(index.amount>=0&&(index.debit>=0||index.credit>=0)))continue;
  const rows=[],errors=[];let outside=0;
  for(const {line,cells} of lines.slice(1)){
   const get=k=>cells[index[k]]||'',d=digits(get('date'));
   if(cells.length!==names.length||!date(d)){errors.push(line);continue;}
   if(!d.startsWith(m+'-')||d>through){outside++;continue;}
   if(index.currency>=0&&get('currency').toUpperCase()!==code){errors.push(line);continue;}
   let units;
   if(index.amount>=0){
    units=amount(get('amount'),code,engine,false);
    const type=normal(get('type'));
    if(units!==null&&type){
     const absolute=units<0n?-units:units;
     if(['debit','dr','withdrawal','expense','مدين','خصم'].includes(type))units=-absolute;
     else if(['credit','cr','deposit','income','دائن','إيداع','ايداع'].includes(type))units=absolute;
     else units=null;
    }
   }
   else {
    const debit=get('debit')?amount(get('debit'),code,engine):0n,credit=get('credit')?amount(get('credit'),code,engine):0n;
    units=debit===null||credit===null||debit<0n||credit<0n||Boolean(debit)===Boolean(credit)?null:credit-debit;
   }
   if(units===null){errors.push(line);continue;}
   rows.push({line,date:d,note:get('description').slice(0,180),units});
  }
  return {rows,errors,outside};
 }
 throw invalid?.code==='size'?invalid:parseError('format');
}
function match(parsed,f,s,walletId,engine){
 const w=f.snapshot.wallets.get(walletId);
 if(!w)return [];
 const fallback=f.snapshot.wallets.has('wallet-cash')?'wallet-cash':f.snapshot.wallets.keys().next().value;
 const candidates=new Map(), seen=new Set(), moves=new Map();
 const add=(date,id,units)=>{
  const k=String(units),v={id,d:Date.parse(date+'T12:00:00Z')/86400000};
  if(!candidates.has(k))candidates.set(k,[]);
  candidates.get(k).push(v);
 };
 for(const tr of f.snapshot.moves){
  moves.set(tr.id,tr);
  if(tr.from.id===walletId)add(tr.date,'sent:'+tr.id,-tr.sent-tr.fee);
  if(tr.to.id===walletId)add(tr.date,'received:'+tr.id,tr.received);
 }
 for(const tx of A(s.transactions)){
  if(!tx||!date(tx.date)||!['income','expense'].includes(tx.type)||tx.date>f.through)continue;
  if(tx.id&&seen.has(tx.id))continue;if(tx.id)seen.add(tx.id);
  if((tx.walletId||fallback)!==walletId||(tx.currency&&tx.currency!==w.currency)||(tx.type==='expense'&&moves.has(tx.transferId)))continue;
  const n=engine.amountUnits(tx.amount,w.currency);if(n===null||n===0n)continue;
  add(tx.date,tx.id||'txn:'+tx.date+':'+candidates.size+(candidates.get(String(n))?.length??0),tx.type==='income'?n:-n);
 }
 const evaluated=parsed.rows.map(r=>{
  const d=Date.parse(r.date+'T12:00:00Z')/86400000;
  return {...r,similar:(candidates.get(String(r.units))||[]).filter(o=>Math.abs(o.d-d)<=2),d};
 });
 const claims=new Map();
 for(const r of evaluated)for(const o of r.similar)if(o.d===r.d)claims.set(o,1+(claims.get(o)||0));
 return evaluated.map(r=>{
  const exact=r.similar.filter(o=>o.d===r.d);
  return {...r,status:exact.length===1&&claims.get(exact[0])===1?'matched':r.similar.length?'possible':'unmatched'};
 });
}
const exports={key:KEY,validate,preflight,statement,match,amount};
if(typeof module!=='undefined'&&module.exports)module.exports=exports;
if(typeof window==='undefined'||!hub)return;
window.HisabClose23=exports;
function mount(container,c){
 const t=c.t,e=c.esc,engine=window.HisabWallet20,m=month(c.month)?c.month:c.today().slice(0,7);
 const formatInt=n=>new Intl.NumberFormat(t('bn-BD','en-GB')).format(n);
 const money=(v,code)=>{
  const units=BigInt(v),p=engine.places(code),d=10n**BigInt(p),abs=units<0n?-units:units;
  return (units<0n?'−':'')+formatInt(abs/d)+(abs%d?new Intl.NumberFormat(t('bn-BD','en-GB'),{maximumFractionDigits:p,minimumFractionDigits:p}).format(Number(abs%d)/Number(d)).replace(/^./,''):'')+' '+code;
 };
 const button=(id,bn,en,extra='')=>'<button type="button" data-close23="'+id+'" '+extra+'>'+t(bn,en)+'</button>';
 const card=(title,body)=>'<section class="hp20-card">'+title+body+'</section>';
 const note=text=>'<p class="hp20-note">'+text+'</p>';
 const details=(label,body)=>'<details class="hp20-card hp23-close-details"><summary>'+label+'</summary>'+body+'</details>';
 const header=(bn,en)=>'<h3>'+t(bn,en)+'</h3>';
 const list=x=>'<ul class="hp23-close-list">'+x.map(s=>'<li>'+s+'</li>').join('')+'</ul>';
 const toned=(label,v)=>'<div><small>'+label+'</small><strong>'+e(formatInt(v))+'</strong></div>';
 let fileTicket=0;
 function journal(){
  const items=c.db(KEY,[]);
  return validate(items)?items:null;
 }
 const sayError=()=>c.toast(t('রেকর্ড সেভ হয়নি। জায়গা খালি করে আবার চেষ্টা করুন।','Could not save the review. Free up storage and try again.'));
 function append(x){
  const log=journal();
  if(!log||log.length===LIMIT){c.toast(t('রিভিউ ইতিহাস পূর্ণ বা নষ্ট। এই হিসাব বদলায়নি।','Review history is full or unreadable. The ledger was not changed.'));return false;}
  const next=[...log,{...x,month:m,id:c.uid(),at:new Date().toISOString()}];
  if(!validate(next)){sayError();return false;}
  try{c.save(KEY,next);return true;}catch{sayError();return false;}
 }
 const check=()=>preflight(c.api.state(),m,c.today(),engine,typeof window.HisabReceipt23?.has==='function'?(id=>window.HisabReceipt23.has(id)):null);
 function openStatementDraft(row,walletId,code){
  const type=row.units<0n?'expense':'income';
  c.api.openModal('transaction','',{type,walletId});
  const form=document.querySelector('#modal-root #entity-form[data-kind="transaction"]'),fields=form?.elements;
  const valid=fields?.namedItem('walletId')?.value===walletId&&fields?.namedItem('type')?.value===type&&
    !!fields.namedItem('date')&&!!fields.namedItem('amount')&&!!fields.namedItem('note')&&c.api.walletCurrency20?.(walletId)===code;
  if(!valid){c.toast(t('ফর্মে তথ্য বসানো হয়নি। ওয়ালেট ও মুদ্রা দেখে নিজে লিখুন।','Draft fields were not filled. Check the wallet and currency and enter details manually.'));return;}
  const p=engine.places(code),u=row.units<0n?-row.units:row.units,scale=10n**BigInt(p);
  fields.namedItem('date').value=row.date;
  fields.namedItem('amount').value=String(u/scale)+'.'+String(u%scale).padStart(p,'0');
  const line=document.createElement('p');line.className='field full hp20-note';line.textContent=t('এটি স্টেটমেন্ট থেকে খসড়া। তারিখ, বিভাগ, ওয়ালেট ও পরিমাণ দেখে তারপর সেভ করুন।','This is a statement draft. Review its date, category, wallet and amount before saving.');(form.querySelector('[data-hp28-fields]')||form).prepend(line);
  fields.namedItem('note').value=row.note;
  fields.namedItem('amount').dispatchEvent(new Event('input',{bubbles:true}));
 }
 function draw(){
  fileTicket++;
  const f=check(),all=journal();
  if(!f){container.innerHTML=note(t('ওয়ালেটের হিসাব এখন পড়া যায়নি।','Wallet totals are unavailable.'));return;}
  if(!all){container.innerHTML=note(t('লোকাল রিভিউ ইতিহাস নষ্ট। খাতা বদলায়নি।','The local review history is unreadable. Your ledger is unchanged.'));return;}
  const selected=all.filter(o=>o.month===m), lastState=selected.findLast(o=>o.kind!=='balance'), close=lastState?.kind==='close'?lastState:null;
  const checks=selected.filter(o=>o.kind==='balance'), walletOptions=[...f.snapshot.wallets].map(([id,w])=>'<option value="'+e(id)+'">'+e(w.name)+' · '+e(w.currency)+'</option>').join('');
  const comparable=checks.filter(x=>x.through===f.through&&x.fingerprint===f.fingerprint&&x.actual===x.expected);
  const warningCount=f.duplicateCount+f.categories.length+f.period.length+f.walletWarnings;
  const drift=!!close&&close.fingerprint!==f.fingerprint;
  const issues=f.duplicates.slice(0,25).map(g=>e(g[0].date)+' · '+e(g[0].category||'—')+' · '+e(g[0].note||'—')+' · '+e(formatInt(g.length))+' '+t('বার','copies'));
  const uncategorized=f.categories.slice(0,15).map(x=>e(x.date)+' · '+e(x.note||x.category||'—'));
  const period=f.period.slice(0,15).map(x=>e(x.date||'—')+' · '+e(x.note||x.category||'—'));
  const financial=f.available&&walletOptions;
  const labels={income:t('আয়','Income'),expense:t('খরচ','Expense'),'saving-in':t('সঞ্চয়ে জমা','Saved'),'saving-out':t('সঞ্চয় থেকে তোলা','Savings withdrawal')};
  const defaultWallet=f.snapshot.wallets.has('wallet-cash')?'wallet-cash':f.snapshot.wallets.keys().next().value;
  const activity=[
   ...f.entries.filter(x=>Object.hasOwn(labels,x.type)).map(x=>{
    const code=f.snapshot.wallets.get(x.walletId||defaultWallet)?.currency;
    const unit=code&&(!x.currency||x.currency===code)?engine.amountUnits(x.amount,code):null;
    return {date:x.date,html:e(x.date)+' · '+e(labels[x.type])+' · '+e(x.note||x.category||'—')+(unit===null?'':' · '+e(money(unit,code)))};
   }),
   ...f.snapshot.moves.filter(x=>x.date.startsWith(m+'-')).map(x=>({date:x.date,html:e(x.date)+' · '+t('ওয়ালেট ট্রান্সফার','Wallet transfer')+' · '+e(x.from.name)+' → '+e(x.to.name)+' · '+e(money(x.sent,x.from.currency))+' / '+e(money(x.received,x.to.currency))})),
   ...f.snapshot.corrections.filter(x=>x.date.startsWith(m+'-')).map(x=>({date:x.date,html:e(x.date)+' · '+t('ব্যালেন্স সংশোধন','Balance correction')+' · '+e(x.w.name)+' · '+e(money(x.direction==='increase'?x.units:-x.units,x.w.currency))}))
  ].sort((a,b)=>b.date.localeCompare(a.date));
  const end=f.end<c.today();
  container.innerHTML=card(header('মাস শেষের আগে দেখুন','Check before closing the month'),
    note(t('এখানে খাতার তথ্য দেখা ও স্থানীয় কপি সেভ করা হয়। কোন টাকা বদলায় না, মাস লকও হয় না।','This reviews your ledger and saves a local snapshot. It does not move money or lock editing.'))+
    '<div class="hp23-close-metrics">'+toned(t('খাতার এন্ট্রি','Ledger entries'),f.entries.length)+toned(t('একই রকম এন্ট্রি','Possible duplicates'),f.duplicateCount)+
      toned(t('ক্যাটাগরি দেখুন','Review category'),f.categories.length)+toned(t('তারিখ দেখুন','Review date'),f.period.length)+toned(t('ওয়ালেটের সতর্কতা','Wallet warnings'),f.walletWarnings)+
      toned(t('মিলে যাওয়া ওয়ালেট','Matched wallet checks'),new Set(comparable.map(x=>x.walletId)).size)+
      (f.receiptCount===null?'':toned(t('রসিদ যুক্ত খরচ','Expenses with receipts'),f.receiptCount))+'</div>'+
    (f.available&&f.groups.length?'<h4>'+t('শেষ দিনের ওয়ালেট','Wallet balances as of')+' '+e(f.through)+'</h4>'+list(f.groups.map(g=>e(money(g.minor,g.currency)))):note(t('নির্বাচিত সময়ের ওয়ালেট ব্যালেন্স দেখানোর মতো তথ্য নেই।','There are no wallet balances to show for this period.')))+
    '<div class="hp20-actions">'+button('ledger','খাতা খুলুন','Open ledger')+'</div>')+
    (issues.length?details(t('সম্ভাব্য একই এন্ট্রি দেখুন','Review possible duplicates'),note(t('এগুলো শুধু মিল। সত্যি দুইবার হলে খাতায় যাচাই করুন।','These are candidates, not confirmed duplicates. Check the originals in your ledger.'))+list(issues)+(f.duplicates.length>issues.length?note(t('প্রথম ২৫টি দল দেখানো হয়েছে।','Showing the first 25 groups.')):'')):'')+
    (uncategorized.length?details(t('ক্যাটাগরি ছাড়া বা অন্যান্য','Uncategorized or other'),list(uncategorized)):'' )+
    (period.length?details(t('আগাম বা ভুল তারিখ','Future or invalid dates'),list(period)):'' )+
    (financial?card(header('একটি ওয়ালেট মিলিয়ে দেখুন','Compare a wallet balance'),
      note(t('এই তারিখের ব্যাংক স্টেটমেন্ট বা হাতে গোনা টাকা লিখুন। শুধু তুলনা সেভ হবে, সমন্বয়ের টাকা যোগ হবে না।','Enter a bank statement or counted cash balance as of this date. Only the comparison is saved; no adjustment is posted.'))+
      '<form data-close23-form="balance"><label>'+t('ওয়ালেট','Wallet')+' <select name="wallet" required>'+walletOptions+'</select></label><label>'+t('আসল ব্যালেন্স','Actual balance')+' <input name="actual" inputmode="decimal" placeholder="0.00" required maxlength="24"></label><p data-close23-delta aria-live="polite"></p><div class="hp20-actions"><button class="hp20-primary">'+t('তুলনা সেভ করুন','Save balance check')+'</button></div></form>')+
     details(t('CSV স্টেটমেন্ট মিলিয়ে দেখুন','Compare a statement CSV'),note(t('একটি ওয়ালেট বেছে CSV দিন। Date (YYYY-MM-DD) আর Amount (+ জমা, − খরচ) অথবা Debit/Credit কলাম লাগবে। সর্বোচ্চ ৫০০ লাইন। মিল শুধু পরামর্শ। মিল না পাওয়া আলাদা লাইন ফর্মে নিতে পারবেন; আপনি সেভ না করলে খাতায় যোগ হবে না।','Choose one wallet and a CSV. Use Date (YYYY-MM-DD) and signed Amount (+ in, − out), or Debit/Credit. Maximum 500 rows. Matches are suggestions. A unique unmatched row can open a draft; only saving the normal ledger form creates an entry.'))+
      '<div data-close23-form="csv"><label>'+t('ওয়ালেট','Wallet')+' <select name="wallet">'+walletOptions+'</select></label><label>'+t('CSV ফাইল','CSV file')+' <input type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values"></label><div data-close23-results aria-live="polite"></div></div>'):'')+
    card(header('মাসের কপি সেভ','Save a month-end snapshot'),
       (close?note(drift?t('কপি সেভের পর খাতা বদলেছে। নতুন কপি করতে কারণ লিখে আগের রিভিউ খুলুন।','The ledger changed after the snapshot. Record a reason to reopen the review before saving a new one.'):
         t('মাসের শেষের কপি সেভ আছে। খাতা এখনো সম্পাদনা করা যায়।','The month-end snapshot is saved. The ledger is still editable.'))+
        (close.groups.length?list(close.groups.map(g=>e(money(g.minor,g.currency)))):'')+
        '<form data-close23-form="reopen"><label>'+t('আবার রিভিউ করার কারণ','Reason for reopening')+' <input name="reason" required maxlength="240"></label><div class="hp20-actions"><button>'+t('রিভিউ খুলুন','Reopen review')+'</button>'+
        (window.HisabPrint19?.open?button('pdf','কপির PDF','Snapshot PDF'):'')+'</div></form>':
        (end&&f.available?note(warningCount?t('কিছু এন্ট্রি আগে দেখে নিন। চাইলে সতর্কতাসহ কপি রাখতে পারেন।','Review the flagged items first. You can still keep a snapshot with warnings.'):
           (!comparable.length&&financial?t('ওয়ালেটের আসল টাকা মিলিয়ে নিলে কপিটি আরও কাজে লাগবে।','Compare a wallet with an actual balance to make your snapshot more useful.'):'') )+
           '<div class="hp20-actions">'+button('close','মাসের কপি সেভ করুন','Save month-end snapshot','class="hp20-primary"')+'</div>':
           note(t('মাস শেষ হলে কপি সেভ করা যাবে। এখন রিভিউ ও ওয়ালেট তুলনা করতে পারেন।','Save the snapshot after the month ends. You can still review entries or compare wallets now.')))))+
    details(t('এই মাসের হিসাবের কার্যক্রম','Financial activity this month'),
      note(t('খাতায় এখন যা আছে তাই দেখায়; এটি সম্পাদনা বা মোছার পূর্ণ ইতিহাস নয়।','Shows current ledger activity, not a full log of edits or deletions.'))+
      (activity.length?list(activity.slice(0,40).map(x=>x.html)):note(t('এই মাসে কোনো হিসাব নেই।','No activity this month.')))+
      (activity.length>40?note(t('শেষ ৪০টি দেখানো হয়েছে। সব দেখতে খাতা খুলুন।','Showing the latest 40. Open the ledger for more.')):''))+
    (selected.length?details(t('এই মাসের রিভিউ ইতিহাস','Review history for this month'),list(selected.slice().reverse().slice(0,45).map(x=>{
      const stamp=e(x.at.slice(0,10));
      if(x.kind==='close')return stamp+' · '+t('মাসের কপি সেভ','Snapshot saved')+(x.as==='warnings'?' · '+t('সতর্কতাসহ','with warnings'):'');
      if(x.kind==='reopen')return stamp+' · '+t('রিভিউ খোলা','Review reopened')+' · '+e(x.reason);
      return stamp+' · '+t('ওয়ালেট তুলনা','Wallet check')+' · '+e(f.snapshot.wallets.get(x.walletId)?.name||x.walletId)+' · '+e(x.through)+' · '+t('পার্থক্য','Difference')+' '+e(money(BigInt(x.actual)-BigInt(x.expected),x.currency));
    }))) :'');
  container.querySelector('[data-close23="ledger"]')?.addEventListener('click',()=>{
   c.close?.();c.api.ui().month=m;c.api.navigate('ledger');
  });
  container.querySelector('[data-close23="close"]')?.addEventListener('click',()=>{
   const now=check();
   if(!now||now.end>=c.today()||now.fingerprint!==f.fingerprint){draw();c.toast(t('হিসাব বদলেছে। আবার দেখুন।','The figures changed. Review them again.'));return;}
   if(!confirm(t('মাসের স্থানীয় কপি সেভ করবেন? খাতা লক বা বদলাবে না।','Save this local snapshot? It will not lock or change the ledger.')))return;
   const counts={entries:f.entries.length,duplicates:f.duplicateCount,categories:f.categories.length,period:f.period.length,walletWarnings:f.walletWarnings,balanceChecks:new Set(comparable.map(x=>x.walletId)).size};
   if(append({kind:'close',through:f.end,as:warningCount?'warnings':'reviewed',fingerprint:f.fingerprint,counts,groups:f.groups})){draw();c.toast(t('মাসের কপি সেভ হয়েছে।','Month-end snapshot saved.'));}
  });
  container.querySelector('[data-close23-form="reopen"]')?.addEventListener('submit',ev=>{
   ev.preventDefault();const reason=String(new FormData(ev.target).get('reason')||'').trim();
   if(!reason){c.toast(t('একটি কারণ লিখুন।','Enter a reason.'));return;}
   if(append({kind:'reopen',closeId:close.id,reason})){draw();c.toast(t('রিভিউ আবার খোলা হয়েছে।','Review reopened.'));}
  });
  container.querySelector('[data-close23="pdf"]')?.addEventListener('click',()=>window.HisabPrint19?.open({
   kind:'monthclose',title:t('মাসশেষের সেভ করা কপি','Saved month-end snapshot'),context:m+' · '+close.at.slice(0,10),
   sections:[{title:t('মাসের শেষ দিনে ওয়ালেট','Wallet balances at month end'),rows:close.groups.length?close.groups.map(g=>[g.currency,money(g.minor,g.currency)]):[[t('ওয়ালেট নেই','No wallets'),'—']]},
    {title:t('সেভ করার সময়ের রিভিউ','Review at snapshot time'),rows:[
     [t('খাতার এন্ট্রি','Ledger entries'),formatInt(close.counts.entries)],
     [t('একই রকম এন্ট্রি','Possible duplicates'),formatInt(close.counts.duplicates)],
     [t('ক্যাটাগরি দেখুন','Review category'),formatInt(close.counts.categories)],
     [t('তারিখ দেখুন','Review date'),formatInt(close.counts.period)],
     [t('ওয়ালেটের সতর্কতা','Wallet warnings'),formatInt(close.counts.walletWarnings)],
     [t('মিলে যাওয়া ওয়ালেট','Matched wallet checks'),formatInt(close.counts.balanceChecks)]
    ]}]
  }));
  const balanceForm=container.querySelector('[data-close23-form="balance"]');
  if(balanceForm){
   const values=()=>{const walletId=balanceForm.elements.wallet.value,w=f.snapshot.wallets.get(walletId);return w?{walletId,currency:w.currency,actual:amount(balanceForm.elements.actual.value,w.currency,engine),expected:f.snapshot.balances.get(walletId)}:null;};
   const delta=()=>{
    const v=values();if(!v)return;
    balanceForm.querySelector('[data-close23-delta]').textContent=t('খাতা অনুযায়ী: ','Ledger balance: ')+money(v.expected,v.currency)+(v.actual===null?'':' · '+t('পার্থক্য: ','Difference: ')+money(v.actual-v.expected,v.currency));
   };
   balanceForm.addEventListener('input',delta);balanceForm.addEventListener('change',delta);delta();
   balanceForm.addEventListener('submit',ev=>{
    ev.preventDefault();const v=values(),now=check();
    if(now?.fingerprint!==f.fingerprint){draw();c.toast(t('হিসাব বদলেছে। নতুন ব্যালেন্স দেখুন।','Ledger changed. Check the new balance.'));return;}
    if(!v||v.actual===null){c.toast(t('সঠিক ব্যালেন্স লিখুন।','Enter a valid balance.'));return;}
    if(append({...v,kind:'balance',actual:String(v.actual),expected:String(v.expected),through:f.through,fingerprint:f.fingerprint})){draw();c.toast(t('তুলনা সেভ হয়েছে। খাতার টাকা বদলায়নি।','Balance check saved. Ledger cash is unchanged.'));}
   });
  }
  const csvForm=container.querySelector('[data-close23-form="csv"]');
  if(csvForm){
   const file=csvForm.querySelector('input'),chooser=csvForm.querySelector('select'),results=csvForm.querySelector('[data-close23-results]');
   const clear=()=>{fileTicket++;file.value='';results.textContent='';};
   chooser.addEventListener('change',clear);
   file.addEventListener('change',async()=>{
    const selected=file.files?.[0],walletId=chooser.value,code=f.snapshot.wallets.get(walletId)?.currency,token=++fileTicket;
    if(!selected){results.textContent='';return;}
    try{
     if(selected.size>BYTES||!selected.size)throw parseError('size');
     const text=await selected.text();if(token!==fileTicket||!results.isConnected)return;
     const now=check();
     if(now?.fingerprint!==f.fingerprint){clear();c.toast(t('খাতা বদলেছে। আবার ফাইলটি বেছে নিন।','Ledger changed. Choose the file again.'));return;}
     const p=statement(text,code,m,f.through,engine),out=match(p,f,c.api.state(),walletId,engine);
     const repeats=new Map();
     const rowKey=x=>x.date+'|'+String(x.units);
     for(const row of out){const k=rowKey(row);repeats.set(k,1+(repeats.get(k)||0));}
     const canDraft=x=>x.status==='unmatched'&&repeats.get(rowKey(x))===1&&typeof c.api.openModal==='function';
     const statuses={matched:t('তারিখ ও টাকা মিলেছে','Date and amount match'),possible:t('সম্ভাব্য মিল','Possible match'),unmatched:t('মিল পাওয়া যায়নি','No match')};
     results.innerHTML='<div class="hp23-close-metrics">'+Object.entries(statuses).map(([k,v])=>toned(v,out.filter(x=>x.status===k).length)).join('')+'</div>'+
      (p.outside?note(e(formatInt(p.outside))+' '+t('লাইন নির্বাচিত সময়ের বাইরে।','rows outside the selected period.')):'')+
      (p.errors.length?note(e(formatInt(p.errors.length))+' '+t('লাইন ভুল মুদ্রা, তারিখ বা পরিমাণের জন্য বাদ গেছে: ','rows skipped for invalid date, currency or amount: ')+e(p.errors.slice(0,12).join(', '))):'')+
      (out.length?'<div class="hp23-statement-rows" tabindex="0" aria-label="'+e(t('স্টেটমেন্টের ফল','Statement results'))+'">'+list(out.map(x=>e(x.date)+' · '+e(money(x.units,code))+' · '+e(statuses[x.status])+(x.note?' · '+e(x.note):'')+
       (canDraft(x)?'<div class="hp20-actions">'+button('draft','খসড়া খুলুন','Open draft','data-statement-line="'+x.line+'"')+'</div>':'')))+'</div>':
       note(t('এই সময়ের বৈধ লেনদেন পাওয়া যায়নি।','No valid transactions for this period.')))+
      (out.length>10?note(t('বাকি ফল দেখতে তালিকায় স্ক্রল করুন।','Scroll within the list for more results.')):'')+
      '<div class="hp20-actions">'+button('clear','প্রিভিউ সরান','Clear preview')+'</div>';
     results.querySelector('[data-close23="clear"]')?.addEventListener('click',clear);
     for(const btn of results.querySelectorAll('[data-close23="draft"]'))btn.addEventListener('click',()=>{
      const row=out.find(x=>x.line===Number(btn.dataset.statementLine)),updated=check();
      if(!row||!canDraft(row)||updated?.fingerprint!==f.fingerprint||updated.snapshot.wallets.get(walletId)?.currency!==code){
       clear();c.toast(t('হিসাব বদলেছে। আবার CSV দিন।','Ledger changed. Select the CSV again.'));return;
      }
      const rechecked=match({rows:[row]},updated,c.api.state(),walletId,engine)[0];
      if(rechecked?.status!=='unmatched'){clear();return;}
      openStatementDraft(row,walletId,code);
     });
    }catch(err){
     if(token!==fileTicket||!results.isConnected)return;
     results.textContent=err.code==='size'?t('খালি বা খুব বড় ফাইল। সর্বোচ্চ ২৫৬ KB ও ৫০০ লাইন।','File is empty or too large. Maximum 256 KB and 500 rows.'):
      t('CSV পড়া যায়নি। Date ও Amount, বা Date ও Debit/Credit হেডার দিন।','Could not read CSV. Add Date and Amount, or Date and Debit/Credit headers.');
    }
   });
  }
 }
 draw();
}
hub.register({id:'monthclose',title:['মাসের হিসাব মিলান','Month-end check'],summary:['একই রকম লেনদেন, ওয়ালেট ও স্টেটমেন্ট দেখে মাসের কপি রাখুন।','Review possible duplicates, compare balances and a statement, then save a month-end snapshot.'],glyph:'▣',mount});
})();
