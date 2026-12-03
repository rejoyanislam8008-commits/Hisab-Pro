/* Hisab Pro 1.8.2: retain the last good prayer timetable and renew it near expiry. */
(() => {
  'use strict';
  const api=window.HisabProAPI, hook=window.HisabProV17;
  if(!api||!hook)return;
  const key='hisab-pro-prayer-calendar-v16', settingsKey='hisab-pro-prayer-settings-v16', RENEW_IN_DAYS=7, HOUR=3600000;
  const names=['Fajr','Dhuhr','Asr','Maghrib','Isha'];
  const label=(bn,en)=>window.HisabLanguage14?.t?.(bn,en)??(document.documentElement.lang==='en'?en:bn);
  const dateString=d=>d.toISOString().slice(0,10);
  const today=(d,z)=>{
    const parts=new Intl.DateTimeFormat('en-GB',{timeZone:z,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d);
    const get=x=>parts.find(p=>p.type===x)?.value;
    return [get('year'),get('month'),get('day')].join('-');
  };
  const nextDay=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return dateString(d);};
  const validZone=z=>{try{return typeof z==='string'&&z.length<90&&!!today(new Date(),z);}catch{return false;}};
  const validDate=d=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(d||''))return false;
    try{return dateString(new Date(d+'T12:00:00Z'))===d;}catch{return false;}
  };
  function cleanRow(row) {
    if(!validDate(row?.date))return null;
    const prayers={};
    for(const k of names){
      const value=row?.prayers?.[k];
      if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value||''))return null;
      prayers[k]=value;
    }
    return {date:row.date,prayers};
  }
  function clean(original) {
    if(!original||!validZone(original.timezone)||!Array.isArray(original.days)
       ||!original.days.length||original.days.length>120||!['1','2','3','4','5'].includes(String(original.method))
       ||!['0','1'].includes(String(original.school)))return null;
    let mode=original.locationMode;
    if(!mode&&original.city!=='GPS লোকেশন'&&original.country!=='বর্তমান অবস্থান')mode='city';
    const updatedAt=Number(original.updatedAt), sourceUpdatedAt=Number(original.sourceUpdatedAt??original.updatedAt);
    if(!Number.isFinite(updatedAt)||updatedAt<Date.UTC(2020,0,1)||updatedAt>Date.now()+300000||
       !Number.isFinite(sourceUpdatedAt)||sourceUpdatedAt>updatedAt||sourceUpdatedAt<Date.UTC(2020,0,1))return null;
    const out={locationMode:mode,city:'',country:'',timezone:original.timezone,method:String(original.method),
      school:String(original.school),sourceUpdatedAt,updatedAt,days:original.days.map(cleanRow).filter(Boolean)};
    if(out.days.length!==original.days.length||new Set(out.days.map(r=>r.date)).size!==out.days.length)return null;
    if(mode==='gps'){
      const lat=Number(original.point?.latitude),lon=Number(original.point?.longitude);
      if(original.point?.latitude==null||original.point?.longitude==null||
         !Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return null;
      out.city='GPS লোকেশন';out.country='বর্তমান অবস্থান';
      out.point={latitude:Math.round(lat*1000)/1000,longitude:Math.round(lon*1000)/1000};
    }else if(mode==='city'){
      const c=String(original.city||'').trim(),co=String(original.country||'').trim();
      if(!c||!co||c.length>70||co.length>70||/[\x00-\x1f]/.test(c+co))return null;
      out.city=c;out.country=co;
    }else return null;
    return out;
  }
  function source(table){
    return table?JSON.stringify([table.locationMode,table.timezone,table.method,table.school,
      table.locationMode==='gps'?[table.point.latitude,table.point.longitude]:[table.city,table.country]]):'';
  }
  function coverage(table,date=new Date()){
    const days=new Set(table.days.map(r=>r.date));
    let key=today(date,table.timezone), n=0;
    while(n<120&&days.has(key)){n++;key=nextDay(key,1);}
    return n;
  }
  function load(){try{return clean(JSON.parse(localStorage.getItem(key)));}catch{return null;}}
  function alarmChoices(){
    try {
      const picked=JSON.parse(localStorage.getItem(settingsKey))?.enabledPrayers;
      return Array.isArray(picked)?names.filter(v=>picked.includes(v)):undefined;
    } catch{return undefined;}
  }
  let lastNative='', running=false, lastWebAttempt=0, webSource='';
  const bridge=()=>window.HisabPrayer14;
  function importNative(original) {
    const incoming=clean(original), prev=load();
    if(!incoming)return false;
    if(prev&&(source(incoming)!==source(prev)||incoming.updatedAt<=prev.updatedAt
                ||incoming.sourceUpdatedAt<prev.sourceUpdatedAt||coverage(incoming)<=coverage(prev)))return false;
    // A separately recovered native copy may be used after a WebView storage loss.
    try{localStorage.setItem(key,JSON.stringify(incoming));}catch{return false;}
    return true;
  }
  function nativeSync({callOnly=false}={}){
    try{
      const local=load(), choices=alarmChoices();
      const raw=local||choices!==undefined?JSON.stringify({timetable:local,enabledPrayers:choices}):'';
      const same=raw===lastNative;
      if(same&&callOnly)return false;
      const answer=JSON.parse(bridge().syncRenewal(same?'':raw));
      lastNative=raw;
      if(importNative(answer?.timetable)){
        lastNative=JSON.stringify({timetable:load(),enabledPrayers:choices});
        return true;
      }
    }catch{/* A native or storage error cannot discard the old web timetable. */}
    return false;
  }
  function parse(item,expected){
    if(item?.meta?.timezone!==expected)return null;
    const f=String(item?.date?.gregorian?.date??'').match(/^(\d\d)-(\d\d)-(\d{4})$/);
    if(!f)return null;
    const prayers={};
    for(const k of names){
      const m=String(item?.timings?.[k]??'').match(/^((?:[01]\d|2[0-3]):[0-5]\d)(?:\s|$)/);
      if(!m)return null;prayers[k]=m[1];
    }
    return cleanRow({date:[f[3],f[2],f[1]].join('-'),prayers});
  }
  async function month(table,yy,mm) {
    const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);
    const isGps=table.locationMode==='gps', endpoint=isGps?'calendar':'calendarByCity';
    const query=new URLSearchParams({method:table.method,school:table.school,...(isGps?{
      latitude:table.point.latitude,longitude:table.point.longitude,
    }:{city:table.city,country:table.country})});
    try{
      const r=await fetch('https://api.aladhan.com/v1/'+endpoint+'/'+yy+'/'+mm+'?'+query,
        {signal:ctrl.signal,cache:'no-store',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'});
      if(!r.ok)return [];
      const body=await r.json();
      if(body?.code!==200||!Array.isArray(body?.data)||body.data.length<28||body.data.length>31)return [];
      const rows=body.data.map(x=>parse(x,table.timezone)), ym=String(yy)+'-'+String(mm).padStart(2,'0');
      return rows.every(r=>r?.date.startsWith(ym+'-'))&&new Set(rows.map(r=>r.date)).size===rows.length?rows:[];
    }catch{return [];}
    finally{clearTimeout(timer);}
  }
  async function reuseAllowed(table) {
    if(table.locationMode!=='gps')return true;
    // No prompts or new location sampling on app-open. Respect revoked browser consent.
    try{return (await navigator.permissions?.query({name:'geolocation'}))?.state==='granted';}
    catch{return false;}
  }
  async function webRefresh() {
    const original=load();
    if(!original||running||document.hidden||coverage(original)>RENEW_IN_DAYS||navigator.onLine===false)return false;
    const id=source(original),now=Date.now();
    if(webSource===id&&now-lastWebAttempt<HOUR)return false;
    running=true;
    try{
      if(!await reuseAllowed(original))return false;
      webSource=id;lastWebAttempt=now;
      const start=today(new Date(),original.timezone), anchor=new Date(start+'T12:00:00Z');
      const months=[0,1].map(n=>new Date(Date.UTC(anchor.getUTCFullYear(),anchor.getUTCMonth()+n,1,12)));
      const chunks=await Promise.all(months.map(d=>month(original,d.getUTCFullYear(),d.getUTCMonth()+1)));
      if(document.hidden||!await reuseAllowed(original))return false;
      const current=load();
      if(!current||source(current)!==id||current.updatedAt!==original.updatedAt)return false;
      const rows=new Map(original.days.map(r=>[r.date,r]));
      for(const r of chunks.flat())rows.set(r.date,r);
      const candidate={...original,updatedAt:Math.max(Date.now(),original.updatedAt+1),
        days:[...rows.values()].filter(r=>r.date>=start).sort((a,b)=>a.date.localeCompare(b.date))};
      if(!clean(candidate)||coverage(candidate)<=coverage(original))return false;
      localStorage.setItem(key,JSON.stringify(candidate));
      return true;
    }catch{return false;}
    finally{running=false;}
  }
  function drawNote(){
    if(api.ui?.().view!=='prayer')return;
    const target=document.querySelector('.hp19-location');
    if(!target||target.querySelector('.hp20-prayer-renew-note'))return;
    const row=document.createElement('small');row.className='hp20-prayer-renew-note';
    row.textContent=typeof bridge()?.syncRenewal==='function'?
      label('শেষ সপ্তাহে ইন্টারনেট পেলে সময়সূচি আপডেট হবে। ফোন ব্যাকগ্রাউন্ড কাজ দেরি করলে অ্যাপ খুলুন।',
            'The timetable renews online in its last week. Open the app if Android delays background work.'):
      label('ইন্টারনেট থাকলে অ্যাপ খোলা অবস্থায় শেষ সপ্তাহে সময়সূচি আপডেট হবে।',
            'The timetable renews online in its last week when the app is open.');
    target.append(row);
  }
  let renderQueued=false;
  const check=async ()=>{
    if(document.hidden)return;
    const changed=typeof bridge()?.syncRenewal==='function'?nativeSync():await webRefresh();
    if(changed)api.render();
    else drawNote();
  };
  const old=hook.onRender;
  hook.onRender=function(...args){
    const out=old?.apply(this,args);
    drawNote();
    // The preceding prayer UI stores a new manual/GPS selection before rerendering.
    // Sync after rendering, without rebuilding the page while form controls are being drawn.
    if(!renderQueued){
      renderQueued=true;
      setTimeout(()=>{
        renderQueued=false;
        if(typeof bridge()?.syncRenewal==='function'&&nativeSync({callOnly:true}))api.render();
      },0);
    }
    return out;
  };
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
  window.addEventListener('online',()=>{lastWebAttempt=0;check();});
  window.addEventListener('focus',check);
  window.addEventListener('pageshow',check);
  setInterval(check,60000);
  setTimeout(check,0);
  if(bridge()?.syncRenewal){setTimeout(check,6000);setTimeout(check,16000);}
})();
