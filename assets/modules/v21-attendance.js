/* Hisab Pro 016: opt-in, date-keyed attendance with Saudi-local schedule. */
(() => {
 'use strict';
 const hub=window.Hisab15, app=window.HisabProAPI, hook=window.HisabProV17;
 if(!hub?.register||!app||!hook)return;
 const SETTINGS='attendance16Settings', LEDGER='attendance16Days';
 const DEFAULT={enabled:false,zone:'Asia/Riyadh',time:'20:00',hours:8,rate:0,offDay:5,notifyOff:false,startDate:'',revision:''};
 const MODES=['present','off','absent','leave','half'];
 const safeObj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
 const A=x=>Array.isArray(x)?x:[];
 const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
 const validDate=s=>typeof s==='string'&&/^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s)&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
 const validMonth=s=>typeof s==='string'&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(s);
 const validTime=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s);
 const safeNumber=(x,min,max)=>Number.isFinite(Number(x))&&x!==''&&x!==null&&Number(x)>=min&&Number(x)<=max?Math.round(Number(x)*100)/100:null;
 const next=(date,d=1)=>new Date(new Date(date+'T12:00:00Z').valueOf()+d*86400000).toISOString().slice(0,10);
 const weekday=date=>new Date(date+'T12:00:00Z').getUTCDay();
 const earnings=(h,r)=>Math.round(Math.round(h*100)*Math.round(r*100)/100)/100;
 const zoneFits=z=>typeof z==='string'&&z.length<=64&&/^[A-Za-z0-9_+./-]+$/.test(z)&&(()=>{try{new Intl.DateTimeFormat('en',{timeZone:z});return true;}catch{return false;}})();
 const formatter=new Map();
 function moment(zone,now=new Date()){
   if(!formatter.has(zone))formatter.set(zone,new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}));
   const parts=Object.fromEntries(formatter.get(zone).formatToParts(now).map(p=>[p.type,p.value]));
   return {date:parts.year+'-'+parts.month+'-'+parts.day,time:parts.hour+':'+parts.minute};
 }
 function readSettings(raw=hub.db(SETTINGS,DEFAULT)){
   const x=safeObj(raw), hours=safeNumber(x.hours,.01,24),rate=safeNumber(x.rate,0,50000),off=Number(x.offDay);
   const revision=typeof x.revision==='string'&&/^[a-zA-Z0-9_.-]{1,90}$/.test(x.revision)?x.revision:'';
   const startDate=validDate(x.startDate)?x.startDate:'';
   return {enabled:x.enabled===true&&hours!==null&&rate!==null&&rate>0&&!!startDate&&!!revision,
     zone:zoneFits(x.zone)?x.zone:DEFAULT.zone,time:validTime(x.time)?x.time:DEFAULT.time,hours:hours??DEFAULT.hours,rate:rate??DEFAULT.rate,
     offDay:Number.isInteger(off)&&off>=-1&&off<=6?off:DEFAULT.offDay,notifyOff:x.notifyOff===true,startDate,revision};
 }
 function cleanRow(key,raw){
   const x=safeObj(raw);
   if(!validDate(key)||!MODES.includes(x.status))return null;
   const status=x.status,work=status==='present'||status==='half';
   const hours=work?safeNumber(x.hours,.01,24):0,rate=work?safeNumber(x.rate,0,50000):0;
   if(hours===null||rate===null)return null;
   return {date:key,status,hours,rate,source:['native','auto','manual'].includes(x.source)?x.source:'manual',
    revision:typeof x.revision==='string'?x.revision.slice(0,90):'',note:String(x.note??'').slice(0,160)};
 }
 function readLedger(raw=hub.db(LEDGER,{})){
   const x=safeObj(raw),records={},suppressed={};
   for(const [day,row] of Object.entries(safeObj(x.records))){const fresh=cleanRow(day,row);if(fresh)records[day]=fresh;}
   for(const [day,value] of Object.entries(safeObj(x.suppressed)))if(validDate(day)&&value===true)suppressed[day]=true;
   return {records,suppressed};
 }
 const manualRows=()=>A(app.state()?.attendance).filter(x=>x&&validDate(x.date));
 const manualDates=rows=>new Set(A(rows).map(x=>x.date).filter(validDate));
 const native=()=>window.HisabAttendance16Native;
 function nativeCall(action){
   try{const r=action(native());return safeObj(typeof r==='string'?JSON.parse(r):r);}
   catch{return {};}
 }
 let desiredSignature='',nativeStatus={},lastAnnounced='',busy=false,renderTimer,editDay='';
 function nConfig(s,d,live,on){
   if(typeof native()?.configure!=='function'||!s.revision)return;
   const through=next(on.date,366);
   const blockedDates=[...new Set([...live,...Object.keys(d.suppressed),...Object.keys(d.records).filter(day=>d.records[day].source==='manual'||d.records[day].source==='native')])]
     .filter(day=>day>=on.date&&day<=through).sort();
   const json=JSON.stringify({...s,blockedDates,lang:hub.t('bn','en')});
   if(desiredSignature!==json){
     nativeStatus=nativeCall(b=>b.configure(json));
     if(nativeStatus.ok===true)desiredSignature=json;
   }
 }
 function buildRows(s,d,live,on,nativeRows=[]){
   const changed=[];
   for(const day of live){
     // A user may later delete a manual record; do not recreate an automatic record silently.
     if(s.enabled&&day>=s.startDate&&day<=on.date&&!own(d.suppressed,day)){d.suppressed[day]=true;changed.push(day);}
   }
   if(!s.enabled)return changed;
   for(const raw of A(nativeRows)){
     if(!raw||raw.revision!==s.revision||!validDate(raw.date)||raw.date<s.startDate||raw.date>on.date||
       (raw.date===on.date&&on.time<s.time)||own(d.suppressed,raw.date)||own(d.records,raw.date)||live.has(raw.date))continue;
     const expected=weekday(raw.date)===s.offDay?'off':'present';
     if(raw.status!==expected)continue;
     const row=cleanRow(raw.date,{...raw,source:'native'});
     if(!row||row.hours!==(expected==='present'?s.hours:0)||row.rate!==(expected==='present'?s.rate:0))continue;
     d.records[row.date]=row;changed.push(row.date);
   }
   const cap=next(on.date,-3652);
   for(let day=s.startDate<cap?cap:s.startDate;day<=on.date;day=next(day)){
     if((day===on.date&&on.time<s.time)||own(d.records,day)||own(d.suppressed,day)||live.has(day))continue;
     const work=weekday(day)!==s.offDay;
     d.records[day]={date:day,status:work?'present':'off',hours:work?s.hours:0,rate:work?s.rate:0,source:'auto',revision:s.revision,note:''};
     changed.push(day);
   }
   return changed;
 }
 function sync({announce=false,nativeSync=true}={}){
   if(busy)return false;busy=true;
   try{
     const settings=readSettings(), ledger=readLedger(),live=manualDates(manualRows()),on=moment(settings.zone);
     let events=[];
     if(settings.enabled&&nativeSync&&typeof native()?.completedSince==='function'){
       const date=settings.startDate<next(on.date,-45)?next(on.date,-45):settings.startDate;
       const response=nativeCall(b=>b.completedSince(date));
       if(response.ok===true){events=A(response.days);nativeStatus={...nativeStatus,...response};}
     }
     const changes=buildRows(settings,ledger,live,on,events);
     if(changes.length)hub.save(LEDGER,ledger);
     if(nativeSync)nConfig(settings,ledger,live,on);
     if(announce&&changes.includes(on.date)&&ledger.records[on.date]?.source==='auto'&&(ledger.records[on.date]?.status==='present'||settings.notifyOff)&&lastAnnounced!==on.date){
       lastAnnounced=on.date;app.toast(ledger.records[on.date].status==='off'?hub.t('আজ সাপ্তাহিক ছুটি হিসেবে সেভ হয়েছে।','Today is saved as a weekly day off.'):hub.t('আজকের অটো হাজিরা সেভ হয়েছে।','Today’s automatic attendance was saved.'));
     }
     return changes.length>0;
   }catch(error){console.warn('Attendance 016 sync',error);return false;}
   finally{busy=false;}
 }
 function summary(month){
   const s=readSettings(),on=moment(s.zone),m=validMonth(month)?month:on.date.slice(0,7), d=readLedger();
   const core=app.state()||{},all=manualRows(),live=manualDates(all),manualDatesPay=new Set();
   const jobs=new Map(A(core.jobs).map(j=>[j.id,j])),p=core.profile||{},manualCurrency=/^[A-Z]{3}$/.test(p.currency||'')?p.currency:'SAR';
   let manualHours=0,manualEarnings=0,autoHours=0,autoEarnings=0,autoDays=0,offDays=0,plannedHours=0,plannedDays=0,temp=0;
   for(const row of all){
     if(!row.date.startsWith(m+'-')||row.date>on.date||!['present','half'].includes(row.status))continue;
     manualDatesPay.add(row.date);
     const j=jobs.get(row.jobId)||p,rate=safeNumber(row.wageOverride,0,1e9)>0?Number(row.wageOverride):safeNumber(j.dailyWage,0,1e9)||0;
     const hrs=safeNumber(row.hours,0,24)||0,ot=safeNumber(row.overtime,0,24)||0;
     manualHours+=hrs+ot;temp+=rate*(row.status==='half'?.5:1)+ot*rate/Math.max(.5,Number(j.workHours)||9)*Math.max(1,Number(j.otMultiplier)||1.5);
   }
   manualEarnings=Math.round(temp*100)/100;
   for(const [day,r] of Object.entries(d.records)){
     if(!day.startsWith(m+'-')||day>on.date||live.has(day)||(d.suppressed[day]&&r.source!=='manual'))continue;
     if(r.status==='off')offDays++;
     if(!['present','half'].includes(r.status))continue;
     autoDays++;autoHours+=r.hours;autoEarnings+=Math.round(earnings(r.hours,r.rate)*100);
   }
   if(s.enabled){
     const first=m+'-01';
     for(let day=first;day.startsWith(m+'-');day=next(day)){
       if(day<s.startDate||day<on.date||(day===on.date&&on.time>=s.time)||weekday(day)===s.offDay||live.has(day)||own(d.records,day)||own(d.suppressed,day))continue;
       plannedDays++;plannedHours+=s.hours;
     }
   }
   const auto=autoEarnings/100;
   return {hours:Math.round((autoHours+manualHours)*100)/100,earnings:Math.round((auto+(manualCurrency==='SAR'?manualEarnings:0))*100)/100,days:autoDays+manualDatesPay.size,
    autoHours:Math.round(autoHours*100)/100,autoEarnings:auto,autoDays,offDays,
    manualHours:Math.round(manualHours*100)/100,manualEarnings,manualCurrency,
    plannedHours:Math.round(plannedHours*100)/100,plannedDays,enabled:s.enabled,zone:s.zone,currency:'SAR'};
 }
 window.HisabAttendance16={summary,sync};
 const labels={present:['উপস্থিত','Present'],off:['ছুটি','Off'],absent:['অনুপস্থিত','Absent'],leave:['ছুটি (ম্যানুয়াল)','Leave'],half:['অর্ধদিবস','Half day']};
 const weekdays=[['রবিবার','Sunday'],['সোমবার','Monday'],['মঙ্গলবার','Tuesday'],['বুধবার','Wednesday'],['বৃহস্পতিবার','Thursday'],['শুক্রবার','Friday'],['শনিবার','Saturday']];
 const dateText=(c,s)=>validDate(s)?new Intl.DateTimeFormat(c.t('bn-BD','en-GB'),{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(s+'T12:00:00Z')):s;
 const opts=(a,value,esc)=>a.map(o=>'<option value="'+esc(o[0])+'" '+(String(o[0])===String(value)?'selected':'')+'>'+esc(o[1])+'</option>').join('');
 const number=(c,n)=>c.money(n,'');
 function draw(container,c){
   const s=readSettings(),d=readLedger(),on=moment(s.zone),m=validMonth(c.month)?c.month:on.date.slice(0,7),tot=summary(m),live=manualDates(manualRows());
   const text=(bn,en)=>c.t(bn,en),esc=c.esc;
   const nativeReady=typeof native()?.configure==='function';
   const actualNative=nativeReady&&!!desiredSignature&&nativeStatus.ok===true;
   let hostZone;try{hostZone=Intl.DateTimeFormat().resolvedOptions().timeZone;}catch{}
   const zones=[['Asia/Riyadh',text('সৌদি আরব · Riyadh','Saudi Arabia · Riyadh')],['Asia/Dhaka',text('বাংলাদেশ · Dhaka','Bangladesh · Dhaka')]];
   if(zoneFits(hostZone)&&!zones.some(x=>x[0]===hostZone))zones.push([hostZone,text('ফোনের সময় · ','Device zone · ')+hostZone]);
   if(!zones.some(x=>x[0]===s.zone))zones.push([s.zone,s.zone]);
   const dayOptions=[...weekdays.map((b,i)=>[i,text(...b)]),[-1,text('সাপ্তাহিক ছুটি নেই','No weekly day off')]];
   const isEdit=validDate(editDay),given=isEdit?d.records[editDay]:null,editStatus=given?.status||'present';
   const dateValue=isEdit?editDay:on.date;
   const items=Object.entries(d.records).filter(([day])=>day.startsWith(m+'-')).sort((a,b)=>b[0].localeCompare(a[0]));
   const ignored=Object.keys(d.suppressed).filter(day=>day.startsWith(m+'-')&&!own(d.records,day)).sort().reverse();
   const notifications=actualNative&&nativeStatus.notifications===true;
   const scheduledStatus=actualNative?(notifications?text('Android-এ দৈনিক অটো হাজিরা ও নোটিফিকেশন প্রস্তুত।','Daily Android attendance and notifications are ready.'):text('Android দৈনিক হাজিরা রাখতে পারবে; নোটিফিকেশনের অনুমতি নেই বা যাচাই হয়নি।','Android can record daily attendance; notification permission is off or unverified.')):
     text('এখন অ্যাপ খোলা বা আবার খোলার সময় বাকি দিন সেভ হবে। বন্ধ অবস্থায় নোটিফিকেশন নিশ্চিত নয়।','Pending days will be saved when the app is open or reopened. Closed-app notifications are not confirmed.');
   const metric=(bn,en,v)=>'<div class="hp20-card"><small>'+text(bn,en)+'</small><br><strong>'+esc(v)+'</strong></div>';
   container.innerHTML='<p class="hp20-note">'+text('এটি তোমার নির্ধারিত হাজিরা, কাজের প্রমাণ নয়। ভুল দিন বদলাতে বা বাদ দিতে পারো। প্রকৃত আয় বা ওয়ালেটে টাকা যোগ হয় না।','Attendance follows your schedule; it is not proof of work. Correct or skip any day. This does not add cash or a ledger income.')+'</p>'+
    '<div class="hp20-grid">'+metric('এই মাসে অটো কাজের দিন','Recorded automatic workdays',number(c,tot.autoDays))+metric('অটো কাজের ঘণ্টা','Automatic hours',number(c,tot.autoHours))+
    metric('হার অনুযায়ী মোট','Estimated earned',c.money(tot.autoEarnings,'SAR'))+metric('অটো ছুটি','Automatic days off',number(c,tot.offDays))+metric('পরিকল্পিত বাকি ঘণ্টা','Scheduled future hours',number(c,tot.plannedHours))+'</div>'+
    '<form class="hp20-card" data-at16="config"><h3>'+text('দৈনিক অটো হাজিরা','Daily automatic attendance')+'</h3><div class="hp20-grid">'+
    '<label>'+text('সময় অঞ্চল','Time zone')+' <select name="zone">'+opts(zones,s.zone,esc)+'</select></label>'+
    '<label>'+text('কাজের ঘণ্টা / দিন','Work hours per day')+' <input type="number" name="hours" min=".01" max="24" step=".01" inputmode="decimal" value="'+esc(s.hours)+'" required></label>'+
    '<label>'+text('ঘণ্টাপ্রতি রেট (SAR)','Rate per hour (SAR)')+' <input type="number" name="rate" min=".01" max="50000" step=".01" inputmode="decimal" value="'+esc(s.rate||'')+'" required></label>'+
    '<label>'+text('সেভ করার স্থানীয় সময়','Local posting time')+' <input type="time" name="time" value="'+esc(s.time)+'" required></label>'+
    '<label>'+text('সাপ্তাহিক ছুটি','Weekly day off')+' <select name="offDay">'+opts(dayOptions,s.offDay,esc)+'</select></label></div>'+
    '<label><input type="checkbox" name="enabled" '+(s.enabled?'checked':'')+'> '+text('সূচি অনুযায়ী অটো সেভ চালু','Automatically save scheduled days')+'</label>'+
    '<label><input type="checkbox" name="notifyOff" '+(s.notifyOff?'checked':'')+'> '+text('সাপ্তাহিক ছুটির নোটিফিকেশন চাই','Notify me on my weekly day off')+'</label>'+
    '<div class="hp20-actions"><button type="submit">'+text('সূচি সেভ','Save schedule')+'</button>'+(s.enabled?'<button type="button" data-at16-action="stop">'+text('অটো সেভ বন্ধ','Turn automatic saving off')+'</button>':'')+'</div>'+
    '<p class="hp20-note" role="status">'+(s.enabled?esc(scheduledStatus):text('বন্ধ আছে। চালু করার আগের কোনো দিন অটো তৈরি হবে না।','Off. Days before opt-in are not created automatically.'))+'</p>'+(s.enabled&&actualNative&&!notifications?'<button type="button" data-at16-action="permission">'+text('নোটিফিকেশন অনুমতি','Allow notifications')+'</button>':'')+'</form>'+
    '<form class="hp20-card" data-at16="day"><h3>'+text('দিন সংশোধন বা বাদ দিন','Edit or skip a day')+'</h3>'+
    '<p class="hp20-note">'+text('পুরোনো হাজিরা এডিটরে হাতে লিখে রাখা দিন আলাদা থাকবে। একই দিনে হাতে লেখা রেকর্ড থাকলে সেটিই আগে দেখানো হয়।','Manual entries in the original attendance editor stay separate. A manual entry takes precedence on the same date.')+'</p>'+
    '<div class="hp20-grid"><label>'+text('তারিখ','Date')+' <input name="date" type="date" value="'+esc(dateValue)+'" required></label>'+
    '<label>'+text('অবস্থা','Status')+' <select name="status">'+opts(MODES.map(x=>[x,text(...labels[x])]),editStatus,esc)+'</select></label>'+
    '<label>'+text('ঘণ্টা','Hours')+' <input name="hours" type="number" min="0" max="24" step=".01" inputmode="decimal" value="'+esc(given?.hours??s.hours)+'"></label>'+
    '<label>'+text('ঘণ্টাপ্রতি SAR','SAR per hour')+' <input name="rate" type="number" min="0" max="50000" step=".01" inputmode="decimal" value="'+esc(given?.rate??s.rate)+'"></label>'+
    '<label>'+text('নোট (ঐচ্ছিক)','Note (optional)')+' <input name="note" maxlength="160" value="'+esc(given?.note||'')+'"></label></div><div class="hp20-actions">'+
    '<button type="submit">'+text('দিন সেভ','Save day')+'</button><button type="button" data-at16-action="skip">'+text('বাদ / আনডু','Skip / undo')+'</button></div></form>'+
    '<section class="hp20-card"><h3>'+text('এই মাসের অটো হাজিরা','This month’s automatic attendance')+'</h3>'+
    (items.length||ignored.length?'<div class="hp20-grid">'+items.map(([date,r])=>{
      const over=live.has(date)||(d.suppressed[date]&&r.source!=='manual');
      return '<article class="hp20-card"><strong>'+esc(dateText(c,date))+'</strong><p>'+text(...labels[r.status])+' · '+esc(number(c,r.hours))+' '+text('ঘণ্টা','hours')+' · '+esc(c.money(earnings(r.hours,r.rate),'SAR'))+'</p>'+
       (over?'<small>'+text('হাতে লেখা হাজিরা এই অটো রেকর্ডকে সরিয়েছে; মোটে যোগ হয়নি।','A manual entry superseded this automatic row; it is not included in the totals.')+'</small>':'')+
       (r.note?'<p>'+esc(r.note)+'</p>':'')+
       '<div class="hp20-actions"><button type="button" data-at16-action="edit" data-at16-date="'+esc(date)+'">'+text('সংশোধন','Edit')+'</button><button type="button" data-at16-action="skip" data-at16-date="'+esc(date)+'">'+text('আনডু','Undo')+'</button></div></article>';
    }).join('')+ignored.map(date=>'<article class="hp20-card"><strong>'+esc(dateText(c,date))+'</strong><p>'+(live.has(date)?text('ম্যানুয়াল হাজিরা আছে','Manual attendance exists'):text('অটো সেভ থেকে বাদ','Excluded from automatic saving'))+'</p><button type="button" data-at16-action="edit" data-at16-date="'+esc(date)+'">'+text('সংশোধন','Edit')+'</button></article>').join('')+'</div>':
     '<p class="hp20-note">'+text('এখনো এই মাসে অটো হাজিরা নেই।','No automatic attendance for this month yet.')+'</p>')+'</section>';
   bind(container,c);
 }
 function bind(container,c){
   const text=(bn,en)=>c.t(bn,en);
   const notice=error=>{console.warn('Attendance 016 storage',error);c.toast(text('সেভ হয়নি। ফোনে স্টোরেজ খালি করে আবার চেষ্টা করো।','Could not save. Free up storage and try again.'));};
   const run=action=>{try{action();}catch(error){notice(error);}};
   const schedule=container.querySelector('[data-at16="config"]'),dayForm=container.querySelector('[data-at16="day"]');
   if(schedule)schedule.addEventListener('submit',event=>{
     event.preventDefault();
     run(()=>{
       const f=new FormData(schedule), zone=String(f.get('zone')||''),time=String(f.get('time')||''),hours=safeNumber(f.get('hours'),.01,24),rate=safeNumber(f.get('rate'),.01,50000),offDay=Number(f.get('offDay')),enabled=f.has('enabled'),notifyOff=f.has('notifyOff');
       if(!zoneFits(zone)||!validTime(time)||hours===null||rate===null||!Number.isInteger(offDay)||offDay< -1||offDay>6){
         c.toast(text('সময়, দৈনিক ঘণ্টা ও রেট ঠিক করে দাও।','Check the time, hours and hourly rate.'));return;
       }
       const old=readSettings();
       if(enabled&&!old.enabled&&!confirm(text('আজ থেকে নির্ধারিত দিনগুলো অটো হাজিরা হিসেবে সেভ হবে। শুক্রবার ডিফল্ট ছুটি। চালু করবে?','Automatically record scheduled attendance from today? Friday is the default day off.')))return;
       sync({announce:false});
       const day=moment(zone).date,ledger=readLedger(),live=manualDates(manualRows());
       const exactly=old.enabled===enabled&&old.zone===zone&&old.time===time&&old.hours===hours&&old.rate===rate&&old.offDay===offDay&&old.notifyOff===notifyOff;
       const reserved=live.has(day)||own(ledger.records,day)||own(ledger.suppressed,day);
       const revision=exactly?old.revision:(enabled||old.revision?c.uid():'');
       const startDate=enabled?(exactly?old.startDate:reserved?next(day):day):old.startDate;
       hub.save(SETTINGS,{enabled,zone,time,hours,rate,offDay,notifyOff,startDate,revision});
       desiredSignature='';sync({announce:false});
       draw(container,c);c.toast(text('হাজিরার সূচি সেভ হয়েছে।','Attendance schedule saved.'));
     });
   });
   if(dayForm)dayForm.addEventListener('submit',event=>{
     event.preventDefault();
     run(()=>{
       const f=new FormData(dayForm),day=String(f.get('date')||''),status=String(f.get('status')||''),s=readSettings();
       if(!validDate(day)||day>moment(s.zone).date||!MODES.includes(status)){
         c.toast(text('আজ বা তার আগের সঠিক দিন দাও।','Choose a valid day no later than today.'));return;
       }
       if(manualDates(manualRows()).has(day)){
         c.toast(text('এই দিনে হাতে লেখা হাজিরা আছে। পুরোনো হাজিরা ক্যালেন্ডার থেকে সংশোধন করো।','This day has manual attendance. Use the original attendance calendar to edit it.'));return;
       }
       const row=cleanRow(day,{status,hours:f.get('hours'),rate:f.get('rate'),source:'manual',note:f.get('note')});
       if(!row){
         c.toast(text('কাজের ঘণ্টা ও ঘণ্টাপ্রতি রেট ঠিক করে দাও।','Check the hours and hourly rate.'));return;
       }
       const ledger=readLedger();ledger.records[day]=row;ledger.suppressed[day]=true;
       hub.save(LEDGER,ledger);editDay=day;desiredSignature='';
       sync({announce:false});
       c.toast(text('দিনটি সেভ হয়েছে।','Attendance day saved.'));draw(container,c);
     });
   });
   for(const button of container.querySelectorAll('[data-at16-action]')){
     button.addEventListener('click',()=>run(()=>{
       const action=button.dataset.at16Action;
       if(action==='stop'){
         sync({announce:false});
         const s=readSettings();hub.save(SETTINGS,{...s,enabled:false});
         desiredSignature='';sync({announce:false});draw(container,c);
         c.toast(text('নতুন অটো হাজিরা বন্ধ। আজ পর্যন্ত সেভ করা রেকর্ড আছে।','Automatic recording is off. Existing records are kept.'));return;
       }
       if(action==='permission'){
         nativeCall(b=>b.permission());return;
       }
       if(action==='edit'&&validDate(button.dataset.at16Date)){
         editDay=button.dataset.at16Date;draw(container,c);
         const form=container.querySelector('[data-at16="day"]');form?.scrollIntoView({block:'nearest'});form?.querySelector('select')?.focus({preventScroll:true});
         return;
       }
       if(action==='skip'){
         const day=button.dataset.at16Date||String(new FormData(dayForm).get('date')||'');
         if(!validDate(day)){c.toast(text('সঠিক তারিখ বেছে নাও।','Choose a valid date.'));return;}
         if(!confirm(text('এই তারিখের অটো হাজিরা বাদ দিলে সেটি আর নিজে থেকে ফিরবে না। হাতে লেখা রেকর্ড অপরিবর্তিত থাকবে।','Skip the automatic entry for this day? It will not be regenerated. Manual attendance is not changed.')))return;
         const d=readLedger();delete d.records[day];d.suppressed[day]=true;
         hub.save(LEDGER,d);editDay=day;desiredSignature='';sync({announce:false});draw(container,c);
         c.toast(text('তারিখটি অটো হাজিরা থেকে বাদ।','This date is excluded from automatic attendance.'));
       }
     }));
   }
 }
 function patchCalendar(){
   if(app.ui()?.view!=='attendance')return;
   const d=readLedger(),live=manualDates(manualRows()),settings=readSettings(),on=moment(settings.zone),root=document.getElementById('app-main');
   if(!root)return;
   for(const tile of root.querySelectorAll('.calendar-square[data-date]')){
     const day=tile.dataset.date,row=d.records[day];
     if(live.has(day)||tile.dataset.at16Calendar===day)continue;
     if(!row&&settings.enabled&&validDate(day)&&day>=settings.startDate&&
       (day>on.date||(day===on.date&&on.time<settings.time))&&weekday(day)===settings.offDay&&!d.suppressed[day]){
       tile.classList.add('is-leave');
       const badge=tile.querySelector('.calendar-status');
       if(badge)badge.textContent=hub.t('ছুটি (সূচি)','Off (scheduled)');
       tile.setAttribute('aria-label',day+' · '+hub.t('নির্ধারিত ছুটি','Scheduled day off'));
       continue;
     }
     if(!row||(d.suppressed[day]&&row.source!=='manual'))continue;
     tile.classList.add(row.status==='present'?'is-present':row.status==='half'?'is-half':row.status==='absent'?'is-absent':'is-leave');
     tile.dataset.at16Calendar=day;
     const status=tile.querySelector('.calendar-status');
     if(status)status.textContent=hub.t(...(row.status==='present'?['অটো হাজিরা','Auto posted']:labels[row.status]));
     tile.setAttribute('aria-label',day+' · '+hub.t(...labels[row.status])+' · '+hub.t('অটো হাজিরা সংশোধন','Edit automatic attendance'));
   }
 }
 hub.db(SETTINGS,DEFAULT);hub.db(LEDGER,{});
 hub.register({id:'autoattendance',title:['অটো হাজিরা','Automatic attendance'],summary:['দৈনিক কাজ, শুক্রবারের ছুটি ও ঘণ্টাপ্রতি SAR হিসাব।','Daily work, weekly rest and hourly SAR earnings.'],glyph:'✓',mount:draw});
 const previous=hook.onRender;
 hook.onRender=function(...args){
   const result=previous?.apply(this,args);
   patchCalendar();
   clearTimeout(renderTimer);
   renderTimer=setTimeout(()=>wake(false),20);
   return result;
 };
 document.addEventListener('click',event=>{
   const button=event.target.closest?.('[data-at16-calendar]');
   if(!button)return;
   event.preventDefault();event.stopImmediatePropagation();
   editDay=button.dataset.at16Calendar;hub.open('autoattendance');
   requestAnimationFrame(()=>document.querySelector('[data-at16="day"]')?.scrollIntoView({block:'nearest'}));
 },true);
 function wake(announce){
   if(document.visibilityState==='hidden')return;
   const changed=sync({announce});
   if(changed&&['attendance','home'].includes(app.ui()?.view)&&!location.hash.startsWith('#hisab-'))app.render();
 }
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){desiredSignature='';wake(true);}});
 document.addEventListener('DOMContentLoaded',()=>wake(true),{once:true});
 setInterval(()=>wake(true),30000);
})();
