/* Update 023: local, live bottom-menu appearance. No changes to routes or records. */
(() => {
 'use strict';
 const KEY='hisab-pro-023:bottom-menu-design';
 const DESIGNS=Object.freeze([
  ['floating-capsule','ফ্লোটিং ক্যাপসুল','Floating Capsule','গোল বারে বর্তমান ট্যাবটি নরম রঙে আলাদা থাকে।','A rounded bar with a soft pill around the current tab.'],
  ['halo-dock','হ্যালো ডক','Halo Dock','বর্তমান ট্যাবের আইকনের চারপাশে রঙিন বলয়।','A colored halo around the current tab’s icon.'],
  ['signature-rail','সিগনেচার রেল','Signature Rail','বর্তমান ট্যাবের ওপরে সরু দাগ ও আইকনের পেছনে ছোট টাইল।','A slim indicator above the current tab and a small icon tile.'],
  ['glass-island','গ্লাস আইল্যান্ড','Glass Island','কাচের মতো বার আর বর্তমান ট্যাবের জন্য বড় আইকন টাইল।','A frosted bar with a larger tile behind the current icon.'],
  ['pulse-segments','পালস সেগমেন্টস','Pulse Segments','প্রতিটি ট্যাবের আলাদা ঘর, বর্তমান ট্যাবের নিচে লম্বা দাগ।','Separate tiles and a longer indicator below the current tab.']
 ].map(Object.freeze));
 const DEFAULT=DESIGNS[0][0];
 const valid=value=>typeof value==='string'&&DESIGNS.some(([id])=>id===value);
 function read(storage){
  try{const saved=storage.getItem(KEY);return valid(saved)?saved:DEFAULT;}catch{return DEFAULT;}
 }
 if(typeof module==='object'&&module.exports){module.exports={KEY,DESIGNS,DEFAULT,valid,read};return;}

 const api=window.HisabProAPI,hook=window.HisabProV17,hub=window.Hisab15;
 const nav=document.getElementById('bottom-nav'),main=document.getElementById('app-main');
 if(!api||!hook||!hub||!nav||!main)return;
 const {t,esc}=hub;
 let storage,selected=DEFAULT,panelOpen=false;
 try{storage=window.localStorage;selected=read(storage);}catch{}
 const activeName=()=>t(...DESIGNS.find(([id])=>id===selected).slice(1,3));
 function apply(value,persist=false){
  if(!valid(value))return false;
  if(persist){try{storage.setItem(KEY,value);}catch{return false;}}
  selected=value;
  nav.dataset.hp27Dock=selected;
  return true;
 }
 function sync(scope){
  if(!scope)return;
  for(const radio of scope.querySelectorAll('input[type="radio"]'))radio.checked=radio.value===selected;
  scope.querySelector('.hp27-dock-current').textContent=activeName();
 }
 function mount(){
  return; // keep the saved bar style, but remove extra picker from the clean Settings screen
  if(api.ui()?.view!=='settings'||main.querySelector('[data-hp20-screen]')){panelOpen=false;return;}
  const existing=main.querySelector('[data-hp27-dock-settings]');
  if(existing){sync(existing);return;}
  const panel=document.createElement('details');
  panel.className='hp27-dock-settings';
  panel.dataset.hp27DockSettings='';
  panel.dataset.hisab15='';
  panel.open=panelOpen;
  panel.innerHTML='<summary><strong>'+esc(t('নিচের মেনুর ডিজাইন','Bottom menu design'))+'</strong><span class="hp27-dock-current"></span></summary>'+
   '<fieldset><legend>'+esc(t('স্টাইল বেছে নিন','Choose a style'))+'</legend>'+
   '<p class="hp27-dock-intro">'+esc(t('বেছে নিলেই নিচের মেনুর ডিজাইন বদলাবে। বাটনগুলো আগের জায়গাতেই থাকবে।','The style changes immediately. The menu buttons stay in the same places.'))+'</p>'+
   DESIGNS.map(([id,bn,en,detailBn,detailEn])=>
    '<label class="hp27-dock-choice"><input name="hp27-dock-design" type="radio" value="'+id+'" aria-label="'+esc(t(bn,en))+'" aria-describedby="hp27-dock-detail-'+id+'">'+
    '<span aria-hidden="true" class="hp27-dock-swatch" data-swatch="'+id+'"><i></i><i></i><i></i><i></i><i></i></span>'+
    '<span class="hp27-dock-copy"><strong>'+esc(t(bn,en))+'</strong><small id="hp27-dock-detail-'+id+'">'+esc(t(detailBn,detailEn))+'</small></span></label>').join('')+
   '<p role="status" class="hp27-dock-error" hidden></p></fieldset>';
  sync(panel);
  panel.addEventListener('toggle',()=>{if(panel.isConnected)panelOpen=panel.open;});
  panel.addEventListener('change',event=>{
   const radio=event.target;
   if(radio.name!=='hp27-dock-design'||!valid(radio.value))return;
   const error=panel.querySelector('.hp27-dock-error');
   if(apply(radio.value,true)){error.textContent='';error.hidden=true;}
   else{
    error.hidden=false;
    error.textContent=t('ডিজাইনটি সেভ হয়নি। আগের ডিজাইনই রাখা হয়েছে।','The style couldn’t be saved. The previous style is still active.');
   }
   sync(panel);
  });
  const anchor=main.querySelector('.hp21-settings-link')||main.querySelector('.hp19-language')||main.querySelector('.page-heading');
  if(anchor)anchor.after(panel);
  else main.prepend(panel);
 }
 apply(selected);
 const prior=hook.onRender;
 hook.onRender=function(...args){const result=prior?.apply(this,args);mount();return result;};
 mount();
 window.addEventListener('storage',event=>{
  if(event.key!==KEY||event.storageArea!==storage)return;
  apply(valid(event.newValue)?event.newValue:DEFAULT);
  sync(main.querySelector('[data-hp27-dock-settings]'));
 });
})();
