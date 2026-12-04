/* Offline snapshot preview, validation and reversible local restore. */
(() => {
'use strict';
const hub=window.Hisab15;if(!hub)return;
const CORE='hisab-pro-data-v1',UNDO='hisab-pro-015:before-restore', VERSION=2;
const MAX=4200000;
const BASE_KEYS=['rent.v1','salaryReceipts','paydayPlan','remit','managedBills','attendance16Days'];
const EXTRA_KEYS={'split-settle-023':rows=>window.HisabTools23?.validSplits(rows),'tasbih-023':rows=>window.HisabTools23?.checkTasbih(rows),'roza.v1':rows=>window.HisabRoza27?.validate(rows),monthClose23:rows=>window.HisabClose23?.validate(rows),'audit-023':rows=>window.HisabAudit23?.validEvents(rows),'receipts.v1':(rows,core)=>window.HisabReceipt23?.validate(rows,core.transactions)};
const KEYS=[...BASE_KEYS,...Object.keys(EXTRA_KEYS)];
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
function modulesOK(m,core){
 if(!plain(m)||Object.keys(m).some(k=>!KEYS.includes(k)))fail('format');
 clean(m);
 for(const [k,validate] of Object.entries(EXTRA_KEYS))if(own(m,k)&&!validate(m[k],core))fail('format');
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
 coreOK(value.core);modulesOK(value.modules,value.core);
 return {old:false,core:value.core,modules:value.modules};
}
function snapshot(includeReceipts=false){
 const core=JSON.parse(JSON.stringify(window.HisabProAPI.state()));
 coreOK(core);
 const modules={};
 for(const k of KEYS){
  if(k==='receipts.v1'){if(includeReceipts&&window.HisabReceipt23?.snapshot)modules[k]=window.HisabReceipt23.snapshot(core.transactions);continue;}
  const x=localStorage.getItem(hub.prefix+k);if(x!==null)modules[k]=JSON.parse(x);
 }
 modulesOK(modules,core);
 return {app:'Hisab Pro',version:VERSION,scope:'local-finance',exportedAt:new Date().toISOString(),core,modules};
}
function writeRestore(source,persistUndo){
 const core={...source.core};delete core.app;delete core.exportedAt;
 const updates=[[CORE,JSON.stringify(core)]];
 if(!source.old)for(const k of KEYS)if(BASE_KEYS.includes(k)||own(source.modules,k))updates.push([hub.prefix+k,own(source.modules,k)?JSON.stringify(source.modules[k]):null]);
 const dutySettings=localStorage.getItem(hub.prefix+'attendance16Settings');
 if(dutySettings!==null)updates.push([hub.prefix+'attendance16Settings',JSON.stringify({...JSON.parse(dutySettings),enabled:false})]);
 updates.push([hub.prefix+'billReminders',null]);
 if(persistUndo)updates.unshift([UNDO,JSON.stringify(snapshot(own(source.modules,'receipts.v1')))]);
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
const AUTO_PREF='backup-auto-023',AUTO_DATA='backup-auto-data-023';
function localDailyBackup(){
 try{
  const current=hub.db(AUTO_PREF,null);
  const day=window.HisabProAPI?.todayDate?.();
  if(current?.enabled!==true||!date(day)||current.last===day)return false;
  const raw=JSON.stringify(snapshot(false));
  if(new TextEncoder().encode(raw).length>1500000)return false;
  localStorage.setItem(hub.prefix+AUTO_DATA,raw);
  hub.save(AUTO_PREF,{enabled:true,last:day});return true;
 }catch{return false;}
}
document.addEventListener('DOMContentLoaded',()=>{setTimeout(localDailyBackup,1800);},{once:true});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')localDailyBackup();});
hub.register({id:'backup',title:['ব্যাকআপ ও রিস্টোর প্রিভিউ','Backup & restore preview'],summary:['পুরোনো হিসাব বদলানোর আগে ফাইলের সারাংশ দেখুন','Review the backup before replacing your records'],noMonth:true,mount(container,c){
 const {t,esc,today}=c;
 let source=null,baseName='',wrapped=null,attempt=0,busy=false;
 const lock=window.HisabBackupCrypto27, canLock=lock?.available();
 container.innerHTML='<section class="hp20-card"><h2>'+t('এই ফোনের ব্যাকআপ','Back up this device')+'</h2><p>'+t('এই ফাইলে হিসাব, মেস, হাজিরা এবং সমর্থিত নতুন টুলের সেভ করা তথ্য থাকবে। PIN, লোকেশন বা চালু রিমাইন্ডার থাকবে না। রিস্টোরের পর অটো হাজিরা আবার চালু করতে হবে।','Includes your accounts, rent, attendance and supported new tools. Excludes PIN, location and active reminders. Re-enable automatic attendance after a restore.')+'</p><div class="hp20-actions"><button type="button" data-hp20-backup-export>'+t('JSON ব্যাকআপ সেভ করুন','Save JSON backup')+'</button><button type="button" data-hp20-backup-undo hidden>'+t('আগের লোকাল কপি দেখুন','Preview previous local copy')+'</button></div></section>'+
 '<section class="hp20-card"><h2>'+t('রিস্টোরের আগে দেখে নিন','Review before restoring')+'</h2><label>'+t('ব্যাকআপ JSON ফাইল বেছে নিন','Choose a backup JSON file')+'<input type="file" data-hp20-backup-file accept=".json,application/json"></label><div data-hp20-backup-preview></div><p class="hp20-note" data-hp20-backup-status role="status" hidden></p></section>';
 if(canLock){
  container.querySelector('section').insertAdjacentHTML('beforeend','<details class="hp27-backup"><summary>'+t('পাসওয়ার্ড দিয়ে ব্যাকআপ সেভ','Save a password-protected backup')+'</summary><p>'+t('এই পাসওয়ার্ড হারালে ফাইল খোলা যাবে না। অ্যাপের PIN নয়, আলাদা পাসওয়ার্ড দাও।','If you lose this password, the file cannot be opened. Use a password separate from your app PIN.')+'</p><label>'+t('পাসওয়ার্ড (কমপক্ষে ১০ অক্ষর)','Password (at least 10 characters)')+'<input type="password" maxlength="256" autocomplete="new-password" data-hp27-backup-secret></label><label>'+t('আবার পাসওয়ার্ড লেখো','Repeat password')+'<input type="password" maxlength="256" autocomplete="new-password" data-hp27-backup-confirm></label><div class="hp20-actions"><button type="button" data-hp27-backup-lock>'+t('সুরক্ষিত JSON সেভ করো','Save protected JSON')+'</button></div></details>');
 }
 if(window.HisabReceipt23?.snapshot){
  container.querySelector('section').insertAdjacentHTML('beforeend','<label><input type="checkbox" data-hp27-backup-receipts> '+t('রসিদের ছবিও রাখুন (সংবেদনশীল হতে পারে; পাসওয়ার্ড দিয়ে সেভ করাই ভালো)','Include receipt images (may be sensitive; a protected file is recommended)')+'</label>');
 }
 const includeReceipts=()=>container.querySelector('[data-hp27-backup-receipts]')?.checked===true;
 const panel=container.querySelector('[data-hp20-backup-preview]');
 const status=container.querySelector('[data-hp20-backup-status]');
 const say=(value)=>{status.hidden=!value;status.textContent=value;};
 const err=()=>say(t('ব্যাকআপটি খোলা যায়নি, আকার বেশি অথবা তথ্য অসম্পূর্ণ। বর্তমান হিসাব বদলায়নি।','The backup is invalid, incomplete or too large. Your current records were not changed.'));
 const historyKey='backup-health-023';
 const historyNode=document.createElement('details');
 historyNode.className='hp27-backup';container.querySelector('section').append(historyNode);
 const freshHistory=()=>{const a=hub.db(historyKey,[]);return Array.isArray(a)?a.filter(x=>x&&['plain','protected'].includes(x.kind)&&typeof x.on==='string'&&/^20\d{2}-\d{2}-\d{2}T/.test(x.on)).slice(0,8):[];};
 function writeHistory(kind){
  try{hub.save(historyKey,[{kind,on:new Date().toISOString()},...freshHistory()].slice(0,8));drawHealth();}catch{}
 }
 function drawHealth(){
  const values=freshHistory();
  historyNode.innerHTML='<summary>'+t('ব্যাকআপের অবস্থা','Backup status')+'</summary><p>'+t('এখানে সেভের অপশন খোলার সময় দেখা যাবে। ফাইল ফোনে সেভ হয়েছে কি না অ্যাপ যাচাই করে না।','This lists when Save was opened. The app does not verify that the file was saved.')+'</p>'+
   (values.length?'<ol>'+values.map(x=>'<li>'+esc(new Date(x.on).toLocaleString())+' · '+(x.kind==='protected'?t('সুরক্ষিত JSON','Protected JSON'):t('সাধারণ JSON','Plain JSON'))+'</li>').join('')+'</ol>':'<p>'+t('এখনো ব্যাকআপ প্রস্তুত করা হয়নি।','No backup prepared yet.')+'</p>');
 }
 drawHealth();
 const auto=container.querySelector('section');
 auto.insertAdjacentHTML('beforeend','<details class="hp27-backup"><summary>'+t('ফোনে দৈনিক কপি','Daily on-device copy')+'</summary><label><input type="checkbox" data-hp27-auto-pref> '+t('অ্যাপ খোলা হলে দিনে একবার কপি রাখুন','Keep a copy once a day when the app is opened')+'</label><p>'+t('কপি এই অ্যাপের স্টোরেজেই থাকে, রসিদের ছবি ছাড়া। অ্যাপ আনইনস্টল করলে এটি থাকবে না। বাইরে রাখার জন্য সুরক্ষিত ফাইল সেভ করুন।','Stays in this app’s storage without receipt images. Uninstalling removes it. Save a protected file for an independent backup.')+'</p><div class="hp20-actions"><button type="button" data-hp27-auto-preview>'+t('শেষ কপির সারাংশ','Preview latest copy')+'</button></div></details>');
 const autoCheck=auto.querySelector('[data-hp27-auto-pref]');autoCheck.checked=hub.db(AUTO_PREF,{})?.enabled===true;
 autoCheck.addEventListener('change',()=>{
  try{const previous=hub.db(AUTO_PREF,{});hub.save(AUTO_PREF,{enabled:autoCheck.checked,last:previous?.last||''});if(autoCheck.checked)localDailyBackup();}
  catch{autoCheck.checked=!autoCheck.checked;say(t('সেটিং সেভ হয়নি।','Could not save the setting.'));}
 });
 const previous=()=>localStorage.getItem(UNDO);
 const undo=container.querySelector('[data-hp20-backup-undo]');
 try{undo.hidden=!previous();}catch{}
 function show(raw,filename){
  source=null;panel.replaceChildren();say('');
  try{source=parse(raw);baseName=filename;}catch{err();return;}
  const r=source.modules['rent.v1'];
  const rents=r?.residents?.length||0,pays=r?Object.values(r.ledger).reduce((n,group)=>n+Object.values(group).reduce((i,row)=>i+row.payments.length,0),0):0;
  const row=(l,n)=>'<li><b>'+esc(l)+':</b> '+esc(n)+'</li>';
  const receipts=source.modules['receipts.v1'];
  panel.innerHTML='<h3>'+esc(baseName)+'</h3><ul>'+row(t('লেনদেন','Transactions'),source.core.transactions.length)+row(t('হাজিরা','Attendance'),source.core.attendance.length)+row(t('ওয়ালেট','Wallets'),source.core.wallets?.length||0)+(receipts?row(t('রসিদের ছবি','Receipt images'),receipts.items.length):'')+(!source.old?row(t('মেসের সদস্য','Residents'),rents)+row(t('মেসের পেমেন্ট','Rent payments'),pays):'')+'</ul><p class="hp20-note">'+(source.old?t('পুরোনো ব্যাকআপ: নতুন মেস ও অন্যান্য Update 015 রেকর্ড একই থাকবে।','Older backup: your new Update 015 records will stay in place.'):t('ফাইলে থাকা রেকর্ডগুলো ফেরানো হবে। পুরোনো ফাইলে নতুন টুলের তথ্য না থাকলে বর্তমান তথ্য থাকবে।','This restores the records included in this backup. New tools not present in an older backup are kept.'))+
  '</p><label><input type="checkbox" data-hp20-backup-safety checked> '+t('বর্তমান হিসাবের আগের কপি এই ফোনে রাখুন','Keep a local copy of the current records')+'</label><div class="hp20-actions"><button type="button" class="hp20-danger" data-hp20-backup-restore>'+t('এই ফাইল থেকে রিস্টোর করুন','Restore from this file')+'</button></div>';
 }
 container.querySelector('[data-hp20-backup-file]').addEventListener('change',async(ev)=>{
  const file=ev.target.files?.[0];ev.target.value='';if(!file)return;
  source=null;wrapped=null;panel.replaceChildren();
  const current=++attempt;say('');
  if(file.size>(lock?.MAX_ENVELOPE||MAX)){err();return;}
  try{
   const raw=await file.text();if(current!==attempt||!container.isConnected)return;
   const obj=JSON.parse(raw);
   if(obj?.app===lock?.NAME){
    if(!canLock){err();return;}
    lock.inspect(obj);wrapped={obj,filename:file.name};
    panel.innerHTML='<p>'+t('এটি পাসওয়ার্ড দিয়ে সুরক্ষিত। খুলে আগে শুধু সারাংশ দেখো।','This backup is password-protected. Unlock to preview only.')+'</p><label>'+t('ব্যাকআপ পাসওয়ার্ড','Backup password')+'<input type="password" maxlength="256" autocomplete="off" data-hp27-backup-unlock-key></label><div class="hp20-actions"><button type="button" data-hp27-backup-unlock>'+t('খুলো ও প্রিভিউ দেখো','Unlock and preview')+'</button></div>';
   }else show(raw,file.name);
  }catch{if(current===attempt)err();}
 });
 container.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.matches('[data-hp27-backup-lock]')){
   if(busy||!canLock)return;
   const p=container.querySelector('[data-hp27-backup-secret]'),q=container.querySelector('[data-hp27-backup-confirm]');
   const pass=p.value;
   if(!lock.acceptable(pass)||pass!==q.value){say(t('মিলে এমন অন্তত ১০ অক্ষরের পাসওয়ার্ড দাও।','Enter matching passwords of at least 10 characters.'));return;}
   p.value=q.value='';busy=b.disabled=true;
   try{
    const sealed=await lock.wrap(snapshot(includeReceipts()),pass);
    if(container.isConnected){download(sealed,'Hisab-Pro-023-protected-'+today()+'.json');writeHistory('protected');say(t('সুরক্ষিত ফাইল সেভ করার অপশন খোলা হয়েছে।','Opened the option to save the protected backup.'));}
   }catch{if(container.isConnected)err();}finally{busy=b.disabled=false;}
  }else if(b.matches('[data-hp27-backup-unlock]')&&wrapped){
   if(busy||!canLock)return;
   const field=panel.querySelector('[data-hp27-backup-unlock-key]'),password=field.value,active=wrapped,check=attempt;
   field.value='';busy=b.disabled=true;
   try{
    const raw=await lock.unwrap(active.obj,password);
    if(check===attempt&&container.isConnected){wrapped=null;show(raw,active.filename);}
   }catch{if(check===attempt&&container.isConnected)say(t('পাসওয়ার্ড মেলেনি বা ফাইল বদলেছে। কোনো হিসাব বদলায়নি।','Wrong password or modified file. No records were changed.'));}
   finally{busy=b.disabled=false;}
  }else if(b.matches('[data-hp20-backup-export]')){
   try{download(snapshot(includeReceipts()),'Hisab-Pro-023-backup-'+today()+'.json');writeHistory('plain');say(t('ফাইল সেভ করার অপশন খোলা হয়েছে।','The save option was opened.'));}catch{err();}
  }else if(b.matches('[data-hp27-auto-preview]')){
   ++attempt;wrapped=null;
   const raw=localStorage.getItem(hub.prefix+AUTO_DATA);
   if(!raw){say(t('এখনো ফোনে দৈনিক কপি নেই।','There is no daily on-device copy yet.'));return;}
   show(raw,t('ফোনের দৈনিক কপি','Daily on-device copy'));
  }else if(b.matches('[data-hp20-backup-undo]')){
   ++attempt;wrapped=null;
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
