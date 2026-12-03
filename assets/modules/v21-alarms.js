/* Update 019: compact red countdowns and offline tones for Android personal alarms. */
(() => {
  'use strict';
  const hub=window.Hisab15;
  if(!hub)return;
  const bridge=()=>window.HisabAlarm16;
  const cleanId=x=>typeof x==='string'&&/^[A-Za-z0-9_.-]{1,70}$/.test(x);
  const validClock=(date,time)=>{
    if(!/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(date)||
       !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return false;
    const [year,month,day]=date.split('-').map(Number),[hours,minutes]=time.split(':').map(Number);
    const d=new Date(year,month-1,day,hours,minutes);
    return d.getFullYear()===year&&d.getMonth()===month-1&&d.getDate()===day&&d.getHours()===hours&&d.getMinutes()===minutes;
  };
  // Android Calendar resolves a repeated civil time to the later occurrence on a fall-back day.
  function civilTarget(date,time){
    if(!validClock(date,time))return null;
    const first=new Date(date+'T'+time), local=localParts(first);
    const windowEnd=new Date(first.getTime()+24*3600000);
    const gap=windowEnd.getTimezoneOffset()-first.getTimezoneOffset();
    if(gap>0){
      const later=new Date(first.getTime()+gap*60000), alternative=localParts(later);
      if(alternative.date===local.date&&alternative.time===local.time)return later.getTime();
    }
    return first.getTime();
  }
  function remaining(target,now=Date.now()){
    if(!Number.isFinite(target)||target<=now)return null;
    let n=Math.ceil((target-now)/1000);
    const d=Math.floor(n/86400);n%=86400;
    const h=Math.floor(n/3600);n%=3600;
    return [d,h,Math.floor(n/60),n%60];
  }
  const toneIds=['dawn','crystal','pulse','system'];
  const toneKey=x=>toneIds.includes(x)?x:'system';
  function request(method, ...args){
    try{
      const app=bridge();
      if(typeof app?.[method]!=='function')return null;
      const data=JSON.parse(app[method](...args));
      return data&&typeof data==='object'&&!Array.isArray(data)?data:null;
    }catch{return null;}
  }
  function localParts(d){
    const pad=x=>String(x).padStart(2,'0');
    return {date:d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),time:pad(d.getHours())+':'+pad(d.getMinutes())};
  }
  let lastCleanup=null;
  function mount(container,ctx){
    const {t,esc}=ctx;
    const initial=request('status');
    if(lastCleanup){lastCleanup();lastCleanup=null;}
    if(!initial||initial.ok!==true){
      container.innerHTML='<section class="hp20-card"><h2>'+t('Android অ্যাপ দরকার','Android app required')+'</h2><p class="hp20-note">'
        +t('এই ওয়েব সংস্করণে ফোনের অ্যালার্ম বসবে না। ব্যক্তিগত অ্যালার্ম চালাতে সর্বশেষ Hisab Pro Android APK খুলুন।','This web version cannot schedule phone alarms. Open the latest Hisab Pro Android APK to use personal alarms.')
        +'</p></section>';
      return;
    }
    let state=initial, editing=null, feedback='', draft=null;
    let previewTone='', previewText='', previewTime=0, nextPreviewCheck=0;
    const toneReady=initial.toneVersion===18;
    const names={dawn:t('ভোরের ঝংকার','Dawn chimes'),crystal:t('স্ফটিক ঘণ্টা','Crystal bells'),pulse:t('তালের স্পন্দন','Focus pulse'),system:t('ফোনের অ্যালার্ম টোন','Phone alarm tone')};
    const labelsClock=[t('দিন','Days'),t('ঘণ্টা','Hours'),t('মিনিট','Minutes'),t('সেকেন্ড','Seconds')];
    const formatCount=new Intl.NumberFormat(t('bn-BD','en-GB'),{minimumIntegerDigits:2,useGrouping:false});
    const language=document.documentElement.lang==='en'?'en':'bn';
    const formatDate=(date,time)=>{
      if(!validClock(date,time))return date+' · '+time;
      return new Intl.DateTimeFormat(t('bn-BD','en-GB'),{dateStyle:'medium',timeStyle:'short'}).format(new Date(date+'T'+time));
    };
    const labels=()=>({
      scheduled:t('সময় বসানো আছে','Scheduled'),paused:t('বন্ধ','Off'),missed:t('সময় পেরিয়েছে','Time passed'),
      blocked:t('অনুমতি নেই','Permission blocked'),fired:t('সময় শেষ','Completed')
    });
    const errorText=code=>({
      exact:t('সেটিংস থেকে Alarms & reminders অনুমতি দিন।','Allow Alarms & reminders in Android settings.'),
      notifications:t('সেটিংস থেকে Hisab Pro নোটিফিকেশন চালু করুন।','Allow Hisab Pro notifications in Android settings.'),
      past:t('ভবিষ্যতের সময় বেছে নিন।','Choose a future time.'),
      limit:t('৪৮টি রেকর্ড রাখা যায়। একটি পুরোনো অ্যালার্ম সরান।','You can keep up to 48 records. Remove an old alarm.'),
      'duplicate-time':t('এই সময়ে আরেকটি ব্যক্তিগত অ্যালার্ম আছে।','Another personal alarm is set for this time.'),
      invalid:t('নাম, দিন আর সময় ঠিক আছে কি দেখুন। সর্বোচ্চ এক বছর আগে থেকে সময় বসানো যায়।','Check the label, date and time. Schedule at most one year ahead.'),
      storage:t('অ্যালার্ম সেভ করা যায়নি।','The alarm could not be saved.')
    })[code]||t('ফোনে অ্যালার্ম পরিবর্তন নিশ্চিত হয়নি। আবার চেষ্টা করুন।','The change was not confirmed on the phone. Please retry.');
    function apply(data, text){
      if(data?.ok!==true){
        feedback=errorText(data?.error);
        if(typeof data?.exact==='boolean')state={...state,exact:data.exact};
        if(typeof data?.notifications==='boolean')state={...state,notifications:data.notifications};
        draw();
        return false;
      }
      state=data;
      if(text)ctx.toast(text);
      return true;
    }
    const button=(label,attr)=>'<button type="button" '+attr+'>'+label+'</button>';
    const defaultRow=()=>({...localParts(new Date(Date.now()+5*60*1000)),title:'',enabled:true,tone:toneReady?'dawn':'system'});
    const clock=(scope,data)=>{
      const title=scope==='form'?t('অ্যালার্ম বাজতে বাকি','Time until alarm'):t('বাজতে বাকি','Time remaining');
      return '<div class="hp22-alarm-timer" data-alarm18-count="'+scope+'"'+(data?' data-when="'+esc(String(data))+'"':'')+'>'
        +'<span class="hp22-alarm-timer-title">'+esc(title)+'</span>'
        +'<div class="hp22-alarm-digits" role="timer" aria-label="'+esc(title)+'">'+labelsClock.map((word,i)=>
          '<span class="hp22-alarm-unit hp22-alarm-unit-'+i+'"'+(i===0?' data-alarm19-days hidden':'')+'>'
          +'<b data-alarm18-digit="'+i+'">—</b> <span class="hp22-alarm-unit-label">'+esc(word)+'</span></span>').join('')+'</div>'
        +'<small data-alarm18-timer-hint hidden></small></div>';
    };
    function tick(){
      if(!container.isConnected){if(lastCleanup===cleanup){cleanup();lastCleanup=null;}return;}
      if(document.visibilityState==='hidden')return;
      const now=Date.now(), form=container.querySelector('[data-alarm16-form]');
      for(const item of container.querySelectorAll('[data-alarm18-count]')){
        const inForm=item.dataset.alarm18Count==='form';
        const target=inForm&&form?civilTarget(form.elements.date.value,form.elements.time.value):
          typeof item.dataset.when==='string'?Number(item.dataset.when):null;
        const parts=remaining(target,now);
        const ordinary=Number.isFinite(target)&&target>0;
        const dayGroup=item.querySelector('[data-alarm19-days]');
        if(dayGroup)dayGroup.hidden=!(parts?.[0]>0);
        const hint=item.querySelector('[data-alarm18-timer-hint]');
        const label=inForm?(!ordinary?t('সঠিক তারিখ ও সময় বেছে নিন।','Choose a valid date and time.'):
          !parts?t('ভবিষ্যতের সময় বেছে নিন।','Choose a future time.'):
          !form.elements.enabled.checked?t('প্রিভিউ: এই অ্যালার্মটি বন্ধ।','Preview only: this alarm is off.'):''):
          !parts?t('নির্ধারিত সময় হয়েছে।','The scheduled time has arrived.'):'';
        if(hint.textContent!==label)hint.textContent=label;
        hint.hidden=!label;
        for(const num of item.querySelectorAll('[data-alarm18-digit]')){
          const unit=Number(num.dataset.alarm18Digit);
          const text=parts?formatCount.format(parts[unit]):ordinary?formatCount.format(0):'—';
          if(num.textContent!==text)num.textContent=text;
        }
      }
    }
    function describePreview(text){
      previewText=text;
      const note=container.querySelector('[data-alarm18-preview-status]');
      if(note)note.textContent=text;
    }
    function endPreview(message=''){
      if(previewTone)request('stopTonePreview');
      previewTone='';previewTime=0;nextPreviewCheck=0;describePreview(message);
    }
    function startPreview(form){
      if(!form?.elements.tone)return;
      const tone=toneKey(form.elements.tone.value);
      endPreview();
      const result=request('previewTone',tone);
      if(!result?.ok){
        describePreview(result?.error==='ringing'?t('অ্যালার্ম এখন বাজছে; আগে সেটি বন্ধ করুন।','An alarm is ringing. Stop it before previewing.'):
          t('টোন বাজানো যায়নি। আবার চেষ্টা করুন।','The preview could not play. Please retry.'));
        return;
      }
      previewTone=tone;previewTime=Date.now()+5700;nextPreviewCheck=Date.now()+650;
      describePreview(t('টোন শুনছেন','Previewing tone')+' · '+names[tone]);
    }
    function previewTick(){
      if(!previewTone||Date.now()<nextPreviewCheck||document.visibilityState==='hidden')return;
      nextPreviewCheck=Date.now()+850;
      const next=request('tonePreviewStatus')?.status;
      if(next==='error'){endPreview(t('টোন বাজানো যায়নি।','The preview could not play.'));return;}
      if(next==='stopped'){endPreview(t('টোন বন্ধ করা হয়েছে।','Tone preview stopped.'));return;}
      if(next==='ended'||Date.now()>=previewTime)endPreview(t('টোন শোনা শেষ।','Tone preview ended.'));
    }
    function snapshot(){
      const form=container.querySelector('[data-alarm16-form]');
      if(form)draft={title:form.elements.title.value,date:form.elements.date.value,time:form.elements.time.value,
        enabled:form.elements.enabled.checked,tone:toneKey(form.elements.tone?.value)};
    }
    function refresh(){
      if(!container.isConnected){if(lastCleanup===cleanup){cleanup();lastCleanup=null;}return;}
      if(document.visibilityState==='hidden'){endPreview();return;}
      const next=request('status');
      if(next?.ok&&JSON.stringify(next)!==JSON.stringify(state)){snapshot();state=next;draw();}

    }
    function draw(){
      const active=!!state.exact&&!!state.notifications;
      const rows=(Array.isArray(state.alarms)?state.alarms:[]).filter(row=>row&&cleanId(row.id)).sort((a,b)=>Number(b.enabled)-Number(a.enabled)||(''+a.date+a.time).localeCompare(''+b.date+b.time));
      const row=draft || (editing?rows.find(x=>x.id===editing):null) || defaultRow();
      const s=labels();
      container.innerHTML='<section class="hp20-card"><h2>'+t('নিজের অ্যালার্ম','Your alarms')+'</h2>'
        +'<p class="hp20-note">'+t('এটি নামাজের অ্যালার্ম থেকে আলাদা, একবার বাজে এবং ফোনের স্থানীয় সময় ব্যবহার করে। শব্দের জন্য ফোনের অ্যালার্ম ভলিউম দেখুন।','This is separate from prayer alarms, runs once and uses the phone’s local time. Check your phone’s alarm volume for sound.')+'</p>'
        +(!state.exact?'<p class="hp20-note">'+errorText('exact')+'</p>'+button(t('অ্যালার্ম অনুমতি খুলুন','Open alarm permission'),'data-alarm16-permission="exact"'):'')
        +(!state.notifications?'<p class="hp20-note">'+errorText('notifications')+'</p>'+button(t('নোটিফিকেশন চালু করুন','Open notification settings'),'data-alarm16-permission="notifications"'):'')
        +(active?'<p class="hp20-note">'+t('অ্যালার্ম ও নোটিফিকেশন অনুমতি চালু আছে।','Alarm and notification permissions are on.')+'</p>':'')
        +(state.ringing?'<div class="hp20-actions">'+button(t('বাজা বন্ধ করুন','Stop ringing'),'data-alarm16-stop')+'</div>':'')
        +'</section><section class="hp20-card"><h2>'+(editing?t('অ্যালার্ম বদলান','Edit alarm'):t('নতুন অ্যালার্ম','New alarm'))+'</h2>'
        +'<form class="hp20-grid" data-alarm16-form><label>'+t('কেন বাজবে?','Alarm label')+'<input name="title" maxlength="80" required value="'+esc(row.title)+'" placeholder="'+t('যেমন: কাজে যাওয়ার সময়','For example: Time for work')+'"></label>'
        +'<label>'+t('তারিখ','Date')+'<input type="date" name="date" required value="'+esc(row.date)+'"></label>'
        +'<label>'+t('সময়','Time')+'<input type="time" name="time" required value="'+esc(row.time)+'"></label>'
        +'<label><input type="checkbox" name="enabled"'+(row.enabled?' checked':'')+'> '+t('সময়মতো বাজবে','Ring at selected time')+'</label>'
        +clock('form')
        +(toneReady?'<label>'+t('অ্যালার্মের টোন','Alarm tone')+'<select name="tone">'+toneIds.map(k=>'<option value="'+k+'"'+(k===toneKey(row.tone)?' selected':'')+'>'+esc(names[k])+'</option>').join('')+'</select></label>'
          +'<div class="hp20-actions hp22-alarm-audio">'+button(t('টোন শুনুন','Preview tone'),'data-alarm18-preview')
          +button(t('শোনা বন্ধ','Stop preview'),'data-alarm18-stop-preview')+'</div><p class="hp20-note hp22-alarm-audio" role="status" data-alarm18-preview-status>'+esc(previewText)+'</p>':
          '<p class="hp20-note">'+t('নতুন টোন পেতে Update 018-এর Android APK ইনস্টল করুন।','Install the Update 018 Android APK for the bundled tones.')+'</p>')
        +'<div class="hp20-actions hp22-alarm-submit"><button type="submit" class="hp20-primary hp22-alarm-save">'+t('অ্যালার্ম সেভ','Save alarm')+'</button>'
        +(editing?button(t('বাতিল','Cancel'),'data-alarm16-cancel'):'')+'</div>'
        +'<p role="status" aria-live="polite" class="hp20-note hp22-alarm-feedback">'+esc(feedback)+'</p></form></section>'
        +'<section class="hp20-card"><h2>'+t('সেভ করা অ্যালার্ম','Saved alarms')+'</h2>'
        +(rows.length?rows.map(a=>'<article class="hp20-card hp22-alarm-row"><strong>'+esc(a.title)+'</strong><p class="hp22-alarm-meta">'
          +'<span class="hp22-alarm-date">'+esc(formatDate(a.date,a.time))+'</span> · '
          +'<span class="hp22-alarm-status">'+esc(s[a.status]||s.paused)+'</span>'
          +(toneReady?' · <span class="hp22-alarm-tone">'+esc(names[toneKey(a.tone)])+'</span>':'')+'</p>'
          +(a.status==='scheduled'&&a.enabled?clock('card',Number(a.when)||civilTarget(a.date,a.time)):'')
          +'<div class="hp20-actions">'+button(t('বদলান','Edit'),'data-alarm16-edit="'+esc(a.id)+'"')
          +(a.enabled?button(t('বন্ধ করুন','Turn off'),'data-alarm16-pause="'+esc(a.id)+'"'):'')
          +button(t('সরান','Remove'),'data-alarm16-remove="'+esc(a.id)+'"')+'</div></article>').join('')
          :'<p class="hp20-note">'+t('এখনো কোনো অ্যালার্ম নেই।','No alarms yet.')+'</p>')+'</section>';
      const alarmForm=container.querySelector('[data-alarm16-form]');
      alarmForm.addEventListener('input',tick);
      alarmForm.addEventListener('change',e=>{
        if(e.target?.name==='tone')endPreview();
        tick();
      });
      container.querySelector('[data-alarm18-preview]')?.addEventListener('click',()=>startPreview(alarmForm));
      container.querySelector('[data-alarm18-stop-preview]')?.addEventListener('click',()=>endPreview(t('টোন বন্ধ করা হয়েছে।','Tone preview stopped.')));
      alarmForm.addEventListener('submit',e=>{
        e.preventDefault();snapshot();endPreview();
        const values=draft;
        values.title=values.title.trim();
        if(!values.title||!validClock(values.date,values.time)){feedback=errorText('invalid');draw();return;}
        const id=editing||ctx.uid();
        const result=request('set',JSON.stringify({id,lang:language,...values}));
        const message=values.enabled?t('অ্যালার্মের সময় বসানো হয়েছে।','Alarm scheduled.'):t('অ্যালার্ম বন্ধ অবস্থায় সেভ হয়েছে।','Alarm saved without scheduling.');
        if(apply(result,message)){editing=null;draft=null;feedback='';draw();}
      });
      container.querySelector('[data-alarm16-cancel]')?.addEventListener('click',()=>{endPreview();editing=null;draft=null;feedback='';draw();});
      container.querySelector('[data-alarm16-stop]')?.addEventListener('click',()=>{snapshot();if(apply(request('stop'),t('বাজা বন্ধ করা হয়েছে।','Ringing stopped.')))draw();});
      for(const el of container.querySelectorAll('[data-alarm16-permission]')){
        el.addEventListener('click',()=>{try{snapshot();bridge()?.permission?.(el.dataset.alarm16Permission);}catch{}});
      }
      for(const el of container.querySelectorAll('[data-alarm16-edit]'))el.addEventListener('click',()=>{
        endPreview();editing=el.dataset.alarm16Edit;draft=null;feedback='';draw();container.querySelector('[name=title]')?.focus();
      });
      for(const el of container.querySelectorAll('[data-alarm16-pause],[data-alarm16-remove]'))el.addEventListener('click',()=>{
        const remove=el.hasAttribute('data-alarm16-remove'),id=remove?el.dataset.alarm16Remove:el.dataset.alarm16Pause;
        if(remove&&!window.confirm(t('এই অ্যালার্মটি সরাবেন?','Remove this alarm?')))return;
        snapshot();
        if(apply(request(remove?'remove':'pause',id),remove?t('অ্যালার্ম সরানো হয়েছে।','Alarm removed.'):t('অ্যালার্ম বন্ধ করা হয়েছে।','Alarm turned off.'))){
          if(editing===id){editing=null;draft=null;}
          feedback='';draw();
        }
      });
      tick();
    }
    const timer=setInterval(refresh,4000), ticker=setInterval(()=>{tick();previewTick();},230);
    function cleanup(){clearInterval(timer);clearInterval(ticker);endPreview();window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);}
    draw();
    lastCleanup=cleanup;
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
  }
  hub.register({id:'alarms',title:['ব্যক্তিগত অ্যালার্ম','Personal alarm'],summary:['নিজের দিন ও সময়ে আলাদা অ্যালার্ম','Set a separate alarm for a day and time'],glyph:'◴',noMonth:true,mount});
})();
