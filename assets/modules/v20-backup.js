/* Offline snapshot preview, validation and reversible local restore. */
(() => {
'use strict';
const hub=window.Hisab15;if(!hub)return;
const CORE='hisab-pro-data-v1',UNDO='hisab-pro-015:before-restore', VERSION=2;
const MAX=4200000;
const KEYS=['rent.v1','salaryReceipts','paydayPlan','remit','managedBills','attendance16Days'];
const states=['present','half','absent','leave'],txTypes=['income','expense','saving-in','saving-out'];
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const date=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const month=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const finite=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
function fail(code){throw Error(code);}
function clean(value,depth=0,budget={n:0}){
 if(++budget.n>450000||depth>18)fail('complex');
 if(value===null||typeof value==='boolean')return;
 if(typeof value==='number'){if(!Number.isFinite(value))fail('format');return;}
 if(typeof value==='string'){if(value.length>14000)fail('format');return;}
 if(Array.isArray(value)){if(value.length>5000)fail('complex');for(const v of value)clean(v,depth+1,budget);return;}
 if(!plain(value))fail('format');
 for(const [k,v] of Object.entries(value)){
  if(k==='__proto__'||k==='constructor'||k==='prototype'||k.length>120)fail('format');
  clean(v,depth+1,budget);
 }
}
function coreOK(f){
 if(!plain(f)||f.version!==1||!Array.isArray(f.transactions)||!Array.isArray(f.attendance))fail('format');
 if(f.transactions.some(x=>!plain(x)||!date(x.date)||!txTypes.includes(x.type)||!finite(x.amount)))fail('transactions');
 if(f.attendance.some(x=>!plain(x)||!date(x.date)||!states.includes(x.status)))fail('attendance');
 if(f.wallets!==undefined&&(!Array.isArray(f.wallets)||f.wallets.some(x=>!plain(x)||typeof x.id!=='string'||typeof x.name!=='string')))fail('wallets');
 for(const k of ['bills','debts','jobs','salaryAdvances','businessInvoices','remittances','recurringRules']){
  if(f[k]!==undefined&&(!Array.isArray(f[k])||f[k].some(x=>!plain(x))))fail('format');
 }
 clean(f);
}
function modulesOK(m){
 if(!plain(m)||Object.keys(m).some(k=>!KEYS.includes(k)))fail('format');
 clean(m);
 const duty=m.attendance16Days;
 if(duty!==undefined&&(!plain(duty)||!plain(duty.records)||!plain(duty.suppressed)||Object.entries(duty.records).some(([d,r])=>!date(d)||!plain(r)||!finite(r.hours)||!finite(r.rate)||!['present','off','absent','leave','half'].includes(r.status))||Object.entries(duty.suppressed).some(([d,v])=>!date(d)||v!==true)))fail('format');
 const r=m['rent.v1'];
 if(r!==undefined&&window.HisabRent15?.validate&&!window.HisabRent15.validate(r))fail('rent');
 if(m.salaryReceipts!==undefined&&(!Array.isArray(m.salaryReceipts)||m.salaryReceipts.some(x=>!plain(x)||!month(x.month)||!date(x.date)||!finite(x.amount))))fail('format');
 if(m.remit!==undefined&&(!plain(m.remit)||!Array.isArray(m.remit.entries)||m.remit.entries.some(x=>!plain(x)||!date(x.date)||!Number.isSafeInteger(x.send)||x.send<=0||!Number.isSafeInteger(x.fee)||x.fee<0||!Number.isSafeInteger(x.receive)||x.receive<=0)))fail('format');
 if(r!==undefined){
  if(!plain(r)||r.v!==1||!Array.isArray(r.residents)||!plain(r.ledger)||r.residents.some(p=>!plain(p)||typeof p.name!=='string'||typeof p.id!=='string'))fail('rent');
  for(const [key,people] of Object.entries(r.ledger)){
   if(!month(key)||!plain(people))fail('rent');
   for(const row of Object.values(people)){
    if(!plain(row)||!finite(row.rent)||!finite(row.extra)||!Array.isArray(row.payments)||row.payments.some(p=>!plain(p)||!finite(p.amount)||!date(p.date)))fail('rent');
   }
  }
 }
}
function parse(s){
 if(typeof s!=='string'||new TextEncoder().encode(s).length>MAX)fail('size');
 const value=JSON.parse(s);
 if(value?.app==='Hisab Pro'&&value.version===1){coreOK(value);return {old:true,core:value,modules:{}};}
 if(value?.app!=='Hisab Pro' || value.version!==VERSION || value.scope!=='local-finance')fail('format');
 coreOK(value.core);modulesOK(value.modules);
 return {old:false,core:value.core,modules:value.modules};
}
function snapshot(){
 const core=JSON.parse(JSON.stringify(window.HisabProAPI.state()));
 coreOK(core);
 const modules={};
 for(const k of KEYS){const x=localStorage.getItem(hub.prefix+k);if(x!==null)modules[k]=JSON.parse(x);}
 modulesOK(modules);
 return {app:'Hisab Pro',version:VERSION,scope:'local-finance',exportedAt:new Date().toISOString(),core,modules};
}
function writeRestore(source,persistUndo){
 const core={...source.core};delete core.app;delete core.exportedAt;
 const updates=[[CORE,JSON.stringify(core)]];
 if(!source.old)for(const k of KEYS)updates.push([hub.prefix+k,own(source.modules,k)?JSON.stringify(source.modules[k]):null]);
 const dutySettings=localStorage.getItem(hub.prefix+'attendance16Settings');
 if(dutySettings!==null)updates.push([hub.prefix+'attendance16Settings',JSON.stringify({...JSON.parse(dutySettings),enabled:false})]);
 updates.push([hub.prefix+'billReminders',null]);
 if(persistUndo)updates.unshift([UNDO,JSON.stringify(snapshot())]);
 const stash=updates.map(([k])=>[k,localStorage.getItem(k)]);
 const done=[];
 try{
  for(const [k,val] of updates){if(val===null)localStorage.removeItem(k);else localStorage.setItem(k,val);done.push(k);}
 }catch(e){
  for(const key of done){localStorage.removeItem(key);}
  for(const key of done){const val=stash.find(([k])=>k===key)[1];if(val!==null)localStorage.setItem(key,val);}
  throw e;
 }
}
function download(data,file){
 const json=JSON.stringify(data,null,2);
 if(window.HisabProNative?.saveBackup){window.HisabProNative.saveBackup(json,file);return;}
 const url=URL.createObjectURL(new Blob([json],{type:'application/json;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=file;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
hub.register({id:'backup',title:['ব্যাকআপ ও রিস্টোর প্রিভিউ','Backup & restore preview'],summary:['পুরোনো হিসাব বদলানোর আগে ফাইলের সারাংশ দেখুন','Review the backup before replacing your records'],noMonth:true,mount(container,c){
 const {t,esc,today}=c;
 let source=null,baseName='';
 container.innerHTML='<section class="hp20-card"><h2>'+t('এই ফোনের ব্যাকআপ','Back up this device')+'</h2><p>'+t('ফাইলে পুরোনো হিসাব, মেস, অটো হাজিরা, বেতন-পাওনা ও রেমিট্যান্স থাকবে। PIN, লোকেশন বা চালু রিমাইন্ডার থাকবে না। রিস্টোরের পর অটো হাজিরা আবার চালু করতে হবে।','Includes existing accounts, shared rent, auto attendance, pay reconciliation and remittances. Excludes PIN, location and active reminders. Re-enable automatic attendance after a restore.')+'</p><div class="hp20-actions"><button type="button" data-hp20-backup-export>'+t('JSON ব্যাকআপ সেভ করুন','Save JSON backup')+'</button><button type="button" data-hp20-backup-undo hidden>'+t('আগের লোকাল কপি দেখুন','Preview previous local copy')+'</button></div></section>'+
 '<section class="hp20-card"><h2>'+t('রিস্টোরের আগে দেখে নিন','Review before restoring')+'</h2><label>'+t('ব্যাকআপ JSON ফাইল বেছে নিন','Choose a backup JSON file')+'<input type="file" data-hp20-backup-file accept=".json,application/json"></label><div data-hp20-backup-preview></div><p class="hp20-note" data-hp20-backup-status role="status" hidden></p></section>';
 const panel=container.querySelector('[data-hp20-backup-preview]');
 const status=container.querySelector('[data-hp20-backup-status]');
 const say=(value)=>{status.hidden=!value;status.textContent=value;};
 const err=()=>say(t('ব্যাকআপটি খোলা যায়নি, আকার বেশি অথবা তথ্য অসম্পূর্ণ। বর্তমান হিসাব বদলায়নি।','The backup is invalid, incomplete or too large. Your current records were not changed.'));
 const previous=()=>localStorage.getItem(UNDO);
 const undo=container.querySelector('[data-hp20-backup-undo]');
 try{undo.hidden=!previous();}catch{}
 function show(raw,filename){
  source=null;panel.replaceChildren();say('');
  try{source=parse(raw);baseName=filename;}catch{err();return;}
  const r=source.modules['rent.v1'];
  const rents=r?.residents?.length||0,pays=r?Object.values(r.ledger).reduce((n,group)=>n+Object.values(group).reduce((i,row)=>i+row.payments.length,0),0):0;
  const row=(l,n)=>'<li><b>'+esc(l)+':</b> '+esc(n)+'</li>';
  panel.innerHTML='<h3>'+esc(baseName)+'</h3><ul>'+row(t('লেনদেন','Transactions'),source.core.transactions.length)+row(t('হাজিরা','Attendance'),source.core.attendance.length)+row(t('ওয়ালেট','Wallets'),source.core.wallets?.length||0)+(!source.old?row(t('মেসের সদস্য','Residents'),rents)+row(t('মেসের পেমেন্ট','Rent payments'),pays):'')+'</ul><p class="hp20-note">'+(source.old?t('পুরোনো ব্যাকআপ: নতুন মেস ও অন্যান্য Update 015 রেকর্ড একই থাকবে।','Older backup: your new Update 015 records will stay in place.'):t('রিস্টোর করলে ওই ফাইলের পুরোনো ও নতুন হিসাব বর্তমান হিসাবের জায়গা নেবে।','Restoring replaces your current core and Update 015 records with those in this file.'))+
  '</p><label><input type="checkbox" data-hp20-backup-safety checked> '+t('বর্তমান হিসাবের আগের কপি এই ফোনে রাখুন','Keep a local copy of the current records')+'</label><div class="hp20-actions"><button type="button" class="hp20-danger" data-hp20-backup-restore>'+t('এই ফাইল থেকে রিস্টোর করুন','Restore from this file')+'</button></div>';
 }
 container.querySelector('[data-hp20-backup-file]').addEventListener('change',async(ev)=>{
  const file=ev.target.files?.[0];ev.target.value='';if(!file)return;
  source=null;panel.replaceChildren();
  if(file.size>MAX){err();return;}
  try{show(await file.text(),file.name);}catch{err();}
 });
 container.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.matches('[data-hp20-backup-export]')){
   try{download(snapshot(),'Hisab-Pro-016-backup-'+today()+'.json');say(t('ফাইল সেভ করার অপশন খোলা হয়েছে।','The save option was opened.'));}catch{err();}
  }else if(b.matches('[data-hp20-backup-undo]')){
   try{show(previous(),t('রিস্টোরের আগের লোকাল কপি','Local pre-restore copy'));}catch{err();}
  }else if(b.matches('[data-hp20-backup-restore]')&&source){
   if(!window.confirm(t('নিশ্চিত? ফাইলটি বর্তমান হিসাবের জায়গা নেবে।','Confirm: this backup replaces the current records.')))return;
   b.disabled=true;
   try{writeRestore(source,container.querySelector('[data-hp20-backup-safety]').checked);try{window.HisabBill15?.clearAfterRestore?.();window.HisabAttendance16Native?.stopAfterRestore?.();}catch{}location.reload();}
   catch{b.disabled=false;say(t('রিস্টোর হয়নি। স্টোরেজে জায়গা আছে কি দেখুন।','Restore did not complete. Check available storage.'));}
  }
 });
}});
hub.register({id:'privacy',title:['অ্যাপ লক ও স্ক্রিনশট','App lock & screen capture'],summary:['PIN, ফিঙ্গারপ্রিন্ট ও স্ক্রিন ক্যাপচার','PIN, fingerprint and screen capture'],noMonth:true,mount(container,{t}){
 const native=window.HisabPrivacy15;
 container.innerHTML='<section class="hp20-card"><h2>'+t('গোপনীয়তা','Privacy')+'</h2><p>'+t('Android অ্যাপের জন্য PIN সেট করুন। ফোনে সমর্থিত শক্তিশালী বায়োমেট্রিক চালু থাকলে সেটিও ব্যবহার করতে পারবেন। স্ক্রিনশট ও স্ক্রিন রেকর্ডিংও এখানে নিয়ন্ত্রণ করা যাবে। লকটি হিসাবের ফাইল এনক্রিপ্ট করে না।','Set a PIN for the Android app. Use a strong enrolled biometric if supported. You can also control screenshots and screen recordings here. The lock does not encrypt your financial files.')+'</p>'+
 (native?.openSettings?'<div class="hp20-actions"><button type="button" class="hp20-primary">'+t('গোপনীয়তা সেটিংস খুলুন','Open privacy settings')+'</button></div>':'<p class="hp20-note">'+t('স্ক্রিনশট সুরক্ষাসহ এই সেটিংস Update 018 Android APK-তে আছে, ব্রাউজারে নয়।','These settings, including screen capture protection, are in the Update 018 Android APK, not the browser.')+'</p>')+'</section>';
 container.querySelector('button')?.addEventListener('click',()=>{try{native.setLanguage?.(document.documentElement.lang==='en'?'en':'bn');native.openSettings();}catch{}});
}});
})();
