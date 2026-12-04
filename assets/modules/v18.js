/* Hisab Pro 1.8. Finance storage stays with the existing app. */
(() => {
  'use strict';
  const api = window.HisabProAPI, v17 = window.HisabProV17;
  if (!api || !v17) return; // The startup screen offers a retry if a dependency failed.
  const root = document.documentElement, main = document.getElementById('app-main');
  const settingsKey = 'hisab-pro-prayer-settings-v16', calendarKey = 'hisab-pro-prayer-calendar-v16';
  const legacyTheme = 'hisab-pro-visual-theme-v132', themeKey = 'hisab-pro-theme-v18';
  const themeNames = {royal: 'রয়্যাল লাইট', midnight: 'মিডনাইট ব্লু', graphite: 'গ্রাফাইট'};
  const order = ['royal', 'midnight', 'graphite'];
  const names = {Fajr:'ফজর', Dhuhr:'যোহর', Asr:'আসর', Maghrib:'মাগরিব', Isha:'এশা'};
  const shapes = {
    moon:'<path d="M20.5 14.3A8.5 8.5 0 0 1 9.7 3.5 9 9 0 1 0 20.5 14.3Z"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/>',
    eye:'<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
    hide:'<path d="M3 3l18 18M10.5 6.1C17.3 5 22 12 22 12a17 17 0 0 1-3 3.5M7 7.5A19 19 0 0 0 2 12s3.5 6 10 6c1.4 0 2.6-.3 3.7-.8"/>',
    up:'<path d="M12 20V4m-6 6 6-6 6 6"/>',
    down:'<path d="M12 4v16m-6-6 6 6 6-6"/>',
    save:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M4 10h16m-5 5h3M7 6V4h10v2"/>',
    note:'<path d="M14 3H6v18h12V8Zm0 0v5h4m-9 4h6m-6 4h6"/>',
    ledger:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 10h18m-5 5h2"/>',
    rent:'<path d="m3 10 9-7 9 7M5 9v12h14V9M10 21v-7h4v7"/>',
    report:'<path d="M5 20v-5m7 5V9m7 11V4"/>',
    attendance:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4m8-4v4m-7 9 2 2 4-4"/>'
  };
  const icon = n => '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + shapes[n] + '</svg>';
  const read = (key, fallback) => { try {return JSON.parse(localStorage.getItem(key)) ?? fallback;} catch {return fallback;} };
  const text = (tag, value, cls) => {const el=document.createElement(tag); el.textContent=value;if(cls)el.className=cls;return el;};
  let hiddenBalance = false, locating = false, status = '', lastDetected = '';
  const savedTheme = () => {
    try {
      const picked=localStorage.getItem(themeKey), prior=localStorage.getItem(legacyTheme);
      if(prior==='light') return 'royal';
      if(prior!==null && picked==='royal') return 'midnight';
      return order.includes(picked) ? picked : 'midnight';
    } catch {return 'midnight';}
  };
  function applyTheme(next) {
    root.dataset.hp18Theme=next;
    root.classList.toggle('hp-dark',next!=='royal');
    root.setAttribute('data-hp-theme',next==='royal'?'light':'dark');
    root.style.colorScheme=next==='royal'?'light':'dark';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', {royal:'#faf2e5',midnight:'#07152b',graphite:'#121418'}[next]);
    const control=document.querySelector('[data-hp18-theme-toggle]');
    if(control){
      const label='থিম: '+themeNames[next]+'। বদলাতে চাপুন';
      control.innerHTML=icon(next==='royal'?'moon':'sun');
      control.title=label; control.setAttribute('aria-label',label);
    }
  }
  function topBar() {
    const actions=document.querySelector('.top-actions');
    if(actions && !actions.querySelector('[data-hp18-theme-toggle]')){
      const b=document.createElement('button'); b.type='button';
      b.dataset.hp18ThemeToggle=''; actions.prepend(b);
    }
    const settings=main.querySelector('.ed-theme-options');
    if(settings){
      const title=settings.parentElement.querySelector('p');if(title)title.textContent='তিনটি থিমের যেকোনোটি বেছে নিন। আপনার হিসাব বদলাবে না।';
      settings.replaceChildren(...order.map(next=>{
        const b=text('button',themeNames[next],'ed-theme-option');b.type='button';b.dataset.hp18ThemeChoice=next;
        b.setAttribute('aria-pressed',String(next===savedTheme()));return b;
      }));
    }
    applyTheme(savedTheme());
  }
  function showBalance() {
    const balance=main.querySelector('.hp16-balance'), amount=balance?.querySelector('strong');
    const button=balance?.querySelector('[data-hp18-peek]');
    if(!balance||!amount||!button)return;
    amount.hidden=hiddenBalance;
    balance.querySelector('.hp18-mask')?.toggleAttribute('hidden',!hiddenBalance);
    balance.querySelector('.hp18-mini')?.toggleAttribute('hidden',hiddenBalance);
    button.innerHTML=icon(hiddenBalance?'hide':'eye');
    button.setAttribute('aria-pressed',String(hiddenBalance));
    button.setAttribute('aria-label',hiddenBalance?'ব্যালেন্স দেখান':'ব্যালেন্স লুকান');
  }
  function miniChart(t, rows) {
    const income=Math.max(0,Number(t.income)||0), expense=Math.max(0,Number(t.expenses)||0);
    const ratio=income+expense?income/(income+expense):0;
    if(root.dataset.hp18Theme==='graphite') {
      const dash=(ratio*100).toFixed(2);
      return '<svg class="hp18-mini" viewBox="0 0 92 78" role="img" aria-label="এই মাসের আয় ও ব্যয়ের অনুপাত"><circle cx="48" cy="39" r="26" fill="none" stroke="var(--outline)" stroke-width="8"/>'+
        (income+expense?'<circle cx="48" cy="39" r="26" pathLength="100" fill="none" stroke="var(--neg)" stroke-width="8"/><circle cx="48" cy="39" r="26" pathLength="100" transform="rotate(-90 48 39)" fill="none" stroke="var(--steel)" stroke-width="8" stroke-dasharray="'+dash+' 100"/>':'')+
        '<path d="M39 47v-7m9 7V32m9 15V25" stroke="var(--accent)" stroke-width="4" stroke-linecap="round"/></svg>';
    }
    if(root.dataset.hp18Theme==='royal'||!rows.length) return '';
    let sum=0; const values=[0,...rows.map(r=>sum+=(Number(r.amount)||0)*(r.type==='income'?1:-1))];
    const low=Math.min(...values), span=Math.max(...values)-low||1;
    const points=values.map((v,i)=>(5+i/(values.length-1)*106).toFixed(2)+','+(57-(v-low)*39/span).toFixed(2));
    return '<svg class="hp18-mini" viewBox="0 0 116 66" role="img" aria-label="এই মাসের লেনদেনের প্রবণতা"><path d="M5 20h106M5 38h106M5 57h106" stroke="var(--outline)" fill="none"/><polyline points="'+points.join(' ')+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  function decorateHome() {
    const home=main.querySelector('.hp16-home'), balance=home?.querySelector('.hp16-balance');
    if(!home||!balance||home.dataset.hp18) return;
    home.dataset.hp18='true';
    const summary=home.querySelector('.hp16-summary'), graph=home.querySelector('.hp16-graph'), quick=home.querySelector('.hp16-quick');
    const state=api.state(),day=api.todayDate(),month=day.slice(0,7),curr=state.profile.currency;
    const tr=(bn,en)=>window.HisabLanguage14?.t?.(bn,en)??bn;
    const cash=m=>{
      const math=window.HisabWallet20,core=window.HisabHome24;
      if(math&&core)return core.cash(state,m,day,math,api.txnCurrency20);
      const totals=api.totals(m);
      return {income:totals.income,expenses:totals.expenses,savings:totals.savings,digits:curr==='KWD'?3:2,rows:[]};
    };
    const t=cash(month),rows=t.rows.slice(-60),fmt=new Intl.NumberFormat(tr('bn-BD','en-GB'),{maximumFractionDigits:t.digits});
    const summaryLabels=[tr('এই মাসে টাকা এসেছে','Money in this month'),tr('এই মাসে খরচ','Spending this month'),tr('সঞ্চয়ে জমা (নিট)','Net saved this month')];
    const vals=[t.income,t.expenses,t.savings];
    summary?.querySelectorAll(':scope>div').forEach((tile,i)=>{
      tile.insertAdjacentHTML('afterbegin',icon(['up','down','save'][i]));
      tile.querySelector('span').textContent=summaryLabels[i];
      const amount=tile.querySelector('strong');
      amount.textContent=fmt.format(Number(vals[i])||0)+' ';
      amount.append(text('small',curr));
    });
    if(quick){
      quick.dataset.hp28Quick='';quick.dataset.hisab15='';
      const actions=[['data-modal="transaction" data-type="income"','up',tr('আয় যোগ','Add income')],
        ['data-modal="transaction" data-type="expense"','down',tr('খরচ যোগ','Add expense')],
        ['data-hp20-open="rent"','rent',tr('মেসের হিসাব','Mess rent')],
        ['data-nav="reports"','report',tr('রিপোর্ট','Reports')]];
      quick.innerHTML=actions.map(([action,g,label])=>'<button type="button" '+action+'>'+icon(g)+'<span></span></button>').join('');
      [...quick.querySelectorAll('button > span')].forEach((n,i)=>{n.textContent=actions[i][2];});
    }
    if(graph){
      const months=Array.from({length:6},(_,i)=>api.monthShift(month,i-5)), values=months.map(cash);
      const peak=Math.max(0,...values.flatMap(x=>[x.income,x.expenses]));
      const units=[...graph.querySelectorAll('.hp16-bar-unit')];
      units.forEach((unit,i)=>{
        const v=values[i];if(!v)return;
        for(const [idx,[direction,n]] of [['income',v.income],['expense',v.expenses]].entries()){
          const bar=unit.querySelector('.hp16-bar.'+direction);if(!bar)continue;
          bar.style.height=String(peak&&n>0?Math.max(2,n*100/peak):0)+'%';
          const label=(idx===0?summaryLabels[0]:summaryLabels[1])+' · '+months[i]+' · '+fmt.format(n)+' '+curr;
          bar.setAttribute('aria-label',label);bar.title=label;
        }
        const label=unit.querySelector(':scope > span');
        if(label)label.textContent=new Intl.DateTimeFormat(tr('bn-BD','en-GB'),{month:'short',timeZone:'UTC'}).format(new Date(months[i]+'-15T12:00:00Z'));
      });
      const area=graph.querySelector('.hp16-chart-area');
      area?.classList.toggle('empty',peak===0);
      const old=area?.querySelector('.hp16-chart-empty');
      if(peak)old?.remove();
      else if(area&&!old)area.append(text('div',tr('খাতায় আয় বা খরচ লিখলে এখানে দেখা যাবে।','Record income or an expense to see it here.'),'hp16-chart-empty'));
    }
    const blank=home.querySelector('.hp16-empty');if(blank)blank.insertAdjacentHTML('afterbegin',icon('note'));
    const label=balance.querySelector('.hp16-balance-label');
    if(label) {
      const btn=document.createElement('button');btn.type='button';btn.className='hp18-peek';btn.dataset.hp18Peek='';
      label.append(btn);
    }
    const number=balance.querySelector('strong');
    if(number){const mask=text('strong','••••','hp18-mask');mask.setAttribute('aria-label','ব্যালেন্স লুকানো');number.after(mask);}
    balance.insertAdjacentHTML('beforeend',miniChart(t,rows));
    showBalance();
  }
  function nav() {
    const bar=document.getElementById('bottom-nav');
    if(!bar)return;
    const slots=[['ledger','reports','রিপোর্ট','report'],['prayer','attendance','হাজিরা','attendance']];
    for(const [old,dest,label,pic] of slots){
      const b=bar.querySelector('[data-nav="'+old+'"]');
      if(b){const n=window.HisabLanguage14?.t?.(label,dest==='ledger'?'Ledger':'Attendance')??label;b.dataset.nav=dest;b.innerHTML=icon(pic);b.append(text('span',n));b.setAttribute('aria-label',n);}
    }
    const view=api.ui().view;
    const current=['home','reports','attendance'].includes(view)?view:'more';
    for(const b of bar.querySelectorAll('[data-nav]')){
      const on=b.dataset.nav===current;b.classList.toggle('active',on);
      if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
    }
  }
  const dayKey = (zone) => {
    const p=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
    const part=k=>p.find(v=>v.type===k)?.value;
    return part('year')+'-'+part('month')+'-'+part('day');
  };
  function replaceDay(zone, calendar) {
    const heading=main.querySelector('.hp16-prayer-heading'), panel=heading?.parentNode;
    if(!panel)return;
    const today=calendar.days.find(d=>d.date===dayKey(zone));
    for(const item of panel.querySelectorAll('.hp16-prayer-time'))item.remove();
    if(!today){
      (panel.querySelector('p')||panel.appendChild(text('p','','hp16-muted'))).textContent='আজকের সময় নেই। লোকেশন দিয়ে আবার সময় আনুন।';
      return;
    }
    let tail=heading;
    for(const [key,label] of Object.entries(names)){
      const row=text('div','','hp16-prayer-time');
      row.append(text('span',label),text('strong',today.prayers[key]));
      tail.after(row);tail=row;
    }
    const note=panel.querySelector('p');if(note)note.textContent='GPS অনুযায়ী সময়সূচি। স্থানীয় মসজিদের সময়ের সঙ্গে মিলিয়ে নিন।';
  }
  function prayer() {
    const card=main.querySelector('.hp17-location'), button=card?.querySelector('button');
    if(!button)return;
    button.removeAttribute('data-hp17');
    button.dataset.hp18Locate='';button.textContent='অটোমেটিক লোকেশন';button.disabled=locating;
    const small=card.querySelector('div>small');
    if(small)small.textContent='অনুমতি দিলে আপনার অবস্থান থেকে নামাজের সময় পাওয়া যাবে। চাইলে নিচে শহর ও দেশ লিখুন।';
    const s=read(settingsKey,{}),cal=read(calendarKey,null);
    const line=card.querySelector('.hp17-loc-status');
    if(line)line.textContent=status;
    card.querySelector('.hp18-coordinate')?.remove();
    if(lastDetected)card.append(text('small','ফোনে পাওয়া লোকেশন · '+lastDetected,'hp18-coordinate'));
    if(s.locationMode==='gps'&&cal?.timezone&&Array.isArray(cal.days)){
      const msg='সেভ করা GPS লোকেশন · '+cal.timezone+(s.gpsLabel?' · '+s.gpsLabel:'');
      if(!lastDetected)card.append(text('small',msg,'hp18-coordinate'));
      try{replaceDay(cal.timezone,cal);}catch{}
      const form=main.querySelector('#hp16-prayer-form');
      if(form?.elements.city.value==='GPS লোকেশন')form.elements.city.value='';
      if(form?.elements.country.value==='বর্তমান অবস্থান')form.elements.country.value='';
    }
  }
  function updateHomeDate() {
    const date=main.querySelector('.hp16-date'),zone=read(calendarKey,null)?.timezone;
    if(date&&zone){try{date.textContent=new Intl.DateTimeFormat('bn-BD',{timeZone:zone,weekday:'long',day:'numeric',month:'long'}).format();}catch{}}
  }
  function statusLine(value) {
    status=value;
    const label=main.querySelector('.hp17-loc-status');
    if(label)label.textContent=value;
  }
  let nativeToken=0;
  function coords(){
    if(typeof window.HisabProLocation?.locate==='function'){
      const token=++nativeToken;
      return new Promise((resolve,reject)=>{
        const complete=()=>{clearTimeout(timer);delete window.hisab18LocationResult;};
        const timer=setTimeout(()=>{complete();reject({code:3});},45000);
        window.hisab18LocationResult=(id,value,error)=>{
          if(id!==token)return;
          complete();if(error)reject({code:error});else resolve(value||{});
        };
        try{window.HisabProLocation.locate(token);}
        catch(e){complete();reject(e);}
      });
    }
    if(!window.isSecureContext||!navigator.geolocation) return Promise.reject(new Error('এই পেজে লোকেশন চালু নেই। HTTPS বা Android অ্যাপ ব্যবহার করুন।'));
    return new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject({code:3}),42000);
      function done(fn,v){clearTimeout(timeout);fn(v);}
      navigator.geolocation.getCurrentPosition(v=>done(resolve,v.coords),e=>done(reject,e),{enableHighAccuracy:false,maximumAge:120000,timeout:18000});
    });
  }
  async function gpsCalendar(lat, lon, method, school) {
    const now=new Date();
    // Include the previous month near the boundary in case the location is behind phone time.
    const offsets=now.getDate()<=2?[-1,0,1]:[0,1];
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),17000);
    try {
      const chunks=await Promise.all(offsets.map(async offset=>{
        const d=new Date(now.getFullYear(),now.getMonth()+offset,1);
        const url=new URL('https://api.aladhan.com/v1/calendar/'+d.getFullYear()+'/'+(d.getMonth()+1));
        url.search=new URLSearchParams({latitude:lat.toFixed(3),longitude:lon.toFixed(3),method,school});
        const r=await fetch(url,{signal:controller.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
        if(!r.ok) throw new Error('নামাজের সময়ের সার্ভারে পৌঁছানো যায়নি।');
        const parsed=await r.json();
        if(parsed.code!==200||!Array.isArray(parsed.data))throw new Error('লোকেশনের জন্য সময় পাওয়া যায়নি।');
        return parsed.data;
      }));
      const entries=chunks.flat(), timezone=entries[0]?.meta?.timezone;
      if(typeof timezone!=='string'||!timezone||timezone.length>80)throw new Error('লোকেশনের টাইমজোন পাওয়া যায়নি।');
      const today=dayKey(timezone);
      const days=entries.map(entry=>{
        const date=(entry.date?.gregorian?.date||'').match(/^(\d{2})-(\d{2})-(\d{4})$/);
        if(!date)return null;
        const prayers={};
        for(const key of Object.keys(names)){
          const value=String(entry.timings?.[key]||'').match(/^([01]\d|2[0-3]):[0-5]\d\b/);
          if(!value)return null;prayers[key]=value[0];
        }
        return {date:date[3]+'-'+date[2]+'-'+date[1],prayers};
      }).filter(Boolean);
      if(days.length<25||!days.some(d=>d.date===today))throw new Error('আজকের সম্পূর্ণ সময়সূচি পাওয়া যায়নি।');
      return {city:'GPS লোকেশন',country:'বর্তমান অবস্থান',timezone,days,method,school,updatedAt:Date.now()};
    } finally {clearTimeout(timer);controller.abort();}
  }
  async function locate() {
    if(locating)return;
    const form=main.querySelector('#hp16-prayer-form');
    if(!form)return;
    const f=new FormData(form), prev=read(settingsKey,{});
    const method=String(f.get('method')||prev.method||'4'),school=String(f.get('school')||prev.school||'0');
    const prefs={enabled:f.has('enabled'),audio:f.has('audio'),voice:f.has('voice')};
    locating=true;prayer();statusLine('ফোনের লোকেশন অনুমতি যাচাই হচ্ছে…');
    try {
      const geo=await coords(),lat=geo.latitude,lon=geo.longitude;
      if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw new Error('ফোন থেকে সঠিক লোকেশন পাওয়া যায়নি।');
      const label=lat.toFixed(2)+'°, '+lon.toFixed(2)+'°';
      lastDetected=label;prayer();
      statusLine('লোকেশন পাওয়া গেছে। নামাজের সময় আনা হচ্ছে…');
      const calendar=await gpsCalendar(lat,lon,method,school);
      const settings={...prev,...prefs,city:calendar.city,country:calendar.country,method,school,locationMode:'gps',gpsLabel:label};
      const old=localStorage.getItem(calendarKey);
      localStorage.setItem(calendarKey,JSON.stringify(calendar));
      try{localStorage.setItem(settingsKey,JSON.stringify(settings));}
      catch(e){if(old===null)localStorage.removeItem(calendarKey);else localStorage.setItem(calendarKey,old);throw e;}
      let message='লোকেশন ও সময়সূচি সেভ হয়েছে।';
      const bridge=window.HisabProPrayers;
      try {
        if(bridge&&prefs.enabled) {
          const reply=bridge.scheduleCalendar(JSON.stringify({...calendar,...prefs}));
          if(String(reply).startsWith('error:'))message+=' অ্যালার্ম চালু হয়নি। Android অনুমতি দেখুন।';
          else message+=' অ্যালার্মের অনুমতি Android থেকে যাচাই করুন।';
        } else if(bridge) bridge.stopAlarms();
        else if(prefs.enabled) message+=' এই বিল্ডে Android অ্যালার্ম সংযোগ নেই।';
      } catch {message+=' অ্যালার্ম সেট করা যায়নি।';}
      lastDetected='';statusLine(message);
      if(api.ui().view==='prayer') api.render();
    } catch(e) {
      statusLine(e?.code===1?'লোকেশন অনুমতি নেই। ফোনের সেটিংসে Hisab Pro-এর লোকেশন অনুমতি দিন, অথবা শহর ও দেশ লিখুন।':
        [2,3].includes(e?.code)?'লোকেশন পাওয়া যায়নি। ফোনের লোকেশন চালু করে আবার চাপুন, অথবা শহর ও দেশ লিখুন।':
        e?.name==='AbortError'?'নামাজের সময় আনতে দেরি হচ্ছে। ইন্টারনেট দেখে আবার চাপুন।':
        e?.message||'লোকেশন সেট হয়নি। শহর ও দেশ লিখেও সময় পাবেন।');
    } finally {
      locating=false; const btn=main.querySelector('[data-hp18-locate]');if(btn)btn.disabled=false;
    }
  }
  const previousRender=v17.onRender;
  v17.onRender=function(){
    previousRender.call(this);topBar();nav();
    if(api.ui().view==='home'){decorateHome();updateHomeDate();}
    if(api.ui().view==='prayer')prayer();
  };
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-hp18-locate]')){locate();return;}
    if(e.target.closest('[data-hp18-peek]')){hiddenBalance=!hiddenBalance;showBalance();return;}
    const selected=e.target.closest('[data-hp18-theme-choice]')?.dataset.hp18ThemeChoice;
    if(selected||e.target.closest('[data-hp18-theme-toggle]')){
      const next=selected||order[(order.indexOf(root.dataset.hp18Theme)+1)%order.length];
      try{localStorage.setItem(themeKey,next);localStorage.setItem(legacyTheme,next==='royal'?'light':'dark');}catch{}
      applyTheme(next);api.render();
    }
  });
  // Keep v1.6 manual city handling intact, but avoid overlapping a pending GPS request.
  window.addEventListener('submit',e=>{
    if(e.target.id!=='hp16-prayer-form')return;
    if(locating){e.preventDefault();e.stopImmediatePropagation();return;}
    status='';lastDetected='';
  },true);
  api.render();
  if(!root.classList.contains('hp19')&&(main.querySelector('.hp16-home')||api.ui().view!=='home'))root.classList.remove('hp18-starting');
})();
