/* Hisab Pro 2.1: prayer times, full Adhan, and optional device Bengali speech. */
(() => {
  'use strict';
  const app=window.HisabProAPI, hook=window.HisabProV17;
  if (!app||!hook) return;
  const SETTINGS='hisab-pro-prayer-settings-v16', CALENDAR='hisab-pro-prayer-calendar-v16';
  const prayers={Fajr:['ফজর','Fajr'],Dhuhr:['যোহর','Dhuhr'],Asr:['আসর','Asr'],Maghrib:['মাগরিব','Maghrib'],Isha:['এশা','Isha']};
  const keys=Object.keys(prayers);
  const methods=[
    ['4','উম্মুল কুরা (সৌদি আরব)','Umm al-Qura (Saudi Arabia)'],
    ['2','ইসলামিক সোসাইটি অব নর্থ আমেরিকা','Islamic Society of North America'],
    ['3','মুসলিম ওয়ার্ল্ড লীগ','Muslim World League'],
    ['1','ইউনিভার্সিটি অব ইসলামিক সায়েন্সেস করাচি','University of Islamic Sciences, Karachi'],
    ['5','ইজিপশিয়ান জেনারেল অথরিটি','Egyptian General Authority of Survey']
  ];
  const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f;}catch{return f;}};
  const plain=v=>String(v??'');
  const esc=s=>plain(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const t=(bn,en)=>window.HisabLanguage14?.t?.(bn,en)??(document.documentElement.lang==='en'?en:bn);
  const fmtLocale=()=>t('bn-BD','en-GB');
  const native=()=>window.HisabPrayer14;
  const nativeAudioReady=()=>typeof native()?.previewPrayerAudio==='function';
  const dateKey=(date,tz)=>{
    const parts=new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
    const val=k=>parts.find(p=>p.type===k)?.value;
    return [val('year'),val('month'),val('day')].join('-');
  };
  const isoDay=d=>d.toISOString().slice(0,10);
  const nextDate=(iso,n)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return isoDay(d);};
  const localZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone;
  const validZone=tz=>{try{return !!tz&&typeof tz==='string'&&tz.length<90&&!!dateKey(new Date(),tz);}catch{return false;}};
  const trim=v=>plain(v).trim().slice(0,70);
  function currentSettings() {
    const s=read(SETTINGS,{});
    return {...s, city:s.locationMode==='gps'?'':trim(s.city), country:s.locationMode==='gps'?'':trim(s.country),
      method:methods.some(([id])=>id===plain(s.method))?plain(s.method):'4',school:s.school==='1'?'1':'0',
      enabledPrayers:Array.isArray(s.enabledPrayers)?keys.filter(k=>s.enabledPrayers.includes(k)):s.enabled?keys.slice():[],
      audio:!!s.audio,voice:!!s.voice};
  }
  function jsonReply(fn) {
    try{const raw=fn(); if(raw&&typeof raw==='object')return raw; return JSON.parse(raw)||{};}
    catch{return {};}
  }
  function statusNative(){return typeof native()?.status==='function'?jsonReply(()=>native().status()):{};}
  const main=()=>document.getElementById('app-main');
  let pending=false, notice=null, detected=null, staged=null, sequence=0;
  const localized=(bn,en)=>[bn,en];
  const pick=m=>Array.isArray(m)?t(...m):plain(m);
  const hint=(bn,en,type='info')=>{notice={words:[bn,en],type}; paintNotice();};
  function paintNotice() {
    const slot=main()?.querySelector('#hp19-prayer-status');
    if(slot){slot.textContent=pick(notice?.words);slot.dataset.state=notice?.type||'info';}
    const pin=main()?.querySelector('#hp19-gps-coordinates');
    if(pin){pin.textContent=detected?geoText(detected):'';pin.hidden=!detected;}
  }
  function rerender(){if(app.ui?.().view==='prayer')app.render();}
  function readForm(form) {
    const f=new FormData(form);
    return {city:trim(f.get('city')),country:trim(f.get('country')),
      method:methods.some(([id])=>id===f.get('method'))?f.get('method'):'4',
      school:f.get('school')==='1'?'1':'0',
      enabledPrayers:keys.filter(k=>f.has('alarm-'+k)),audio:f.has('audio'),
      voice:nativeAudioReady()?f.has('voice'):currentSettings().voice};
  }
  const geoText=geo=>t('পাওয়া অবস্থান','Detected position')+' · '+geo.latitude.toFixed(2)+'°, '+geo.longitude.toFixed(2)+'°';
  const knownLabel=cal=>{
    if (!cal||!validZone(cal.timezone)) return t('সময়সূচি এখনো সেট হয়নি','No timetable yet');
    return cal.locationMode==='gps'||(cal.city==='GPS লোকেশন'&&cal.country==='বর্তমান অবস্থান')?
      t('GPS','GPS')+' · '+cal.timezone : [cal.city,cal.country,cal.timezone].filter(Boolean).join(' · ');
  };
  function showTime(v){
    if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(v||''))return '—';
    if(t('bn','en')==='en')return v;
    return v.replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[Number(d)]);
  }
  const select=(name, items, value)=>'<select name="'+name+'">'+items.map(([id,bn,en])=>'<option value="'+id+'"'+(value===id?' selected':'')+'>'+esc(t(bn,en))+'</option>').join('')+'</select>';
  const sTxt=(label)=>pick(label);
  const androidReady=()=>typeof native()?.scheduleCalendar==='function';
  let previewSession=0, previewMessage=null;
  const playbackWords={
    idle:['কোনও অডিও বাজছে না।','No audio is playing.'],
    starting:['অডিও শুরু হচ্ছে…','Starting playback…'],
    adhan:['পুরো আযান বাজছে…','Playing the full adhan…'],
    speaking:['বাংলা মনে করিয়ে দেওয়া বাজছে…','Playing the Bengali reminder…'],
    finished:['অডিও শেষ হয়েছে।','Playback finished.'],
    stopped:['অডিও বন্ধ হয়েছে।','Playback stopped.'],
    busy:['একটি নামাজের অ্যালার্ম এখন বাজছে।','A prayer alarm is already playing.'],
    disabled:['পরীক্ষার জন্য আযান বা বাংলা ভয়েসের অন্তত একটি বাছাই করুন।','Select adhan, the Bengali voice, or both to preview.'],
    notifications:['অডিও পরীক্ষার আগে Android নোটিফিকেশন অনুমতি দিন।','Allow Android notifications before previewing audio.'],
    'no-audio':['অ্যাপের আযানের ফাইল বাজানো যায়নি।','The bundled adhan file could not be played.'],
    partial:['বাংলা ভয়েস বাজানো হয়েছে, তবে আযানের ফাইল বাজেনি।','The Bengali reminder played, but the adhan file did not.'],
    'both-error':['আযান বা বাংলা ভয়েস বাজানো যায়নি। Android টেক্সট-টু-স্পিচ সেটিংসে অফলাইন বাংলা ভয়েস দেখুন।','Neither the adhan nor the Bengali reminder could play. Check for an offline Bengali voice in Android settings.'],
    'tts-missing':['ফোনে ইনস্টল করা অফলাইন বাংলা ভয়েস পাওয়া যায়নি। Android-এর টেক্সট-টু-স্পিচ সেটিংসে বাংলা ভয়েস ইনস্টল করুন।','No offline Bengali voice is installed. Install one in Android text-to-speech settings.'],
    'tts-error':['ফোনের বাংলা ভয়েস বাজানো যায়নি।','The phone could not play the Bengali voice.'],
    'tts-timeout':['বাংলা ভয়েস সময়মতো বাজেনি।','The Bengali voice did not respond in time.'],
    focus:['অন্য অডিও চলছে বা ফোন অডিওর অনুমতি দেয়নি। পরে চেষ্টা করুন।','Another sound is active or Android denied audio focus. Try again later.'],
    interrupted:['ফোনের অন্য অডিওর কারণে এটি বন্ধ হয়েছে।','Playback stopped because the phone switched audio focus.'],
    timeout:['অডিও অনেক সময় নিয়েছে, তাই বন্ধ করা হয়েছে।','Playback took too long and was stopped.'],
    failure:['অডিও চালু করা যায়নি।','Playback could not start.'],
    untrusted:['এই পেজ থেকে অডিও চালু করা যায় না।','Audio is unavailable from this page.']
  };
  function showPlayback(state){
    previewMessage=playbackWords[state]||playbackWords.failure;
    const output=main()?.querySelector('#hp21-prayer-audio-status');
    if(output)output.textContent=pick(previewMessage);
  }
  function watchPlayback(generation,tries=0){
    if(generation!==previewSession||!nativeAudioReady()||tries>225)return;
    let state='failure';
    try{state=String(native().prayerAudioStatus());}catch{}
    showPlayback(state);
    if(['starting','adhan','speaking'].includes(state))
      setTimeout(()=>watchPlayback(generation,tries+1),2600);
  }
  function startPreview(form){
    const choices=readForm(form);
    let state='failure';
    try{state=String(native().previewPrayerAudio(choices.audio,choices.voice,t('bn','en')==='en'));}catch{}
    const generation=++previewSession;
    showPlayback(state);
    if(state==='starting')setTimeout(()=>watchPlayback(generation),500);
  }
  function paint() {
    if(app.ui?.().view!=='prayer')return;
    const mount=main(); if(!mount) return;
    if(!staged)staged=currentSettings();
    const s=staged, calendar=read(CALENDAR,null);
    const gps=statusNative();
    const zone=validZone(calendar?.timezone)?calendar.timezone:localZone();
    const locationState=gps.locationEnabled===false?t('ফোনের লোকেশন বন্ধ।','Device location is off.'):
      gps.locationEnabled===true&&gps.locationPermission===false?t('ফোনের লোকেশন চালু, কিন্তু এই অ্যাপের লোকেশন অনুমতি নেই।','Device location is on, but this app does not have location permission.') : '';
    const today=dateKey(new Date(),zone);
    const todayRow=Array.isArray(calendar?.days)?calendar.days.find(d=>d.date===today):null;
    const alarmsState=androidReady()?
      (!gps.notifications&&!gps.exact?t('নোটিফিকেশন ও সঠিক সময়ে অ্যালার্মের অনুমতি দিন।','Allow notifications and exact alarms.'):
       !gps.notifications?t('নোটিফিকেশন অনুমতি দিন।','Allow notifications.'):
       !gps.exact?t('সঠিক সময়ে অ্যালার্মের অনুমতি দিন।','Allow exact alarms.'):
       t('অ্যান্ড্রয়েড অ্যালার্ম অনুমতি প্রস্তুত।','Android alarm permissions are ready.')):
      t('এই ওয়েব/পুরোনো বিল্ডে সময় দেখা যাবে, কিন্তু ফোনের অ্যালার্মের জন্য Update 016-এর Android APK দরকার।','You can view times here. Phone alarms require the Update 016 Android APK.');
    const dates=Array.isArray(calendar?.days)?calendar.days.filter(d=>d.date>=today).map(d=>d.date).sort():[];
    const coverage=dates.length?
      ' '+t('সময়সূচি আছে','Timetable available through')+' '+new Intl.DateTimeFormat(fmtLocale(),{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(dates.at(-1)+'T12:00:00Z'))+'.':'';
    const intro='<div class="hp16-prayer-title"><div><h1>'+esc(t('নামাজের সময় ও অ্যালার্ম','Prayer times and alarms'))+'</h1><p>'+esc(t('স্বয়ংক্রিয় লোকেশন বা শহর থেকে সময়সূচি সেট করুন।','Set your timetable using GPS or a city.'))+'</p></div></div>';
    const loc='<section class="hp16-prayer-panel hp19-location"><h2>'+esc(t('লোকেশন ও সময়','Location and time'))+'</h2><p>'+esc(knownLabel(calendar))+'</p>'
      +'<div class="hp16-prayer-buttons"><button type="button" data-hp19-prayer="gps"'+(pending?' disabled':'')+'>'+esc(t('অটোমেটিক লোকেশন ও সময় সেট','Use GPS and set times'))+'</button>'
      +(typeof native()?.openLocationSettings==='function'?'<button type="button" data-hp19-prayer="location-settings">'+esc(t('ফোনের লোকেশন সেটিংস','Phone location settings'))+'</button>':'')+'</div>'
      +'<small id="hp19-gps-coordinates"'+(detected?'':' hidden')+'>'+esc(detected?geoText(detected):'')+'</small>'
      +(locationState?'<p class="hp16-muted">'+esc(locationState)+'</p>':'')
      +'<small>'+esc(t('প্রথমবার লোকেশন অনুমতি ও ইন্টারনেট লাগবে। সময় আনতে আনুমানিক অবস্থান AlAdhan-এ পাঠানো হয়। শহর লিখেও সময় পাওয়া যাবে।','First-time setup needs location permission and internet. Your approximate position is sent to AlAdhan for times. You can enter a city instead.'))+'</small></section>';
    const row=(name,prayer)=>'<label class="hp16-prayer-time hp19-prayer-row"><span>'+esc(sTxt(name))+'</span><strong>'+esc(showTime(todayRow?.prayers?.[prayer]))+'</strong>'
      +'<input type="checkbox" name="alarm-'+prayer+'" aria-label="'+esc(sTxt(name)+' '+t('অ্যালার্ম','alarm'))+'"'+(s.enabledPrayers.includes(prayer)?' checked':'')+'></label>';
    mount.innerHTML='<div class="hp16-prayer-page">'+intro+loc+
      '<div id="hp19-prayer-status" class="hp16-prayer-note" role="status" aria-live="polite" data-state="'+(notice?.type||'info')+'">'+esc(pick(notice?.words))+'</div>'+
      '<form id="hp19-prayer-form"><section class="hp16-prayer-panel"><h2>'+esc(t('শহর ও গণনার পদ্ধতি','City and calculation method'))+'</h2>'+
      '<div class="hp16-form-grid"><label>'+esc(t('শহর','City'))+'<input name="city" maxlength="70" autocomplete="address-level2" value="'+esc(s.city)+'" placeholder="Dammam"></label>'+
      '<label>'+esc(t('দেশ','Country'))+'<input name="country" maxlength="70" autocomplete="country-name" value="'+esc(s.country)+'" placeholder="Saudi Arabia"></label>'+
      '<label class="wide">'+esc(t('গণনার পদ্ধতি','Calculation method'))+select('method',methods,s.method)+'</label>'+
      '<label class="wide">'+esc(t('আসর গণনা','Asr calculation'))+select('school',[['0','স্ট্যান্ডার্ড / শাফেয়ি','Standard / Shafi'],['1','হানাফি','Hanafi']],s.school)+'</label></div>'+
      '<button class="hp16-primary" type="submit"'+(pending?' disabled':'')+'>'+esc(t('শহর থেকে সময় আনুন','Get times by city'))+'</button></section>'+
      '<section class="hp16-prayer-panel hp19-alarm-panel"><div class="hp16-prayer-heading"><h2>'+esc(t('আজকের সময় ও পাঁচ ওয়াক্তের অ্যালার্ম','Today’s times and five prayer alarms'))+'</h2><span>'+esc(calendar?.timezone||'')+'</span></div>'+
      keys.map(k=>row(prayers[k],k)).join('')+
      '<label class="hp16-check"><input type="checkbox" name="audio"'+(s.audio?' checked':'')+'><span>'+esc(nativeAudioReady()?t('পুরো আযান বাজান','Play the full adhan'):t('অ্যালার্মের সাথে আযান বাজান','Play the adhan with alarms'))+'</span></label>'+
      (nativeAudioReady()?
        '<label class="hp16-check"><input type="checkbox" name="voice"'+(s.voice?' checked':'')+'><span>'+esc(t('বাংলা মনে করিয়ে দেওয়া','Play the Bengali reminder'))+'</span></label>'+
        '<p class="hp16-muted">'+esc(t('দুটোই চালু থাকলে পুরো আযানের পর বাংলা ভয়েস বাজবে। শুধু ভয়েস চালু থাকলে নামাজের সময় সরাসরি বাজবে। ফোনে অফলাইন বাংলা ভয়েস ইনস্টল থাকতে হবে।','With both enabled, the Bengali reminder plays after the full adhan. With voice only, it plays at prayer time. An installed offline Bengali voice is required.'))+'</p>'+
        '<p class="hp16-muted" id="hp21-prayer-audio-status" role="status" aria-live="polite">'+esc(pick(previewMessage))+'</p>':
        '<p class="hp16-muted">'+esc(t('পুরো আযান ও বাংলা ভয়েস পরীক্ষার জন্য Update 016-এর Android অ্যাপ দরকার।','Install the Update 016 Android APK for full adhan playback and the Bengali reminder.'))+'</p>')+
      '<p class="hp16-muted" id="hp19-native-status">'+esc(alarmsState+coverage)+'</p>'+
      '<div class="hp16-prayer-buttons"><button type="button" data-hp19-prayer="save"'+(pending||!androidReady()?' disabled':'')+'>'+esc(t('বাছাই করা অ্যালার্ম সেভ','Save selected alarms'))+'</button>'+
      (androidReady()?'<button type="button" data-hp19-prayer="permissions">'+esc(t('অ্যালার্ম অনুমতি','Alarm permissions'))+'</button><button type="button" data-hp19-prayer="stop"'+(pending?' disabled':'')+'>'+esc(t('সব অ্যালার্ম বন্ধ','Turn all alarms off'))+'</button>':'')+
      (nativeAudioReady()?
        '<button type="button" data-hp19-prayer="preview">'+esc(t('বাছাই করা অডিও পরীক্ষা','Preview selected audio'))+'</button>'+
        '<button type="button" data-hp19-prayer="stopaudio">'+esc(t('বাজতে থাকা অডিও বন্ধ','Stop playing audio'))+'</button>':
        typeof window.HisabProPrayers?.testAudio==='function'?
          '<button type="button" data-hp19-prayer="preview">'+esc(t('আগের প্লেয়ারে আযান শুনুন','Preview adhan in the existing player'))+'</button>':'')+'</div>'+
      '<small>'+esc(t('সময় স্থানীয় মসজিদের সময়ের সঙ্গে মিলিয়ে নিন।','Check the times against your local mosque.'))+'</small></section></form></div>';
  }
  const tell=(m,kind)=>hint(...m,kind);
  const err=(bn,en)=>Object.assign(new Error(en),{words:[bn,en]});
  const networkError=()=>err('সময়সূচি পাওয়া যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন, অথবা শহর ও দেশ লিখুন।','The timetable could not be loaded. Check the internet and retry, or enter a city and country.');
  function getLocationBrowser() {
    if(!window.isSecureContext||!navigator.geolocation)return Promise.reject({code:4});
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject({code:3}),19000);
      const done=(fn,x)=>{clearTimeout(timer);fn(x);};
      try{navigator.geolocation.getCurrentPosition(p=>done(resolve,p.coords),e=>done(reject,e),{enableHighAccuracy:false,timeout:15500,maximumAge:180000});}
      catch(e){done(reject,e);}
    });
  }
  function getLocationNative() {
    const token=++sequence;
    return new Promise((resolve,reject)=>{
      const done=(fn,x)=>{clearTimeout(timer);delete window.hisab18LocationResult;fn(x);};
      const timer=setTimeout(()=>done(reject,{code:3}),50000);
      window.hisab18LocationResult=(id,value,error)=>{if(id!==token)return;if(error)done(reject,{code:Number(error)===4?5:Number(error)});else done(resolve,value||{});};
      try{window.HisabProLocation.locate(token);}catch(e){done(reject,e);}
    });
  }
  async function coords() {
    const n=statusNative();
    if(n.locationEnabled===false)throw {code:5};
    const fromNative=typeof window.HisabProLocation?.locate==='function';
    try{return await (fromNative?getLocationNative():getLocationBrowser());}
    catch(e){
      if(fromNative&&![1,5].includes(Number(e?.code))&&window.isSecureContext&&navigator.geolocation){
        try{return await getLocationBrowser();}catch{throw e;}
      }
      throw e;
    }
  }
  function geoError(code) {
    switch(Number(code)){
      case 1:return localized('অ্যাপের লোকেশন অনুমতি নেই। ফোনের লোকেশন সেটিংস থেকে অনুমতি দিন, অথবা শহর লিখুন।','Location permission is off. Allow it in your phone settings, or enter a city.');
      case 5:return localized('ফোনের লোকেশন বন্ধ। ফোনের লোকেশন সেটিংস থেকে চালু করুন।','Device location is off. Turn it on in your phone’s location settings.');
      case 4:return localized('এই বিল্ডে GPS পাওয়া যাচ্ছে না। নতুন Android APK ব্যবহার করুন, অথবা শহর লিখুন।','GPS is unavailable in this build. Use the updated APK, or enter a city.');
      default:return localized('ফোন থেকে লোকেশন পাওয়া যায়নি। খোলা জায়গায় আবার চেষ্টা করুন, অথবা শহর লিখুন।','The phone did not return a location. Retry in an open area, or enter a city.');
    }
  }
  async function getJSON(path,prefs,loc) {
    const url=new URL('https://api.aladhan.com/v1/'+path);
    url.search=new URLSearchParams({...loc,method:prefs.method,school:prefs.school});
    const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),11500);
    try{
      const r=await fetch(url,{signal:ctl.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
      if(!r.ok)throw networkError();
      const j=await r.json();
      if(j.code!==200||!j.data)throw networkError();
      return j.data;
    }finally{clearTimeout(timer);}
  }
  function parseRow(value) {
    const date=plain(value?.date?.gregorian?.date).match(/^(\d{2})-(\d{2})-(\d{4})$/);
    if(!date||!validZone(value?.meta?.timezone))return null;
    const timings={};
    for(const k of keys) {
      const time=plain(value?.timings?.[k]).match(/^([01]\d|2[0-3]):[0-5]\d(?=\s|$)/);
      if(!time)return null;
      timings[k]=time[0];
    }
    const iso=[date[3],date[2],date[1]].join('-'), jsDate=new Date(iso+'T12:00:00Z');
    return Number.isNaN(jsDate.getTime())||isoDay(jsDate)!==iso?null:{timezone:value.meta.timezone,date:iso,prayers:timings};
  }
  function pickDays(items) {
    const rows=items.map(parseRow).filter(Boolean);
    const zone=rows[0]?.timezone;
    if(!zone)throw networkError();
    const today=dateKey(new Date(),zone), byDay=new Map();
    for(const {timezone,...row} of rows)if(timezone===zone&&row.date>=today)byDay.set(row.date,row);
    if(!byDay.has(today))throw networkError();
    return {timezone:zone,days:[...byDay.values()].sort((a,b)=>a.date.localeCompare(b.date))};
  }
  async function requestCalendar(s,point) {
    const loc=point?{latitude:point.latitude.toFixed(3),longitude:point.longitude.toFixed(3)}:{city:s.city,country:s.country};
    const ref=new Date(), around=[];
    if(ref.getDate()<=2)around.push(-1);
    around.push(0,1);
    const base=point?'calendar':'calendarByCity', daily=point?'timings':'timingsByCity';
    const monthly=await Promise.allSettled(around.map(delta=>{
      const dt=new Date(ref.getFullYear(),ref.getMonth()+delta,1);
      return getJSON(base+'/'+dt.getFullYear()+'/'+(dt.getMonth()+1),s,loc);
    }));
    const candidates=monthly.flatMap(p=>p.status==='fulfilled'&&Array.isArray(p.value)?p.value:[]);
    let schedule;
    try{schedule=pickDays(candidates);}catch{
      const now=dateKey(ref,localZone()), days=[-1,0,1,2].map(n=>nextDate(now,n).split('-').reverse().join('-'));
      const quick=await Promise.allSettled(days.map(d=>getJSON(daily+'/'+d,s,loc)));
      schedule=pickDays(candidates.concat(quick.flatMap(p=>p.status==='fulfilled'?[p.value]:[])));
    }
    const source={city:point?'GPS লোকেশন':s.city,country:point?'বর্তমান অবস্থান':s.country,method:s.method,school:s.school,locationMode:point?'gps':'city'};
    if(point)source.point={latitude:Number(loc.latitude),longitude:Number(loc.longitude)};
    return {...source,...schedule,updatedAt:Date.now()};
  }
  function equivalent(c,s,geo) {
    const today=c&&validZone(c.timezone)?dateKey(new Date(),c.timezone):'';
    if(!today||!c.days?.some(d=>d.date===today)||String(c.method)!==s.method||String(c.school)!==s.school)return false;
    if(!geo)return c.locationMode!=='gps'&&plain(c.city).toLowerCase()===s.city.toLowerCase()&&plain(c.country).toLowerCase()===s.country.toLowerCase();
    return c.locationMode==='gps'&&Number.isFinite(c.point?.latitude)&&Number.isFinite(c.point?.longitude)&&
      Math.abs(c.point.latitude-geo.latitude)<.03&&Math.abs(c.point.longitude-geo.longitude)<.03;
  }
  function stopNative() {
    const reply=jsonReply(()=>native().stopAlarms());
    if(reply.ok===false||Object.keys(reply).length===0)return false;
    try{window.HisabProPrayers?.stopAlarms?.();}catch{}
    return true;
  }
  function alarmMessage(prefs,calendar) {
    if(!prefs.enabledPrayers.length) {
      return stopNative()?localized('সব নামাজের অ্যালার্ম বন্ধ।','All prayer alarms are off.'):localized('অ্যালার্ম বন্ধ হয়েছে কি না নিশ্চিত করা যায়নি।','Could not confirm that the alarms were turned off.');
    }
    if(!validZone(calendar?.timezone)||!Array.isArray(calendar.days)||!calendar.days.some(d=>d.date>=dateKey(new Date(),calendar.timezone))) {
      return localized('আগে নতুন নামাজের সময়সূচি আনুন। কোনো নতুন অ্যালার্ম সেট হয়নি।','Load a current timetable first. No new alarms were scheduled.');
    }
    const res=jsonReply(()=>native().scheduleCalendar(JSON.stringify({timezone:calendar.timezone,days:calendar.days,
      enabledPrayers:prefs.enabledPrayers,audio:!!prefs.audio,voice:!!prefs.voice,lang:t('bn','en')})));
    if(res.ok===true&&Number(res.scheduled)>0){
      try{window.HisabProPrayers?.stopAlarms?.();}catch{}
      return localized(Number(res.scheduled).toLocaleString('bn-BD')+'টি অ্যালার্ম সময়সূচিতে রাখা হয়েছে।',res.scheduled+' alarms scheduled.');
    }
    if(res.reason==='channel')return localized('নামাজের নোটিফিকেশন চ্যানেল বন্ধ। Android সেটিংসে চালু করে আবার সেভ করুন।','The prayer notification channel is off. Enable it in Android settings, then save again.');
    if(res.exact===false||res.notifications===false)
      return localized('অ্যালার্ম এখনো সেট হয়নি। অ্যালার্ম ও নোটিফিকেশন অনুমতি দিয়ে আবার সেভ করুন।','Alarms were not set. Allow exact alarms and notifications, then save again.');
    return localized('নতুন অ্যালার্ম সেট হয়নি। নতুন সময়সূচি এনে আবার চেষ্টা করুন।','No new alarms were scheduled. Refresh the timetable and try again.');
  }
  async function update(mode) {
    if(pending)return;
    const form=main()?.querySelector('#hp19-prayer-form');
    if(!form)return;
    staged=readForm(form);
    const query={...staged};
    if(mode==='city'&&(!query.city||!query.country)) {
      hint('শহর ও দেশ দুটোই লিখুন।','Enter both city and country.','warning');
      form.elements[query.city?'country':'city']?.focus();return;
    }
    pending=true;detected=null;rerender();
    let point=null;
    try{
      if(mode==='gps'){
        hint('ফোনের লোকেশন যাচাই হচ্ছে…','Checking phone location…');
        point=await coords();
        if(!Number.isFinite(point?.latitude)||!Number.isFinite(point?.longitude)||Math.abs(point.latitude)>90||Math.abs(point.longitude)>180)throw {code:2};
        detected=point;
      }
      hint('নামাজের সময়সূচি আনা হচ্ছে…','Loading the prayer timetable…');
      let calendar, usedCache=false;
      try{calendar=await requestCalendar(query,point);}
      catch(e){
        const previous=read(CALENDAR,null);
        if(!equivalent(previous,query,point))throw e;
        calendar=previous;usedCache=true;
      }
      if(!usedCache){
        const before=localStorage.getItem(CALENDAR), saved=read(SETTINGS,{});
        const location={city:calendar.city,country:calendar.country,
          locationMode:calendar.locationMode,method:calendar.method,school:calendar.school};
        localStorage.setItem(CALENDAR,JSON.stringify(calendar));
        try{localStorage.setItem(SETTINGS,JSON.stringify({...saved,...location}));}
        catch(e){if(before===null)localStorage.removeItem(CALENDAR);else localStorage.setItem(CALENDAR,before);throw e;}
        staged={...(staged??currentSettings()),...location,city:point?'':location.city,country:point?'':location.country};
      }
      // Respect the last saved alarm choices, not checkboxes that are still being edited.
      const saved=currentSettings();
      let words=usedCache?localized('ইন্টারনেট নেই; একই লোকেশনের সেভ করা সময়সূচি দেখানো হচ্ছে।','Showing the saved timetable for this location because the network is unavailable.'):
        localized('লোকেশন ও সময়সূচি সেভ হয়েছে।','Location and timetable saved.');
      if(!usedCache&&calendar.days.length<7)words=localized('কয়েক দিনের সময় পাওয়া গেছে। পুরো মাস পেতে পরে আবার আপডেট করুন।','Times for a few days are available. Refresh later for the full month.');
      if(!usedCache&&androidReady()&&saved.enabledPrayers.length) {
        const alarms=alarmMessage(saved,calendar);
        words=[words[0]+' '+alarms[0],words[1]+' '+alarms[1]];
      }
      tell(words,usedCache?'warning':'info');
    }catch(e){
      tell(e?.words||(mode==='gps'&&!point?geoError(e?.code):networkError().words),'warning');
    }finally{pending=false;rerender();}
  }
  function keepAlarmPrefs(s) {
    localStorage.setItem(SETTINGS,JSON.stringify({...read(SETTINGS,{}),enabled:s.enabledPrayers.length>0,
      enabledPrayers:s.enabledPrayers,audio:s.audio,voice:s.voice}));
  }
  const prev=hook.onRender;
  hook.onRender=function(...args){const out=prev?.apply(this,args);if(app.ui?.().view==='prayer')paint();else staged=null;return out;};
  document.addEventListener('input',e=>{
    if(e.target.closest?.('#hp19-prayer-form'))staged=readForm(e.target.closest('#hp19-prayer-form'));
  });
  document.addEventListener('submit',e=>{
    if(e.target.id!=='hp19-prayer-form')return;
    e.preventDefault();e.stopImmediatePropagation();update('city');
  },true);
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-hp19-prayer]');
    if(!b||b.disabled)return;
    e.preventDefault();e.stopImmediatePropagation();
    const action=b.dataset.hp19Prayer;
    if(action==='gps'){update('gps');return;}
    if(action==='location-settings'){try{native()?.openLocationSettings?.();}catch{}return;}
    if(action==='permissions'){try{native()?.openPermissions?.();}catch{}return;}
    if(action==='stopaudio'){
      const generation=++previewSession;
      try{native()?.stopPrayerAudio?.();setTimeout(()=>watchPlayback(generation),300);}catch{showPlayback('failure');}
      return;
    }
    const form=main()?.querySelector('#hp19-prayer-form');
    if(action==='preview'){
      if(form&&nativeAudioReady())startPreview(form);
      else try{window.HisabProPrayers?.testAudio?.();}catch{}
      return;
    }
    if(!form||pending||!androidReady())return;
    staged=readForm(form);
    if(action==='stop')staged.enabledPrayers=[];
    if(action==='save'||action==='stop'){
      try{
        keepAlarmPrefs(staged);
        tell(alarmMessage(staged,read(CALENDAR,null)),'info');
      } catch{hint('অ্যালার্মের পছন্দ সেভ করা যায়নি।','Alarm preferences could not be saved.','warning');}
      rerender();
    }
  },true);
  window.addEventListener('focus',()=>{if(!pending&&app.ui?.().view==='prayer')rerender();});
  if(app.ui?.().view==='prayer')app.render();
})();
