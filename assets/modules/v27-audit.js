/* Private, bounded change history for records saved after this release. */
(()=>{
'use strict';
const KEY='audit-023',LIMIT=300,AGE=730*86400000;
const types=['transaction','transfer','wallet'];
const acts=['add','edit','remove'];
const arrays=[['transactions','transaction'],['transfers','transfer'],['wallets','wallet']];
const dateOk=d=>typeof d==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00Z'));
const bounded=x=>Number.isSafeInteger(x)&&x>0&&x<=8640000000000000;
function validEvents(events){
 return Array.isArray(events)&&events.length<=LIMIT&&events.every(e=>e&&bounded(e.at)&&types.includes(e.kind)&&acts.includes(e.action)&&
  (e.on===''||dateOk(e.on))&&typeof e.code==='string'&&(e.code===''||/^[A-Z]{3}$/.test(e.code))&&
  (e.amount===null||typeof e.amount==='number'&&Number.isFinite(e.amount)&&e.amount>=0&&e.amount<=1e12));
}
function changes(prior,next,at=Date.now()){
 if(!prior||!next||!bounded(at))return [];
 const out=[];
 for(const [key,kind] of arrays){
  const rows=s=>new Map((Array.isArray(s[key])?s[key]:[]).filter(v=>v&&typeof v.id==='string'&&v.id.length<=100).map(v=>[v.id,v]));
  const a=rows(prior),b=rows(next);
  const stamp=v=>kind==='transaction'?[v.type,v.date,v.amount,v.category,v.party,v.reference,v.note,v.method,v.walletId,v.transferId,...(Array.isArray(v.marketItems)?v.marketItems.map(x=>[x.name,x.qty,x.price]):[])]
   :kind==='transfer'?[v.fromId,v.toId,v.date,v.amount,v.received,v.fee,v.note,v.fromCurrency,v.toCurrency]:[v.name,v.openingBalance,v.kind];
  const event=(action,r)=>({at,kind,action,on:dateOk(r.date)?r.date:'',code:/^[A-Z]{3}$/.test(String(r.currency||r.fromCurrency||''))?r.currency||r.fromCurrency:'',
   amount:typeof r.amount==='number'&&Number.isFinite(r.amount)&&r.amount>=0&&r.amount<=1e12?r.amount:null});
  for(const [id,r] of a)if(!b.has(id))out.push(event('remove',r));
  for(const [id,r] of b){const old=a.get(id);if(!old)out.push(event('add',r));else if(JSON.stringify(stamp(old))!==JSON.stringify(stamp(r)))out.push(event('edit',r));}
 }
 return out;
}
if(typeof module==='object'&&module.exports){module.exports={changes,validEvents};return;}
const hub=window.Hisab15;if(!hub)return;
const {t,esc}=hub;
const read=()=>{const r=hub.db(KEY,[]);return validEvents(r)?r:[];};
function record(prior,next){
 try{
  const parsed=typeof prior==='string'?JSON.parse(prior):prior||{},now=Date.now(),entries=changes(parsed,next,now);
  if(entries.length)hub.save(KEY,[...entries.reverse(),...read().filter(e=>now-e.at<=AGE)].slice(0,LIMIT));
 }catch{} // Do not block a completed financial save if the optional history cannot save.
}
window.HisabAudit23={validEvents}; // Preserve backup validation without adding invisible background audit records.
hub.register({id:'audithistory',title:['কী বদলেছে','Change history'],summary:['লেনদেন, ট্রান্সফার ও ওয়ালেটের সাম্প্রতিক পরিবর্তন।','Recent changes to transactions, transfers and wallets.'],noMonth:true,mount(host,c){
 const kinds={transaction:['লেনদেন','Transaction'],transfer:['ট্রান্সফার','Transfer'],wallet:['ওয়ালেট','Wallet']};
 const labels={add:['যোগ','Added'],edit:['সম্পাদনা','Edited'],remove:['সরানো','Removed']};
 const rows=read();
 const fmt=new Intl.DateTimeFormat(document.documentElement.lang==='en'?'en-GB':'bn-BD',{dateStyle:'medium',timeStyle:'short'});
 host.innerHTML='<section class="hp20-card hp27-start"><p>'+esc(t('এই আপডেটের পর নতুন সেভগুলো এখানে দেখা যাবে। নোট, নাম, রসিদ বা পাসওয়ার্ড রাখা হয় না।','Shows recent changes saved since this update. No notes, names, receipt images or passwords are kept.'))+'</p>'+
 (rows.length?'<ul class="hp27-list">'+rows.map(x=>'<li><div><b>'+esc(t(...labels[x.action])+' · '+t(...kinds[x.kind]))+'</b><small>'+esc(fmt.format(new Date(x.at))+(x.on?' · '+x.on:'')+(x.amount!==null&&x.code?' · '+c.money(x.amount,x.code):''))+'</small></div></li>').join('')+'</ul>':
  '<p class="hp20-note">'+esc(t('এখনো কোনো নতুন পরিবর্তন নেই।','No changes have been recorded yet.'))+'</p>')+'</section>';
}});
})();
