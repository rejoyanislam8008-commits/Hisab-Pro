/* Update 022 · grouped navigation and optional help, without changing saved records. */
(()=>{
'use strict';
const api=window.HisabProAPI,hub=window.Hisab15,dash=window.HisabDashboard20,hook=window.HisabProV17;
if(!api||!hub||!dash?.toolCatalog||!hook)return;
const {t,esc}=hub;
const groups=[
 ['daily','প্রতিদিনের হিসাব','Everyday money',['core-ledger','core-wallets','smartnote','globalsearch','receipts','core-find','quickhisab','splitsettle','core-calculator','core-market']],
 ['work','কাজ ও বেতন','Work and pay',['core-attendance','autoattendance','salary','core-jobmanager']],
 ['bills','মেস, বিল ও সঞ্চয়','Rent, bills and savings',['rent','bills','core-bills','core-debts','core-budget','core-goals','planner','core-familyhub']],
 ['business','ব্যবসা ও দেশে টাকা','Business and remittances',['core-business','receivable','remit']],
 ['time','সময় ও মনে করিয়ে দেওয়া','Time and reminders',['alarms','core-prayer','roza','tasbih','core-notifications']],
 ['data','রিপোর্ট ও সেটিংস','Reports and settings',['report','compare','core-reports','monthclose','audithistory','backup','core-backup','privacy','core-settings','core-customize']]
];
// Short descriptions also serve as searchable alternatives. Help says what to do first.
const words={
 'core-ledger':['আয়–খরচের খাতা','Income and expenses','জমা ও খরচ লিখুন বা দেখুন।','Record or review income and expenses.','নতুন এন্ট্রিতে প্রথমে আয় বা খরচ বেছে নিন। যে ওয়ালেটে টাকা এসেছে বা গেছে, সেটি দিন।','Choose income or expense, then select the wallet that received or paid the money.'],
 'core-wallets':['ওয়ালেট','Wallets','নগদ, ব্যাংক ও মোবাইলের টাকা আলাদা দেখুন।','See cash, bank and mobile balances separately.','নতুন ওয়ালেটে নাম ও মুদ্রা দিন। নিজের দুই ওয়ালেটের মাঝে টাকা সরালে ট্রান্সফার ব্যবহার করুন।','Give a new wallet a name and currency. Use Transfer when money moves between your own wallets.'],
 'core-find':['হিসাব খুঁজুন','Find transactions','তারিখ, ধরন বা ওয়ালেট দিয়ে ছাঁকুন।','Filter by date, type or wallet.'],
 quickhisab:['দ্রুত হিসাব','Quick calculator','যোগ, ভাগ ও শতাংশ হিসাব করুন।','Calculate, split or work out a percentage.','ফল দেখে আয় বা খরচের ফর্মে নিতে পারবেন। সেভ না করলে খাতায় যোগ হবে না।','Use the result in an income or expense form. The ledger changes only when you save.'],
 'core-calculator':['সাধারণ ক্যালকুলেটর','Basic calculator','শুধু যোগ, বিয়োগ, গুণ ও ভাগ।','Basic arithmetic without recording an entry.'],
 'core-market':['বাজারের তালিকা','Shopping list','কী কিনবেন আর কত লাগবে লিখুন।','Plan what to buy and what it may cost.','পণ্য, পরিমাণ ও দাম দিন। খরচ খাতায় যোগ করার আগে মোট অঙ্কটি দেখে নিন।','Enter items, quantities and prices. Check the total before recording the expense.'],
 'core-attendance':['হাজিরার ক্যালেন্ডার','Attendance calendar','তারিখ চাপলে ওই দিনের হাজিরা খুলবে।','Tap a date to open that day’s attendance.','দিন বেছে ঘণ্টা ও ওভারটাইম লিখুন। নিয়মিত সময়সূচির জন্য অটো হাজিরা খুলুন।','Choose a date to enter hours and overtime. Use Automatic attendance for a repeating schedule.'],
 autoattendance:['অটো হাজিরার নিয়ম','Automatic attendance','কাজের সময়, রেট ও সাপ্তাহিক ছুটি বসান।','Set work hours, hourly pay and weekly days off.','ঘণ্টা, রেট ও সময় দিয়ে নিয়ম সেভ করুন। কোনো দিন আলাদা হলে সেই দিনের রেকর্ড সংশোধন করুন।','Save the routine with hours, rate and time. Edit one record if a particular day was different.'],
 salary:['বেতন মিলিয়ে দেখুন','Check your pay','প্রাপ্য আর হাতে পাওয়া বেতন তুলনা করুন।','Compare pay earned with pay received.','মাস ও কাজটি বেছে হাতে পাওয়া বেতন লিখুন। এখানে লিখলে ওয়ালেট ব্যালেন্স বাড়বে না।','Choose the month and job and record what you received. This check does not increase wallet cash.'],
 'core-jobmanager':['চাকরি ও অগ্রিম','Jobs and advances','চাকরির রেট ও বেতনের অগ্রিম রাখুন।','Keep job pay rates and salary advances.'],
 rent:['মেসের ভাড়া','Shared rent','সদস্য, ভাড়ার ভাগ, জমা ও বাকি।','Residents, rent shares, payments and balances.','প্রথমে সদস্য যোগ করুন। মাস বেছে ভাড়া ভাগ করুন, তারপর যিনি দিয়েছেন তাঁর জমা লিখুন।','Add members first. Choose the month, split the rent and record each person’s payment.'],
 bills:['কবে কোন বিল দিতে হবে','Bill calendar','তারিখ ধরে বাকি বিল ও কিস্তি দেখুন।','See upcoming bills and installments by date.'],
 'core-bills':['মাসিক বিল লিখুন','Monthly bills','নিয়মিত বিল যোগ করুন বা পরিশোধ চিহ্নিত করুন।','Add recurring bills or mark them paid.'],
 'core-debts':['ধার ও পাওনা','Debts and loans','কাকে দেবেন, কার কাছে পাবেন তা রাখুন।','Track what you owe and what others owe you.'],
 'core-budget':['খরচের সীমা','Spending budget','মাসে কত খরচ করবেন ঠিক করুন।','Set a monthly spending limit.'],
 'core-goals':['সঞ্চয়ের লক্ষ্য','Savings goals','লক্ষ্য ঠিক করে কত জমেছে দেখুন।','Set a goal and track progress.'],
 planner:['মাসের টাকার পরিকল্পনা','Monthly spending plan','এখনকার টাকা ও ভবিষ্যতের বিল আলাদা দেখুন।','See today’s cash separately from future bills.','আগামী বিল দেখে কত টাকা আলাদা রাখবেন ঠিক করুন। প্রত্যাশিত বেতন এখনও ওয়ালেটের টাকা নয়।','Use upcoming bills to decide what to set aside. Expected pay is not wallet cash.'],
 'core-familyhub':['পরিবার ও নিয়মিত খরচ','Family and recurring expenses','পরিবারের খরচ ও আবার আসবে এমন খরচ রাখুন।','Track household spending and repeat expenses.'],
 'core-business':['ব্যবসা ও ইনভয়েস','Business and invoices','বিক্রি, কেনা ও পরিশোধের রেকর্ড।','Record sales, purchases and payments.','কাস্টমার বা সাপ্লায়ার যোগ করে ইনভয়েস বানান। পেমেন্ট হলে সংশ্লিষ্ট ইনভয়েসে লিখুন।','Add a customer or supplier, make the invoice, and record payment on that invoice.'],
 receivable:['ব্যবসায় কার কাছে পাবেন','Business money owed to you','বাকি ইনভয়েস ও পাওনা খুঁজুন।','Find unpaid invoices and outstanding balances.'],
 remit:['দেশে টাকা পাঠানো','Money sent home','পাঠানো, ফি ও দেশে পাওয়া টাকা আলাদা।','Track the amount sent, fees and the amount received.'],
 alarms:['ব্যক্তিগত অ্যালার্ম','Personal alarms','নিজের সময়ে অ্যালার্ম বাজান।','Set an alarm for your own schedule.','দিন ও সময় বেছে অ্যালার্ম সেভ করুন। Android সময়মতো বাজানোর অনুমতি চাইলে দিন।','Choose a date and time, then save. Allow Android alarm access if prompted.'],
 'core-prayer':['নামাজ ও আযান','Prayer and adhan','ওয়াক্ত দেখুন বা আযান চালু করুন।','Check prayer times or enable adhan.','ওয়াক্ত ভুল মনে হলে আগে লোকেশন ও সময়ের সেটিং দেখুন। যে ওয়াক্তে আযান চান, সেটি চালু করুন।','If a time looks wrong, check location and time settings. Enable adhan for the prayers you want.'],
 'core-notifications':['নোটিফিকেশন','Notifications','অ্যাপের মনে করিয়ে দেওয়া দেখুন।','See reminders and notifications.'],
 report:['রিপোর্ট ও PDF','Reports and PDF','মাস বা তারিখ বেছে প্রিন্ট বা শেয়ার।','Choose a period to print or share.','প্রথমে রিপোর্ট ও তারিখ বেছে নিন। PDF পাঠানোর আগে প্রিভিউতে তথ্য মিলিয়ে নিন।','Choose the report and dates. Review the information in the preview before sharing.'],
 'core-reports':['মাসিক সারাংশ','Monthly overview','এক মাসের আয়, খরচ ও কাজ দেখুন।','Review income, spending and work for a month.'],
 backup:['ব্যাকআপ ও ফেরত আনা','Backup and restore','হিসাবের কপি রাখুন বা পুরোনো কপি ফেরান।','Save or restore a copy of the accounts.','ব্যাকআপ ফাইল নিরাপদে রাখুন। রিস্টোরের আগে কোন তথ্য বদলাবে তা পড়ুন।','Keep the backup file somewhere safe. Review what will change before restoring.'],
 'core-backup':['ব্যাকআপের পুরোনো ফরম্যাট','Legacy backup format','পুরোনো পদ্ধতিতে ব্যাকআপ রাখতে হলে।','For older backup compatibility.'],
 privacy:['অ্যাপ লক ও গোপনীয়তা','App lock and privacy','PIN, আঙুলের ছাপ ও স্ক্রিনশট সেটিং।','PIN, fingerprint and screenshot controls.','লক চালু করার আগে PIN মনে রাখুন। আঙুলের ছাপের সুবিধা ফোনের সেটিংসের ওপর নির্ভর করে।','Remember your PIN before enabling the lock. Fingerprint availability depends on your phone settings.'],
 'core-settings':['অ্যাপের সেটিংস','App settings','ভাষা, প্রোফাইল ও অ্যাপের পছন্দ।','Language, profile and app preferences.'],
 'core-customize':['হোম ও পছন্দের টুল','Home and favorite tools','হোমের সারাংশ আর মেনুর প্রিয় টুল সাজান।','Arrange Home summaries and Menu favorites.']
};
const wordsFor=tool=>words[tool.id]||[...tool.title,...(tool.summary||[])];
const new23=new Set(['smartnote','globalsearch','splitsettle','tasbih','roza','compare','monthclose','receipts','financehealth','cashahead','audithistory']);
function normalize(s){return String(s||'').normalize('NFC').toLocaleLowerCase().replace(/[–—/.,:]+/g,' ').replace(/\s+/g,' ').trim();}
function render(host,old=[]){
 if(!host||host.querySelector('[data-hp26-menu]'))return;
 const list=dash.toolCatalog(),map=new Map(list.map(x=>[x.id,x])),prefs=window.HisabDashboard18.getPreferences();
 const favorites=dash.orderedTools(prefs,[...map.keys()],true);
 const used=new Set(groups.flatMap(g=>g[3]));
 const menuGroups=[...groups,['other','অন্য কাজ','Other tools',list.map(x=>x.id).filter(id=>!used.has(id))]];
 const page=document.createElement('section');page.dataset.hp26Menu='';page.dataset.hisab15='';
 page.setAttribute('aria-label',t('অ্যাপের মেনু','App menu'));
 const icon=tool=>tool.route?dash.corePreviewIcon(tool.route):hub.icon(tool.id);
 function row(id,short=false){
  const tool=map.get(id);if(!tool)return '';
  const [bn,en,db,de]=wordsFor(tool);
  const action=tool.action?'data-action="'+esc(tool.action)+'"':tool.route?'data-nav="'+esc(tool.route)+'"':'data-hp20-open="'+esc(tool.id)+'"';
  return '<button type="button" class="hp26-tool" '+action+' data-hp26-tool data-search="'+esc(normalize([id,bn,en,db,de,...tool.title].join(' ')))+'">'+
   '<span class="hp26-tool-icon">'+icon(tool)+'</span><span><b>'+esc(t(bn,en))+(new23.has(id)&&!hub.hasSeen?.(id)?'<small class="hp27-new">NEW</small>':'')+'</b>'+(short||!db?'':'<small>'+esc(t(db,de))+'</small>')+'</span><span class="hp26-chevron" aria-hidden="true">›</span></button>';
 }
 page.innerHTML='<header class="hp26-menu-head"><h2>'+esc(t('কোন কাজ করবেন?','What do you want to do?'))+'</h2><label>'+esc(t('টুল খুঁজুন','Find a tool'))+'<input type="search" maxlength="80" placeholder="'+esc(t('যেমন: ভাড়া, হাজিরা, PDF','Try rent, attendance or PDF'))+'" data-hp26-search></label></header>'+
   (favorites.length?'<details class="hp26-menu-group hp26-favorites" data-hp26-favorites><summary>'+esc(t('পছন্দের টুল','Favorites'))+' <span>'+esc(new Intl.NumberFormat(document.documentElement.lang==='en'?'en':'bn').format(favorites.length))+'</span></summary><div class="hp26-tools">'+favorites.map(id=>row(id,true)).join('')+'</div></details>':'')+
   menuGroups.filter(g=>g[3].some(id=>map.has(id))).map(([key,bn,en,ids],i)=>'<details class="hp26-menu-group" data-hp26-group="'+key+'"'+(i===0?' open':'')+'><summary>'+esc(t(bn,en))+'</summary><div class="hp26-tools">'+ids.map(id=>row(id)).join('')+'</div></details>').join('')+
   '<p class="hp26-none" data-hp26-empty hidden role="status">'+esc(t('কিছু পাওয়া যায়নি। অন্য নামে খুঁজে দেখুন।','No match. Try another word.'))+'</p>';
 host.prepend(page);
 if(old.length){
  const details=document.createElement('details');details.className='hp26-menu-group hp26-legacy';
  const summary=document.createElement('summary');summary.textContent=t('আরও পুরোনো শর্টকাট','More legacy shortcuts');
  details.append(summary,...old);page.append(details);
 }
 const input=page.querySelector('[data-hp26-search]');
 input.addEventListener('input',()=>{
  const q=normalize(input.value).split(' ').filter(Boolean);
  let total=0;
  for(const group of page.querySelectorAll('[data-hp26-group]')){
   if(q.length&&!('priorOpen' in group.dataset))group.dataset.priorOpen=group.open?'1':'0';
   let count=0;
   for(const b of group.querySelectorAll('[data-hp26-tool]')){
    const yes=q.every(word=>b.dataset.search.includes(word));
    b.hidden=!yes;if(yes)count++;
   }
   group.hidden=count===0;total+=count;
   if(q.length)group.open=count>0;
   else if('priorOpen' in group.dataset){group.open=group.dataset.priorOpen==='1';delete group.dataset.priorOpen;}
  }
  for(const n of page.querySelectorAll('[data-hp26-favorites],.hp26-legacy'))n.hidden=!!q.length;
  page.querySelector('[data-hp26-empty]').hidden=total!==0;
 });
}
function help(root,id){
 if(!root||root.querySelector('[data-hp26-help]'))return;
 const item=dash.toolCatalog().find(x=>x.id===id),copy=item&&wordsFor(item);
 if(!copy?.[2]||id==='core-customize')return;
 const target=root.querySelector('[data-hp20-feature]')||root;
 const d=document.createElement('details');d.className='hp26-help';d.dataset.hp26Help='';d.dataset.hisab15='';
 d.innerHTML='<summary>'+esc(t('কীভাবে ব্যবহার করব?','How to use this'))+'</summary><p>'+esc(t(copy[4]||copy[2],copy[5]||copy[3]))+'</p>';
 target.append(d);
}
const before=hook.onRender;
hook.onRender=function(...args){
 const result=before?.apply(this,args),root=document.getElementById('app-main'),view=api.ui()?.view;
 if(!root||root.querySelector('[data-hp20-screen]'))return result;
 if(view==='more'&&!root.querySelector('[data-hp26-menu]'))render(root,Array.from(root.children));
 else help(root,'core-'+view);
 return result;
};
window.HisabMenu26={render,help,normalize,words,groups};
})();
