/* Hisab Pro 020: attendance pay and cash kept separate. Saudi-local opt-in schedule. */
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
 const round=n=>Math.round((Number(n)||0)*100)/100;
 const cents=n=>Math.round((Number(n)||0)*100);
 const earnings=(h,r)=>Math.round(cents(h)*cents(r)/100)/100;
 const scale=c=>c==='KWD'?1000:100;
 const minor=(value,c)=>Math.round((Number(value)||0)*scale(c));
 const moneyCode=x=>typeof x==='string'&&/^[A-Z]{3}$/.test(x)?x:'SAR';
 const worked=s=>s==='present'||s==='half';
 const otFactor=()=>Math.max(1,Math.min(20,Number(app.state()?.profile?.otMultiplier)||1.5));
 function scopedPay(row){
   if(!row||!worked(row.status))return {regularHours:0,overtimeHours:0,regularPay:0,overtimePay:0,currency:'SAR'};
   const regularHours=row.hours,overtimeHours=row.overtime||0,rate=row.rate,otRate=row.otRate??round(rate*otFactor());
   return {regularHours,overtimeHours,regularPay:earnings(regularHours,rate),overtimePay:earnings(overtimeHours,otRate),currency:'SAR',rate,otRate};
 }
 function manualPay(row,core,jobs){
   if(!worked(row.status))return {regularHours:0,overtimeHours:0,regularPay:0,overtimePay:0,currency:moneyCode(core.profile?.currency)};
   const newer=app.attendancePayParts?.(row);
   if(newer&&typeof newer.currency==='string')return newer;
   const p=core.profile||{},j=jobs.get(row.jobId)||p;
   const regularHours=safeNumber(row.hours,0,24)||0,overtimeHours=safeNumber(row.overtime,0,24)||0;
   const dayRate=safeNumber(row.wageOverride,0,1e9)>0?Number(row.wageOverride):(safeNumber(j.dailyWage,0,1e9)||0);
   const regularRate=dayRate/Math.max(.5,Number(j.workHours)||9),otRate=regularRate*Math.max(1,Number(j.otMultiplier)||1.5);
   return {regularHours,overtimeHours,regularPay:round(dayRate*(row.status==='half'?.5:1)),overtimePay:round(otRate*overtimeHours),currency:moneyCode(p.currency),rate:regularRate,otRate};
 }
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
   const overtime=work?safeNumber(x.overtime??0,0,24):0,otRate=work?safeNumber(x.otRate,0,100000):0;
   if(hours===null||rate===null||overtime===null||hours+overtime>24)return null;
   return {date:key,status,hours,rate,overtime,otRate:otRate??round(rate*otFactor()),source:['native','auto','manual'].includes(x.source)?x.source:'manual',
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
     d.records[day]={date:day,status:work?'present':'off',hours:work?s.hours:0,rate:work?s.rate:0,overtime:0,otRate:work?round(s.rate*otFactor()):0,source:'auto',revision:s.revision,note:''};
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
 function snapshot(period){
   const cfg=readSettings(), now=moment(cfg.zone), periodKey=validDate(period)||validMonth(period)?period:now.date.slice(0,7);
   const dayOnly=validDate(periodKey), matches=d=>d<=now.date&&(dayOnly?d===periodKey:d.startsWith(periodKey+'-'));
   const core=app.state()||{},p=core.profile||{},jobs=new Map(A(core.jobs).map(j=>[j.id,j]));
   const legacy=manualRows(),live=manualDates(legacy),workDays=new Set(),reg=readLedger(),amounts=new Map();
   let regularHours=0,overtimeHours=0,manualHours=0,manualEarnings=0,autoRegular=0,autoOvertime=0,autoEarnings=0,autoRegularPay=0,autoOvertimePay=0,autoDays=0,offDays=0;
   const pay=parts=>{
     const {regularHours:h,overtimeHours:ot,regularPay,overtimePay,currency}=parts;
     regularHours+=h;overtimeHours+=ot;
     const prior=amounts.get(currency)||{regular:0,overtime:0};
     prior.regular+=minor(regularPay,currency);prior.overtime+=minor(overtimePay,currency);amounts.set(currency,prior);
     return minor(regularPay,currency)+minor(overtimePay,currency);
   };
   for(const row of legacy){
     if(!matches(row.date)||!worked(row.status))continue;
     const b=manualPay(row,core,jobs);workDays.add(row.date);const value=pay(b);
     if(b.currency===moneyCode(p.currency))manualEarnings+=value;
     manualHours+=b.regularHours+b.overtimeHours;
   }
   for(const [d,row] of Object.entries(reg.records)){
     if(!matches(d)||live.has(d)||(reg.suppressed[d]&&row.source!=='manual'))continue;
     if(row.status==='off')offDays++;
     if(!worked(row.status))continue;
     const b=scopedPay(row);workDays.add(d);autoDays++;autoEarnings+=pay(b);autoRegular+=b.regularHours;autoOvertime+=b.overtimeHours;autoRegularPay+=cents(b.regularPay);autoOvertimePay+=cents(b.overtimePay);
   }
   const profileCode=moneyCode(p.currency),wallets=new Map(A(core.wallets).map(w=>[w.id,w]));
   const cash=new Map(),touch=code=>{if(!cash.has(code))cash.set(code,{currency:code,income:0,expenses:0,net:0});return cash.get(code);};
   touch(profileCode);
   const walletEngine=window.HisabWallet20;
   let moves=[];
   try {moves=A(walletEngine?.snapshot?.(core,now.date)?.moves);}catch{}
   const knownMoves=new Set(moves.map(move=>String(move.id)));
   for(const row of A(core.transactions)){
     if(!row||!validDate(row.date)||!matches(row.date)||!['income','expense'].includes(row.type))continue;
     // A wallet engine move already describes its fee; do not count its tied expense as a second expense.
     if(row.type==='expense'&&row.transferId&&knownMoves.has(String(row.transferId)))continue;
     if(!Number.isFinite(Number(row.amount))||Number(row.amount)<0||Number(row.amount)>1e12)continue;
     const code=moneyCode(app.txnCurrency20?.(row)||row.currency||wallets.get(row.walletId)?.currency||profileCode);
     const entry=touch(code);
     entry[row.type==='income'?'income':'expenses']+=Math.round(Number(row.amount)*scale(code));
   }
   for(const move of moves){
     if(!validDate(move.date)||!matches(move.date)||!move.fee)continue;
     const code=moneyCode(move.from?.currency);
     const paid=walletEngine?.numberOf?.(move.fee,code);
     if(Number.isFinite(paid)&&paid>=0)touch(code).expenses+=Math.round(paid*scale(code));
   }
   const ledgers=[...cash.values()].map(x=>({currency:x.currency,income:x.income/scale(x.currency),
      expenses:x.expenses/scale(x.currency),net:(x.income-x.expenses)/scale(x.currency)}));
   const ledger=ledgers.find(x=>x.currency===profileCode);
   const wages=[...amounts.entries()].map(([currency,parts])=>({currency,regular:parts.regular/scale(currency),overtime:parts.overtime/scale(currency),amount:(parts.regular+parts.overtime)/scale(currency)}));
   const afterExpensesByCurrency=wages.map(w=>({currency:w.currency,amount:(Math.round(w.amount*scale(w.currency))-
     (cash.get(w.currency)?.expenses||0))/scale(w.currency)}));
   const same=wages.find(w=>w.currency===ledger.currency);
   const mixed=wages.some(w=>w.currency!==ledger.currency)||ledgers.some(w=>w.currency!==ledger.currency&&w.expenses>0);
   return {period:periodKey,days:workDays.size,regularHours:round(regularHours),overtimeHours:round(overtimeHours),hours:round(regularHours+overtimeHours),
     wages,ledger,ledgers,afterExpensesByCurrency,afterExpenses:mixed||!same?null:round(same.amount-ledger.expenses),afterExpensesCurrency:mixed||!same?null:ledger.currency,
     scoped:{earnings:autoEarnings/100,regularPay:autoRegularPay/100,overtimePay:autoOvertimePay/100,regularHours:round(autoRegular),overtimeHours:round(autoOvertime),days:autoDays,currency:'SAR'},
     manualHours:round(manualHours),manualEarnings:manualEarnings/scale(profileCode),offDays};
 }
 function summary(month){
   const s=readSettings(),on=moment(s.zone),m=validMonth(month)?month:on.date.slice(0,7),d=readLedger(),b=snapshot(m);
   const live=manualDates(manualRows());
   let plannedHours=0,plannedDays=0;
   if(s.enabled){
     const first=m+'-01';
     for(let day=first;day.startsWith(m+'-');day=next(day)){
       if(day<s.startDate||day<on.date||(day===on.date&&on.time>=s.time)||weekday(day)===s.offDay||live.has(day)||own(d.records,day)||own(d.suppressed,day))continue;
       plannedDays++;plannedHours+=s.hours;
     }
   }
   return {...b,earnings:b.wages.find(x=>x.currency==='SAR')?.amount??0,
     autoHours:round(b.scoped.regularHours+b.scoped.overtimeHours),autoEarnings:b.scoped.earnings,autoDays:b.scoped.days,
     manualCurrency:b.ledger.currency,plannedHours:round(plannedHours),plannedDays,enabled:s.enabled,zone:s.zone,currency:'SAR'};
 }
 window.HisabAttendance16={summary,sync};
 window.HisabAttendance20={daily:day=>validDate(day)?snapshot(day):null,month:month=>validMonth(month)?snapshot(month):null};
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
   const isEdit=validDate(editDay),dateValue=isEdit?editDay:on.date,given=d.records[dateValue],editStatus=given?.status||'present';
   const items=Object.entries(d.records).filter(([day])=>day.startsWith(m+'-')).sort((a,b)=>b[0].localeCompare(a[0]));
   const ignored=Object.keys(d.suppressed).filter(day=>day.startsWith(m+'-')&&!own(d.records,day)).sort().reverse();
   const notifications=actualNative&&nativeStatus.notifications===true;
   const scheduledStatus=actualNative?(notifications?text('Android-এ দৈনিক অটো হাজিরা ও নোটিফিকেশন প্রস্তুত।','Daily Android attendance and notifications are ready.'):text('Android দৈনিক হাজিরা রাখতে পারবে; নোটিফিকেশনের অনুমতি নেই বা যাচাই হয়নি।','Android can record daily attendance; notification permission is off or unverified.')):
     text('এখন অ্যাপ খোলা বা আবার খোলার সময় বাকি দিন সেভ হবে। বন্ধ অবস্থায় নোটিফিকেশন নিশ্চিত নয়।','Pending days will be saved when the app is open or reopened. Closed-app notifications are not confirmed.');
   const metric=(bn,en,v)=>'<div><small>'+text(bn,en)+'</small><strong>'+esc(v)+'</strong></div>';
   const canPrint=typeof window.HisabPrint19?.open==='function';
   const printButton=(period,day)=>canPrint?'<button type="button" data-at20-print="'+esc(period)+'" class="hp20-link"><span aria-hidden="true">▤</span> '+text(day?'দিনের PDF':'মাসের PDF',day?'Day PDF':'Month PDF')+'</button>':'';
   const hasAttendance=!!(tot.days||tot.offDays||items.length||ignored.length);
   const routine=
    '<details class="hp20-card hp22-work-fold hp22-at-routine" data-at22-routine'+(container.querySelector('[data-at22-routine]')?.open?' open':'')+'><summary>'+text('অটো হাজিরার সেটিং','Automatic attendance settings')+' <span class="hp20-at20-chip">'+(s.enabled?text('চালু','On'):text('বন্ধ','Off'))+'</span></summary><form class="hp22-at-routine-form" data-at16="config" data-hisab15><p class="hp20-note">'+text('প্রতিদিন একই সময়ে হাজিরা রাখতে ঘণ্টা, রেট ও ছুটির দিন ঠিক করুন।','Set your hours, rate and day off to record attendance at the same time on workdays.')+'</p><div class="hp20-at20-fields">'+
    '<label>'+text('সময় অঞ্চল','Time zone')+' <select name="zone">'+opts(zones,s.zone,esc)+'</select></label>'+
    '<label>'+text('কাজের ঘণ্টা / দিন','Work hours per day')+' <input type="number" name="hours" min=".01" max="24" step=".01" inputmode="decimal" value="'+esc(s.hours)+'" required></label>'+
    '<label>'+text('ঘণ্টাপ্রতি রেট (SAR)','Rate per hour (SAR)')+' <input type="number" name="rate" min=".01" max="50000" step=".01" inputmode="decimal" value="'+esc(s.rate||'')+'" required></label>'+
    '<label>'+text('কখন হাজিরা লিখবে','Time to record')+' <input type="time" name="time" value="'+esc(s.time)+'" required></label>'+
    '<label>'+text('সাপ্তাহিক ছুটি','Weekly day off')+' <select name="offDay">'+opts(dayOptions,s.offDay,esc)+'</select></label></div><p class="hp20-at20-result" data-at20-routine aria-live="polite"></p>'+
    '<label><input type="checkbox" name="enabled" '+(s.enabled?'checked':'')+'> '+text('অটো হাজিরা চালু করুন','Turn on automatic attendance')+'</label>'+
    '<label><input type="checkbox" name="notifyOff" '+(s.notifyOff?'checked':'')+'> '+text('সাপ্তাহিক ছুটির নোটিফিকেশন চাই','Notify me on my weekly day off')+'</label>'+
    '<div class="hp20-actions"><button type="submit" class="hp20-primary">'+text('রুটিন সেভ করুন','Save routine')+'</button>'+(s.enabled?'<button type="button" data-at16-action="stop">'+text('অটো হাজিরা বন্ধ করুন','Turn off automatic attendance')+'</button>':'')+'</div>'+
    '<p class="hp20-note" role="status">'+(s.enabled?esc(scheduledStatus):text('চালু করার আগের দিনগুলো নিজে লিখতে হবে।','Record earlier days yourself; automatic attendance starts only after setup.'))+'</p>'+(s.enabled&&actualNative&&!notifications?'<button type="button" data-at16-action="permission">'+text('নোটিফিকেশন অনুমতি','Allow notifications')+'</button>':'')+'</form></details>';
   container.innerHTML='<section class="hp20-card hp20-at20-card" data-hisab15><div class="hp20-at20-title"><h3>'+text('এই মাসে কত কাজ','Work this month')+'</h3>'+printButton(m,false)+'</div>'+
    '<div class="hp20-at20-metrics">'+metric('কাজের দিন','Days worked',number(c,tot.days))+metric('আনুমানিক বেতন','Estimated pay',moneyRows(c,tot.wages))+'</div>'+
    '<p class="hp20-note">'+text('এটি হাজিরা ধরে বেতনের হিসাব, হাতে পাওয়া টাকা নয়।','This is pay estimated from attendance, not money received.')+'</p>'+
    (!hasAttendance?'<p class="hp20-note">'+(s.enabled?text('এখনো হাজিরা নেই। আজকের কাজ এখনই লিখতে পারেন।','No attendance yet. You can record today’s work now.'):text('হাজিরা নেই। আগে এক দিনের কাজ লিখুন, বা অটো হাজিরা চালু করুন।','No attendance yet. Record one day or set up automatic attendance.'))+'</p>':'')+
    '<div class="hp20-actions"><button type="button" class="hp20-primary" data-at22-jump="day">'+text('এক দিনের কাজ লিখুন','Record a workday')+'</button><button type="button" data-at22-jump="routine">'+text('অটো হাজিরা সেট করুন','Set up automatic attendance')+'</button></div>'+
    '<details class="hp22-work-fold"><summary>'+text('ঘণ্টা, আয় ও খরচ দেখুন','See hours, income and expenses')+'</summary><div class="hp20-at20-metrics">'+
    metric('কাজের ঘণ্টা','Work hours',number(c,tot.regularHours))+metric('ওভারটাইম ঘণ্টা','Overtime hours',number(c,tot.overtimeHours))+
    metric('খাতায় লেখা আয়','Ledger income',ledgerText(c,tot,'income'))+metric('খাতায় লেখা খরচ','Ledger expenses',ledgerText(c,tot,'expenses'))+'</div></details></section>'+
    '<form class="hp20-card hp20-at20-card" data-at16="day" data-hisab15><div class="hp20-at20-title"><h3><span aria-hidden="true">▦</span> '+text('এক দিনের কাজ লিখুন','Record a workday')+'</h3>'+printButton(dateValue,true)+'</div>'+
    '<p class="hp20-note">'+text('তারিখ বেছে কাজের ঘণ্টা ও রেট লিখুন। ক্যালেন্ডারে আগে সেভ করা দিন থাকলে সেটিই ধরা হবে।','Choose the date and enter your hours and rate. An entry already saved in the attendance calendar takes priority.')+'</p>'+
    '<div class="hp20-at20-fields"><label>'+text('তারিখ','Date')+' <input name="date" type="date" value="'+esc(dateValue)+'" max="'+esc(on.date)+'" required></label>'+
    '<label>'+text('অবস্থা','Status')+' <select name="status">'+opts(MODES.map(x=>[x,text(...labels[x])]),editStatus,esc)+'</select></label>'+
    '<label>'+text('ডিউটি ঘণ্টা','Duty hours')+' <input name="hours" type="number" min="0" max="24" step=".01" inputmode="decimal" value="'+esc(given?.hours??s.hours)+'"></label>'+
    '<label>'+text('ঘণ্টাপ্রতি SAR','SAR per hour')+' <input name="rate" type="number" min="0" max="50000" step=".01" inputmode="decimal" value="'+esc(given?.rate??s.rate)+'"></label>'+
    '<label>'+text('ওভারটাইম ঘণ্টা','Overtime hours')+' <input name="overtime" type="number" min="0" max="24" step=".01" inputmode="decimal" value="'+esc(given?.overtime??0)+'"></label>'+
    '<label>'+text('ওভারটাইম SAR/ঘণ্টা (ঐচ্ছিক)','Overtime SAR/hr (optional)')+' <input name="otRate" type="number" min="0" max="100000" step=".01" inputmode="decimal" value="'+esc(given?.otRate??'')+'" placeholder="'+esc(text('ডিফল্ট হার × ','Default rate × ')+number(c,otFactor()))+'"></label>'+
    '<label class="hp20-at20-wide">'+text('নোট (ঐচ্ছিক)','Note (optional)')+' <input name="note" maxlength="160" value="'+esc(given?.note||'')+'"></label></div><div data-at20-day-preview aria-live="polite"></div><div class="hp20-actions">'+
    '<button type="submit" class="hp20-primary">'+text('এই দিনের হাজিরা সেভ করুন','Save this day')+'</button><button type="button" data-at16-action="skip">'+text('অটো হাজিরা থেকে বাদ দিন','Skip automatic entry')+'</button></div></form>'+routine+
    '<section class="hp20-card"><h3>'+text('এই মাসের রুটিনের হাজিরা','Saved routine entries this month')+'</h3>'+
    (items.length||ignored.length?'<div class="hp20-grid">'+items.map(([date,r])=>{
      const over=live.has(date)||(d.suppressed[date]&&r.source!=='manual');
      return '<article class="hp20-card"><strong>'+esc(dateText(c,date))+'</strong><p>'+text(...labels[r.status])+' · '+esc(number(c,r.hours+(r.overtime||0)))+' '+text('ঘণ্টা','hours')+' · '+esc(c.money(round(scopedPay(r).regularPay+scopedPay(r).overtimePay),'SAR'))+'</p>'+
       (over?'<small>'+text('হাতে লেখা হাজিরা এই অটো রেকর্ডকে সরিয়েছে; মোটে যোগ হয়নি।','A manual entry superseded this automatic row; it is not included in the totals.')+'</small>':'')+
       (r.note?'<p>'+esc(r.note)+'</p>':'')+
       '<div class="hp20-actions"><button type="button" data-at16-action="edit" data-at16-date="'+esc(date)+'">'+text('সংশোধন','Edit')+'</button><button type="button" data-at16-action="skip" data-at16-date="'+esc(date)+'">'+text('অটো হাজিরা থেকে বাদ দিন','Skip automatic entry')+'</button></div></article>';
    }).join('')+ignored.map(date=>'<article class="hp20-card"><strong>'+esc(dateText(c,date))+'</strong><p>'+(live.has(date)?text('ম্যানুয়াল হাজিরা আছে','Manual attendance exists'):text('অটো সেভ থেকে বাদ','Excluded from automatic saving'))+'</p><button type="button" data-at16-action="edit" data-at16-date="'+esc(date)+'">'+text('সংশোধন','Edit')+'</button></article>').join('')+'</div>':
     '<p class="hp20-note">'+text('এই তালিকা এখন খালি। উপরে একটি দিন সেভ করুন বা অটো হাজিরা সেট করুন।','This list is empty. Save a day above or set up automatic attendance.')+'</p>')+'</section>';
   for(const button of container.querySelectorAll('[data-at22-jump]'))button.addEventListener('click',()=>{
     const daily=button.dataset.at22Jump==='day';
     const target=container.querySelector(daily?'[data-at16="day"]':'[data-at22-routine]');
     if(!target)return;
     if(!daily)target.open=true;
     target.scrollIntoView({block:'start'});target.querySelector(daily?'input[name="date"]':'summary')?.focus({preventScroll:true});
   });
   bind(container,c);bindInsights(container,c);
 }
 function money20(c,n,code){
   if(code==='KWD')return new Intl.NumberFormat(c.t('bn-BD','en-GB'),{maximumFractionDigits:3}).format(n)+' '+code;
   return c.money(n,code);
 }
 function moneyRows(c,wages){return wages.length?wages.map(x=>money20(c,x.amount,x.currency)).join(' · '):c.money(0,'SAR');}
 function ledgerText(c,b,key){
   const all=(b.ledgers||[b.ledger]).filter(x=>x.currency===b.ledger.currency||x.income||x.expenses);
   return all.map(x=>money20(c,x[key],x.currency)).join(' · ');
 }
 function withDraftPay(current,p,w){
   const estimate=round(p.regularPay+p.overtimePay);
   const same=(current.ledgers||[]).find(x=>x.currency===p.currency);
   const rateDigits=p.currency==='KWD'?1000:100;
   const after=w?(Math.round(estimate*rateDigits)-Math.round((same?.expenses??0)*rateDigits))/rateDigits:null;
   return {...current,regularHours:p.regularHours,overtimeHours:p.overtimeHours,wages:w?[{currency:p.currency,amount:estimate}]:[],
    afterExpenses:w&&current.ledger.currency===p.currency&&current.ledgers.every(x=>x.currency===p.currency||x.expenses===0)?after:null,
    afterExpensesCurrency:p.currency,afterExpensesByCurrency:w?[{currency:p.currency,amount:after}]:[]};
 }
 function payRows(c,b,showEstimate=true){
   const out=[
    [c.t('ডিউটি ঘণ্টা','Duty hours'),number(c,b.regularHours)],
    [c.t('ওভারটাইম ঘণ্টা','Overtime hours'),number(c,b.overtimeHours)],
    [c.t('কাজের হিসাব (আনুমানিক)','Estimated earned pay'),moneyRows(c,b.wages)],
    [c.t('খাতায় লেখা আয়','Income recorded in ledger'),ledgerText(c,b,'income')],
    [c.t('খাতায় লেখা খরচ','Expenses recorded in ledger'),ledgerText(c,b,'expenses')],
    [c.t('খাতার নিট (আয় − খরচ)','Ledger net (income − expenses)'),ledgerText(c,b,'net')]
   ];
   if(showEstimate&&b.afterExpensesByCurrency?.length)out.push([c.t('বেতন − একই মুদ্রার খরচ (অনুমান)','Estimated pay − expenses in the same currency'),moneyRows(c,b.afterExpensesByCurrency)]);
   return out;
 }
 function rateNote(c,p){
   if(!Number.isFinite(p.rate)||!Number.isFinite(p.otRate))return '';
   return c.t('ডিউটি রেট: ','Duty rate: ')+money20(c,p.rate,p.currency)+c.t('/ঘণ্টা','/hr')+
     ' · '+c.t('ওভারটাইম রেট: ','Overtime rate: ')+money20(c,p.otRate,p.currency)+c.t('/ঘণ্টা','/hr')+'। ';
 }
 function previewMarkup(c,b,append='',expand=false){
   const rows=payRows(c,b);
   const tile=([k,v])=>'<div><small>'+c.esc(k)+'</small><strong>'+c.esc(v)+'</strong></div>';
   return '<div class="hp20-at20-metrics hp20-at20-day-metrics">'+tile(rows[2])+tile(rows[4])+'</div>'+
    '<details class="hp22-work-fold" data-at22-details'+(expand?' open':'')+'><summary>'+c.t('দিনের হিসাব খুলুন','See day breakdown')+'</summary><div class="hp20-at20-metrics hp20-at20-day-metrics">'+rows.filter((_,i)=>i!==2&&i!==4).map(tile).join('')+'</div></details>'+
    (append?'<p class="hp20-note">'+c.esc(append)+'</p>':'');
 }
 function bindInsights(container,c){
   const config=container.querySelector('[data-at16="config"]'), day=container.querySelector('[data-at16="day"]'),
    result=container.querySelector('[data-at20-routine]'), preview=container.querySelector('[data-at20-day-preview]');
   const refreshRoutine=()=>{
     const h=safeNumber(config.elements.hours.value,.01,24),r=safeNumber(config.elements.rate.value,.01,50000);
     result.textContent=h!==null&&r!==null?
       c.t('প্রতি কর্মদিবস: ','Per workday: ')+number(c,h)+' × '+c.money(r,'SAR')+' = '+c.money(earnings(h,r),'SAR')+' · '+c.t('ওভারটাইম ছাড়া','before overtime'):
       c.t('ডিউটি ঘণ্টা ও ঘণ্টাপ্রতি রেট দিলে দৈনিক হিসাব দেখাবে।','Enter duty hours and the hourly rate to calculate daily pay.');
   };
   const refreshDay=()=>{
     const d=day.elements.date.value;
     if(!validDate(d)||d>moment(readSettings().zone).date){preview.innerHTML='';return;}
     const current=snapshot(d), manual=manualDates(manualRows()).has(d), expanded=preview.querySelector('[data-at22-details]')?.open;
     const row=cleanRow(d,{status:day.elements.status.value,hours:day.elements.hours.value,rate:day.elements.rate.value,
       overtime:day.elements.overtime.value||0,otRate:day.elements.otRate.value,source:'manual'});
     if(manual){preview.innerHTML=previewMarkup(c,current,c.t('পুরোনো এডিটরে সেভ করা হাজিরা আগে ধরা হয়েছে।','The saved entry in the original editor takes precedence.'),expanded);return;}
     if(!row){preview.innerHTML=previewMarkup(c,current,c.t('ডিউটি ও ওভারটাইম মিলে সর্বোচ্চ ২৪ ঘণ্টা।','Duty plus overtime cannot exceed 24 hours.'),expanded);return;}
     const estimate=scopedPay(row),b=withDraftPay(current,estimate,worked(row.status));
     preview.innerHTML=previewMarkup(c,b,rateNote(c,estimate)+c.t('বেতনটি আনুমানিক, হাতে পাওয়া টাকা নয়। খরচ আগেই খাতায় সেভ করা।','Pay is estimated, not received. Expenses are from the saved ledger.'),expanded);
   };
   config?.addEventListener('input',refreshRoutine);day?.addEventListener('input',refreshDay);
   if(config&&result)refreshRoutine();if(day&&preview)refreshDay();
   day?.elements.date.addEventListener('change',()=>{
     if(!validDate(day.elements.date.value))return;
     editDay=day.elements.date.value;
     draw(container,c);
     container.querySelector('[data-at16="day"] [name="date"]')?.focus({preventScroll:true});
   });
   for(const btn of container.querySelectorAll('[data-at20-print]'))btn.addEventListener('click',()=>{
     const period=btn.closest('[data-at16="day"]')&&day?day.elements.date.value:btn.dataset.at20Print;
     printAttendance(c,period);
   });
 }
 function printAttendance(c,period){
   const b=validDate(period)||validMonth(period)?snapshot(period):null;
   if(!b)return;
   window.HisabPrint19?.open?.({kind:'attendance',title:c.t('হাজিরার হিসাব','Attendance report'),context:b.period,
     sections:[{title:c.t('সেভ করা হিসাব (ওয়ালেট আলাদা)','Saved figures (wallet separate)'),columns:[c.t('বিবরণ','Item'),c.t('পরিমাণ','Amount')],
       rows:[[c.t('কর্মদিবস','Workdays'),number(c,b.days)],...payRows(c,b)]}]});
 }
 function attachLegacyPreview(){
   const form=document.querySelector('#modal-root #entity-form[data-kind="attendance"]');
   if(!form||form.querySelector('[data-at20-legacy]'))return;
   const scrollFields=form.querySelector('[data-hp28-fields]');
   const footer=form.querySelector('.form-actions')?.parentElement;
   if(!scrollFields&&!footer)return;
   const c={t:hub.t,esc:hub.esc,money:(x,cur)=>typeof app.money==='function'?app.money(x)+(cur?' '+cur:''):String(x)+(cur?' '+cur:'')};
   const panel=document.createElement('section');
   panel.className='field full hp20-at20-legacy-preview';panel.setAttribute('data-at20-legacy','');panel.setAttribute('data-hisab15','');
   panel.innerHTML='<div class="hp20-at20-title"><h3>'+c.esc(c.t('দিনের হিসাব','Day breakdown'))+'</h3>'+
     (typeof window.HisabPrint19?.open==='function'?'<button type="button" class="hp20-link" data-at20-print>'+c.esc(c.t('সেভ করা দিনের PDF','Saved day PDF'))+'</button>':'')+
     '</div><div data-at20-legacy-live aria-live="polite"></div>';
   if(scrollFields)scrollFields.append(panel);else footer.before(panel);
   const live=panel.querySelector('[data-at20-legacy-live]');
   const read=k=>form.elements.namedItem(k)?.value;
   function refresh(){
     const d=read('date');if(!validDate(d)){live.innerHTML='';return;}
     const h=safeNumber(read('hours'),0,24),ot=safeNumber(read('overtime'),0,24),status=read('status');
     if(h===null||ot===null||h+ot>24){
       live.textContent=c.t('ডিউটি ও ওভারটাইম মিলিয়ে সর্বোচ্চ ২৪ ঘণ্টা।','Duty and overtime together must be at most 24 hours.');return;
     }
     const row={date:d,status,hours:h,overtime:ot,jobId:read('jobId')||'',wageOverride:safeNumber(read('wageOverride'),0,1e9)||0,
       hourlySAR:safeNumber(read('hourlySAR'),.01,50000),overtimeSAR:safeNumber(read('overtimeSAR'),0,100000)};
     const state=app.state()||{},jobs=new Map(A(state.jobs).map(j=>[j.id,j]));
     const pay=manualPay(row,state,jobs),b=withDraftPay(snapshot(d),pay,worked(status));
     const info=pay.hourly?c.t('ডিউটি ঘণ্টা × রেট, সঙ্গে ওভারটাইম। ','Duty hours × rate, plus overtime. '):
       c.t('আগের দৈনিক বেতনের নিয়ম; ঘণ্টার হিসাবের জন্য SAR রেট দিন। ','Uses the existing daily-pay rule. Enter a SAR hourly rate to calculate by time. ');
     live.innerHTML=previewMarkup(c,b,rateNote(c,pay)+info+c.t('বেতনটি এই ফর্মের প্রিভিউ; একই দিনের আয় ও খরচ খাতা থেকে।','Pay is a preview for this entry; income and expenses are the day’s saved ledger records.'),live.querySelector('[data-at22-details]')?.open);
   }
   form.addEventListener('input',refresh);form.addEventListener('change',refresh);
   panel.querySelector('[data-at20-print]')?.addEventListener('click',()=>printAttendance(c,read('date')));
   refresh();
 }
 const modalRoot=document.getElementById('modal-root');
 if(modalRoot&&typeof MutationObserver==='function')new MutationObserver(attachLegacyPreview).observe(modalRoot,{childList:true});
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
       const row=cleanRow(day,{status,hours:f.get('hours'),rate:f.get('rate'),source:'manual',note:f.get('note'),overtime:f.get('overtime')===''?0:f.get('overtime'),otRate:f.get('otRate')});
       if(!row){
         c.toast(text('ডিউটি ও ওভারটাইম যোগ করে সর্বোচ্চ ২৪ ঘণ্টা; সঠিক ঘণ্টা ও রেট দাও।','Duty plus overtime cannot exceed 24 hours. Check the hours and rates.'));return;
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
 hub.register({id:'autoattendance',title:['অটো হাজিরা','Automatic attendance'],summary:['কাজের ঘণ্টা লিখুন, অটো হাজিরা চালু করুন বা বেতনের হিসাব দেখুন।','Record work hours, set up automatic attendance or view estimated pay.'],glyph:'✓',mount:draw});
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
