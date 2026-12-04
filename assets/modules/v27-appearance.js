/* Update 023: optional appearance preferences for the main content; never touches ledger data. */
(() => {
'use strict';
const KEY='hisab-pro-023:appearance';
const GROUPS=[
 ['লেখা ও রং','Text and color',[
  ['font','লেখার ধরন','Typeface',[['clean','পরিষ্কার','Clean'],['modern','আধুনিক','Modern'],['classic','ক্লাসিক','Classic'],['mono','সমান প্রস্থ','Monospace'],['soft','নরম','Soft'],['elegant','এলিগ্যান্ট','Elegant'],['strong','দৃঢ়','Strong'],['airy','খোলামেলা','Airy'],['compact','ছোট ফাঁক','Compact'],['editorial','সম্পাদকীয়','Editorial']]],
  ['scale','লেখার আকার','Text size',[['compact','ছোট · ৯২%','Compact · 92%'],['normal','সাধারণ · ১০০%','Normal · 100%'],['large','বড় · ১১০%','Large · 110%'],['xl','আরও বড় · ১২০%','Extra large · 120%']]],
  ['accent','প্রধান রং','Accent',[['purple','বেগুনি','Purple'],['ocean','সমুদ্র','Ocean'],['emerald','পান্না','Emerald'],['rose','গোলাপি','Rose'],['sunset','সূর্যাস্ত','Sunset'],['amber','অ্যাম্বার','Amber'],['teal','টিল','Teal'],['indigo','নীলচে বেগুনি','Indigo'],['sky','আকাশি','Sky'],['cyan','সায়ান','Cyan'],['lime','লাইম','Lime'],['coral','কোরাল','Coral'],['crimson','গাঢ় লাল','Crimson'],['violet','ভায়োলেট','Violet'],['gold','সোনালি','Gold'],['slate','স্লেট','Slate']]],
  ['contrast','কনট্রাস্ট','Contrast',[['soft','নরম','Soft'],['standard','সাধারণ','Standard'],['high','বেশি','High']]],
  ['tone','লেখার রং','Text tone',[['auto','স্বয়ংক্রিয়','Auto'],['cool','শীতল','Cool'],['warm','উষ্ণ','Warm'],['pure','খাঁটি','Pure'],['soft','নরম','Soft'],['ink','কালি','Ink'],['forest','বন সবুজ','Forest'],['lavender','ল্যাভেন্ডার','Lavender']]],
 ]],
 ['কার্ড ও আইকন','Cards and icons',[
  ['surface','কার্ডের পটভূমি','Card surface',[['clean','পরিষ্কার','Clean'],['soft','নরম','Soft'],['vivid','রঙিন','Vivid']]],
  ['shape','কার্ডের আকার','Card shape',[['square','চৌকো','Square'],['soft','হালকা গোল','Soft'],['round','গোল','Round'],['extra-round','বেশি গোল','Extra round'],['pill','ক্যাপসুল','Capsule']]],
  ['depth','কার্ডের ছায়া','Card depth',[['flat','সমতল','Flat'],['soft','নরম','Soft'],['raised','উঁচু','Elevated'],['glass','কাচের মতো','Glass']]],
  ['icon','আইকন স্টাইল','Icon treatment',[['minimal','সরল','Minimal'],['colorful','রঙিন','Colorful'],['glass','কাচের মতো','Glass'],['3d','থ্রি-ডি','3D']]],
 ]],
 ['পটভূমি ও নড়াচড়া','Background and motion',[
  ['menu','সব টুলের মেনুর পটভূমি','Tools menu background',[['off','বন্ধ','Off'],['midnight','মধ্যরাত','Midnight'],['ocean','সমুদ্র','Ocean Glass'],['violet','বেগুনি','Violet Haze'],['emerald','পান্না','Emerald Night'],['graphite','গ্রাফাইট','Graphite']]],
  ['effect','পেজের পটভূমির নকশা','Page background effect',[['off','বন্ধ','Off'],['cosmos','মহাকাশ','Cosmos'],['particles','কণা','Particles'],['nebula','নীহারিকা','Nebula'],['orbit','কক্ষপথ','Orbit']]],
  ['motion','নড়াচড়া','Motion',[['off','বন্ধ','Off'],['subtle','হালকা','Subtle'],['lively','আরও দৃশ্যমান','Lively']]],
 ]],
 ['হোমের ছোট টিপস','Small Home tips',[
  ['tips','হোমের নিচে একবারে একটি টিপ','One tip at the bottom of Home',[['on','চালু','On']]],
 ]]
];
const FIELDS=GROUPS.flatMap(([, ,fields])=>fields);
function normalize(value){
 const out={};if(!value||typeof value!=='object'||Array.isArray(value))return out;
 for(const [key,,,choices] of FIELDS){
  const v=Object.prototype.hasOwnProperty.call(value,key)?value[key]:undefined;
  if(choices.some(([item])=>item===v))out[key]=v;
 }
 return out;
}
function read(storage){
 try{return normalize(JSON.parse(storage.getItem(KEY)));}catch{return {};}
}
if(typeof module==='object'&&module.exports){module.exports={KEY,GROUPS,FIELDS,normalize,read};return;}

const api=window.HisabProAPI,hub=window.Hisab15,hook=window.HisabProV17;
const main=document.getElementById('app-main');
if(!api||!hub||!hook||!main)return;
const {t,esc}=hub;
let storage,prefs={},shown=false,index=0;
try{storage=window.localStorage;prefs=read(storage);}catch{}
function apply(value){
 prefs=value;
 for(const [key] of FIELDS){
  if(value[key])main.setAttribute('data-hp27-look-'+key,value[key]);
  else main.removeAttribute('data-hp27-look-'+key);
 }
 if(Object.keys(value).some(key=>key!=='tips'))main.setAttribute('data-hp27-look','');
 else main.removeAttribute('data-hp27-look');
}
function save(value){
 const next=normalize(value);
 try{storage.setItem(KEY,JSON.stringify(next));}catch{return false;}
 apply(next);return true;
}
const tips=[
 ['মাসের সারাংশ','Monthly overview','হোমে চোখের আইকন দিয়ে ব্যালেন্স ঢেকে রাখতে পারবেন।','Use the eye button on Home to hide your balance.'],
 ['দ্রুত আয়-খরচ যোগ','Add an entry','নিচে + চাপুন। পরে যে ওয়ালেটে টাকা এসেছে বা গেছে সেটি দিন।','Tap + below, then pick the wallet that received or paid the money.'],
 ['লেনদেন খোঁজা','Find transactions','মেনুতে হিসাব খুঁজুন খুলে তারিখ বা ওয়ালেট বেছে নিন।','Open Find transactions in the Menu and choose a date or wallet.'],
 ['মেসের হিসাব','Shared rent','মেসের ভাড়া টুলে আগে সদস্য যোগ করুন, তারপর ভাড়া ভাগ করে জমা লিখুন।','In Shared rent, add residents first, then split rent and record payments.'],
 ['নামাজের সময়','Prayer times','ওয়াক্ত ভুল হলে সময়ের সঙ্গে লোকেশন মিলিয়ে দেখুন।','If a prayer time looks wrong, check the location and time settings.'],
 ['কাজ ও বেতন','Work and pay','হাজিরার ক্যালেন্ডারে দিন চাপুন। কাজের সময় ও ওভারটাইম দিন।','Tap a date on the attendance calendar to enter hours and overtime.'],
 ['স্মার্ট নোট','Smart Note','স্মার্ট নোটে এক লাইনে একটি আয় বা খরচ লিখুন। খাতায় যোগ করার আগে মিলিয়ে নিন।','Write one income or expense per line in Smart Note. Review it before posting to the ledger.'],
 ['মাসিক রিপোর্ট','Monthly reports','রিপোর্টে মাস বেছে আয় ও খরচ তুলনা করুন।','In Reports, choose a month to compare income and expenses.'],
 ['PDF ও শেয়ার','PDF and sharing','শেয়ার করার আগে রিপোর্টের তারিখ আর অঙ্ক প্রিভিউতে দেখুন।','Before sharing a report, check the dates and amounts in the preview.'],
 ['বাজেট','Budget','মাসিক বাজেটে একটি খরচের সীমা রাখুন।','Set a spending limit in Monthly budget.'],
 ['ব্যাকআপ','Backups','সম্পূর্ণ ব্যাকআপের কপি নিরাপদে রাখুন।','Save a full backup and keep it in a safe place.'],
 ['অ্যাপ লক','App lock','গোপনীয়তা সেটিংসে লক চালু করলে PIN মনে রাখুন।','If you set an app lock in Privacy, remember your PIN.'],
 ['ঘড়ি ও লোকেশন','Clock and location','সময় ঠিক না হলে ফোনের সময় ও টাইমজোন দেখুন।','If the clock looks wrong, check your phone’s time and time zone.']
];
function updateTips(home=api.ui()?.view==='home'&&!main.querySelector('[data-hp20-screen]')){
 let box=main.querySelector('[data-hp27-tips]');
 if(!home||!prefs.tips){box?.remove();return;}
 if(box)return;
 box=document.createElement('aside');box.dataset.hp27Tips='';box.dataset.hisab15='';
 box.setAttribute('aria-label',t('হোমের ছোট টিপস','Small Home tips'));
 box.innerHTML='<div class="hp27-tip-info" aria-live="polite" aria-atomic="true"><b></b><p></p><small></small></div><div class="hp27-tip-controls"><button type="button" data-step="-1" aria-label="'+esc(t('আগের টিপ','Previous tip'))+'">‹</button><button type="button" data-step="1" aria-label="'+esc(t('পরের টিপ','Next tip'))+'">›</button></div>';
 const fmt=new Intl.NumberFormat(document.documentElement.lang==='en'?'en':'bn');
 const show=()=>{
  const [bn,en,detailBn,detailEn]=tips[index];
  box.querySelector('b').textContent=t(bn,en);
  box.querySelector('p').textContent=t(detailBn,detailEn);
  box.querySelector('small').textContent=fmt.format(index+1)+' / '+fmt.format(tips.length);
 };
 box.addEventListener('click',e=>{
  const step=Number(e.target.closest('button[data-step]')?.dataset.step);
  if(step!==1&&step!==-1)return;
  index=(index+step+tips.length)%tips.length;show();
 });
 show();main.append(box);
}
function sync(panel){
 if(!panel)return;
 for(const select of panel.querySelectorAll('select[data-hp27-look-key]'))select.value=prefs[select.dataset.hp27LookKey]||'';
 panel.querySelector('[data-hp27-look-reset]').disabled=!Object.keys(prefs).length;
}
function render(){
 const feature=!!main.querySelector('[data-hp20-screen]');
 const view=api.ui()?.view;
 updateTips(view==='home'&&!feature);
 if(view!=='settings'||feature){shown=false;return;}
 const old=main.querySelector('[data-hp27-appearance]');if(old){sync(old);return;}
 const panel=document.createElement('details');panel.dataset.hp27Appearance='';panel.dataset.hisab15='';panel.open=shown;panel.setAttribute('translate','no');
 panel.innerHTML='<summary><b>'+esc(t('দেখতে কেমন হবে','Appearance Studio'))+'</b></summary><div class="hp27-look-body">'+
 '<p class="hp27-look-intro">'+esc(t('নিজের মতো করে লেখা, রং ও কার্ড সাজান। শুধু দেখতে কেমন হবে বদলায়, হিসাব নয়।','Customize text, color and cards. This only changes how the app looks, not your records.'))+'</p>'+
 GROUPS.map(([bn,en,fields])=>'<fieldset><legend>'+esc(t(bn,en))+'</legend><div class="hp27-look-fields">'+
 fields.map(([key,bn,en,choices])=>'<label><span>'+esc(t(bn,en))+'</span><select data-hp27-look-key="'+key+'"><option value="">'+esc(key==='tips'?t('বন্ধ','Off'):t('অ্যাপের আগের ডিজাইন','Use app default'))+'</option>'+
 choices.map(([value,bn,en])=>'<option value="'+value+'">'+esc(t(bn,en))+'</option>').join('')+'</select></label>').join('')+'</div></fieldset>').join('')+
 '<p class="hp27-look-status" role="status" hidden></p><button type="button" data-hp27-look-reset>'+esc(t('এই ডিজাইন সেটিংস রিসেট','Reset these appearance settings'))+'</button></div>';
 const status=panel.querySelector('.hp27-look-status');
 const notify=(saved,reset=false)=>{
  status.hidden=saved&&!reset;
  status.textContent=saved?t('আগের ডিজাইনে ফিরেছে।','App defaults restored.'):t('সেভ হয়নি, আগের পছন্দ রাখা হয়েছে।','Could not save. Your previous choices are still active.');
 };
 panel.addEventListener('toggle',()=>{if(panel.isConnected)shown=panel.open;});
 panel.addEventListener('change',e=>{
  const select=e.target.closest('select[data-hp27-look-key]');if(!select)return;
  const key=select.dataset.hp27LookKey,options=FIELDS.find(field=>field[0]===key)?.[3],choice=select.value;
  if(!options||(choice&&!options.some(([id])=>id===choice))){sync(panel);return;}
  const next={...prefs};
  if(choice)next[key]=choice;else delete next[key];
  notify(save(next));
  sync(panel);
 });
 panel.querySelector('[data-hp27-look-reset]').addEventListener('click',()=>{
  const ok=save({});notify(ok,true);sync(panel);
  if(ok)panel.querySelector('summary')?.focus({preventScroll:true});
 });
 sync(panel);
 const anchor=main.querySelector('[data-hp27-dock-settings]')||main.querySelector('.hp21-settings-link')||main.querySelector('.page-heading');
 if(anchor)anchor.after(panel);else main.prepend(panel);
}
apply(prefs);
const before=hook.onRender;
hook.onRender=function(...args){const result=before?.apply(this,args);render();return result;};
render();
window.addEventListener('storage',event=>{
 if(event.storageArea!==storage||(event.key!==KEY&&event.key!==null))return;
 apply(read(storage));sync(main.querySelector('[data-hp27-appearance]'));updateTips();
});
})();
