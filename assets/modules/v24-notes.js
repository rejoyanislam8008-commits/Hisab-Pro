/* Hisab Pro v2.3 · Update 020: settings release notes, independent of financial data. */
(() => {
  'use strict';
  const api=window.HisabProAPI, hook=window.HisabProV17;
  if(!api||!hook)return;
  const NEW='v2.4.1';
  const t=(bn,en)=>window.HisabLanguage14?.t?.(bn,en)??(document.documentElement.lang==='en'?en:bn);
  const canonical=s=>String(s??'').trim().normalize('NFC').replace(/\s+/g,' ').toLowerCase();
  const labels=(...strings)=>new Set(strings.map(canonical));
  const v11Heading=labels('v1.1 আপডেট তথ্য','v1.1 update information');
  const v12Heading=labels('Hisab Pro v1.3');
  const installHeading=labels('অ্যাপ ইনস্টল করুন','Install app');
  const isInstallNote=(s)=>{
    const copy=canonical(s);
    return copy.startsWith('hisab pro v1.1 · github pages pwa · ')||
      copy==='hisab pro · github pages pwa · view and enter records offline.';
  };
  const update020=[
    ['Android PDF শেয়ার','Android PDF sharing','সাইন করা Android APK তৈরির সময় PDF শেয়ার ধাপে যে ত্রুটি ছিল, ঠিক করা হয়েছে।','Fixed the Android APK build error in the PDF sharing step.'],
    ['হাজিরা ও দৈনিক হিসাব','Attendance and daily figures','কাজের ঘণ্টা, রেট, ওভারটাইম ও খরচ আলাদা করে দেখুন।','See hours, hourly rate, overtime and actual expenses separately.'],
    ['মেস ইনভয়েস','Mess invoices','সদস্যভিত্তিক ইনভয়েস রাখুন এবং PDF প্রিভিউ থেকে শেয়ার করুন।','Keep member invoices and share a PDF from its preview.'],
    ['মাল্টি ওয়ালেট','Multi-wallet','মুদ্রা অনুযায়ী ব্যালেন্স আলাদা এবং ট্রান্সফারের দুই পাশ পরিষ্কার।','Separate currency balances and see both sides of a transfer.'],
    ['নিজের ড্যাশবোর্ড','Your dashboard','পুরোনো টুল তালিকা সরানো হয়েছে। টুল থেকে নিজের কার্ড দেখান বা পিন করুন।','The old tools block is gone. Show or pin your own cards from their screens.'],
    ['প্রিন্ট ও অ্যালার্ম','Printing and alarms','রঙিন A4 রিপোর্ট, Android PDF শেয়ার এবং ছোট লাল অ্যালার্ম কাউন্টডাউন।','Color A4 statements, Android PDF sharing, and a compact red countdown.'],
  ];
  const update019=[
    ['ব্যক্তিগত অ্যালার্ম','Personal alarms','পরের অ্যালার্মের জন্য ছোট লাল কাউন্টডাউন ও বোঝার মতো নোটিফিকেশন অবস্থা।','A compact red countdown for the next alarm and clearer notification status.'],
    ['প্রিন্ট প্রিভিউ','Print preview','গুরুত্বপূর্ণ হিসাবের স্ক্রিন থেকে প্রিন্টের আগে দেখে নিন।','Preview selected financial screens before printing.'],
    ['সহজ নেভিগেশন','Cleaner navigation','হেডারে তিনটি আইকন এবং মেসের হিসাবের লেআউট আরও পরিষ্কার।','A three-icon header and a clearer shared-rent layout.'],
    ['গোপনীয়তা','Privacy','অ্যাপ লক ও স্ক্রিন ক্যাপচার সেটিংস নতুনভাবে সাজানো।','A redesigned app lock and screen capture settings screen.'],
  ];
  const update018=[
    ['দ্রুত হিসাব','Quick Hisab','খরচ, আয় ও অন্যান্য কাজ দ্রুত লিখে রাখার শর্টকাট।','Shortcuts for recording expenses, income and other entries.'],
    ['হোম সাজানো','Customize Home','হোমে কী দেখবেন তা বাছাই করুন; অগ্রাধিকার টুলস কাছে রাখুন।','Choose which sections to show and keep priority tools close.'],
    ['মেসের হিসাব','Shared rent','মেসের মাসভিত্তিক হিসাব ও ব্যবহারে উন্নতি।','Improvements to month-by-month shared rent and its controls.'],
    ['অ্যালার্ম ও গোপনীয়তা','Alarms & privacy','Android-এ নতুন ব্যক্তিগত অ্যালার্ম টোন এবং ঐচ্ছিক স্ক্রিন ক্যাপচার সুরক্ষা।','New personal alarm tones and optional screen capture protection on Android.'],
    ['ওয়েলকাম স্ক্রিন','Welcome screen','নতুন বাংলা-ইংরেজি স্বাগত স্ক্রিন, আলাদা অপেক্ষা ছাড়াই।','A new Bengali/English welcome screen without an artificial wait.'],
  ];
  function el(name,cls,text){
    const node=document.createElement(name);
    if(cls)node.className=cls;
    if(text!==undefined)node.textContent=text;
    return node;
  }
  function list(items){
    const ul=el('ul','hp24-notes-list');
    for(const [bn,en,bnBody,enBody] of items){
      const item=el('li','hp24-notes-item');
      item.append(el('strong','',t(bn,en)),el('p','',t(bnBody,enBody)));
      ul.append(item);
    }
    return ul;
  }
  const update023=[
      ['দ্রুত হিসাব','Fast entry','নোট থেকে খসড়া, এক জায়গায় খোঁজ, আর নাম ধরে খরচ ভাগ।','Draft from notes, search across records, and divide expenses by name.'],
      ['হিসাব যাচাই','Review your finances','তারিখ তুলনা, ক্যাশের অনুমান, CSV মিলানো, মাসশেষ ও পরিবর্তনের ইতিহাস।','Date comparisons, cash projections, CSV matching, month-end review and change history.'],
      ['রসিদ ও ব্যাকআপ','Receipts and backup','লেনদেনে রসিদ, ঐচ্ছিক পাসওয়ার্ড-সুরক্ষিত ব্যাকআপ।','Add a receipt to a transaction and optionally protect backups with a password.'],
      ['রমজান ও রূপ','Ramadan and appearance','রোজা, সাহরি/ইফতার, তসবিহ এবং পছন্দের মেনু ও চেহারা।','Fasting, suhoor and iftar, tasbih, and optional menu and appearance styles.'],
    ];
  function currentBlock(){
    const root=el('details','hp24-notes hp26-release');
    root.dataset.hisab15='';root.dataset.hp24Notes='';
    root.setAttribute('aria-labelledby','hp24-notes-title');
    const header=el('summary','hp24-notes-head');
    const titles=el('div','hp24-notes-titles');
    const caption=el('span','hp24-notes-kicker',t('আপডেট তথ্য','Release notes'));
    const title=el('span','hp24-notes-title','Hisab Pro '+NEW);title.id='hp24-notes-title';
    titles.append(caption,title);
    const badge=el('span','hp24-notes-badge',t('বর্তমান · 024','Current · 024'));
    header.append(titles,badge);
    const content=el('div','hp24-notes-current');
    content.append(el('h3','',t('Update 024: কাজ ও সেভ সহজ','Update 024: clearer actions and saving')),list([
 ['সেভ দেখা যায়','Visible Save','মূল ফর্মগুলোর নিচে সেভ ও বাতিল আলাদা করে দেখা যায়।','Primary forms keep Save and Cancel visible below their fields.'],
 ['হোমের দরকারি কাজ','Essential Home actions','একই হোমে আয়, খরচ, মেস ও রিপোর্ট সামনে।','The same Home design with income, expenses, rent and reports up front.'],
 ['শুধু দরকারি টুল','Only essential tools','অতিরিক্ত টুল স্ক্রিন থেকে সরেছে। সেভ করা রেকর্ড মুছিনি।','Secondary tools are removed from the interface. Existing records are preserved.'],
]));
    root.append(header,content);
    return root;
  }
  function legacyNotes(main){
    // These are exact, known static version cards from legacy v11 and v12.
    // Do not move historical shortcuts, other v11 panels, or settings/backup forms.
    const v11=[...main.querySelectorAll('section.v11-panel')].filter(n=>v11Heading.has(canonical(n.querySelector('.v11-panel-head h2')?.textContent)));
    const v12=[...main.querySelectorAll('.v12-extra')].filter(n=>v12Heading.has(canonical(n.querySelector('.v12-card-head h2')?.textContent)));
    return [...v12,...v11];
  }
  function installNotes(main){
    const out=[];
    for(const old of main.querySelectorAll('.panel .card-note')){
      if(!isInstallNote(old.textContent))continue;
      const panel=old.closest('.panel');
      if(!panel?.querySelector('[data-action="install-app"]')||!installHeading.has(canonical(panel.querySelector('.panel-title')?.textContent)))continue;
      const note=el('p','card-note',t('Hisab Pro · অফলাইনেও হিসাব দেখা ও লেখা যায়।','Hisab Pro · View and enter records offline.'));
      note.dataset.hisab15='';
      old.replaceWith(note);
      out.push(old);
    }
    return out;
  }
  function clarifyLegacyShortcuts(main){
    for(const panel of main.querySelectorAll('.v12-tools-panel')){
      const heading=panel.querySelector('.v12-card-head h2');
      if(!heading||!v12Heading.has(canonical(heading.textContent))||
        !panel.querySelector('[data-v12nav="wallets"]')||!panel.querySelector('[data-v12nav="market"]'))continue;
      heading.textContent=t('অফলাইন হিসাবের টুলস','Offline finance tools');
    }
  }
  let historyOpen=false;
  function archive(legacy){
    const details=el('details','hp24-notes-history');
    details.open=historyOpen;
    details.addEventListener('toggle',()=>{if(details.isConnected)historyOpen=details.open;});
    details.append(el('summary','',t('আগের আপডেটগুলো','Earlier releases')));
    const body=el('div','hp24-notes-history-body');
    for(const [caption,items] of [['Update 023 · Hisab Pro v2.4',update023],['Updates 020–021 · Hisab Pro v2.3.1',update020],['Update 019 · Hisab Pro v2.2.1',update019],['Update 018 · Hisab Pro v2.2',update018]]){
      const previous=el('article','hp24-notes-previous');
      previous.append(el('h3','',caption),list(items));
      body.append(previous);
    }
    if(legacy.length){
      const legacyBlock=el('div','hp24-notes-archive');
      legacyBlock.append(el('h3','',t('পুরোনো সংস্করণের নোট','Legacy version notes')));
      // Move the already-rendered entries (do not scrape, regenerate, or delete them).
      legacyBlock.append(...legacy);
      body.append(legacyBlock);
    }
    details.append(body);
    return details;
  }
  function paint(){
    const main=document.getElementById('app-main');
    if(api.ui()?.view!=='settings'||!main||main.querySelector('[data-hp20-screen],[data-hp24-notes]'))return;
    const current=currentBlock();
    const legacy=legacyNotes(main);
    const retiredInstall=installNotes(main);
    clarifyLegacyShortcuts(main);
    // Keep the existing language selector at the top of Settings. Release notes
    // always precede the archived entries, which are closed on the first visit.
    const actionPanel=Array.from(main.querySelectorAll('[data-hp20-entry]')).find(node=>node.querySelector('[data-hp20-open="privacy"]'));
    const anchor=actionPanel||main.querySelector('.hp19-language')||main.querySelector('.page-heading');
    if(anchor)anchor.after(current);else main.prepend(current);
    current.append(archive([...legacy,...retiredInstall]));
  }
  const before=hook.onRender;
  hook.onRender=function(...args){
    const result=before?.apply(this,args);
    paint();
    return result;
  };
  paint();
})();
