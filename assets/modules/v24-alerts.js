/* Hisab Pro 019: one finance alert list and an opt-in, read-only reminder status panel. */
(() => {
 'use strict';
 const app=window.HisabProAPI,hook=window.HisabProV17;
 if(!app||!hook)return;
 const t=(bn,en)=>window.HisabLanguage14?.t?.(bn,en)??bn;
 const esc=str=>String(str??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const A=x=>Array.isArray(x)?x:[];
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const validDate=d=>typeof d==='string'&&/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d)&&
   Number.isFinite(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
 const nat=x=>Number.isInteger(x)&&x>=0?x:null;
 const locale=()=>t('bn-BD','en-GB');
 const num=(x)=>new Intl.NumberFormat(locale(),{maximumFractionDigits:2}).format(x);
 const asDate=d=>validDate(d)?new Intl.DateTimeFormat(locale(),{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z')):'';
 const hub=()=>window.Hisab15;
 const readScoped=(k,fallback)=>{try{return hub()?.db(k,fallback)??fallback;}catch{return fallback;}};
 const readLegacy=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??fallback;}catch{return fallback;}};
 const plainCode=x=>typeof x==='string'&&/^[A-Z]{3}$/.test(x)?x:'SAR';
 const money=(x,c)=>num(x)+' '+plainCode(c);
 function finance(state,today,amounts){
   state=obj(state);
   if(!validDate(today))return {due:[],budget:null,count:0,currency:plainCode(state.profile?.currency)};
   const month=today.slice(0,7),day=Number(today.slice(8)),[y,m]=month.split('-').map(Number),last=new Date(Date.UTC(y,m,0)).getUTCDate();
   const seen=new Set(),due=[];
   for(const b of A(state.bills)){
     const rid=typeof b?.id==='string'?b.id:'',configured=Number(b?.dueDay);
     const amount=Number(b?.amount);
     if(!b||!Number.isInteger(configured)||configured<1||configured>31||!Number.isFinite(amount)||amount<=0||
        A(b.paidMonths).includes(month)||(rid&&seen.has(rid)))continue;
     const date=Math.min(last,configured);
     if(date>day)continue;
     if(rid)seen.add(rid);
     due.push({name:String(b.name||'').slice(0,120),amount,date:month+'-'+String(date).padStart(2,'0')});
   }
   due.sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name));
   // The monthly override, including an explicit zero, takes precedence as in Budget.
   const byMonth=obj(state.budgets), setting=Number(own(byMonth,month)?byMonth[month]:state.profile?.monthlyBudget);
   const spend=Number(obj(amounts).expenses);
   const budget=Number.isFinite(setting)&&setting>0&&Number.isFinite(spend)&&spend>=setting*.8?{limit:setting,spent:spend,stage:spend>setting?'over':spend>=setting?'full':'near',over:Math.round(Math.max(0,spend-setting)*100)/100}:null;
   return {due,budget,currency:plainCode(state.profile?.currency),count:due.length+(budget?1:0)};
 }
 function currentFinance(){
   try{
     const now=String(app.todayDate?.()||''), m=now.slice(0,7);
     return finance(app.state?.(),now,app.totals?.(m));
   }catch{return finance();}
 }
 const domain={
   bills:{bridge:'HisabBill15',labels:['বিল রিমাইন্ডার','Bill reminders'],route:'bills',legacy:'bills'},
   attendance:{bridge:'HisabAttendance16Native',labels:['অটো হাজিরা','Automatic attendance'],route:'autoattendance',legacy:'attendance'},
   prayer:{bridge:'HisabPrayer14',labels:['নামাজের অ্যালার্ম','Prayer alarms'],legacy:'prayer'},
   alarms:{bridge:'HisabAlarm16',labels:['নিজস্ব অ্যালার্ম','Personal alarms'],route:'alarms',legacy:'settings'}
 };
 function readStatus(key){
   const bridge=window[domain[key].bridge];
   if(typeof bridge?.status!=='function')return {mode:'unavailable',reply:{}};
   try{
     let out=bridge.status();
     if(typeof out==='string'){if(out.length>200000)return {mode:'unknown',reply:{}};out=JSON.parse(out);}
     out=obj(out);
     // HisabPrayer14 status historically has no ok field on success, but returns boolean permissions.
     const valid=key==='prayer'?out.ok!==false&&typeof out.exact==='boolean'&&typeof out.notifications==='boolean':out.ok===true;
     return valid?{mode:'android',reply:out}:{mode:'unknown',reply:{}};
   }catch{return {mode:'unknown',reply:{}};}
 }
 const prayers=['Fajr','Dhuhr','Asr','Maghrib','Isha'];
 function snapshots(day){
   const bill=Object.values(obj(readScoped('billReminders',{}))).filter(b=>validDate(b?.date)&&b.date>=day);
   const wanted=obj(readScoped('attendance16Settings',{}));
   const p=obj(readLegacy('hisab-pro-prayer-settings-v16',{}));
   const prayerCount=Array.isArray(p.enabledPrayers)?new Set(p.enabledPrayers.filter(x=>prayers.includes(x))).size:p.enabled===true?5:0;
   const billNative=bill.filter(b=>b.native===true).length;
   const out={};
   for(const id of Object.keys(domain))out[id]=readStatus(id);
   return {billCount:bill.length,billNative,attendanceWanted:wanted.enabled===true,prayerCount,devices:out};
 }
 function wordsFor(s){
   const result={};
   const isNative=x=>x.mode==='android';
   const commonMode=(r,id)=>r.mode==='unknown'?t('ফোনের স্ট্যাটাস পড়া যায়নি।','Could not read the phone’s status.'):
     id==='bills'?t('এখানে শুধু অ্যাপের ভেতরের রিমাইন্ডার দেখা যায়।','Only in-app reminders are visible here.'):
     t('Android সংযোগ পাওয়া যায়নি। ফোনের নোটিফিকেশন যাচাই করা যায়নি।','The Android connection is unavailable. Phone alerts cannot be verified here.');
   const notification=v=>v===true?t('নোটিফিকেশন অনুমতি চালু।','Notifications are allowed.'):
     v===false?t('নোটিফিকেশন বন্ধ বা চ্যানেল বন্ধ।','Notifications or the channel are off.'):t('নোটিফিকেশন অনুমতি যাচাই হয়নি।','Notification permission could not be verified.');
   const exact=v=>v===true?t('সময়মতো অ্যালার্মের অনুমতি চালু।','Exact alarms are allowed.'):
     v===false?t('সময়মতো অ্যালার্মের অনুমতি বন্ধ।','Exact alarms are not allowed.'):t('অ্যালার্ম অনুমতি যাচাই হয়নি।','Alarm permission could not be verified.');
   for(const [id,r] of Object.entries(s.devices)){
     const known=isNative(r),v=r.reply,lines=[];
     const actions=[];
     if(!known)lines.push(commonMode(r,id));
     if(id==='bills'){
       lines.push(s.billCount?t('আজ বা পরে সেভ করা বিল রিমাইন্ডার: ','Bill reminders saved for today or later: ')+num(s.billCount):t('আজ বা পরে সেভ করা বিল রিমাইন্ডার নেই।','No bill reminders are saved for today or later.'));
       if(known){
         lines.push(notification(v.notifications),t('ফোনে পৌঁছানো বা ঠিক কোন মিনিটে দেখাবে, এই তালিকা তা বলে না।','This list does not verify delivery or the exact notification time.'));
         if(s.billNative>0)lines.push(t('Android-এর জন্য সেভ করা পছন্দ: ','Saved Android reminder preferences: ')+num(s.billNative));
         if(v.notifications===false)actions.push('bill-notifications');
       }
     }else if(id==='attendance'){
       if(!s.attendanceWanted&&!known)lines.push(t('অ্যাপে অটো হাজিরা পছন্দ বন্ধ।','Automatic attendance is off in the app.'));
       if(!known&&s.attendanceWanted)lines.push(t('অ্যাপে অটো হাজিরা চালু। ফোনে আলাদা স্ট্যাটাস পাওয়া যায়নি।','Automatic attendance is enabled in the app. Device status is unavailable.'));
       if(known){
         lines.push(v.enabled===true?t('Android-এ অটো হাজিরার সূচি চালু।','An automatic attendance schedule is enabled on Android.'):
           v.enabled===false?t('Android-এ অটো হাজিরার সূচি বন্ধ।','The automatic attendance schedule is off on Android.'):
           t('Android-এর হাজিরার সূচি যাচাই হয়নি।','The Android attendance schedule could not be verified.'));
         if(v.enabled===true&&validDate(v.next))lines.push(t('পরের যোগ্য দিন: ','Next eligible date: ')+asDate(v.next));
         if(s.attendanceWanted!==v.enabled&&typeof v.enabled==='boolean')
           lines.push(t('অ্যাপ ও ফোনের সেটিংস মিলছে না। অটো হাজিরা খুলে দেখুন।','The app and Android settings differ. Check Automatic attendance.'));
         lines.push(notification(v.notifications));
         if(v.notifications===false)actions.push('attendance-notifications');
       }
     }else if(id==='prayer'){
       lines.push(s.prayerCount?t('অ্যাপে অ্যালার্মের জন্য বেছে নেওয়া ওয়াক্ত: ','Prayers selected in the app: ')+num(s.prayerCount):
         t('অ্যাপে কোনো ওয়াক্ত বেছে নেওয়া হয়নি।','No prayers are selected in the app.'));
       if(known){
         lines.push(notification(v.notifications),exact(v.exact));
         if(nat(v.scheduled)!==null)lines.push(t('Android যে অ্যালার্ম এন্ট্রি জানাচ্ছে: ','Alarm entries reported by Android: ')+num(v.scheduled));
         if(v.notifications===false||v.exact===false)actions.push('prayer-permissions');
       }
     }else if(id==='alarms'&&known){
       lines.push(notification(v.notifications),exact(v.exact));
       if(Array.isArray(v.alarms)){
         const scheduled=v.alarms.filter(a=>a?.enabled===true&&a.status==='scheduled').length,
            blocked=v.alarms.filter(a=>a?.enabled===true&&a.status==='blocked').length;
         lines.push(t('Android-এ নির্ধারিত হিসেবে দেখাচ্ছে: ','Listed as scheduled by Android: ')+num(scheduled));
         if(blocked)lines.push(t('অনুমতির কারণে আটকে আছে: ','Blocked by permissions: ')+num(blocked));
       }else lines.push(t('সেভ করা অ্যালার্মের তালিকা যাচাই হয়নি।','The saved alarm list could not be verified.'));
       if(v.notifications===false)actions.push('alarm-notifications');
       if(v.exact===false)actions.push('alarm-exact');
     }
     result[id]={lines,actions};
   }
   return result;
 }
 const caption=t.bind(null,'নোটিফিকেশন ও স্ট্যাটাস','Alerts & status');
 const permissions={
   'bill-notifications':{key:'bills',method:'permission',label:['বিলের নোটিফিকেশন সেটিংস','Bill notification settings']},
   'attendance-notifications':{key:'attendance',method:'permission',label:['হাজিরার নোটিফিকেশন সেটিংস','Attendance notification settings']},
   'prayer-permissions':{key:'prayer',method:'openPermissions',label:['নামাজের অ্যালার্মের অনুমতি','Prayer alarm permissions']},
   'alarm-notifications':{key:'alarms',method:'permission',arg:'notifications',label:['অ্যালার্মের নোটিফিকেশন সেটিংস','Alarm notification settings']},
   'alarm-exact':{key:'alarms',method:'permission',arg:'exact',label:['সময়মতো অ্যালার্মের অনুমতি','Exact alarm settings']}
 };
 const toolLabels={
   bills:['বিল ক্যালেন্ডার','Bill calendar'], attendance:['অটো হাজিরা খুলুন','Open automatic attendance'],
   prayer:['নামাজের অ্যালার্ম খুলুন','Open prayer alarms'], alarms:['নিজস্ব অ্যালার্ম খুলুন','Open personal alarms'],
   currentBills:['চলতি মাসের বিল খুলুন','Open this month’s bills'],budget:['চলতি মাসের বাজেট খুলুন','Open this month’s budget']
 };
 const button=(attr,id,label)=>'<button type="button" class="hp24-alert-btn" '+attr+'="'+esc(id)+'">'+esc(label)+'</button>';
 function openTool(key){
   const item=key==='currentBills'?domain.bills:key==='budget'?{legacy:'budget'}:domain[key];
   if(!item)return;
   if(key==='currentBills'||key==='budget'){
     const today=String(app.todayDate?.()||''),ui=app.ui?.();
     if(ui&&validDate(today))ui.month=today.slice(0,7);
   }
   app.closeModal?.();
   const registry=hub();
   const listed=typeof registry?.listFeatures==='function'?registry.listFeatures():null;
   if(item.route&&typeof registry?.open==='function'&&(!Array.isArray(listed)||listed.some(f=>f?.id===item.route))){
     registry.open(item.route);
   }else if(item.legacy)app.navigate?.(item.legacy);
 }
 function hasPermissionAction(a){
   const p=permissions[a];return !!p&&typeof window[domain[p.key].bridge]?.[p.method]==='function';
 }
 function performPermission(a){
   if(!hasPermissionAction(a))return;
   const p=permissions[a],b=window[domain[p.key].bridge];
   try{if(p.arg)b[p.method](p.arg);else b[p.method]();}catch{}
 }
 function diagnosticMarkup(){
   const day=String(app.todayDate?.()||''),state=wordsFor(snapshots(day));
   return '<div class="hp24-alert-actions">'+button('data-hp24-refresh','read',t('স্ট্যাটাস আবার দেখুন','Check status again'))+'</div>'+
      Object.keys(domain).map(id=>{
        const {lines,actions}=state[id];
        const btns=actions.filter(hasPermissionAction).map(a=>button('data-hp24-permission',a,t(...permissions[a].label))).join('');
        return '<article class="hp24-alert-card"><h4>'+esc(t(...domain[id].labels))+'</h4><ul>'+
          lines.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><div class="hp24-alert-actions">'+
          button('data-hp24-tool',id,t(...toolLabels[id]))+btns+'</div></article>';
      }).join('');
 }
 function listMarkup(f){
   const bills=f.due.slice(0,24).map(b=>'<li><span><strong>'+esc(b.name||t('মাসিক বিল','Monthly bill'))+'</strong><small>'+
        esc(t('বাকি · ','Unpaid · ')+asDate(b.date))+'</small></span><strong>'+esc(money(b.amount,f.currency))+'</strong></li>').join('');
   const more=f.due.length>24?'<p class="hp24-alert-note">'+esc(t('আরও বাকি বিল: ','More due bills: ')+num(f.due.length-24))+'</p>':'';
   const budget=f.budget?'<article class="hp24-alert-card"><h4>'+esc(f.budget.stage==='over'?t('চলতি মাসের বাজেট ছাড়িয়েছে','This month is over budget'):f.budget.stage==='full'?t('বাজেটের সীমা ছুঁয়েছে','Budget limit reached'):t('বাজেটের ৮০% বা বেশি ব্যবহার হয়েছে','At least 80% of the budget used'))+'</h4><p>'+
        esc(f.budget.stage==='over'?t('সীমার চেয়ে বেশি খরচ: ','Spending above budget: ')+money(f.budget.over,f.currency):money(f.budget.spent,f.currency)+' / '+money(f.budget.limit,f.currency))+'</p><div class="hp24-alert-actions">'+
        button('data-hp24-tool','budget',t(...toolLabels.budget))+'</div></article>':'';
   return '<section class="hp24-alert-list"><h3>'+esc(t('হিসাবের সতর্কতা','Finance alerts'))+'</h3><p class="hp24-alert-note">'+
     esc(t('এই তালিকা বাকি বিল ও বাজেট দেখায়; এটি ফোনে আসা নোটিফিকেশনের ইতিহাস নয়।','See outstanding bills and budget alerts here. This is not your phone’s notification history.'))+'</p>'+
       (bills?'<article class="hp24-alert-card"><h4>'+esc(t('আজ বা আগে দেওয়ার কথা','Due today or earlier'))+'</h4><ul class="hp24-alert-bills">'+bills+'</ul>'+more+
         '<div class="hp24-alert-actions">'+button('data-hp24-tool','currentBills',t(...toolLabels.currentBills))+'</div></article>':'')+
       budget+(f.count?'':'<p class="hp24-alert-empty">'+esc(t('এই মুহূর্তে বাকি বিলের বা বাজেটের সতর্কতা নেই।','No due bill or budget alert right now.'))+'</p>')+
       '</section>';
 }
 function setBadge(){
   const badge=document.getElementById('notification-badge');
   if(!badge)return;
   const count=currentFinance().count;
   badge.textContent=num(count);badge.hidden=count===0;
   badge.setAttribute('aria-hidden','true');
   const control=badge.closest('button[data-action="notifications"]');
   if(control){
     control.title=caption();
     control.setAttribute('aria-label',caption()+(count?' · '+num(count)+' '+t('হিসাবের সতর্কতা','finance alerts'):''));
   }
 }
 function enhance(){
   if(app.ui?.()?.modal?.kind!=='notifications')return;
   const modal=document.querySelector('#modal-root .modal-box[role="dialog"]'),head=modal?.querySelector('.modal-head');
   if(!head||modal.querySelector('.hp24-alert-body'))return;
   const label=head.querySelector('h2');
   if(label){label.textContent=caption();label.tabIndex=-1;}
   modal.setAttribute('aria-label',caption());
   while(head.nextSibling)head.nextSibling.remove();
   const body=document.createElement('div');
   body.className='hp24-alert-body';body.setAttribute('data-hisab15','');
   body.innerHTML=listMarkup(currentFinance())+'<details class="hp24-alert-details"><summary>'+esc(t('ফোনের অনুমতি ও অ্যালার্ম স্ট্যাটাস','Phone permissions & alarm status'))+'</summary><p class="hp24-alert-note">'+
     esc(t('এখানে ফোন কী স্ট্যাটাস জানাচ্ছে তা দেখবেন; কোনো অ্যালার্ম বা রিমাইন্ডার বদলানো হবে না।','See what your phone reports without changing any alarms or reminders.'))+
     '</p><div class="hp24-alert-diagnostics"></div><p class="hp24-alert-note">'+
     esc(t('অ্যালার্ম বাজা বা নোটিফিকেশন পৌঁছানোর প্রমাণ হিসেবে এই স্ট্যাটাস ব্যবহার করবেন না।','Status is not proof that an alarm rang or a notification was delivered.'))+'</p></details>';
   modal.append(body);
   const detail=body.querySelector('details'),out=body.querySelector('.hp24-alert-diagnostics');
   const render=()=>{if(detail.open)out.innerHTML=diagnosticMarkup();};
   detail.addEventListener('toggle',()=>{if(detail.open&&!out.firstElementChild)render();});
   body.addEventListener('click',event=>{
     const b=event.target.closest?.('button[data-hp24-tool], button[data-hp24-permission],button[data-hp24-refresh]');
     if(!b)return;
     if(b.hasAttribute('data-hp24-tool'))openTool(b.dataset.hp24Tool);
     else if(b.hasAttribute('data-hp24-permission'))performPermission(b.dataset.hp24Permission);
     else{
       render();
       out.querySelector('button[data-hp24-refresh]')?.focus({preventScroll:true});
     }
   });
   label?.focus({preventScroll:true});
 }
 const modalRoot=document.getElementById('modal-root');
 // Observe the dialog mount only. Native diagnostics are not fetched until the user expands the panel.
 if(modalRoot&&typeof MutationObserver==='function')new MutationObserver(enhance).observe(modalRoot,{childList:true});
 // Fallback for an older WebView without MutationObserver.
 else document.addEventListener('click',e=>{
   if(e.target.closest?.('button[data-action="notifications"]'))Promise.resolve().then(enhance);
 },true);
 const before=hook.onRender;
 hook.onRender=function(...args){const out=before?.apply(this,args);setBadge();return out;};
})();
