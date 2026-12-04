/* Update 023 · Private offline Ramadan tracker and manually sourced timetable. */
(() => {
'use strict';
const hub=window.Hisab15;
if(!hub)return;
const KEY='roza.v1', MAX_PERIODS=50, DAY=86400000;
const STATUSES={
  unmarked:['চিহ্ন দেওয়া হয়নি','Not marked'],
  fasted:['রোজা রেখেছি','Fasted'],
  qaza_due:['কাজা বাকি','Qaza due'],
  qaza_done:['কাজা আদায়','Qaza done'],
  exempt:['রোজা প্রযোজ্য নয়','Exempt']
};
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const own=(v,k)=>Object.prototype.hasOwnProperty.call(v,k);
const keys=(v,w)=>obj(v)&&Object.keys(v).length===w.length&&w.every(k=>own(v,k));
const safeText=(v,max,multi=false)=>typeof v==='string'&&v.length<=max&&
  !(multi?/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/:/[\x00-\x1f\x7f]/).test(v);
const idOK=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/.test(v)&&
  !['constructor','prototype'].includes(v);
function stamp(v){
  if(typeof v!=='string'||!/^(?:19|20|21)\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/.test(v))return NaN;
  const d=new Date(v+'T00:00:00Z');
  return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v?d.getTime():NaN;
}
function plus(date,days){
  const n=stamp(date); if(!Number.isFinite(n)||!Number.isInteger(days))return '';
  const day=new Date(n+days*DAY);
  if(!Number.isFinite(day.getTime()))return '';
  const next=day.toISOString().slice(0,10);
  return Number.isFinite(stamp(next))?next:'';
}
function lengthOf(start,end){
  const a=stamp(start),b=stamp(end);
  return Number.isFinite(a)&&Number.isFinite(b)&&b>=a?Math.round((b-a)/DAY)+1:0;
}
const clock=v=>typeof v==='string'&&(v===''||/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v));
const order=(a,b)=>!a||!b||a<b;
const emptyDay=()=>({status:'unmarked',sehri:'',iftar:'',note:''});
const REMINDERS={sehri:['সেহরি শেষ','Suhoor ends'],iftar:['ইফতার','Iftar']};
function phoneEpoch(date,time){
  if(!Number.isFinite(stamp(date))||!time||!clock(time))return null;
  const first=new Date(date+'T'+time);
  const sub=value=>{
    const pad=n=>String(n).padStart(2,'0');
    return (value.getFullYear()+'-'+pad(value.getMonth()+1)+'-'+pad(value.getDate())+'T'+
      pad(value.getHours())+':'+pad(value.getMinutes()))===date+'T'+time;
  };
  if(!sub(first))return null;
  // Match the personal-alarm UI's choice of the later repeated time on a fall-back day.
  const next=new Date(first.getTime()+DAY), step=next.getTimezoneOffset()-first.getTimezoneOffset();
  const later=new Date(first.getTime()+Math.max(0,step)*60000);
  return sub(later)?later.getTime():first.getTime();
}
function reminderDraft(p,date,kind,t,now=Date.now()){
  if(!p||typeof kind!=='string'||!own(REMINDERS,kind)||date<p.start||date>p.end)return null;
  const time=p.records[date]?.[kind], when=phoneEpoch(date,time);
  if(!Number.isFinite(when)||when<=now||when-now>366*DAY)return null;
  return {title:t(...REMINDERS[kind]),date,time};
}
function nextReminders(p,t,now=Date.now()){
  const slots={sehri:null,iftar:null};
  for(const date of daysOf(p)){
    for(const kind of Object.keys(slots))
      if(!slots[kind])slots[kind]=reminderDraft(p,date,kind,t,now);
    if(slots.sehri&&slots.iftar)break;
  }
  return slots;
}
const contents=r=>r.status!=='unmarked'||!!(r.note||r.sehri||r.iftar);
function dayOK(x){
  return keys(x,['status','sehri','iftar','note'])&&typeof x.status==='string'&&own(STATUSES,x.status)&&
    clock(x.sehri)&&clock(x.iftar)&&order(x.sehri,x.iftar)&&safeText(x.note,640,true);
}
function periodOK(p){
  return keys(p,['id','year','start','end','place','records'])&&idOK(p.id)&&
    Number.isInteger(p.year)&&[29,30].includes(lengthOf(p.start,p.end))&&p.year===Number(p.start.slice(0,4))&&
    safeText(p.place,100)&&obj(p.records)&&Object.keys(p.records).length<=30&&
    Object.entries(p.records).every(([k,v])=>Number.isFinite(stamp(k))&&k>=p.start&&k<=p.end&&dayOK(v));
}
function validate(s){
  if(!keys(s,['v','periods'])||s.v!==1||!Array.isArray(s.periods)||s.periods.length>MAX_PERIODS)return false;
  const ids=new Set(), sorted=[];
  for(const p of s.periods){
    if(!periodOK(p)||ids.has(p.id))return false;
    ids.add(p.id);sorted.push(p);
  }
  sorted.sort((a,b)=>a.start.localeCompare(b.start));
  return sorted.every((p,i)=>!i||sorted[i-1].end<p.start);
}
const blank=()=>({v:1,periods:[]});
function find(s,id){return idOK(id)?s.periods.find(p=>p.id===id):undefined;}
function daysOf(p){return Array.from({length:lengthOf(p.start,p.end)},(_,i)=>plus(p.start,i));}
function count(p){
  const out={unmarked:0,fasted:0,qaza_due:0,qaza_done:0,exempt:0};
  for(const day of daysOf(p))out[p.records[day]?.status||'unmarked']++;
  return out;
}
function upsert(s,id,fields){
  if(!idOK(id))return {error:'period'};
  const current=find(s,id);
  if(!current&&s.periods.length>=MAX_PERIODS)return {error:'limit'};
  const p={id,year:fields.year,start:fields.start,end:fields.end,place:fields.place,records:current?.records||{}};
  if(!periodOK({...p,records:{}}))return {error:'period'};
  if(Object.keys(p.records).some(d=>d<p.start||d>p.end))return {error:'outside'};
  if(s.periods.some(o=>o.id!==id&&o.start<=p.end&&o.end>=p.start))return {error:'overlap'};
  return {value:{v:1,periods:[...s.periods.filter(o=>o.id!==id),p]},period:p};
}
function editDay(s,id,date,record){
  const p=find(s,id);
  if(!p||!Number.isFinite(stamp(date))||date<p.start||date>p.end||!dayOK(record))return {error:'day'};
  const records={...p.records};
  if(contents(record))records[date]=record;
  else delete records[date];
  const value={v:1,periods:s.periods.map(o=>o.id===id?{...o,records}:o)};
  return {value};
}
const latin=s=>String(s??'').replace(/[০-৯]/g,n=>String('০১২৩৪৫৬৭৮৯'.indexOf(n)));
function batchRows(p,text){
  if(!p||typeof text!=='string'||text.length>3200)return {error:'batch'};
  const input=latin(text).trim();
  if(!input)return {error:'batch'};
  const lines=input.split(/\r?\n/), byDate=new Map();
  if(lines.length>30)return {error:'batch'};
  for(let i=0;i<lines.length;i++){
    const [date,sehri,iftar,...rest]=lines[i].split(/[,\t]/).map(x=>x.trim());
    if(rest.length||!Number.isFinite(stamp(date))||date<p.start||date>p.end||byDate.has(date)||
       !sehri||!iftar||!clock(sehri)||!clock(iftar)||!order(sehri,iftar))return {error:'line',line:i+1};
    byDate.set(date,{sehri,iftar});
  }
  return {byDate};
}
function cacheRows(p,cache,zone,lead=0){
  if(!p||!cache||!zone||cache.timezone!==zone||!Array.isArray(cache.days)||cache.days.length>100||!Number.isInteger(lead)||lead<0||lead>90)return [];
  const allowed=new Set(daysOf(p)),out=new Map();
  for(const row of cache.days){
    const date=row?.date, f=row?.prayers?.Fajr, m=row?.prayers?.Maghrib;
    if(!allowed.has(date)||p.records[date]?.sehri||p.records[date]?.iftar||!f||!m||!clock(f)||!clock(m)||!order(f,m))continue;
    const [h,minute]=f.split(':').map(Number),n=h*60+minute-lead;
    if(n<0)continue;
    const exact=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
    out.set(date,[date,exact,m].join(','));
  }
  return [...out].sort(([a],[b])=>a.localeCompare(b)).map(([,line])=>line);
}
function applyBatch(s,id,text){
  const p=find(s,id), verify=batchRows(p,text);
  if(!verify.byDate)return verify;
  const records={...p.records};
  let replaced=0;
  for(const [day,slots] of verify.byDate){
    const old=p.records[day]||emptyDay();
    if((old.sehri&&old.sehri!==slots.sehri)||(old.iftar&&old.iftar!==slots.iftar))replaced++;
    records[day]={...old,...slots};
  }
  return {value:{v:1,periods:s.periods.map(o=>o.id===id?{...o,records}:o)},amount:verify.byDate.size,replaced};
}
function timetable(p,t,labelDate,labelTime,labelNo){
  const rows=daysOf(p).map((d,i)=>{
    const rv=p.records[d];
    return rv?.sehri||rv?.iftar?[labelNo(i+1),labelDate(d),labelTime(rv.sehri),labelTime(rv.iftar)]:null;
  }).filter(Boolean);
  if(!rows.length)return null;
  return {title:t('রমজানের সময়সূচি','Ramadan timetable'),kind:'general',
    context:[labelDate(p.start)+' – '+labelDate(p.end),p.place,
      t('সময় নিজ হাতে লেখা; স্থানীয় বিশ্বস্ত সময়সূচির সঙ্গে মিলিয়ে নিন।','Times entered manually; verify against a trusted local timetable.')].filter(Boolean),
    sections:[{title:t('সেহরি ও ইফতার','Suhoor and iftar'),
      columns:[t('দিন','Day'),t('তারিখ','Date'),t('সেহরি শেষ','Suhoor ends'),t('ইফতার','Iftar')],rows}]};
}
function read(ctx){
  const absent={};
  const value=ctx.db(KEY,absent);
  if(value!==absent)return validate(value)?value:null;
  // Parse errors and unavailable storage must not be treated as a blank database.
  try{return window.localStorage.getItem((hub.prefix||'hisab-pro-015:')+KEY)===null?blank():null;}
  catch{return null;}
}
function mount(container,ctx){
  const {t,esc}=ctx;
  let active='', editor='', dayEdit='', note='', noteError=false;
  const en=document.documentElement.lang==='en';
  const numbers=new Intl.NumberFormat(en?'en-GB':'bn-BD',{useGrouping:false});
  const dates=new Intl.DateTimeFormat(en?'en-GB':'bn-BD',{dateStyle:'medium',timeZone:'UTC'});
  const formatDate=d=>Number.isFinite(stamp(d))?dates.format(new Date(stamp(d))):'';
  const formatTime=v=>v?(en?v:v.replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[Number(d)])):'—';
  const button=(action,bn,en,id='',klass='',enabled=true)=>
    '<button type="button"'+(klass?' class="'+klass+'"':'')+' data-roza-action="'+action+'"'+
    (id?' data-roza-id="'+esc(id)+'"':'')+(enabled?'':' disabled')+'>'+esc(t(bn,en))+'</button>';
  const ann=()=>container.querySelector('[data-roza-message]');
  function say(msg,error=false){
    note=msg;noteError=error;
    const line=ann();
    if(line){line.hidden=!msg;line.classList.toggle('is-error',error);line.textContent=msg;}
  }
  const errors={
    period:['শুরুর বছর ও সঠিক তারিখ দিন। সেহরি-ইফতারের সময়কাল ২৯ বা ৩০ দিন হতে হবে।','Enter the start year and valid dates. The Ramadan period must cover 29 or 30 days.'],
    overlap:['এই তারিখগুলোর জন্য আরেকটি রমজান সেভ আছে।','Another saved Ramadan already covers some of these dates.'],
    outside:['নতুন সীমার বাইরে সেভ করা দিন আছে। আগে ওই দিনের রেকর্ড মুছুন বা তারিখ বদলাবেন না।','Some saved days fall outside the new range. Clear those days first or leave the dates unchanged.'],
    day:['সঠিক সময় দিন। একই দিনে সেহরির শেষ সময় ইফতারের আগে হতে হবে।','Enter valid times. Suhoor must end before iftar on the same date.'],
    batch:['১–৩০টি লাইন দিন: YYYY-MM-DD, HH:mm, HH:mm।','Enter 1–30 lines: YYYY-MM-DD, HH:mm, HH:mm.'],
    limit:['সর্বোচ্চ ৫০টি রমজান রাখা যায়।','You can keep up to 50 Ramadan periods.'],
    storage:['রোজার তথ্য সেভ হয়নি। আগের তথ্য বদলানো হয়নি।','The tracker could not save. Your existing data was not changed.'],
    missing:['রোজার তথ্য পড়া যায়নি। কোনো রেকর্ড বদলানো হয়নি।','The tracker could not read its data. No records were changed.']
  };
  function error(res){
    if(res?.error==='line'){
      const n=numbers.format(res.line);
      say(t('লাইন '+n+'-এ সঠিক ও আলাদা তারিখ, সেহরি, ইফতার লিখুন।','Check line '+n+': use a unique date in this Ramadan and valid suhoor and iftar times.'),true);
    }else say(t(...(errors[res?.error]||errors.storage)),true);
  }
  function commit(next){
    if(!validate(next)){error({error:'storage'});return false;}
    try {if(ctx.save(KEY,next)===false)throw Error('storage');}
    catch{error({error:'storage'});return false;}
    return true;
  }
  const shown=state=>find(state,active);
  const allDays=(p,today)=>daysOf(p).map((d,i)=>{
    const x=p.records[d]||emptyDay();
    return '<tr'+(d===today?' class="hp27-roza-today"':'')+
      '><th scope="row"><span class="hp27-roza-daynum">'+esc(numbers.format(i+1))+'</span><time datetime="'+d+'">'+esc(formatDate(d))+'</time>'+
      (d===today?'<small>'+esc(t('আজ','Today'))+'</small>':'')+'</th>'+
      '<td><span class="hp27-roza-state" data-state="'+x.status+'" data-print-exclude>'+esc(t(...STATUSES[x.status]))+'</span></td>'+
      '<td>'+esc(formatTime(x.sehri))+'</td><td>'+esc(formatTime(x.iftar))+'</td>'+
      '<td>'+button('edit-day','বদলান','Edit',d)+'</td></tr>';
  }).join('');
  const labels=()=>[[t('রোজা রেখেছি','Fasted'),'fasted'],[t('কাজা বাকি','Qaza due'),'qaza_due'],
    [t('কাজা আদায়','Qaza done'),'qaza_done'],[t('রোজা প্রযোজ্য নয়','Exempt'),'exempt']];
  function calc(p){
    const c=count(p), total=lengthOf(p.start,p.end), done=total-c.unmarked;
    return '<section class="hp20-card hp27-roza-progress" data-print-exclude>'+
      '<h2>'+esc(t('রোজার অগ্রগতি','Fasting progress'))+'</h2>'+
      '<p>'+esc(t(numbers.format(done)+' / '+numbers.format(total)+' দিন চিহ্নিত',numbers.format(done)+' / '+numbers.format(total)+' days marked'))+'</p>'+
      '<progress value="'+done+'" max="'+total+'" aria-label="'+esc(t('চিহ্নিত দিন','Days marked'))+'"></progress>'+
      '<dl class="hp27-roza-stats">'+labels().map(([name,k])=>'<div data-state="'+k+'"><dt>'+esc(name)+'</dt><dd>'+esc(numbers.format(c[k]))+'</dd></div>').join('')+'</dl></section>';
  }
  const field=(name,text,value,type,attrs='')=>'<label>'+esc(text)+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+attrs+'></label>';
  function seasonForm(p){
    const cur=p;
    const year=p?.year||Number(ctx.today().slice(0,4));
    return '<section class="hp20-card" data-print-exclude><h2>'+esc(t(cur?'রমজানের তারিখ ও স্থান বদলান':'নতুন রমজান',cur?'Edit Ramadan dates and place':'New Ramadan'))+'</h2>'+
      '<form class="hp27-roza-fields" data-roza-form="period"'+(cur?' data-roza-id="'+esc(cur.id)+'"':'')+'>'+
      field('year',t('শুরুর ইংরেজি বছর','Gregorian start year'),year,'number','min="1900" max="2199" step="1" required')+
      field('start',t('প্রথম দিনের তারিখ','First day'),p?.start||'','date','min="1900-01-01" max="2199-12-31" required')+
      field('end',t('শেষ দিনের তারিখ','Last day'),p?.end||'','date','min="1900-01-01" max="2199-12-31" required')+
      field('place',t('শহর বা সময়সূচির নাম (ঐচ্ছিক)','City or timetable label (optional)'),p?.place||'','text','maxlength="100"')+
      '<div class="hp20-actions">'+button('end29','শেষ দিন: ২৯ দিন ধরে','Set end for 29 days')+
      button('end30','শেষ দিন: ৩০ দিন ধরে','Set end for 30 days')+'</div>'+
      '<p class="hp20-note">'+esc(t('স্থানীয় রমজানের তারিখ নিশ্চিত করে দিন। অ্যাপ নিজে রমজানের তারিখ অনুমান করে না।','Enter locally confirmed dates. The app does not estimate when Ramadan begins.'))+'</p>'+
      '<div class="hp20-actions"><button class="hp20-primary" type="submit">'+esc(t('রমজান সেভ','Save Ramadan'))+'</button>'+
      button('cancel','বাতিল','Cancel')+(cur?button('remove','এই রমজান মুছুন','Delete this Ramadan',cur.id,'hp20-danger'):'')+'</div></form></section>';
  }
  const canDraft=()=>typeof window.HisabPersonalAlarm?.openDraft==='function';
  function reminderButton(date,kind){
    return kind==='sehri'?button('draft-reminder','সেহরির রিমাইন্ডার খুলুন','Review suhoor reminder',date+':sehri'):
      button('draft-reminder','ইফতারের রিমাইন্ডার খুলুন','Review iftar reminder',date+':iftar');
  }
  function reviewHint(p){
    let zone='';
    try{zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch{}
    return '<p class="hp20-note">'+esc(t(
      'Android অ্যাপে বোতামটি শুধু ব্যক্তিগত অ্যালার্মের ফর্ম খুলবে। ফোনের সময় মিলিয়ে দেখে সেভ করতে হবে। নামাজ বা আযানের অ্যালার্ম বদলাবে না।',
      'In the Android app this only opens a personal alarm draft. Review the phone’s local time and tap Save. Prayer and adhan alarms are unchanged.'))+
      (zone?'<br>'+esc(t('ফোনের সময় অঞ্চল: ','Phone time zone: ')+zone):'')+
      (p.place?'<br>'+esc(t('সময়সূচির স্থান বা নাম: ','Timetable label: ')+p.place):'')+'</p>';
  }
  function reminders(p){
    if(!canDraft())return '';
    const next=nextReminders(p,t);
    const lines=Object.entries(next).filter(([,item])=>item);
    return '<section class="hp20-card hp27-roza-reminders" data-print-exclude>'+
      '<h2>'+esc(t('পরের সেহরি ও ইফতারের রিমাইন্ডার','Next suhoor and iftar reminders'))+'</h2>'+
      (lines.length?'<ul>'+lines.map(([kind,item])=>'<li><div><strong>'+esc(item.title)+'</strong>'+
        '<p>'+esc(formatDate(item.date)+' · '+formatTime(item.time))+'</p></div>'+reminderButton(item.date,kind)+'</li>').join('')+'</ul>':
      '<p>'+esc(t('আগামী এক বছরের মধ্যে এই সময়সূচিতে কোনো ভবিষ্যৎ সময় সেভ নেই।','This timetable has no upcoming saved times within one year.'))+'</p>')+
      reviewHint(p)+'</section>';
  }
  function dayForm(p,date){
    if(!p||date<p.start||date>p.end||!Number.isFinite(stamp(date)))return '';
    const x=p.records[date]||emptyDay();
    return '<section class="hp20-card" data-print-exclude><h2>'+esc(t('দিনের রেকর্ড','Day record'))+' · '+esc(formatDate(date))+'</h2>'+
      '<form class="hp27-roza-fields" data-roza-form="day" data-roza-id="'+date+'">'+
      '<label>'+esc(t('রোজার অবস্থা','Fasting status'))+'<select name="status">'+
      Object.entries(STATUSES).map(([k,label])=>'<option value="'+k+'"'+(x.status===k?' selected':'')+'>'+esc(t(...label))+'</option>').join('')+'</select></label>'+
      field('sehri',t('সেহরি শেষ (স্থানীয় সময়)','Suhoor ends (local time)'),x.sehri,'time','step="60"')+
      field('iftar',t('ইফতার (স্থানীয় সময়)','Iftar (local time)'),x.iftar,'time','step="60"')+
      '<label>'+esc(t('ব্যক্তিগত নোট (ঐচ্ছিক)','Private note (optional)'))+
      '<textarea name="note" rows="2" maxlength="640">'+esc(x.note)+'</textarea></label>'+
      '<div class="hp20-actions"><button class="hp20-primary" type="submit">'+esc(t('দিন সেভ','Save day'))+'</button>'+
      button('cancel','বাতিল','Cancel')+(contents(x)?button('clear-day','দিনের রেকর্ড মুছুন','Clear day record',date,'hp20-danger'):'')+'</div></form>'+
      (canDraft()?'<div class="hp27-roza-reminder-inline"><p>'+esc(t(
        'রিমাইন্ডারের আগে সময় সেভ করুন। শুধু আগে সেভ করা ভবিষ্যৎ সময় নেওয়া হবে।',
        'Save the times first. A reminder draft only uses a previously saved future time.'))+'</p><div class="hp20-actions">'+
        Object.keys(REMINDERS).filter(kind=>reminderDraft(p,date,kind,t)).map(kind=>reminderButton(date,kind)).join('')+'</div></div>':'')+
      '</section>';
  }
  function batchForm(p){
    if(!p)return '';
    const sample=p.start+',HH:mm,HH:mm';
    return '<section class="hp20-card" data-print-exclude><h2>'+esc(t('একসঙ্গে সময় লিখুন','Enter multiple times'))+'</h2>'+
      '<form class="hp27-roza-fields" data-roza-form="batch"><label>'+
      esc(t('এক লাইনে একটি তারিখ, সেহরি, ইফতার।','One line per date, suhoor and iftar.'))+
      '<textarea name="rows" rows="6" spellcheck="false" maxlength="3200" placeholder="'+esc(sample)+'" required></textarea></label>'+
      '<p class="hp20-note">'+esc(t('ফরম্যাট: YYYY-MM-DD, HH:mm, HH:mm। একই তারিখ দ্বিতীয়বার দেবেন না। কাজা ও নোট বদলাবে না।','Format: YYYY-MM-DD, HH:mm, HH:mm. Do not repeat dates. Fasting status and notes are kept.'))+'</p>'+
      '<label>'+esc(t('ফজরের কত মিনিট আগে (ঐচ্ছিক)','Minutes before Fajr (optional)'))+'<input type="number" name="lead" min="0" max="90" value="0" step="1"></label>'+
      '<div class="hp20-actions">'+button('cache-fill','সেভ থাকা নামাজের সময় থেকে খসড়া','Draft from saved prayer times')+'</div>'+
      '<p class="hp20-note">'+esc(t('বিদ্যমান ফজর ও মাগরিবের সেভ করা সময় ব্যবহার করবে। এলাকার বিশ্বস্ত সেহরি–ইফতার সময়ের সঙ্গে মিলিয়ে সেভ করুন।','Uses saved Fajr and Maghrib times. Verify against your trusted local suhoor and iftar timetable before saving.'))+'</p>'+
      '<div class="hp20-actions"><button type="submit" class="hp20-primary">'+esc(t('সময় সেভ','Save times'))+'</button>'+
      button('cancel','বাতিল','Cancel')+'</div></form></section>';
  }
  function draw(){
    const state=read(ctx);
    if(!state){container.innerHTML='<p class="hp20-note" role="alert">'+esc(t(...errors.missing))+'</p>';return;}
    const ordered=[...state.periods].sort((a,b)=>b.start.localeCompare(a.start)), today=ctx.today();
    if(!find(state,active))active=(ordered.find(p=>p.start<=today&&p.end>=today)||ordered[0])?.id||'';
    const p=shown(state), canPrint=p&&Object.values(p.records).some(x=>x.sehri||x.iftar);
    const flavor=typeof window.HisabPrint19?.open==='function';
    container.innerHTML='<div class="hp27-roza"><section class="hp20-card"><h2>'+esc(t('রমজান নির্বাচন','Select Ramadan'))+'</h2>'+
      (ordered.length?'<label>'+esc(t('সেভ করা সময়কাল','Saved periods'))+
      '<select data-roza-period>'+ordered.map(o=>'<option value="'+esc(o.id)+'"'+(o.id===active?' selected':'')+'>'+
      esc(formatDate(o.start)+' – '+formatDate(o.end)+(o.place?' · '+o.place:''))+'</option>').join('')+'</select></label>':
      '<p>'+esc(t('কোনো রমজান যোগ করা হয়নি। শুরু ও শেষ তারিখ প্রথমে দিন।','No Ramadan period saved. Enter the first and last dates to begin.'))+'</p>')+
      '<div class="hp20-actions">'+button('new','রমজান যোগ করুন','Add Ramadan','','hp20-primary')+
      (p?button('edit-range','তারিখ বা স্থান বদলান','Edit dates or place',p.id):'')+'</div>'+
      '<p class="hp20-note">'+esc(t('স্থানীয় চাঁদ দেখা ও বিশ্বস্ত সময়সূচি দেখে তারিখ এবং সময় নিজে দিন। অ্যালার্ম খসড়া করলে সেটি আলাদা অ্যালার্ম ফর্মে সেভ করতে হবে।','Use locally confirmed dates and a trusted timetable. Reminder drafts must be saved in the separate alarm form.'))+'</p></section>'+
      '<p class="hp20-note hp27-roza-message'+(noteError?' is-error':'')+'" data-roza-message role="status"'+(!note?' hidden':'')+'>'+esc(note)+'</p>'+
      (editor==='new'?seasonForm(null):editor==='period'?seasonForm(p):editor==='day'?dayForm(p,dayEdit):editor==='batch'?batchForm(p):'')+
      (p?calc(p)+reminders(p)+'<section class="hp20-card"><div class="hp27-roza-heading"><h2>'+esc(t('রোজা ও সময়সূচি','Tracker and timetable'))+'</h2>'+
      '<div class="hp20-actions">'+button('batch','একসঙ্গে সময় লিখুন','Enter multiple times')+
      (flavor?button('print','সময়সূচি প্রিন্ট / PDF','Print / PDF timetable','','',canPrint):'')+
      button('copy','সময়সূচি কপি','Copy timetable','','',canPrint)+'</div></div>'+
      '<p class="hp27-roza-share-note">'+esc(t('প্রিন্ট বা কপিতে শুধু সময়সূচি যাবে; রোজার অবস্থা ও নোট যাবে না।','Only the timetable is copied or printed. Fasting status and notes are not shared.'))+'</p>'+
      '<div class="hp27-roza-scroll" role="region" tabindex="0" aria-label="'+esc(t('২৯ বা ৩০ দিনের তালিকা','29- or 30-day list'))+'">'+
      '<table class="hp27-roza-table"><thead><tr>'+
      [['দিন ও তারিখ','Day and date'],['রোজার অবস্থা','Fasting status'],['সেহরি শেষ','Suhoor ends'],['ইফতার','Iftar'],['বদলান','Edit']].map(([bn,en])=>
      '<th scope="col">'+esc(t(bn,en))+'</th>').join('')+'</tr></thead><tbody>'+allDays(p,today)+'</tbody></table></div>'+
      '<textarea data-roza-copy readonly hidden aria-label="'+esc(t('কপির জন্য সময়সূচি','Timetable for copying'))+'"></textarea></section>':'')+'</div>';
  }
  const done=(bn,en)=>{
    editor='';dayEdit='';note=t(bn,en);noteError=false;draw();
    container.querySelector('[data-roza-action="edit-range"]')?.focus({preventScroll:true});
  };
  const showEditor=(mode,day='')=>{
    editor=mode;dayEdit=day;note='';noteError=false;draw();
    const form=container.querySelector('[data-roza-form]');
    form?.closest('section')?.scrollIntoView({block:'start'});
    form?.querySelector('input,select,textarea')?.focus({preventScroll:true});
  };
  container.addEventListener('change',e=>{
    if(!e.target.matches?.('[data-roza-period]'))return;
    const state=read(ctx);if(!state||!find(state,e.target.value))return;
    active=e.target.value;editor='';dayEdit='';note='';noteError=false;draw();
    container.querySelector('[data-roza-period]')?.focus({preventScroll:true});
  });
  container.addEventListener('submit',e=>{
    const f=e.target, form=f.dataset?.rozaForm;
    if(!['period','day','batch'].includes(form))return;
    e.preventDefault();
    const s=read(ctx);if(!s){error({error:'missing'});return;}
    const data=new FormData(f);
    if(form==='period'){
      const id=f.dataset.rozaId||ctx.uid(), year=Number(latin(data.get('year')).trim());
      const next=upsert(s,id,{year,start:String(data.get('start')||''),end:String(data.get('end')||''),place:String(data.get('place')||'').trim()});
      if(!next.value){error(next);return;}
      if(commit(next.value)){active=next.period.id;done('রমজান সেভ হয়েছে।','Ramadan saved.');}
    }else if(form==='day'){
      const next=editDay(s,active,f.dataset.rozaId,{
        status:String(data.get('status')||''),sehri:String(data.get('sehri')||''),iftar:String(data.get('iftar')||''),note:String(data.get('note')||'').trim()
      });
      if(!next.value){error(next);return;}
      if(commit(next.value))done('দিনের রেকর্ড সেভ হয়েছে।','Day record saved.');
    }else{
      const next=applyBatch(s,active,String(data.get('rows')||''));
      if(!next.value){error(next);return;}
      if(next.replaced&&!window.confirm(t('আগে লেখা '+numbers.format(next.replaced)+' দিনের সময় এই তালিকা দিয়ে বদলাবেন?','Replace manually entered times on '+numbers.format(next.replaced)+' days?')))return;
      if(commit(next.value))done('সময়সূচি সেভ হয়েছে।','Timetable saved.');
    }
  });
  container.addEventListener('click',async e=>{
    const b=e.target.closest?.('[data-roza-action]');
    if(!b||b.disabled||!container.contains(b))return;
    const action=b.dataset.rozaAction,id=b.dataset.rozaId;
    const state=read(ctx);if(!state){error({error:'missing'});return;}
    const p=shown(state);
    if(action==='new'){showEditor('new');return;}
    if(action==='edit-range'&&p&&p.id===id){showEditor('period');return;}
    if(action==='batch'&&p){showEditor('batch');return;}
    if(action==='cache-fill'&&p){
      const form=b.closest('[data-roza-form="batch"]'),area=form?.elements.rows;
      if(!area)return;
      if(area.value.trim()){say(t('আগের লেখা রেখে নতুন খসড়া বসানো যাবে না। আগে লেখাটা সেভ বা সরাও।','Save or clear the text already in the box before filling it.'),true);return;}
      let cache,zone;try{cache=JSON.parse(localStorage.getItem('hisab-pro-prayer-calendar-v16')||'null');zone=Intl.DateTimeFormat().resolvedOptions().timeZone;}catch{}
      const rows=cacheRows(p,cache,zone,Number(form.elements.lead.value||0));
      if(!rows.length){say(t('ফোনের সময় অঞ্চলের সেভ করা নামাজের সময়ে এই তারিখগুলোর মিল নেই। নামাজের পাতার লোকেশন ও সময় দেখে নাও।','No matching cached prayer times in this phone’s timezone. Check location and times in Prayer.'),true);return;}
      area.value=rows.join('\n');area.focus();
      say(t('খসড়ায় দিন যোগ হয়েছে: ','Days filled in the draft: ')+rows.length+'. '+t('মিলিয়ে সেভ করো।','Review before saving.'));
      return;
    }
    if(action==='edit-day'&&p&&Number.isFinite(stamp(id))&&id>=p.start&&id<=p.end){showEditor('day',id);return;}
    if(action==='cancel'){showEditor('');container.querySelector('[data-roza-action="new"]')?.focus({preventScroll:true});return;}
    if(action==='end29'||action==='end30'){
      const form=b.closest('[data-roza-form="period"]'), date=form?.elements.start.value;
      const end=plus(date,action==='end29'?28:29);
      if(!end){say(t('প্রথমে সঠিক শুরুর তারিখ দিন।','Choose a valid start date first.'),true);return;}
      form.elements.end.value=end;form.elements.year.value=date.slice(0,4);say('');return;
    }
    if(action==='remove'&&p&&p.id===id){
      if(!window.confirm(t('এই রমজানের সময়, রোজার অবস্থা ও নোট মুছবেন?','Delete this Ramadan, including its times, fasting statuses, and notes?')))return;
      if(commit({v:1,periods:state.periods.filter(o=>o.id!==id)})){active='';done('রমজানের রেকর্ড মুছে গেছে।','Ramadan deleted.');}
      return;
    }
    if(action==='clear-day'&&p&&p.records[id]){
      if(!window.confirm(t('এই দিনের সব তথ্য মুছবেন?','Clear all data for this day?')))return;
      const next=editDay(state,p.id,id,emptyDay());
      if(next.value&&commit(next.value))done('দিনের রেকর্ড মুছে গেছে।','Day record cleared.');
      return;
    }
    if(action==='draft-reminder'&&p&&canDraft()){
      const match=typeof id==='string'?id.match(/^(\d{4}-\d{2}-\d{2}):(sehri|iftar)$/):null;
      const draft=match?reminderDraft(p,match[1],match[2],t):null;
      if(!draft){
        say(t('এই সময়টি সেভ নেই বা পেরিয়ে গেছে। কোনো অ্যালার্ম সেট হয়নি।',
          'This time is not saved or has already passed. No alarm was set.'),true);return;
      }
      try{
        if(await window.HisabPersonalAlarm.openDraft(draft)!==true)throw Error('unavailable');
      }catch{say(t('ব্যক্তিগত অ্যালার্মের ফর্ম খোলা যায়নি। কোনো অ্যালার্ম সেট হয়নি।',
        'Could not open the personal alarm form. No alarm was set.'),true);}
      return;
    }
    if(p&&(action==='print'||action==='copy')){
      const doc=timetable(p,t,formatDate,formatTime,n=>numbers.format(n));
      if(!doc)return;
      if(action==='print'){
        try{if(await window.HisabPrint19?.open?.(doc)!==true)throw Error('unavailable');}
        catch{say(t('প্রিন্ট খোলা যায়নি। চাইলে সময়সূচি কপি করুন।','Print preview could not open. You can copy the timetable instead.'),true);}
      }else{
        const text=[doc.title,...doc.context,doc.sections[0].columns.join(' · '),
          ...doc.sections[0].rows.map(r=>r.join(' · '))].join('\n');
        try{await navigator.clipboard.writeText(text);say(t('সময়সূচি কপি হয়েছে।','Timetable copied.'));}
        catch{
          const area=container.querySelector('[data-roza-copy]');
          if(area){area.value=text;area.hidden=false;area.focus();area.select();
            say(t('লেখা বাছাই করা হয়েছে। ফোনের Copy চাপুন।','The text is selected. Use your device’s Copy command.'));}
        }
      }
    }
  });
  draw();
}
hub.register({id:'roza',title:['রমজান ও রোজার হিসাব','Ramadan and fasting'],
  summary:['নিজের তারিখ, রোজা, কাজা এবং সেহরি-ইফতারের সময় লিখে রাখুন','Track your dates, fasts, qaza and suhoor/iftar times'],
  glyph:'☾',noMonth:true,mount,validateStorage:(key,value)=>key===KEY&&validate(value)});
window.HisabRoza27={KEY,validate,cacheRows,stamp,plus,lengthOf,daysOf,count,upsert,editDay,batchRows,applyBatch,timetable,phoneEpoch,reminderDraft,nextReminders};
})();
