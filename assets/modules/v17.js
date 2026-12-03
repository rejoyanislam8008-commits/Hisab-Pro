/* Hisab Pro v1.7 — full-width UI, optional GPS prayer schedule and safe navigation. */
(()=>{'use strict';
 const api=window.HisabProAPI;if(!api)return;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const svg={home:'<path d="m3 10 9-7 9 7v10H4z"/><path d="M9 21v-7h6v7"/>',ledger:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 10h18m-5 5h2"/>',plus:'<path d="M12 4v16M4 12h16"/>',prayer:'<path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',more:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'};
 const icon=k=>`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg[k]}</svg>`;
 const SETTINGS='hisab-pro-prayer-settings-v16',CALENDAR='hisab-pro-prayer-calendar-v16';
 const PRAYERS=['Fajr','Dhuhr','Asr','Maghrib','Isha'];
 let locating=false,locMessage='';
 function onRender(){
  document.documentElement.classList.add('hp17-ready');
  const bottom=document.getElementById('bottom-nav');const main=document.getElementById('app-main');if(!bottom||!main)return;
  const view=api.ui().view;bottom.className='bottom-nav hp16-bottom hp17-bottom';
  bottom.innerHTML=[['home','হোম'],['ledger','হিসাব'],['add','যোগ করুন'],['prayer','নামাজ'],['more','মেনু']].map(([key,label])=>{
   if(key==='add')return `<button type="button" class="hp16-nav hp17-add" data-modal="quick" aria-label="নতুন হিসাব যোগ করুন">${icon('plus')}<span>${label}</span></button>`;
   return `<button type="button" class="hp16-nav ${view===key||(key==='more'&&!['home','ledger','prayer'].includes(view))?'active':''}" data-nav="${key}">${icon(key)}<span>${label}</span></button>`;
  }).join('');
  const old=document.getElementById('hp16-add-fab');if(old)old.remove();
  if(view==='prayer'&&!main.querySelector('.hp17-location')){
   const panel=main.querySelector('#hp16-prayer-form');if(panel){
    const card=document.createElement('div');card.className='hp17-location';card.innerHTML='<div><strong>লোকেশন দিয়ে নামাজের সময়</strong><small>আপনি চাপলে ফোন লোকেশন অনুমতি চাইবে। শহর লিখতে হবে না; সময় স্বয়ংক্রিয়ভাবে সেট হবে।</small></div><button type="button" data-hp17="location">লোকেশন সেট করুন</button><small class="hp17-loc-status" role="status"></small>';
    panel.parentNode.insertBefore(card,panel);card.querySelector('.hp17-loc-status').textContent=locMessage;
   }
  }
  if(view==='home'){const bar=document.getElementById('hp16-greeting-banner');if(bar&&!bar.hasAttribute('data-hp17')){bar.setAttribute('data-hp17','true');bar.setAttribute('aria-label','বর্তমান সময় অনুযায়ী শুভেচ্ছা ও ঘড়ি');}}
  refreshClock();
 }
 function nowInZone(){const cal=read(CALENDAR,null);const zone=cal?.timezone;const now=new Date();if(zone){try{const parts=new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:'2-digit',hourCycle:'h23'}).formatToParts(now);const h=Number(parts.find(p=>p.type==='hour')?.value);if(Number.isInteger(h))return {now,h,zone};}catch(e){}}return {now,h:now.getHours(),zone:''};}
 function refreshClock(){const el=document.getElementById('hp16-clock');if(!el)return;const {now,h,zone}=nowInZone();let greeting=h<5?'শুভ রাত্রি':h<12?'শুভ সকাল':h<16?'শুভ দুপুর':h<19?'শুভ বিকাল':'শুভ সন্ধ্যা';let phase=h<5?'late':h<11?'morning':h<16?'noon':h<19?'evening':'night';const title=document.getElementById('hp16-greet'),banner=document.getElementById('hp16-greeting-banner');
  if(title)title.textContent=greeting;
  if(banner)banner.dataset.phase=phase;
  try{el.textContent=new Intl.DateTimeFormat('bn-BD',{timeZone:zone||undefined,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true}).format(now);}catch(e){}
  const info=el.nextElementSibling;if(info&&info.tagName==='SPAN')info.textContent=zone?'লোকেশন সময় · '+zone:'ফোনের সময়';
 }
 setInterval(refreshClock,1000);
 function read(k,def){try{let val=localStorage.getItem(k);return val?JSON.parse(val):def;}catch(e){return def;}}
 function dateKey(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
 async function calendarByGPS(lat,lon,method,school){
  const now=new Date();const months=[new Date(now.getFullYear(),now.getMonth(),1),new Date(now.getFullYear(),now.getMonth()+1,1)];
  const chunks=await Promise.all(months.map(async d=>{const u=new URL(`https://api.aladhan.com/v1/calendar/${d.getFullYear()}/${d.getMonth()+1}`);u.searchParams.set('latitude',String(lat));u.searchParams.set('longitude',String(lon));u.searchParams.set('method',method);u.searchParams.set('school',school);const r=await fetch(u.href,{cache:'no-store'});if(!r.ok)throw new Error('নামাজের সময় সার্ভার পাওয়া যাচ্ছে না');const body=await r.json();if(body.code!==200||!Array.isArray(body.data))throw new Error('লোকেশনের নামাজের সময় পাওয়া যায়নি');return body.data;}));
  const all=chunks.flat(),timezone=all[0]?.meta?.timezone;
  if(typeof timezone!=='string'||!/^[A-Za-z0-9_+\/-]{2,90}$/.test(timezone))throw new Error('সঠিক টাইমজোন পাওয়া যায়নি');
  const days=all.map(r=>{const p=(r.date?.gregorian?.date||'').split('-');const prayers={};for(const k of PRAYERS){const m=String(r.timings?.[k]||'').match(/^([01]\d|2[0-3]):[0-5]\d/);if(!m)throw new Error('নামাজের সময় সম্পূর্ণ পাওয়া যায়নি');prayers[k]=m[0];}return{date:p.length===3?`${p[2]}-${p[1]}-${p[0]}`:'',prayers};}).filter(d=>/^\d{4}-\d\d-\d\d$/.test(d.date));
  if(days.length<25)throw new Error('পর্যাপ্ত সময় পাওয়া যায়নি');
  return {city:'GPS লোকেশন',country:'বর্তমান অবস্থান',timezone,days,method,school,updatedAt:Date.now()};
 }
 function message(m){locMessage=m;const n=document.querySelector('.hp17-loc-status');if(n)n.textContent=m;}
 async function getGPS(){if(locating)return;if(!navigator.geolocation){message('ফোনে লোকেশন সুবিধা নেই। হাতে শহর লিখুন।');return;}
  locating=true;const button=document.querySelector('[data-hp17=location]');if(button)button.disabled=true;
  message('লোকেশন অনুমতি দিন; নামাজের সময় আনা হচ্ছে…');
  try{
   const position=await new Promise((res,rej)=>navigator.geolocation.getCurrentPosition(res,rej,{enableHighAccuracy:false,timeout:20000,maximumAge:300000}));
   const lat=position.coords.latitude,lon=position.coords.longitude;
   if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw new Error('লোকেশন সঠিক নয়');
   const prior=read(SETTINGS,{}),method=String(prior.method||'4'),school=String(prior.school||'0');
   const calendar=await calendarByGPS(lat,lon,method,school);
   const settings={...prior,city:'GPS লোকেশন',country:'বর্তমান অবস্থান',method,school,locationMode:'gps',enabled:!!prior.enabled,audio:!!prior.audio,voice:!!prior.voice};
   localStorage.setItem(SETTINGS,JSON.stringify(settings));localStorage.setItem(CALENDAR,JSON.stringify(calendar));
   const native=window.HisabProPrayers;
   if(native&&settings.enabled){const reply=native.scheduleCalendar(JSON.stringify({...calendar,enabled:true,audio:settings.audio,voice:settings.voice}));if(String(reply).startsWith('error:'))throw new Error(reply);}
   message('লোকেশন অনুযায়ী '+calendar.timezone+' সময় সেভ হয়েছে। অ্যালার্ম চালু করতে নোটিফিকেশন অনুমতি যাচাই করুন।');api.toast('লোকেশন অনুযায়ী নামাজের সময় প্রস্তুত');
   api.render();
  }catch(e){const denied=e?.code===1;message(denied?'লোকেশন অনুমতি দেওয়া হয়নি। শহর লিখেও সেট করতে পারবেন।':('লোকেশন/সময়সূচি পাওয়া যায়নি: '+(e?.message||'আবার চেষ্টা করুন')));}finally{locating=false;const b=document.querySelector('[data-hp17=location]');if(b)b.disabled=false;}
 }
 document.addEventListener('submit',e=>{if(e.target?.id!=='hp16-prayer-form')return;const f=new FormData(e.target);if(String(f.get('city'))==='GPS লোকেশন'&&String(f.get('country'))==='বর্তমান অবস্থান'){
   e.preventDefault();e.stopImmediatePropagation();getGPS();
  }},true);
 document.addEventListener('click',e=>{if(e.target.closest('[data-hp17=location]')){e.preventDefault();getGPS();}},true);
 window.HisabProV17={onRender,calendarByGPS,refreshClock};api.render();
})();
