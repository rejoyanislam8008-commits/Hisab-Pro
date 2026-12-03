/* Hisab Pro • offline Bengali/English UI labels and contrast update. */
(() => {
 'use strict';
 const app=window.HisabProAPI, hook=window.HisabProV17;
 if(!app||!hook)return;
 const root=document.documentElement,main=document.getElementById('app-main');
 const key='hisab-pro-language-v19';
 let lang='bn';
 try{lang=localStorage.getItem(key)==='en'?'en':'bn';}catch{}
 root.lang=lang;
 const t=(bn,en)=>lang==='en'?en:bn;
 window.HisabLanguage14={t,get language(){return lang;}};
 const pairs=`
হোম|Home
রিপোর্ট|Reports
হাজিরা|Attendance
মেনু|Menu
সেটিংস|Settings
নোটিফিকেশন|Notifications
নতুন হিসাব যোগ করুন|Add an entry
হিসাব যোগ করুন|Add an entry
যোগ করুন|Add
＋ যোগ|＋ Add
সব দেখুন|See all
নতুন হিসাব|New entry
হিসাব|Accounts
ওয়ালেট|Wallets
ওয়ালেট|Wallets
নামাজ|Prayer
নামাজ ও আযান|Prayer & adhan
নামাজের সময় ও আযান|Prayer times & adhan
গুরুত্বপূর্ণ সেটিংস|Important settings
বর্তমান ওয়ালেট ব্যালেন্স|Current wallet balance
বিস্তারিত হিসাব|Wallet details
ব্যালেন্স|Balance
ব্যালেন্স দেখান|Show balance
ব্যালেন্স লুকান|Hide balance
ব্যালেন্স লুকানো|Balance hidden
এই মাসের আয়|Income this month
এই মাসের খরচ|Expenses this month
এই মাসের সঞ্চয়|Savings this month
৬ মাসের আয়–ব্যয়|Income & expenses: 6 months
আয়|Income
আয়|Income
ব্যয়|Expenses
খরচ|Expenses
সঞ্চয়|Savings
সঞ্চয়|Savings
সপ্তাহের হাজিরা|Attendance this week
সাম্প্রতিক হিসাব|Recent transactions
সাম্প্রতিক লেনদেন|Recent transactions
পুরো মাস|Full month
এখনো কোনো লেনদেন নেই। হিসাব যোগ করলে এখানে দেখাবে।|No transactions yet. New entries will show here.
এখনো হিসাব নেই। আপনার লেনদেন অনুযায়ী গ্রাফ তৈরি হবে।|No entries yet. Your transactions will appear in the chart.
হাজিরা ও বেতন|Attendance & pay
প্রতিদিনের কাজ, ছুটি এবং ওভারটাইমের হিসাব|Track work days, leave and overtime.
হাজিরা দিন|Add attendance
মোট উপস্থিত|Days present
মোট কাজ|Hours worked
বেতন|Pay
প্রাপ্য বেতন|Pay due
ওভারটাইম|Overtime
ওভারটাইম ঘণ্টা|Overtime hours
কাজের ঘণ্টা|Hours worked
দৈনিক কাজের ঘণ্টা|Daily work hours
তারিখ|Date
হাজিরার অবস্থা|Attendance status
উপস্থিত|Present
অর্ধদিবস|Half day
অর্ধ দিবস|Half day
অনুপস্থিত|Absent
ছুটি|Leave
ছুটির দিন|Day off
রবি|Sun
সোম|Mon
মঙ্গল|Tue
বুধ|Wed
বৃহঃ|Thu
বৃহস্পতি|Thu
শুক্র|Fri
শনি|Sat
যে কোনো তারিখে চাপ দিয়ে হাজিরা, অর্ধদিবস, ছুটি বা ওভারটাইম লিখুন।|Tap a date to log attendance, leave or overtime.
আগের মাস|Previous month
পরের মাস|Next month
এই মাস|This month
হাজিরা সম্পাদনা|Edit attendance
হাজিরা যোগ করুন|Add attendance
মাসের সারাংশ|Monthly summary
মাসিক হিসাব|Monthly accounts
আয়–ব্যয়ের খাতা|Income & expense ledger
প্রতিদিনের সব লেনদেন এক জায়গায়|All daily transactions in one place.
নতুন লেনদেন|New transaction
লেনদেন সম্পাদনা|Edit transaction
মোট আয়|Total income
মোট খরচ|Total expenses
সব|All
খাত / বিভাগ|Category
ক্যাটাগরি|Category
অন্যান্য|Other
যে ওয়ালেটে টাকা আসবে/যাবে|Wallet for this transaction
পেমেন্ট পদ্ধতি|Payment method
কার সাথে লেনদেন|Paid to or received from
রেফারেন্স / রসিদ নম্বর|Reference or receipt number
নোট (ঐচ্ছিক)|Note (optional)
ঐচ্ছিক|Optional
বিস্তারিত লিখুন|Enter details
হিসাবের ধরন|Transaction type
পরিমাণ|Amount
নগদ|Cash
ব্যাংক|Bank
কার্ড|Card
মোবাইল ওয়ালেট|Mobile wallet
যোগ|Add
সংরক্ষণ|Save
সেভ করুন|Save
বাতিল|Cancel
বন্ধ করুন|Close
মুছুন|Delete
সম্পাদনা|Edit
সংশোধন|Edit
খুঁজুন|Search
সেটিংস ও ব্যাকআপ|Settings & backup
অ্যাপকে আপনার মতো সাজিয়ে নিন|Customize the app.
প্রোফাইল ও বেতন|Profile & pay
আপনার নাম|Your name
দৈনিক বেতন|Daily pay
দৈনিক কাজের ঘণ্টা|Daily work hours
মুদ্রা|Currency
সেটিংস সেভ করুন|Save settings
ডেটা ও নিরাপত্তা|Data & security
JSON ব্যাকআপ|JSON backup
JSON রিস্টোর|Restore JSON backup
সব হিসাবের একটি ফাইল|One file with all your accounts
আগের ফাইল থেকে তথ্য আনুন|Load data from a backup file
ডাউনলোড|Download
ইমপোর্ট|Import
এক্সপোর্ট|Export
সব ডেটা মুছুন|Delete all data
এটি ফেরানো যাবে না।|This cannot be undone.
রিসেট|Reset
অ্যাপ ইনস্টল করুন|Install app
অ্যাপের রং ও থিম|Colors & theme
তিনটি থিমের যেকোনোটি বেছে নিন। আপনার হিসাব বদলাবে না।|Choose a theme. Your records will not change.
রয়্যাল লাইট|Royal Light
মিডনাইট ব্লু|Midnight Blue
গ্রাফাইট|Graphite
কোন হিসাব যোগ করবেন?|What would you like to add?
আয় / ব্যয় / সঞ্চয়|Income / expense / saving
হাজিরা / ওভারটাইম|Attendance / overtime
ধার / পাওনা|Debt / receivable
ধার–দেনা|Debts
ধার সম্পাদনা|Edit debt
ধার পরিশোধ|Repay debt
মাসিক বিল|Monthly bills
নতুন নিয়মিত বিল|New recurring bill
সঞ্চয়ের লক্ষ্য|Savings goals
লক্ষ্য|Goal
জমা|Deposit
উত্তোলন|Withdraw
মাসিক বাজেট|Monthly budget
বাজেট সেট করুন|Set budget
বাজেট|Budget
অবশিষ্ট|Remaining
দ্রুত ক্যালকুলেটর|Quick calculator
ক্যালকুলেটর|Calculator
ওয়ালেট ও ট্রান্সফার|Wallets & transfers
ওয়ালেট যোগ করুন|Add wallet
নতুন ওয়ালেট|New wallet
বাজারের লিস্ট|Shopping list
বাজার|Shopping
চাকরি / কোম্পানি|Job / company
চাকরি|Jobs
ব্যবসা|Business
ব্যবসার খাতা|Business ledger
ইনভয়েস|Invoices
পরিবার|Family
সহায়তা|Help
আরও|More
এখনো কোনো রেকর্ড নেই|No records yet
কোনো লেনদেন পাওয়া যায়নি|No matching transactions
কোনো নতুন নোটিফিকেশন নেই|No new notifications
আপনার হিসাব আপডেট আছে।|Your accounts are up to date.
লোকেশন সময়|Location time
ফোনের সময়|Device time
প্রোফাইল|Profile
প্রোফাইল ছবি|Profile photo
ব্যবহারকারী|User
আপনার দৈনন্দিন হিসাব|Your daily accounts
উত্তর|Result
নাম|Name
নগদ টাকা|Cash
পরিষ্কার করুন|Clear
অবস্থা|Status
রং|Colors
বকেয়া|Due
বাকি|Remaining
পরিশোধিত|Paid
নতুন যোগ করুন|Add new
হিসাবের রিপোর্ট|Account reports
আয়–ব্যয়ের রিপোর্ট|Income & expense report
রিপোর্ট ও বিশ্লেষণ|Reports & analytics
লেনদেনের হিসাব|Transactions
মাসিক রিপোর্ট|Monthly report
শহর|City
দেশ|Country
সময় ও অ্যালার্ম|Times & alarms
ফজর|Fajr
যোহর|Dhuhr
আসর|Asr
মাগরিব|Maghrib
এশা|Isha
`;
 const dict=new Map(pairs.trim().split('\n').map(line=>line.split('|')));
 const months=['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
 const englishMonths=['January','February','March','April','May','June','July','August','September','October','November','December'];
 const num=s=>s.replace(/[০-৯]/g,c=>String(c.charCodeAt(0)-2534));
 const tr=s=>{
   const src=s.trim(),k=src.replace(/\s+/g,' ');
   if(dict.has(k))return s.replace(src,dict.get(k));
   const m=k.match(/^([\u0980-\u09ff\u200c\u200d]+) ([০-৯0-9]{4})$/u);
   if(m){
    const n=months.findIndex(y=>y.normalize('NFC')===m[1].normalize('NFC'));
    if(n>=0)return s.replace(src,englishMonths[n]+' '+num(m[2]));
   }
   const unit=k.match(/^([০-৯0-9.,]+) (দিন|ঘণ্টা)$/u);
   if(unit)return s.replace(src,num(unit[1])+' '+(unit[2]==='দিন'?'days':'hours'));
   const category=k.match(/^টাকার পরিমাণ \(([A-Z]{3})\)$/);
   if(category)return s.replace(src,'Amount ('+category[1]+')');
   return s;
 };
 const noTranslate='[data-hp19-localized],[data-hp19-clock],[data-edit="transaction"],.hp16-entry-title,.record-title,.record-subtitle,[contenteditable],textarea,svg,script,style';
 function translate(scope){
  if(window.HisabLocale15||lang!=='en'||!scope||scope.nodeType!==1||scope.closest(noTranslate))return;
  for(const el of [scope,...scope.querySelectorAll('[aria-label],[title],[placeholder]')]){
   if(el.closest(noTranslate))continue;
   for(const attr of ['aria-label','title','placeholder']){
    const value=el.getAttribute(attr);if(value&&value!==tr(value))el.setAttribute(attr,tr(value));
   }
  }
  const walker=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT);
  for(let n=walker.nextNode();n;n=walker.nextNode()){
   const e=n.parentElement,old=n.nodeValue;
   if(!e||!old||e.closest(noTranslate))continue;
   const result=tr(old);
   if(result===old)continue;
   if(e.tagName==='OPTION'&&!e.hasAttribute('value'))e.value=e.value;
   n.nodeValue=result;
  }
 }
 let formatCache=null;
 function clock(){
  const el=main.querySelector('#hp19-clock'); if(!el)return;
  let zone;
  try{zone=JSON.parse(localStorage.getItem('hisab-pro-prayer-calendar-v16')||'null')?.timezone;}catch{}
  const now=new Date(), locale=t('bn-BD','en-GB'), cacheKey=locale+'|'+(zone||'');
  if(!formatCache||formatCache.key!==cacheKey){
   const make=(loc,opts)=>{try{return new Intl.DateTimeFormat(loc,{...opts,timeZone:zone});}catch{return new Intl.DateTimeFormat(loc,opts);}};
   formatCache={key:cacheKey,display:make(locale,{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true}),military:make('en-GB',{hour:'numeric',hourCycle:'h23'}),day:make(locale,{weekday:'long',day:'numeric',month:'long'})};
  }
  const parts=formatCache.display.formatToParts(now);
  const part=name=>parts.find(x=>x.type===name)?.value||'';
  for(const name of ['hour','minute','second','dayPeriod']){
   const node=el.querySelector('[data-part='+name+']'),value=part(name);
   if(node&&node.textContent!==value)node.textContent=value;
  }
  const h=Number(formatCache.military.format(now)),g=main.querySelector('#hp19-greet'),date=main.querySelector('.hp16-date'),banner=main.querySelector('#hp19-greeting-banner');
  if(g){
   const value=h<5?t('শুভ রাত্রি','Good night'):h<12?t('শুভ সকাল','Good morning'):h<16?t('শুভ দুপুর','Good afternoon'):h<19?t('শুভ বিকাল','Good afternoon'):t('শুভ সন্ধ্যা','Good evening');
   if(g.textContent!==value)g.textContent=value;
  }
  if(date){const value=formatCache.day.format(now);if(date.textContent!==value)date.textContent=value;}
  if(banner)banner.dataset.phase=h<5?'late':h<11?'morning':h<16?'noon':h<19?'evening':'night';
  const label=el.nextElementSibling;
  if(label){const value=zone?t('লোকেশন সময় · ','Location time · ')+zone:t('ফোনের সময়','Device time');if(label.textContent!==value)label.textContent=value;}
 }
 function renderClock(){
  const orig=main.querySelector('#hp16-clock');
  if(orig){
    orig.id='hp19-clock';orig.dataset.hp19Clock='';
    orig.setAttribute('aria-label',t('বর্তমান সময়','Current time'));
    orig.innerHTML='<span data-part="hour"></span><span>:</span><span class="hp19-minute" data-part="minute"></span><span>:</span><span data-part="second"></span><span class="hp19-clock-period" data-part="dayPeriod"></span>';
    const greet=main.querySelector('#hp16-greet'), banner=main.querySelector('#hp16-greeting-banner');
    if(greet)greet.id='hp19-greet';
    if(banner)banner.id='hp19-greeting-banner';
    for(const selector of ['#hp19-greet','.hp16-date'])main.querySelector(selector)?.setAttribute('data-hp19-localized','');
  }
  clock();
 }
 function languagePanel(){
   if(app.ui().view!=='settings'||main.querySelector('.hp19-language'))return;
   const section=document.createElement('section');section.className='hp19-language';section.dataset.hp19Localized='';
   const label=document.createElement('label');label.htmlFor='hp19-language-select';label.textContent=t('অ্যাপের ভাষা','App language');
   const sel=document.createElement('select');sel.id=label.htmlFor;
   for(const [v,caption] of [['bn','বাংলা'],['en','English']]){const o=new Option(caption,v);o.lang=v;sel.append(o);}
   sel.value=lang;
   sel.addEventListener('change',()=>{lang=sel.value==='en'?'en':'bn';root.lang=lang;try{localStorage.setItem(key,lang);}catch{} app.render();document.getElementById(sel.id)?.focus({preventScroll:true});});
   section.append(label,sel);
   const heading=main.querySelector('.page-heading');if(heading)heading.after(section);else main.prepend(section);
 }
 const previous=hook.onRender;
 hook.onRender=function(){previous.call(this);languagePanel();renderClock();translate(main);translate(document.getElementById('bottom-nav'));translate(document.querySelector('.topbar'));};
 let scheduled=false;
 const watch=new MutationObserver(records=>{
   if(lang!=='en'||scheduled||!records.some(r=>!(r.target.parentElement?.closest('[data-hp19-clock],[data-hp19-localized]'))))return;
   scheduled=true;
   queueMicrotask(()=>{scheduled=false;translate(main);translate(document.getElementById('modal-root'));translate(document.getElementById('toast'));});
 });
 for(const id of ['app-main','modal-root','toast']){const el=document.getElementById(id);if(el)watch.observe(el,{subtree:true,childList:true,characterData:true});}
 // Do not let the older v1.6 clock replace styled minutes between ticks.
 setInterval(clock,1000);
 app.render();
 document.addEventListener('DOMContentLoaded',()=>{
  if(main.querySelector('.hp16-home')||app.ui().view!=='home')root.classList.remove('hp18-starting');
 },{once:true});
})();
