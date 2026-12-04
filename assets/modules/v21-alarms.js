/* Update 020: compact personal alarms and an independent read-only dashboard summary. */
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
  function alarmWhen(row){
    if(Number.isFinite(row?.when)&&row.when>0)return row.when;
    if(typeof row?.date!=='string'||typeof row?.time!=='string')return null;
    return civilTarget(row.date,row.time);
  }
  function nextFrom(state,now=Date.now()){
    if(state?.ok!==true||state.exact!==true||state.notifications!==true||!Array.isArray(state.alarms))return null;
    let result=null;
    for(const row of state.alarms){
      if(!row||!cleanId(row.id)||row.enabled!==true||row.status!=='scheduled'||typeof row.title!=='string')continue;
      const when=alarmWhen(row),label=row.title.trim().slice(0,80);
      if(!label||!Number.isSafeInteger(when)||when<=now||when-now>366*86400000)continue;
      if(!result||when<result.when)result={when,label};
    }
    return result;
  }
  let pendingDraft=null;
  function openDraft(input){
    if(typeof bridge()?.set!=='function'||!input||typeof input.title!=='string'||typeof input.date!=='string'||typeof input.time!=='string')return false;
    const title=input.title.trim(),date=input.date,time=input.time,target=civilTarget(date,time),now=Date.now();
    if(!title||title.length>80||!target||target<=now||target-now>366*86400000)return false;
    pendingDraft={title,date,time};
    if(window.location?.hash==='#hisab-015-alarms')hub.paint?.();
    else hub.open?.('alarms');
    return true;
  }
  window.HisabPersonalAlarm=Object.freeze({getNext:()=>nextFrom(request('status')),openDraft});
  const publishChange=()=>window.dispatchEvent(new Event('hisab:personal-alarm-changed'));
  let lastCleanup=null;
  function mount(container,ctx){
    const {t,esc}=ctx;
    const prepared=pendingDraft;pendingDraft=null;
    const initial=request('status');
    if(lastCleanup){lastCleanup();lastCleanup=null;}
    if(!initial||initial.ok!==true){
      container.innerHTML='<section class="hp20-card hp22-alarm-panel hp22-alarm-empty"><span class="hp22-alarm-kicker">'
        +t('ব্যক্তিগত অ্যালার্ম','Personal alarm')+'</span><h2>'+t('Android অ্যাপ দরকার','Android app required')
        +'</h2><p class="hp20-note">'
        +t('ওয়েব ব্রাউজার থেকে ফোনের অ্যালার্ম বসানো যায় না। ব্যক্তিগত অ্যালার্ম সেট করতে Hisab Pro Android অ্যাপ খুলুন।','This browser cannot schedule phone alarms. Open the Hisab Pro Android app to set a personal alarm.')
        +'</p></section>';
      return;
    }
    let state=initial, editing=null, feedback='', draft=prepared?{...prepared,enabled:true,tone:'system'}:null;
    let previewTone='', previewText='', previewTime=0, nextPreviewCheck=0;
    const toneReady=initial.toneVersion===18;
    const names={dawn:t('ভোরের ঝংকার','Dawn chimes'),crystal:t('স্ফটিক ঘণ্টা','Crystal bells'),pulse:t('তালের স্পন্দন','Focus pulse'),system:t('ফোনের অ্যালার্ম টোন','Phone alarm tone')};
    const dayCount=new Intl.NumberFormat(t('bn-BD','en-GB'),{useGrouping:false});
    const two=n=>String(n).padStart(2,'0');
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
        ctx.toast(feedback);
        if(typeof data?.exact==='boolean')state={...state,exact:data.exact};
        if(typeof data?.notifications==='boolean')state={...state,notifications:data.notifications};
        draw();
        return false;
      }
      state=data;
      publishChange();
      if(text)ctx.toast(text);
      return true;
    }
    const button=(label,attr)=>'<button type="button" '+attr+'>'+label+'</button>';
    const defaultRow=()=>({...localParts(new Date(Date.now()+5*60*1000)),title:'',enabled:true,tone:toneReady?'dawn':'system'});
    const clock=(scope,data)=>{
      const title=t('বাজতে বাকি','Time remaining');
      return '<div class="hp22-alarm-timer" data-alarm18-count="'+scope+'"'+(data?' data-when="'+esc(String(data))+'"':'')+'>'
        +'<span class="hp22-alarm-timer-title">'+esc(title)+'</span>'
        +'<span class="hp22-alarm-digits" role="timer" aria-label="'+esc(title)+'" aria-live="off"><span class="hp22-alarm-days" data-alarm19-days hidden></span><b data-alarm20-clock>--:--:--</b></span>'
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
        if(dayGroup){
          const dayText=parts?.[0]>0?dayCount.format(parts[0])+' '+(language==='bn'?'দিন':parts[0]===1?'day':'days'):'';
          if(dayGroup.textContent!==dayText)dayGroup.textContent=dayText;
          dayGroup.hidden=!dayText;
        }
        const hint=item.querySelector('[data-alarm18-timer-hint]');
        const label=inForm?(!ordinary?t('সঠিক তারিখ ও সময় বেছে নিন।','Choose a valid date and time.'):
          !parts?t('ভবিষ্যতের সময় বেছে নিন।','Choose a future time.'):
          !form.elements.enabled.checked?t('শুধু প্রিভিউ · অ্যালার্ম বন্ধ','Preview only · alarm off'):''):
          !parts?t('নির্ধারিত সময় হয়েছে।','The scheduled time has arrived.'):'';
        if(hint.textContent!==label)hint.textContent=label;
        hint.hidden=!label;
        const clockNode=item.querySelector('[data-alarm20-clock]');
        const text=parts?parts.slice(1).map(two).join(':'):ordinary?'00:00:00':'--:--:--';
        if(clockNode&&clockNode.textContent!==text)clockNode.textContent=text;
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
    let focusRefresh=0;
    function refresh(){
      if(!container.isConnected){if(lastCleanup===cleanup){cleanup();lastCleanup=null;}return;}
      if(document.visibilityState==='hidden'){endPreview();return;}
      const next=request('status');
      if(next?.ok&&JSON.stringify(next)!==JSON.stringify(state)){
        const form=container.querySelector('[data-alarm16-form]');
        // Replacing a focused native date/time control can close the Android picker.
        if(form?.contains(document.activeElement)&&document.activeElement.matches('input, select'))return;
        const prior=JSON.stringify(nextFrom(state));
        snapshot();state=next;draw();
        if(prior!==JSON.stringify(nextFrom(next)))publishChange();
      }
    }
    function draw(){
      const active=!!state.exact&&!!state.notifications;
      const rows=(Array.isArray(state.alarms)?state.alarms:[]).filter(row=>row&&cleanId(row.id)).sort((a,b)=>Number(b.enabled)-Number(a.enabled)||(''+a.date+a.time).localeCompare(''+b.date+b.time));
      const next=nextFrom(state);
      const row=draft || (editing?rows.find(x=>x.id===editing):null) || defaultRow();
      const s=labels();
      container.innerHTML='<section class="hp20-card hp22-alarm-panel hp22-alarm-overview"><div class="hp22-alarm-head"><h2>'
        +t('পরের অ্যালার্ম','Next alarm')+'</h2><span class="hp22-alarm-ready" data-ready="'+(active?'yes':'no')+'">'
        +(active?t('প্রস্তুত','Ready'):t('অনুমতি প্রয়োজন','Permission needed'))+'</span></div>'
        +(next?'<div class="hp22-alarm-next"><strong>'+esc(next.label)+'</strong><time datetime="'+new Date(next.when).toISOString()+'">'
          +esc(formatDate(localParts(new Date(next.when)).date,localParts(new Date(next.when)).time))+'</time>'+clock('next',next.when)+'</div>'
          :'<p class="hp20-note hp22-alarm-no-next">'+t('সক্রিয় অ্যালার্ম নেই।','No upcoming alarm.')+'</p>')
        +(state.ringing?'<div class="hp20-actions hp22-alarm-ringing">'+button(t('বাজা বন্ধ করুন','Stop ringing'),'class="hp20-danger" data-alarm16-stop')+'</div>':'')
        +(!active?'<div class="hp22-alarm-permissions">'
          +(!state.exact?'<div><p class="hp20-note">'+errorText('exact')+'</p>'+button(t('অ্যালার্ম অনুমতি খুলুন','Open alarm permission'),'class="hp20-btn" data-alarm16-permission="exact"')+'</div>':'')
          +(!state.notifications?'<div><p class="hp20-note">'+errorText('notifications')+'</p>'+button(t('নোটিফিকেশন চালু করুন','Open notification settings'),'class="hp20-btn" data-alarm16-permission="notifications"')+'</div>':'')
          +'</div>':'')
        +'</section><section class="hp20-card hp22-alarm-panel"><div class="hp22-alarm-head"><h2>'
        +(editing?t('অ্যালার্ম বদলান','Edit alarm'):t('নতুন অ্যালার্ম','New alarm'))+'</h2></div>'
        +'<p class="hp20-note hp22-alarm-form-note">'+t('এই অ্যালার্ম ফোনের স্থানীয় সময়ে একবার বাজে।','This alarm rings once at the phone’s local time.')+'</p>'
        +'<form class="hp20-grid hp22-alarm-form" data-alarm16-form><label>'+t('কেন বাজবে?','Alarm label')+'<input name="title" maxlength="80" required value="'+esc(row.title)+'" placeholder="'+t('যেমন: কাজে যাওয়ার সময়','For example: Time for work')+'"></label>'
        +'<div class="hp22-alarm-datetime"><label>'+t('তারিখ','Date')+'<input type="date" name="date" required value="'+esc(row.date)+'"></label>'
        +'<label>'+t('সময়','Time')+'<input type="time" name="time" required value="'+esc(row.time)+'"></label></div>'
        +clock('form')
        +(toneReady?'<label>'+t('অ্যালার্মের টোন','Alarm tone')+'<select name="tone">'+toneIds.map(k=>'<option value="'+k+'"'+(k===toneKey(row.tone)?' selected':'')+'>'+esc(names[k])+'</option>').join('')+'</select></label>'
          +'<div class="hp20-actions hp22-alarm-audio">'+button(t('টোন শুনুন','Preview tone'),'data-alarm18-preview')
          +button(t('শোনা বন্ধ','Stop preview'),'data-alarm18-stop-preview')+'</div><p class="hp20-note hp22-alarm-audio" role="status" data-alarm18-preview-status>'+esc(previewText)+'</p>':
          '<p class="hp20-note">'+t('নতুন টোন পেতে সর্বশেষ Android APK ইনস্টল করুন।','Install the latest Android APK for the bundled tones.')+'</p>')
        +'<label class="hp22-alarm-toggle"><input type="checkbox" name="enabled"'+(row.enabled?' checked':'')+'> <span>'+t('সময়মতো বাজবে','Ring at selected time')+'</span></label>'
        +'<div class="hp20-actions hp22-alarm-submit"><button type="submit" class="hp20-primary hp22-alarm-save">'+t('অ্যালার্ম সেভ','Save alarm')+'</button>'
        +(editing?button(t('বাতিল','Cancel'),'data-alarm16-cancel'):'')+'</div>'
        +'<p role="status" aria-live="polite" class="hp20-note hp22-alarm-feedback">'+esc(feedback)+'</p></form></section>'
        +'<section class="hp20-card hp22-alarm-panel"><div class="hp22-alarm-head"><h2>'+t('সেভ করা অ্যালার্ম','Saved alarms')+'</h2>'
        +'<span class="hp22-alarm-total">'+dayCount.format(rows.length)+'</span></div>'
        +(rows.length&&typeof window.HisabPrint19?.open==='function'
          ?'<div class="hp20-actions hp22-alarm-row-actions">'+button(t('অ্যালার্ম সময়সূচির PDF','Alarm schedule PDF'),
            'class="hp20-btn" data-alarm20-pdf')+'</div>':'')
        +(rows.length?'<div class="hp22-alarm-list">'+rows.map(a=>'<article class="hp22-alarm-row"><div class="hp22-alarm-row-head"><strong>'+esc(a.title)+'</strong>'
          +'<span class="hp22-alarm-status" data-status="'+(a.status==='scheduled'?'on':a.status==='blocked'?'blocked':'off')+'">'+esc(s[a.status]||s.paused)+'</span></div><p class="hp22-alarm-meta">'
          +'<span class="hp22-alarm-date">'+esc(formatDate(a.date,a.time))+'</span>'
          +(toneReady?' · <span class="hp22-alarm-tone">'+esc(names[toneKey(a.tone)])+'</span>':'')+'</p>'
          +(a.status==='scheduled'&&a.enabled?clock('card',alarmWhen(a)):'')
          +'<div class="hp20-actions hp22-alarm-row-actions">'+button(t('বদলান','Edit'),'data-alarm16-edit="'+esc(a.id)+'"')
          +(a.enabled?button(t('বন্ধ করুন','Turn off'),'data-alarm16-pause="'+esc(a.id)+'"'):'')
          +button(t('সরান','Remove'),'class="hp20-danger" data-alarm16-remove="'+esc(a.id)+'"')+'</div></article>').join('')+'</div>'
          :'<p class="hp20-note hp22-alarm-no-next">'+t('এখনো কোনো অ্যালার্ম নেই।','No alarms yet.')+'</p>')+'</section>';
      const alarmForm=container.querySelector('[data-alarm16-form]');
      alarmForm.addEventListener('focusout',()=>{clearTimeout(focusRefresh);focusRefresh=setTimeout(refresh,130);});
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
      container.querySelector('[data-alarm20-pdf]')?.addEventListener('click',()=>{
        // Use only the displayed saved rows, not the draft, native objects, or tones.
        window.HisabPrint19?.open?.({kind:'general',title:t('ব্যক্তিগত অ্যালার্মের সময়সূচি','Personal alarm schedule'),
          context:[t('সময়: ফোনের স্থানীয় সময়','Times shown in the phone’s local time')],
          sections:[{title:t('সেভ করা অ্যালার্ম','Saved alarms'),
            columns:[t('অ্যালার্মের নাম','Alarm label'),t('স্থানীয় তারিখ ও সময়','Local date and time'),t('অবস্থা','Status')],
            rows:rows.map(a=>[String(a.title??''),formatDate(a.date,a.time),s[a.status]||s.paused])}]});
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
    function cleanup(){clearInterval(timer);clearInterval(ticker);clearTimeout(focusRefresh);endPreview();window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);}
    draw();
    lastCleanup=cleanup;
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
  }
  hub.register({id:'alarms',title:['ব্যক্তিগত অ্যালার্ম','Personal alarm'],summary:['নিজের দিন ও সময়ে আলাদা অ্যালার্ম','Set a separate alarm for a day and time'],glyph:'◴',noMonth:true,mount});
})();
