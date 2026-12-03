/* Hisab Pro 1.2 - offline wallet, market, global search and dashboard extension.
   This updates the original version-1 local data format. No external network calls. */
(() => {
  'use strict';
  const api=window.HisabProAPI;
  if(!api){console.error('Hisab Pro 1.2 requires app.js');return;}
  const state=()=>api.state(),ui=()=>api.ui(),$=q=>document.querySelector(q);
  const safe=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const cash=n=>Math.round((Number(n)||0)*100)/100;
  const amount=n=>`${api.money(cash(n))} ${safe(state().profile.currency)}`;
  const today=()=>api.todayDate();
  const uid=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const nowMonth=()=>ui().month;
  const walletName=id=>state().wallets.find(x=>x.id===id)?.name||'পুরোনো/মুছে ফেলা ওয়ালেট';
  const walletOf=tx=>tx.walletId||'wallet-cash';
  const typeName={'income':'আয়','expense':'ব্যয়','saving-in':'সঞ্চয় জমা','saving-out':'সঞ্চয় উত্তোলন'};
  const validDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(new Date(s+'T12:00:00').getTime());
  const recent=(list,n=7)=>list.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,n);
  const fdate=d=>d?api.formatDate(d):'—';
  let activeModal=null;
  let filters={q:'',type:'all',wallet:'all',from:'',to:'',min:'',max:''};
  const pref=()=>{
    const p=state().dashboardPrefs||{};
    const defaults=['wallets','cashflow','budget','shortcuts','recent'];
    return {order:[...new Set([...(p.order||[]).filter(x=>defaults.includes(x)),...defaults])],hidden:p.hidden||[],compact:!!p.compact};
  };
  const card=(title,subtitle,body,actions='')=>`<section class="v12-card"><div class="v12-card-head"><div><h2>${title}</h2>${subtitle?`<p>${subtitle}</p>`:''}</div>${actions}</div>${body}</section>`;
  const btn=(act,title,cls='',extra='')=>`<button type="button" class="v12-btn ${cls}" data-v12="${act}" ${extra}>${title}</button>`;
  const go=(page,title,cls='')=>`<button type="button" class="v12-btn ${cls}" data-v12nav="${page}">${title}</button>`;
  const empty=msg=>`<p class="v12-empty">${msg}</p>`;
  const row=(name,detail,end='',controls='')=>`<div class="v12-row"><div class="v12-row-main"><strong>${name}</strong><small>${detail}</small></div>${end?`<b>${end}</b>`:''}${controls}</div>`;
  const options=(arr,value)=>arr.map(([id,text])=>`<option value="${safe(id)}" ${id===value?'selected':''}>${safe(text)}</option>`).join('');
  const walletOptions=(value,exclude='')=>options(state().wallets.filter(w=>w.id!==exclude).map(w=>[w.id,w.name]),value);
  const totals=()=>{
    const vals=Object.fromEntries(state().wallets.map(w=>[w.id,cash(w.openingBalance)]));
    for(const t of state().transactions){const id=walletOf(t);if(!(id in vals))continue;let sign=0;
      if(t.type==='income'||t.type==='saving-out')sign=1;
      if(t.type==='expense'||t.type==='saving-in')sign=-1;
      vals[id]=cash(vals[id]+sign*t.amount);
    }
    for(const tr of state().transfers){if(tr.fromId in vals)vals[tr.fromId]=cash(vals[tr.fromId]-tr.amount);if(tr.toId in vals)vals[tr.toId]=cash(vals[tr.toId]+tr.amount);}
    return vals;
  };
  const walletTotal=()=>Object.values(totals()).reduce((a,b)=>a+b,0);
  const currentMonthTx=()=>state().transactions.filter(t=>t.date.startsWith(nowMonth()));
  const mstats=()=>{const tx=currentMonthTx();return {income:tx.filter(t=>t.type==='income').reduce((a,b)=>a+b.amount,0),expense:tx.filter(t=>t.type==='expense').reduce((a,b)=>a+b.amount,0)};};
  const count=()=>({tx:state().transactions.length,wallets:state().wallets.length,transfers:state().transfers.length,market:state().transactions.filter(t=>t.marketItems?.length).length});
  const notice=`<div class="v12-notice">ℹ️ পুরোনো লেনদেন প্রাথমিকভাবে <b>নগদ টাকা</b> ওয়ালেটে ধরা হয়েছে। প্রয়োজনে লেনদেন সম্পাদনা করে সঠিক ওয়ালেট নির্বাচন করুন এবং ওয়ালেটের শুরুর ব্যালেন্স ঠিক করুন। বেতন হিসাব আলাদা—বেতন পাওয়ার পর আয় হিসেবে যোগ করলে ওয়ালেটে জমা হবে।</div>`;

  function showWallets(){
    const vals=totals();
    const rows=state().wallets.map(w=>`<div class="v12-wallet"><div class="v12-wallet-icon">${{'cash':'💵','bank':'🏦','mobile':'📱','other':'💳'}[w.kind]}</div><div class="v12-wallet-info"><small>${safe(w.name)}</small><strong class="${vals[w.id]<0?'v12-danger':''}">${amount(vals[w.id])}</strong><span>শুরুর ব্যালেন্স: ${amount(w.openingBalance)}</span></div><div class="v12-wallet-actions">${btn('edit-wallet','✎','mini',`data-id="${safe(w.id)}"`)}${w.id!=='wallet-cash'?btn('delete-wallet','×','mini danger',`data-id="${safe(w.id)}"`):''}</div></div>`).join('');
    const transfers=recent(state().transfers,18).map(tr=>row(`${safe(walletName(tr.fromId))} → ${safe(walletName(tr.toId))}`,`${fdate(tr.date)} ${tr.note?' · '+safe(tr.note):''} · ফি ${amount(tr.fee)}`,amount(tr.amount),btn('delete-transfer','মুছুন','mini danger',`data-id="${safe(tr.id)}"`))).join('');
    return `<div class="v12-view">${pageHeader('💳 মাল্টি ওয়ালেট','প্রতিটি অ্যাকাউন্টের টাকা আলাদা রাখুন')}
      <div class="v12-hero"><span>সমস্ত ওয়ালেটে মোট</span><strong>${amount(walletTotal())}</strong><small>এই হিসাব বেতন বা সঞ্চয়ের লক্ষ্য যোগ না করে প্রকৃত নগদপ্রবাহ দেখায়।</small></div>
      <div class="v12-actions">${btn('wallet-form','＋ ওয়ালেট খুলুন')}${btn('transfer-form','↔ টাকা ট্রান্সফার','secondary')}${go('find','🔎 সব লেনদেন','secondary')}</div>
      ${card('আমার ওয়ালেট','শুরুর ব্যালেন্স বদলাতে ✎ চাপুন',`<div class="v12-wallet-grid">${rows}</div>`)}
      ${card('ওয়ালেট ট্রান্সফারের ইতিহাস','ট্রান্সফার আয় বা খরচ নয়',transfers||empty('এখনো ট্রান্সফার করেননি।'))}
      ${notice}</div>`;
  }
  function pageHeader(name,desc){return `<div class="v12-page-head"><span class="v12-version">HISAB PRO · V1.2.2</span><h1>${name}</h1><p>${desc}</p><nav class="v12-mini-nav" aria-label="Hisab Pro নতুন ফিচার">${go('wallets','💳 ওয়ালেট','secondary')}${go('market','🛒 বাজার','secondary')}${go('find','🔎 খোঁজ','secondary')}${go('backup','🛡️ ব্যাকআপ','secondary')}${go('customize','✨ সাজান','secondary')}</nav></div>`}
  function showMarket(){
    const purchases=recent(state().transactions.filter(x=>x.marketItems?.length),50);
    const m=purchases.filter(x=>x.date.startsWith(nowMonth()));
    const sum=m.reduce((a,b)=>a+b.amount,0);
    const bought=purchases.map(x=>row(`${safe(x.category)} · ${x.marketItems.length}টি পণ্য`,`${fdate(x.date)} · ${safe(walletName(walletOf(x)))} · ${safe(x.marketItems.map(i=>i.name).join(', ').slice(0,85))}`,amount(x.amount),btn('market-detail','বিস্তারিত','mini',`data-id="${safe(x.id)}"`))).join('');
    return `<div class="v12-view">${pageHeader('🛒 বাজারের হিসাব','পণ্য, পরিমাণ ও দামের বিস্তারিত খাতা')}
    <div class="v12-hero"><span>নির্বাচিত মাসের বাজার</span><strong>${amount(sum)}</strong><small>${m.length}টি বাজারের রসিদ</small></div>
    <div class="v12-actions">${btn('market-form','＋ নতুন বাজারের হিসাব')}${go('find','🔎 খরচ খুঁজুন','secondary')}</div>
    ${card('বাজারের রসিদ','সব সময়ের বাজার কেনাকাটা',bought||empty('বাজারের কোনো হিসাব নেই। নতুন কেনাকাটা যোগ করুন।'))}</div>`;
  }
  function filtered(){return state().transactions.filter(t=>{
    if(filters.type!=='all'&&t.type!==filters.type)return false;
    if(filters.wallet!=='all'&&walletOf(t)!==filters.wallet)return false;
    if(filters.from&&t.date<filters.from)return false;
    if(filters.to&&t.date>filters.to)return false;
    if(filters.min!==''&&t.amount<Number(filters.min))return false;
    if(filters.max!==''&&t.amount>Number(filters.max))return false;
    const q=filters.q.trim().toLowerCase();return !q||`${t.date} ${t.category} ${t.party||''} ${t.note||''} ${t.reference||''} ${walletName(walletOf(t))} ${(t.marketItems||[]).map(x=>x.name).join(' ')}`.toLowerCase().includes(q);
  }).sort((a,b)=>b.date.localeCompare(a.date));}
  function searchResults(){const tx=filtered();const incoming=tx.filter(t=>t.type==='income').reduce((a,b)=>a+b.amount,0);const outgoing=tx.filter(t=>t.type==='expense').reduce((a,b)=>a+b.amount,0);
    return `<div class="v12-result-head"><span>${tx.length}টি লেনদেন</span><strong>আয় ${amount(incoming)} · ব্যয় ${amount(outgoing)}</strong></div>
      <div class="v12-results">${tx.length?tx.slice(0,300).map(t=>row(`${safe(typeName[t.type]||'লেনদেন')} · ${safe(t.category)}`,`${safe(t.date)} · ${safe(walletName(walletOf(t)))} · ${safe(t.party||t.note||'')}`,`<span class="${t.type==='expense'?'v12-danger':'v12-positive'}">${amount(t.amount)}</span>`,btn('edit-record','✎','mini',`data-id="${safe(t.id)}"`))).join(''):empty('খোঁজার শর্তে কোনো লেনদেন পাওয়া যায়নি।')}</div>${tx.length>300?'<p class="v12-note">প্রথম ৩০০টি দেখানো হচ্ছে। ফিল্টার আরও নির্দিষ্ট করুন।</p>':''}`;
  }
  function showFind(){return `<div class="v12-view">${pageHeader('🔍 উন্নত খোঁজ ও ফিল্টার','সব বছরের লেনদেন এক জায়গায় খুঁজুন')}
    ${card('লেনদেন খুঁজুন','তারিখ, ক্যাটাগরি, নাম, বাজারের পণ্য বা টাকার পরিমাণ',`<div class="v12-filter-grid">
    <label class="v12-field wide"><span>সার্চ</span><input data-v12filter="q" value="${safe(filters.q)}" placeholder="নাম, বাজার, রেফারেন্স..."></label>
    <label class="v12-field"><span>ধরন</span><select data-v12filter="type">${options([['all','সব'],...Object.entries(typeName)],filters.type)}</select></label>
    <label class="v12-field"><span>ওয়ালেট</span><select data-v12filter="wallet">${options([['all','সব ওয়ালেট'],...state().wallets.map(w=>[w.id,w.name])],filters.wallet)}</select></label>
    <label class="v12-field"><span>শুরু</span><input data-v12filter="from" type="date" value="${safe(filters.from)}"></label>
    <label class="v12-field"><span>শেষ</span><input data-v12filter="to" type="date" value="${safe(filters.to)}"></label>
    <label class="v12-field"><span>সর্বনিম্ন টাকা</span><input data-v12filter="min" type="number" min="0" step="0.01" value="${safe(filters.min)}"></label>
    <label class="v12-field"><span>সর্বোচ্চ টাকা</span><input data-v12filter="max" type="number" min="0" step="0.01" value="${safe(filters.max)}"></label>
    </div><div class="v12-actions">${btn('clear-filters','সব ফিল্টার মুছুন','secondary')}</div>`)}
    ${card('খোঁজার ফলাফল','সব রেকর্ডের মধ্যে সার্চ',`<div id="v12-search-results">${searchResults()}</div>`)}</div>`}
  function showBackup(){const counts=count();let bytes=0;try{bytes=new Blob([localStorage.getItem('hisab-pro-data-v1')||'']).size}catch{}
    return `<div class="v12-view">${pageHeader('🛡️ ব্যাকআপ ও নিরাপত্তা','পুরোনো হিসাব সংরক্ষণের কেন্দ্র')}
    <div class="v12-stats"><div><span>লেনদেন</span><strong>${counts.tx}</strong></div><div><span>ওয়ালেট</span><strong>${counts.wallets}</strong></div><div><span>ট্রান্সফার</span><strong>${counts.transfers}</strong></div><div><span>ফাইলের তথ্য</span><strong>~${Math.max(1,Math.round(bytes/1024))} KB</strong></div></div>
    ${card('JSON ব্যাকআপ','ওয়ালেট, বাজার, বেতন, সঞ্চয় এবং পুরোনো সব হিসাব একই ফাইলে',`<div class="v12-actions"><button type="button" class="v12-btn" data-action="download-backup">⬇ সব হিসাব ব্যাকআপ</button><button type="button" class="v12-btn secondary" data-action="import-backup">⬆ JSON রিস্টোর</button></div><p class="v12-note">রিস্টোর করার আগে বর্তমান ডেটার একটি জরুরি কপি এই ডিভাইসে সংরক্ষণের চেষ্টা করা হবে। পুরোনো তথ্য বদলানোর আগে নিশ্চিতকরণ দেখাবে।</p>`)}
    ${card('APK আপডেট করার আগে','ফোনে নতুন APK ইনস্টলের নিয়ম',`<div class="v12-notice">নতুন APK অবশ্যই পুরোনো APK-এর <b>একই Signing Key</b> দিয়ে তৈরি হতে হবে, Version Code বাড়াতে হবে। আপডেটের আগে JSON ব্যাকআপ ফোনের Files অ্যাপে আছে কি না দেখুন। <b>Clear Data বা Uninstall করবেন না।</b></div>`)}
    ${card('ডেটা কোথায় থাকে?','Offline-first',`<p class="v12-note">Hisab Pro আপনার ফোনের অ্যাপ স্টোরেজে ডেটা রাখে। স্বয়ংক্রিয় ক্লাউড ব্যাকআপ বা সার্ভারে আপলোড হয় না। ফোন নষ্ট হলে ব্যাকআপ ছাড়া হিসাব ফেরানো যাবে না।</p>`)}</div>`;
  }
  function showCustomize(){const p=pref(),names={wallets:'ওয়ালেট',cashflow:'মাসের হিসাব',budget:'বাজেট',shortcuts:'দ্রুত কাজ',recent:'সাম্প্রতিক লেনদেন'};
    return `<div class="v12-view">${pageHeader('✨ ড্যাশবোর্ড সাজান','আপনি ঠিক করুন হোম স্ক্রিনে কী দেখাবে')}
    ${card('কার্ড দেখান ও সাজান','তীর দিয়ে অবস্থান পরিবর্তন করতে পারবেন',`<div class="v12-list">${p.order.map((key,i)=>row(names[key],p.hidden.includes(key)?'হোম স্ক্রিনে লুকানো':'হোম স্ক্রিনে দেখা যাবে','',`<div class="v12-inline-actions">${btn('toggle-card',p.hidden.includes(key)?'দেখান':'লুকান','mini',`data-key="${key}"`)}${btn('move-up','↑','mini',`data-key="${key}" ${i===0?'disabled':''}`)}${btn('move-down','↓','mini',`data-key="${key}" ${i===p.order.length-1?'disabled':''}`)}</div>`)).join('')}</div>`)}
    ${card('কার্ডের আকার','কম জায়গায় বেশি তথ্য',`<label class="v12-toggle"><input type="checkbox" id="v12-compact" ${p.compact?'checked':''}> কমপ্যাক্ট ড্যাশবোর্ড</label><div class="v12-actions">${go('home','↖ হোম দেখুন','secondary')}</div>`)}</div>`;
  }
  function premiumHome(){const p=pref(),s=mstats(),t=api.totals(nowMonth()),vals=totals(),budget=state().budgets?.[nowMonth()]??state().profile.monthlyBudget;
    const cards={
      wallets:()=>`<div class="v12-metric"><span>💳 ওয়ালেটে মোট</span><strong>${amount(walletTotal())}</strong><small>${state().wallets.length}টি ওয়ালেট · শুরুতে পুরোনো হিসাব নগদে</small></div>`,
      cashflow:()=>`<div class="v12-metric"><span>📈 এই মাসে আয় / ব্যয়</span><strong>${amount(s.income)} <i>/</i> ${amount(s.expense)}</strong><small>বেতনসহ মোট প্রাপ্য ${amount(t.totalIncome)}</small></div>`,
      budget:()=>`<div class="v12-metric"><span>🎯 বাজেটের অবশিষ্ট</span><strong class="${budget-s.expense<0?'v12-danger':''}">${amount(budget-s.expense)}</strong><small>${budget?'মাসিক সীমা '+amount(budget):'বাজেট এখনো সেট করা হয়নি'}</small></div>`,
      shortcuts:()=>`<div class="v12-quick">${go('wallets','💳 ওয়ালেট')}${go('market','🛒 বাজার')}${go('find','🔎 সার্চ')}${go('backup','🛡️ ব্যাকআপ')}</div>`,
      recent:()=>`<div class="v12-recent"><b>সাম্প্রতিক লেনদেন</b>${recent(state().transactions,3).map(x=>row(safe(x.category),`${fdate(x.date)} · ${safe(walletName(walletOf(x)))}`,amount(x.amount))).join('')||empty('এখনো লেনদেন নেই')}</div>`
    };
    return `<div class="v12-home ${p.compact?'compact':''}"><div class="v12-home-head"><div><span>PREMIUM FINANCE · V1.2</span><h2>আমার স্মার্ট হিসাব</h2><small>নতুন ওয়ালেট • বাজার • সার্চ • নিরাপদ ডেটা</small></div>${go('customize','⚙ সাজান','outline')}</div><div class="v12-home-grid">${p.order.filter(k=>!p.hidden.includes(k)).map(k=>cards[k]()).join('')}</div></div>`;
  }
  function shortcuts(){return card('Hisab Pro v1.2.1','নতুন টুলস',`<div class="v12-tools">${go('wallets','💳 মাল্টি ওয়ালেট')}${go('market','🛒 বাজারের হিসাব')}${go('find','🔎 সব লেনদেন')}${go('backup','🛡️ ব্যাকআপ')}${go('customize','✨ ড্যাশবোর্ড সাজান')}</div>`)}
  function onRender(){
    const main=$('#app-main');if(!main)return;
    document.querySelectorAll('.v12-home,.v12-tools-panel,.v12-extra').forEach(n=>n.remove());
    if(['wallets','market','find','backup','customize'].includes(ui().view)){
      const renderers={wallets:showWallets,market:showMarket,find:showFind,backup:showBackup,customize:showCustomize};main.innerHTML=renderers[ui().view]();return;
    }
    if(ui().view==='home'){
      const html=premiumHome(),first=main.querySelector('.v11-home')||main.querySelector('.salary-hero');
      if(first)first.insertAdjacentHTML('beforebegin',html);else main.insertAdjacentHTML('afterbegin',html);
    }
    if(['more','ledger','settings'].includes(ui().view))main.insertAdjacentHTML('beforeend',`<div class="v12-tools-panel">${shortcuts()}</div>`);
    if(ui().view==='settings')main.insertAdjacentHTML('beforeend',`<div class="v12-extra">${card('Hisab Pro v1.2.1','অফলাইন মাল্টি ওয়ালেট ও স্মার্ট ব্যাকআপ',`<p class="v12-note">সংস্করণ ১.২ · পুরোনো ডেটা একই JSON স্টোরেজে সংরক্ষিত। পুরোনো হিসাব না মুছে নতুন ওয়ালেট ও ট্রান্সফার যুক্ত হয়েছে।</p>`)}</div>`);
  }
  function modal(title,form){closeModal();activeModal=title;const root=document.createElement('div');root.id='v12-modal';root.innerHTML=`<div class="v12-shade"><section class="v12-dialog" role="dialog" aria-modal="true" aria-label="${safe(title)}"><div class="v12-dialog-head"><h2>${safe(title)}</h2>${btn('close-modal','✕','mini')}</div>${form}</section></div>`;document.body.append(root);document.body.style.overflow='hidden';root.querySelector('input,select,button')?.focus({preventScroll:true});}
  function closeModal(){const root=$('#v12-modal');root?.remove();activeModal=null;document.body.style.overflow='';}
  const field=(label,name,value='',type='text',extra='')=>`<label class="v12-field"><span>${label}</span><input name="${name}" type="${type}" value="${safe(value)}" ${extra}></label>`;
  const select=(label,name,opts,value)=>`<label class="v12-field"><span>${label}</span><select name="${name}" required>${options(opts,value)}</select></label>`;
  const form=(kind,fields,submit='সংরক্ষণ',record='')=>`<form id="v12-form" data-kind="${kind}" data-id="${safe(record)}"><div class="v12-form-grid">${fields}</div><div class="v12-actions">${btn('close-modal','বাতিল','secondary')}<button type="submit" class="v12-btn">✓ ${submit}</button></div></form>`;
  function walletForm(id=''){
    const w=state().wallets.find(x=>x.id===id);modal(w?'ওয়ালেট সম্পাদনা':'নতুন ওয়ালেট',form('wallet',field('ওয়ালেটের নাম','name',w?.name||'','text','required maxlength="55"')+select('ওয়ালেটের ধরন','kind',[['cash','নগদ'],['bank','ব্যাংক'],['mobile','মোবাইল ব্যাংক'],['other','অন্যান্য']],w?.kind||'cash')+field('শুরুর ব্যালেন্স ('+safe(state().profile.currency)+')','opening',w?.openingBalance||0,'number','required min="0" step="0.01"'),w?'ওয়ালেট আপডেট':'ওয়ালেট তৈরি',id));
  }
  function transferForm(){
    if(state().wallets.length<2){api.toast('আগে অন্তত দুটি ওয়ালেট তৈরি করুন');return}
    modal('ওয়ালেট ট্রান্সফার',form('transfer',select('যে ওয়ালেট থেকে যাবে','fromId',state().wallets.map(w=>[w.id,w.name]),state().wallets[0].id)+select('যে ওয়ালেটে আসবে','toId',state().wallets.map(w=>[w.id,w.name]),state().wallets[1].id)+field('টাকার পরিমাণ','amount','','number','required min="0.01" step="0.01"')+field('চার্জ (খরচ হিসেবে যোগ হবে)','fee',0,'number','required min="0" step="0.01"')+field('তারিখ','date',today(),'date','required')+field('নোট','note','','text','maxlength="200"'),'টাকা ট্রান্সফার'));
  }
  function marketItemRow(){return `<div class="v12-item-row"><label class="v12-field"><span>পণ্যের নাম</span><input name="itemName" maxlength="65" placeholder="যেমন চাল" required></label><label class="v12-field"><span>পরিমাণ</span><input name="qty" type="number" min="0.01" step="0.01" value="1" required></label><label class="v12-field"><span>এককের দাম</span><input name="price" type="number" min="0.01" step="0.01" placeholder="0" required></label>${btn('remove-item','✕','mini danger')}</div>`}
  function marketForm(){
    modal('নতুন বাজারের হিসাব',form('market',field('তারিখ','date',today(),'date','required')+select('কোন ওয়ালেট থেকে টাকা যাবে','walletId',state().wallets.map(w=>[w.id,w.name]),state().wallets[0].id)+select('খাত','category',[['বাজার','বাজার'],['খাবার','খাবার'],['কেনাকাটা','কেনাকাটা']], 'বাজার')+field('দোকান / স্থান (ঐচ্ছিক)','party','','text','maxlength="80"')+`<div class="v12-wide"><h3>কেনা পণ্যগুলো</h3><div id="v12-market-items">${marketItemRow()}</div><div class="v12-actions">${btn('add-item','＋ আরও পণ্য','secondary')}</div><div class="v12-market-total">সর্বমোট <strong id="v12-market-total">0.00</strong></div></div>`+field('নোট','note','','text','maxlength="250"'),'বাজার সংরক্ষণ'));
  }
  function detail(id){const tx=state().transactions.find(x=>x.id===id);if(!tx)return;
    modal('বাজারের রসিদ',`<div class="v12-detail">${row('তারিখ',fdate(tx.date))}${row('ওয়ালেট',safe(walletName(walletOf(tx))))}${row('দোকান',safe(tx.party||'—'))}${tx.marketItems.map(x=>row(safe(x.name),`${api.money(x.qty)} × ${amount(x.price)}`,amount(x.qty*x.price))).join('')}<div class="v12-market-total">মোট <strong>${amount(tx.amount)}</strong></div><div class="v12-actions">${btn('close-modal','বন্ধ','secondary')}</div></div>`);
  }
  function marketTotal(){const items=[...document.querySelectorAll('.v12-item-row')];const total=items.reduce((s,r)=>s+(Number(r.querySelector('[name="qty"]').value)||0)*(Number(r.querySelector('[name="price"]').value)||0),0);const el=$('#v12-market-total');if(el)el.textContent=api.money(total)}
  function persist(){api.save();api.render();}
  document.addEventListener('click',e=>{
    const nav=e.target.closest('[data-v12nav]');if(nav){api.navigate(nav.dataset.v12nav);return;}
    const b=e.target.closest('[data-v12]');if(!b)return;
    const act=b.dataset.v12,id=b.dataset.id,key=b.dataset.key;
    if(act==='close-modal'){closeModal();return}
    if(act==='wallet-form'){walletForm();return}
    if(act==='edit-wallet'){walletForm(id);return}
    if(act==='transfer-form'){transferForm();return}
    if(act==='market-form'){marketForm();return}
    if(act==='market-detail'){detail(id);return}
    if(act==='edit-record'){api.openModal('transaction',id);return}
    if(act==='add-item'){if(document.querySelectorAll('.v12-item-row').length>=30){api.toast('এক রসিদে সর্বোচ্চ ৩০টি পণ্য');return}$('#v12-market-items')?.insertAdjacentHTML('beforeend',marketItemRow());marketTotal();return}
    if(act==='remove-item'){if(document.querySelectorAll('.v12-item-row').length<=1){api.toast('কমপক্ষে একটি পণ্য লাগবে');return}b.closest('.v12-item-row')?.remove();marketTotal();return}
    if(act==='clear-filters'){filters={q:'',type:'all',wallet:'all',from:'',to:'',min:'',max:''};api.render();return}
    if(act==='delete-wallet'){
      if(id==='wallet-cash')return;const w=state().wallets.find(x=>x.id===id);if(!w)return;
      if(state().transactions.some(x=>walletOf(x)===id)||state().transfers.some(x=>x.fromId===id||x.toId===id)){api.toast('এই ওয়ালেটে লেনদেন আছে। আগে সেগুলো অন্য ওয়ালেটে নিন।');return}
      if(!confirm(`"${w.name}" ওয়ালেট মুছবেন?`))return;state().wallets=state().wallets.filter(x=>x.id!==id);persist();return;
    }
    if(act==='delete-transfer'){
      const tr=state().transfers.find(x=>x.id===id);if(!tr||!confirm('এই ট্রান্সফার মুছলে দুই ওয়ালেটের ব্যালেন্স বদলাবে। মুছবেন?'))return;
      state().transfers=state().transfers.filter(x=>x.id!==id);state().transactions=state().transactions.filter(x=>x.transferId!==id);persist();return;
    }
    if(['toggle-card','move-up','move-down'].includes(act)){
      const p=pref();if(act==='toggle-card')p.hidden=p.hidden.includes(key)?p.hidden.filter(x=>x!==key):[...p.hidden,key];
      else{const i=p.order.indexOf(key),j=i+(act==='move-up'?-1:1);if(i>=0&&j>=0&&j<p.order.length)[p.order[i],p.order[j]]=[p.order[j],p.order[i]];}
      state().dashboardPrefs=p;persist();return;
    }
  });
  document.addEventListener('input',e=>{
    if(e.target.matches('[data-v12filter]')){filters[e.target.dataset.v12filter]=e.target.value;const out=$('#v12-search-results');if(out)out.innerHTML=searchResults()}
    if(e.target.closest('.v12-item-row'))marketTotal();
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='v12-compact'){const p=pref();p.compact=e.target.checked;state().dashboardPrefs=p;persist();}
  });
  document.addEventListener('submit',e=>{
    if(e.target.id!=='v12-form')return;e.preventDefault();
    const kind=e.target.dataset.kind,f=new FormData(e.target),text=k=>String(f.get(k)||'').trim(),num=k=>Number(f.get(k));
    try{
      if(kind==='wallet'){
        const name=text('name').slice(0,55),start=num('opening'),kindName=text('kind');
        if(!name||!Number.isFinite(start)||start<0||start>1e12)throw new Error('ওয়ালেটের তথ্য সঠিক দিন');
        const old=state().wallets.find(x=>x.id===e.target.dataset.id);
        if(old)Object.assign(old,{name,openingBalance:cash(start),kind:kindName});
        else {if(state().wallets.length>=75)throw new Error('ওয়ালেটের সীমা পূর্ণ');state().wallets.push({id:uid(),name,openingBalance:cash(start),kind:kindName});}
      }else if(kind==='transfer'){
        const fromId=text('fromId'),toId=text('toId'),value=num('amount'),fee=num('fee'),date=text('date');
        if(fromId===toId||!state().wallets.some(w=>w.id===fromId)||!state().wallets.some(w=>w.id===toId))throw new Error('আলাদা দুটি ওয়ালেট নির্বাচন করুন');
        if(!Number.isFinite(value)||value<=0||!Number.isFinite(fee)||fee<0||value>1e12||fee>1e12||!validDate(date))throw new Error('টাকা, চার্জ ও তারিখ ঠিক করুন');
        const from=totals()[fromId];if(from+0.001<value+fee)throw new Error('ওয়ালেটে পর্যাপ্ত টাকা নেই। শুরুর ব্যালেন্স পরীক্ষা করুন।');
        const transferId=uid();state().transfers.push({id:transferId,fromId,toId,date,amount:cash(value),fee:cash(fee),note:text('note').slice(0,200)});
        if(fee>0)state().transactions.push({id:uid(),date,type:'expense',category:'ট্রান্সফার চার্জ',amount:cash(fee),note:'ওয়ালেট ট্রান্সফারের চার্জ',walletId:fromId,transferId,party:walletName(toId),method:'other',reference:'',marketItems:[]});
      }else if(kind==='market'){
        const items=[...e.target.querySelectorAll('.v12-item-row')].map(r=>({name:r.querySelector('[name="itemName"]').value.trim().slice(0,65),qty:Number(r.querySelector('[name="qty"]').value),price:Number(r.querySelector('[name="price"]').value)}));
        if(items.length<1||items.some(i=>!i.name||!Number.isFinite(i.qty)||i.qty<=0||!Number.isFinite(i.price)||i.price<=0))throw new Error('প্রতি পণ্যের নাম, পরিমাণ ও দাম দিন');
        const total=items.reduce((a,b)=>a+b.qty*b.price,0),walletId=text('walletId');
        if(!validDate(text('date'))||!state().wallets.some(w=>w.id===walletId)||!Number.isFinite(total)||total<=0||total>1e12)throw new Error('বাজারের হিসাব সঠিক নয়');
        state().transactions.push({id:uid(),date:text('date'),type:'expense',category:text('category'),amount:cash(total),note:text('note').slice(0,250),party:text('party').slice(0,80),reference:'',method:'cash',walletId,marketItems:items,transferId:''});
      }else return;
      closeModal();persist();api.toast('হিসাব সফলভাবে সেভ হয়েছে ✓');
    }catch(err){api.toast(err.message||'সংরক্ষণ করা যায়নি');}
  });
  document.addEventListener('click',e=>{if(e.target.classList.contains('v12-shade'))closeModal()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&activeModal)closeModal()});
  window.HisabProV12={onRender,totals,walletTotal,filtered};
  api.render();
})();
