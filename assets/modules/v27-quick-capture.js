/* Update 023: authenticated Android shortcut -> unsaved core form. */
(() => {
 'use strict';
 const validMode=mode=>mode==='expense'||mode==='income'||mode==='voice';
 const flatText=value=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,180):'';
 const ascii=text=>text.normalize('NFC').replace(/[০-৯]/g,c=>String(c.charCodeAt(0)-0x09e6))
   .replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x0660)).replace(/٫/g,'.').toLowerCase();
 const CURRENCY_WORDS={
   SAR:['sar','saudi riyal','saudi riyals','সৌদি রিয়াল','সৌদি রিয়াল'],
   BDT:['bdt','bangladeshi taka','টাকা'],
   USD:['usd','us dollar','us dollars','মার্কিন ডলার'],
   QAR:['qar','qatari riyal','qatari riyals','কাতারি রিয়াল','কাতারি রিয়াল'],
   OMR:['omr','omani rial','omani rials','ওমানি রিয়াল','ওমানি রিয়াল'],
   AED:['aed','uae dirham','uae dirhams','আমিরাতি দিরহাম'],
   KWD:['kwd','kuwaiti dinar','kuwaiti dinars','কুয়েতি দিনার','কুয়েতি দিনার'],
   BHD:['bhd','bahraini dinar','bahraini dinars','বাহরাইনি দিনার'],
   INR:['inr','indian rupee','indian rupees','ভারতীয় রুপি','ভারতীয় রুপি'],
   EUR:['eur','euro','euros','ইউরো'],
   GBP:['gbp','british pound','british pounds','ব্রিটিশ পাউন্ড']
 };
 function interpretation(text,currency,precision=2){
   const words=ascii(flatText(text)), bits=words.split(/[\s:,.!?]+/);
   const first=bits[0];
   const type=['income','আয়','আয়','ইনকাম'].includes(first)?'income':
     ['expense','খরচ','ব্যয়','ব্যয়'].includes(first)?'expense':'';
   const only=words.match(/[+\-]?\d+[\d.,]*/g);
   let amount='';
   if(only?.length===1&&Array.isArray(CURRENCY_WORDS[currency])&&[0,2,3].includes(precision)){
     const hit=only[0].replace(/[.,]$/,'');
     const point=hit.split('.');
     const tail=words.slice(words.indexOf(only[0])+hit.length).trimStart();
     if(/^\d{1,9}(?:\.\d{1,3})?$/.test(hit)&&Number(hit)>0&&(point[1]?.length||0)<=precision
       &&CURRENCY_WORDS[currency].some(word=>tail===word||new RegExp('^'+word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:[\\s,.!?;:])','u').test(tail))){
       amount=hit;
     }
   }
   return {type,amount};
 }
 if(typeof module==='object'&&module.exports){module.exports={validMode,interpretation};return;}

 const app=window.HisabProAPI, native=window.HisabQuickCapture23;
 if(!app||typeof native?.takeMode!=='function')return; // Web stays unchanged.
 const t=(bn,en)=>window.HisabLanguage14?.t?.(bn,en)??(document.documentElement.lang==='en'?en:bn);
 const transaction=()=>document.querySelector('#modal-root #entity-form[data-kind="transaction"][data-id=""]');
 const otherModal=()=>document.querySelector('.modal-overlay:not([hidden]),.v13-overlay:not([hidden]),.v14-overlay:not([hidden]),#v15-dialog:not([hidden]),dialog[open],[aria-modal="true"]:not([hidden])');
 let voiceDraft=null;
 function nativeCall(method,...args){try{return native[method]?.(...args)||'';}catch{return '';}}
 function onFormChange(control,kind='input'){control.dispatchEvent(new Event(kind,{bubbles:true}));}
 function walletMeta(form){
   try{
     const s=app.state(), id=form.elements.walletId?.value, wallet=s.wallets.find(w=>w.id===id);
     const functions=window.HisabWallet20;
     if(!wallet||typeof functions?.currencyOf!=='function'||typeof functions?.places!=='function')return {};
     const unit=functions.currencyOf(s,wallet);
     return {unit,precision:functions.places(unit)};
   }catch{return {};}
 }
 function receiveVoice(){
   if(!voiceDraft)return;
   if(!voiceDraft.form.isConnected||voiceDraft.form!==transaction()){
     voiceDraft=null;
     nativeCall('takeVoice'); // Discard any response to a form that no longer exists.
     return;
   }
   const raw=nativeCall('takeVoice');
   if(!raw)return;
   let spoken;
   try{spoken=JSON.parse(raw);}catch{voiceDraft=null;return;}
   const item=voiceDraft;voiceDraft=null;
   if(spoken?.status!=='ok'){
     if(spoken?.status!=='cancelled')
       app.toast?.(t('ভয়েসের লেখা পাওয়া যায়নি। হাতে ফর্ম পূরণ করুন।','No voice text was available. You can fill the form manually.'));
     return;
   }
   const text=flatText(spoken.text);
   if(!text)return;
   const form=item.form,{amount,note,type,category,walletId}=form.elements;
   const {unit,precision}=walletMeta(form);
   const guess=interpretation(text,unit,precision);
   // Preserve any manual edits. Only an explicit unambiguous amount in this wallet's
   // currency may be suggested; nothing is recorded until the normal Save action.
   if(guess.type&&type?.value===item.kind&&category?.value===item.category&&amount?.value===''){
     if(type.value!==guess.type){type.value=guess.type;onFormChange(type,'change');}
   }
   if(guess.amount&&amount&&amount.value===''&&walletId?.value===item.wallet){
     amount.value=guess.amount;onFormChange(amount);
   }
   if(note&&note.value===''){
     note.value=text.slice(0,note.maxLength>0?note.maxLength:180);onFormChange(note);
   }
   app.toast?.(t('ভয়েসের খসড়া এসেছে। ধরন, মুদ্রা ও পরিমাণ দেখে সেভ করুন।','Voice draft ready. Review the type, currency and amount before saving.'));
 }
 function openMode(mode,fromSheet=false){
   const type=mode==='income'?'income':'expense';
   try{app.openModal('transaction','',{type});}catch{return;}
   const form=transaction();
   if(!form||form.elements.type?.value!==type)return;
   if(mode==='voice'){
     if(typeof native.startVoice!=='function'||typeof native.takeVoice!=='function')return;
     voiceDraft={form,kind:type,category:form.elements.category?.value,wallet:form.elements.walletId?.value};
     nativeCall(fromSheet?'startVoiceFromUser':'startVoice',document.documentElement.lang==='en'?'en':'bn');
   }else form.elements.amount?.focus({preventScroll:true});
 }
 function tick(){
   if(document.visibilityState==='hidden'||document.documentElement.classList.contains('hp18-starting'))return;
   receiveVoice();
   // Leave an already-open edit/print/other sheet alone. The native capability
   // expires if the user does not close it soon; it never replaces unsaved work.
   if(otherModal())return;
   const mode=nativeCall('takeMode');
   if(validMode(mode))openMode(mode);
 }
 // A real tap in the existing + sheet opens the same review form. Native then
 // presents a consent dialog before it launches the system's speech recognizer.
 const modal=document.getElementById('modal-root');
 if(false&&modal&&typeof native.startVoiceFromUser==='function'&&typeof native.takeVoice==='function'){
   const list=()=>modal.querySelector('.choice-list');
   const decorate=()=>{
     const box=list();
     if(!box||!box.querySelector('[data-modal="attendance"]')||box.querySelector('[data-hp27-quick-voice]'))return;
     const button=document.createElement('button');
     button.type='button';button.className='choice-button';button.dataset.hp27QuickVoice='';
     button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11v1a7 7 0 0 0 14 0v-1m-7 8v3m-3 0h6"/></svg>';
     button.append(document.createTextNode(t('ভয়েস দিয়ে হিসাব','Voice entry')));box.append(button);
   };
   modal.addEventListener('click',event=>{
     const button=event.target.closest?.('[data-hp27-quick-voice]');
     if(!button||event.isTrusted!==true||!list()?.contains(button))return;
     event.preventDefault();event.stopPropagation();
     app.closeModal?.();openMode('voice',true);
   },true);
   new MutationObserver(decorate).observe(modal,{childList:true});
   decorate();
 }
 setInterval(tick,850);
 window.addEventListener('focus',tick);
 document.addEventListener('visibilitychange',tick);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',tick,{once:true});
 else tick();
})();
