/* Hisab Pro – zero-dependency, GitHub Pages-friendly personal finance PWA.
   All records are stored in this browser with localStorage. */
(() => {
  'use strict';
  const ICONS = {
    home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
    settings:'<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/><path d="m19.4 15 .6 1.1-2.2 2.2-1.1-.6-1.6.7-.4 1.3h-3.2l-.4-1.3-1.6-.7-1.1.6-2.2-2.2.6-1.1-.7-1.6-1.3-.4V9.8l1.3-.4.7-1.6-.6-1.1 2.2-2.2 1.1.6 1.6-.7.4-1.3h3.2l.4 1.3 1.6.7 1.1-.6 2.2 2.2-.6 1.1.7 1.6 1.3.4V13l-1.3.4z"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/><path d="M8 15h2m4 0h2"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    wallet:'<rect x="3" y="6" width="18" height="15" rx="2"/><path d="M3 10h18m-16-4V4h13"/><path d="M16 15h2"/>',
    receipt:'<path d="M4 3h16v18l-3-2-3 2-2-2-3 2-2-2-3 2z"/><path d="M8 8h8m-8 4h8m-8 4h4"/>',
    cart:'<circle cx="9" cy="20" r="1"/><circle cx="19" cy="20" r="1"/><path d="M2 4h3l3 12h12l2-9H6"/>',
    pig:'<path d="M19 10a6 6 0 0 1 2 5v2h-3l-2 3h-3v-3h-4v3H6v-3a6 6 0 0 1 0-11h9a5 5 0 0 1 4 4Z"/><path d="M16 6V3l-4 3M5 10H2m15 3h.01"/>',
    plus:'<path d="M12 4v16M4 12h16"/>',
    check:'<path d="m4 12 5 5L20 6"/>',
    x:'<path d="M5 5 19 19M19 5 5 19"/>',
    chevronRight:'<path d="m9 4 8 8-8 8"/>',
    chevronLeft:'<path d="m15 4-8 8 8 8"/>',
    chevronDown:'<path d="m6 9 6 6 6-6"/>',
    arrowUp:'<path d="m5 12 7-7 7 7M12 5v14"/>',
    arrowDown:'<path d="m5 12 7 7 7-7M12 19V5"/>',
    arrowRight:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    chart:'<path d="M4 19v-5m6 5V9m6 10V4m6 15V12" stroke-width="3" stroke-linecap="round"/>',
    list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
    clipboard:'<rect x="5" y="5" width="14" height="17" rx="2"/><path d="M9 5V3h6v2m-6 9 2 2 4-4"/>',
    briefcase:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M9 7V4h6v3M3 12h18"/>',
    coins:'<circle cx="8" cy="9" r="5"/><path d="M8 6v6m-2-5h3c3 2-3 2 0 4H6"/><path d="M15 6a5 5 0 0 1 1 10h-2M11 19h10"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    debt:'<path d="M3 8 9 4l6 4-6 4zM9 12v8m7-13 5 3-5 3m5-3v8m-12 2H3m13-2h5"/>',
    calculator:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 11h2m4 0h2m-8 4h2m4 0h2m-8 4h2m4 0h2"/>',
    download:'<path d="M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4"/>',
    upload:'<path d="M12 17V4m-5 5 5-5 5 5M4 17v4h16v-4"/>',
    trash:'<path d="M3 6h18m-2 0-1 15H6L5 6m4 0V3h6v3m-5 4v7m4-7v7"/>',
    pencil:'<path d="m4 20 5-.8L20 8.2 15.8 4 4.8 15zM13 7l4 4"/>',
    filter:'<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
    alert:'<path d="m12 3 10 18H2zM12 9v5m0 3h.01"/>',
    shield:'<path d="M12 2 4 6v6c0 6 4 9 8 10 4-1 8-4 8-10V6z"/><path d="m8 12 3 3 5-5"/>',
    search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
    gift:'<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M12 9v12M3 13h18M7 9C1 9 4 2 8 4l4 5c0-6 4-7 6-4s-2 4-6 4"/>',
    refresh:'<path d="M20 7V3l-3 3a8 8 0 1 0 3 6M20 3v6h-6"/>',
    file:'<path d="M6 2h8l5 5v15H6zM14 2v6h5M9 13h7m-7 4h7"/>',
    moon:'<path d="M20 16a8 8 0 0 1-12-12 8 8 0 1 0 12 12Z"/>',
    umbrella:'<path d="M3 12a9 9 0 0 1 18 0H3ZM12 12v8a3 3 0 0 0 6 0"/>',
    sparkle:'<path d="m12 2 2 7 7 3-7 2-2 8-3-8-7-2 7-3z"/>',
    banknote:'<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M5 9h1m12 6h1"/>',
    history:'<path d="M3 12a9 9 0 1 0 3-6M3 3v6h6m3-1v5l3 2"/>',
    book:'<path d="M4 3h13a3 3 0 0 1 3 3v15H7a3 3 0 0 1-3-3zm0 15a3 3 0 0 1 3-3h13"/>',
    phone:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>'
  };
  const icon = (name, size=24) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.info}</svg>`;
  const $ = s => document.querySelector(s);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = n => Number(n || 0).toLocaleString('en-US', {minimumFractionDigits:0,maximumFractionDigits:2});
  const todayDate = () => {const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
  const monthOf = d => d.slice(0,7);
  const todayMonth = () => monthOf(todayDate());
  const dateObj = str => new Date(`${str}T12:00:00`);
  const formatDate = (str, options={day:'numeric',month:'short',year:'numeric'}) => dateObj(str).toLocaleDateString('bn-BD',options);
  const monthName = key => formatDate(key+'-01',{month:'long',year:'numeric'});
  const monthShift = (key,n) => {const [y,m]=key.split('-').map(Number);const d=new Date(y,m-1+n,1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`};
  const nextId = () => (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const number = (n, fallback=0) => Number.isFinite(Number(n)) ? Number(n) : fallback;
  const asAmount = n => Math.max(0,number(n));
  const CATEGORIES = {income:['অতিরিক্ত আয়','বোনাস','ব্যবসা','উপহার','অন্যান্য'],expense:['খাবার','বাজার','বাসা ভাড়া','যাতায়াত','মোবাইল/ইন্টারনেট','পরিবার','স্বাস্থ্য','শিক্ষা','কেনাকাটা','বিল','অন্যান্য'],'saving-in':['সঞ্চয় জমা','অন্যান্য'],'saving-out':['সঞ্চয় উত্তোলন','অন্যান্য']};
  const TYPE_NAME = {income:'আয়',expense:'খরচ','saving-in':'সঞ্চয় জমা','saving-out':'সঞ্চয় উত্তোলন'};
  const STATUS_NAME = {present:'উপস্থিত',absent:'অনুপস্থিত',leave:'ছুটি',half:'অর্ধদিবস'};
  const CURRENCIES = ['SAR','BDT','USD','AED','INR','KWD','QAR'];
  const KEY = 'hisab-pro-data-v1';
  const DEFAULT_WALLET_ID = 'wallet-cash';
  const walletDigits20 = currency => currency==='KWD'?3:2;
  // New installations are blank. Reading existing local storage NEVER clears real records.
  const makeEmpty = () => ({
    version:1,demo:false,
    profile:{name:'ব্যবহারকারী',dailyWage:0,workHours:9,otMultiplier:1.5,currency:'SAR',monthlyBudget:0},
    attendance:[],transactions:[],debts:[],bills:[],goals:[],
    salaryAdjustments:[],debtPayments:[],savingMovements:[],
    budgets:{},categoryBudgets:{},
    wallets:[{id:DEFAULT_WALLET_ID,name:'নগদ টাকা',openingBalance:0,kind:'cash',currency:'SAR'}],
    walletAdjustments:[],transfers:[],familyMembers:[],recurringRules:[],remittances:[],jobs:[],salaryAdvances:[],businessParties:[],businessInvoices:[],dashboardPrefs:{compact:true,order:['wallets','cashflow','budget','shortcuts','recent'],hidden:[]}
  });
  const attendanceRate20=(value,min,max)=>value===null||value===undefined||value===''?null:
    Number.isFinite(Number(value))&&Number(value)>=min&&Number(value)<=max?Math.round(Number(value)*100)/100:null;
  const validate = data => {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('ফাইলের তথ্য সঠিক নয়');
    const base=makeEmpty();
    const p={...base.profile,...(data.profile && typeof data.profile==='object' ? data.profile : {})};
    p.name=String(p.name||'ব্যবহারকারী').slice(0,65);
    p.currency=CURRENCIES.includes(p.currency)?p.currency:'SAR';
    p.dailyWage=asAmount(p.dailyWage);p.workHours=Math.max(.5,asAmount(p.workHours)||9);p.otMultiplier=Math.max(1,asAmount(p.otMultiplier)||1.5);p.monthlyBudget=asAmount(p.monthlyBudget);
    const arr=k=>Array.isArray(data[k])?data[k].slice(0,5000):[];
    const attendance=arr('attendance').filter(x=>x && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && STATUS_NAME[x.status]).map(x=>({id:String(x.id||nextId()),date:x.date,status:x.status,hours:asAmount(x.hours),overtime:asAmount(x.overtime),note:String(x.note||'').slice(0,250),wageOverride:asAmount(x.wageOverride),jobId:String(x.jobId||'').slice(0,90),hourlySAR:attendanceRate20(x.hourlySAR,.01,50000),overtimeSAR:attendanceRate20(x.overtimeSAR,0,100000)}));
    const transactions=arr('transactions').filter(x=>x && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && TYPE_NAME[x.type]).map(x=>({id:String(x.id||nextId()),date:x.date,type:x.type,category:String(x.category||'অন্যান্য').slice(0,50),amount:asAmount(x.amount),note:String(x.note||'').slice(0,250),method:String(x.method||'cash').slice(0,40),party:String(x.party||'').slice(0,80),reference:String(x.reference||'').slice(0,80),walletId:String(x.walletId||DEFAULT_WALLET_ID).slice(0,90),transferId:String(x.transferId||'').slice(0,90),...(CURRENCIES.includes(x.currency)?{currency:x.currency}:{}),marketItems:Array.isArray(x.marketItems)?x.marketItems.slice(0,50).filter(y=>y&&String(y.name||'').trim()).map(y=>({name:String(y.name).slice(0,65),qty:asAmount(y.qty),price:asAmount(y.price)})):[]}));
    const debts=arr('debts').filter(x=>x && x.name).map(x=>({id:String(x.id||nextId()),name:String(x.name).slice(0,80),direction:x.direction==='lent'?'lent':'borrowed',total:asAmount(x.total),paid:asAmount(x.paid),dueDate:/^\d{4}-\d{2}-\d{2}$/.test(x.dueDate||'')?x.dueDate:'',note:String(x.note||'').slice(0,250),installmentAmount:asAmount(x.installmentAmount),installmentDay:Math.max(1,Math.min(31,Math.floor(number(x.installmentDay,1))))}));
    const bills=arr('bills').filter(x=>x && x.name).map(x=>({id:String(x.id||nextId()),name:String(x.name).slice(0,80),amount:asAmount(x.amount),dueDay:Math.max(1,Math.min(31,Math.floor(number(x.dueDay,1)))),category:String(x.category||'বিল').slice(0,60),paidMonths:Array.isArray(x.paidMonths)?x.paidMonths.filter(y=>/^\d{4}-\d{2}$/.test(y)).slice(-120):[]}));
    const goals=arr('goals').filter(x=>x && x.name).map(x=>({id:String(x.id||nextId()),name:String(x.name).slice(0,80),target:asAmount(x.target),saved:asAmount(x.saved),monthlyPlan:asAmount(x.monthlyPlan),note:String(x.note||'').slice(0,250)}));
    return {version:1,demo:!!data.demo,profile:p,attendance,transactions,debts,bills,goals,
      salaryAdjustments:arr('salaryAdjustments').filter(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&['bonus','deduction'].includes(x.type)).map(x=>({id:String(x.id||nextId()),date:x.date,type:x.type,amount:asAmount(x.amount),note:String(x.note||'').slice(0,180)})),
      debtPayments:arr('debtPayments').filter(x=>x&&x.debtId&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)).map(x=>({id:String(x.id||nextId()),debtId:String(x.debtId),date:x.date,amount:asAmount(x.amount),note:String(x.note||'').slice(0,180)})),
      savingMovements:arr('savingMovements').filter(x=>x&&x.goalId&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)).map(x=>({id:String(x.id||nextId()),goalId:String(x.goalId),date:x.date,direction:x.direction==='withdraw'?'withdraw':'deposit',amount:asAmount(x.amount),note:String(x.note||'').slice(0,180)})),
      budgets: data.budgets&&typeof data.budgets==='object'&&!Array.isArray(data.budgets)?Object.fromEntries(Object.entries(data.budgets).filter(([k,v])=>/^\d{4}-\d{2}$/.test(k)&&Number.isFinite(Number(v))&&Number(v)>=0).map(([k,v])=>[k,Number(v)])): {},
      categoryBudgets: data.categoryBudgets&&typeof data.categoryBudgets==='object'&&!Array.isArray(data.categoryBudgets)?Object.fromEntries(Object.entries(data.categoryBudgets).filter(([m,v])=>/^\d{4}-\d{2}$/.test(m)&&v&&typeof v==='object'&&!Array.isArray(v)).map(([m,c])=>[m,Object.fromEntries(Object.entries(c).filter(([k,v])=>k.length<60&&Number.isFinite(Number(v))&&Number(v)>=0).map(([k,v])=>[k,Number(v)]))])): {},
      wallets: (()=>{const arr=Array.isArray(data.wallets)?data.wallets.slice(0,75):[];const rows=arr.filter(w=>w&&w.id&&w.name).map(w=>({id:String(w.id).slice(0,90),name:String(w.name).slice(0,55),openingBalance:asAmount(w.openingBalance),kind:['cash','bank','mobile','other'].includes(w.kind)?w.kind:'other',currency:CURRENCIES.includes(w.currency)?w.currency:p.currency}));if(!rows.some(w=>w.id===DEFAULT_WALLET_ID))rows.unshift({id:DEFAULT_WALLET_ID,name:'নগদ টাকা',openingBalance:0,kind:'cash',currency:p.currency});return rows;})(),
      transfers:arr('transfers').filter(x=>x&&x.fromId&&x.toId&&x.fromId!==x.toId&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)).map(x=>({id:String(x.id||nextId()),fromId:String(x.fromId).slice(0,90),toId:String(x.toId).slice(0,90),date:x.date,amount:asAmount(x.amount),fee:asAmount(x.fee),note:String(x.note||'').slice(0,200),...(x.received!=null&&Number.isFinite(Number(x.received))?{received:asAmount(x.received)}:{}),...(CURRENCIES.includes(x.fromCurrency)?{fromCurrency:x.fromCurrency}:{}),...(CURRENCIES.includes(x.toCurrency)?{toCurrency:x.toCurrency}:{})})),
      walletAdjustments:arr('walletAdjustments').filter(x=>x&&x.walletId&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&['increase','decrease'].includes(x.direction)&&Number.isFinite(Number(x.amount))&&Number(x.amount)>0).map(x=>({id:String(x.id||nextId()).slice(0,90),walletId:String(x.walletId).slice(0,90),currency:CURRENCIES.includes(x.currency)?x.currency:'',date:x.date,direction:x.direction,amount:asAmount(x.amount),note:String(x.note||'').slice(0,200)})),
      familyMembers:arr('familyMembers').filter(x=>x&&x.name).map(x=>({id:String(x.id||nextId()).slice(0,90),name:String(x.name).slice(0,65),relation:String(x.relation||'পরিবার').slice(0,50)})),
      recurringRules:arr('recurringRules').filter(x=>x&&x.title).map(x=>({id:String(x.id||nextId()).slice(0,90),title:String(x.title).slice(0,90),amount:asAmount(x.amount),day:Math.max(1,Math.min(31,Math.floor(number(x.day,1)))),category:String(x.category||'বিল').slice(0,50),walletId:String(x.walletId||DEFAULT_WALLET_ID).slice(0,90),enabled:x.enabled!==false,note:String(x.note||'').slice(0,180)})),
      remittances:arr('remittances').filter(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)).map(x=>({id:String(x.id||nextId()).slice(0,90),date:x.date,recipient:String(x.recipient||'').slice(0,80),amount:asAmount(x.amount),fee:asAmount(x.fee),rate:asAmount(x.rate),received:asAmount(x.received),walletId:String(x.walletId||DEFAULT_WALLET_ID).slice(0,90),txId:String(x.txId||'').slice(0,90),note:String(x.note||'').slice(0,180)})),
      jobs:arr('jobs').filter(x=>x&&x.name).map(x=>({id:String(x.id||nextId()).slice(0,90),name:String(x.name).slice(0,90),dailyWage:asAmount(x.dailyWage),workHours:Math.max(.5,Math.min(24,asAmount(x.workHours)||9)),otMultiplier:Math.max(1,Math.min(5,asAmount(x.otMultiplier)||1.5)),active:x.active!==false})),
      salaryAdvances:arr('salaryAdvances').filter(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)).map(x=>({id:String(x.id||nextId()).slice(0,90),jobId:String(x.jobId||'').slice(0,90),date:x.date,amount:asAmount(x.amount),note:String(x.note||'').slice(0,180)})),
      businessParties:arr('businessParties').filter(x=>x&&x.name).map(x=>({id:String(x.id||nextId()).slice(0,90),name:String(x.name).slice(0,90),role:x.role==='supplier'?'supplier':'customer',phone:String(x.phone||'').slice(0,45),note:String(x.note||'').slice(0,200)})),
      businessInvoices:arr('businessInvoices').filter(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&x.number).map(x=>({
        id:String(x.id||nextId()).slice(0,90),number:String(x.number).slice(0,65),kind:x.kind==='purchase'?'purchase':'sale',
        partyId:String(x.partyId||'').slice(0,90),date:x.date,dueDate:/^\d{4}-\d{2}-\d{2}$/.test(x.dueDate||'')?x.dueDate:'',
        discount:asAmount(x.discount),note:String(x.note||'').slice(0,250),
        items:(Array.isArray(x.items)?x.items:[]).slice(0,75).filter(i=>i&&String(i.name||'').trim()).map(i=>({name:String(i.name).slice(0,110),qty:asAmount(i.qty),price:asAmount(i.price)})),
        payments:(Array.isArray(x.payments)?x.payments:[]).slice(0,150).filter(y=>y&&/^\d{4}-\d{2}-\d{2}$/.test(y.date)).map(y=>({id:String(y.id||nextId()).slice(0,90),date:y.date,amount:asAmount(y.amount),walletId:String(y.walletId||DEFAULT_WALLET_ID).slice(0,90),txId:String(y.txId||'').slice(0,90)}))
      })),
      dashboardPrefs:(()=>{const d=data.dashboardPrefs&&typeof data.dashboardPrefs==='object'?data.dashboardPrefs:{};return {compact:!!d.compact,order:Array.isArray(d.order)?[...new Set(d.order.filter(x=>['wallets','cashflow','budget','shortcuts','recent'].includes(x)))]:['wallets','cashflow','budget','shortcuts','recent'],hidden:Array.isArray(d.hidden)?d.hidden.filter(x=>['wallets','cashflow','budget','shortcuts','recent'].includes(x)):[]};})()
    };
  };
  const load = () => {try{const raw=localStorage.getItem(KEY);return raw?validate(JSON.parse(raw)):makeEmpty()}catch(err){console.warn('Hisab Pro storage',err);return makeEmpty()}};
  let state=validate(load());
  const ui={view:'home',month:todayMonth(),selectedDate:todayDate(),filter:'all',search:'',calc:'0',modal:null};
  let deferredInstall=null,toastTimer=null;
  function commitRecordStore(next){
    let prior=null;
    try{if(window.HisabAudit23?.record)prior=localStorage.getItem(KEY);}catch(_){}
    localStorage.setItem(KEY,JSON.stringify(next));
    try{window.HisabAudit23?.record(prior,next);}catch(_){}
  }
  const save = () => {try{commitRecordStore(state)}catch(err){console.warn(err);showToast('স্টোরেজ পূর্ণ। ব্যাকআপ নিয়ে জায়গা খালি করুন।')}};
  const showToast = msg => {const t=$('#toast');t.textContent=msg;t.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),3400)};
  const currency = () => state.profile.currency;
  const walletCurrency20 = id => {
    const value=state.wallets.find(w=>w.id===(id||DEFAULT_WALLET_ID))?.currency;
    return CURRENCIES.includes(value)?value:currency();
  };
  const txnCurrency20 = tx => CURRENCIES.includes(tx?.currency)?tx.currency:walletCurrency20(tx?.walletId);
  const inProfileCurrency20 = tx => txnCurrency20(tx)===currency();
  const cashFmt20 = (n,code) => Number(n||0).toLocaleString('en-US',{maximumFractionDigits:walletDigits20(code)});
  const txnAmount20 = tx => cashFmt20(tx.amount,txnCurrency20(tx))+' '+txnCurrency20(tx);
  const commitWallet20 = changes => {
    const fields=Object.keys(changes||{}),allowed=['wallets','transfers','transactions','walletAdjustments'];
    if(!fields.length||fields.some(k=>!allowed.includes(k)||!Array.isArray(changes[k])))throw new Error('Invalid wallet update');
    const next={...state,...changes};
    // Write the complete record first; a storage failure leaves in-memory and saved state unchanged.
    commitRecordStore(next);
    for(const k of fields)state[k]=changes[k];
    return true;
  };
  const amountHtml = val => `${cashFmt20(val,currency())} <small>${esc(currency())}</small>`;
  const amountText = val => `${cashFmt20(val,currency())} ${currency()}`;
  const byMonth = (arr,m=ui.month) => arr.filter(x=>monthOf(x.date)===m);
  function attendancePayParts(row){
    const profile=state.profile,job=(state.jobs||[]).find(j=>j.id===row.jobId)||profile;
    const hourly=attendanceRate20(row.hourlySAR,.01,50000),work=row.status==='present'||row.status==='half';
    const regularHours=work?Math.max(0,Number(row.hours)||0):0,overtimeHours=work?Math.max(0,Number(row.overtime)||0):0;
    const base=Number(row.wageOverride)>0?Number(row.wageOverride):(Number(job.dailyWage)||0);
    const rate=hourly??(base/Math.max(.5,Number(job.workHours)||Number(profile.workHours)||9));
    const multiplier=Math.max(1,Number(job.otMultiplier)||Number(profile.otMultiplier)||1.5);
    const roundedMultiplierRate=Math.round(Math.round(rate*100)*Math.round(multiplier*1000)/1000)/100;
    const otRate=hourly!==null?(attendanceRate20(row.overtimeSAR,0,100000)??roundedMultiplierRate):rate*multiplier;
    const hourlyAmount=(h,r)=>Math.round(Math.round(h*100)*Math.round(r*100)/100)/100;
    const regularPay=work?(hourly!==null?regularHours*rate:base*(row.status==='half'?.5:1)):0;
    const overtimePay=work?overtimeHours*otRate:0;
    return {currency:hourly!==null?'SAR':profile.currency,regularHours,overtimeHours,regularPay:work&&hourly!==null?hourlyAmount(regularHours,rate):regularPay,
      overtimePay:work&&hourly!==null?hourlyAmount(overtimeHours,otRate):overtimePay,rate,otRate,hourly:hourly!==null};
  }
  const attData = m => {
    const entries=byMonth(state.attendance,m);
    const present=entries.filter(x=>x.status==='present').length;
    const half=entries.filter(x=>x.status==='half').length;
    const absent=entries.filter(x=>x.status==='absent').length;
    const leave=entries.filter(x=>x.status==='leave').length;
    const hours=entries.reduce((s,x)=>s+((x.status==='present'||x.status==='half')?x.hours:0),0);
    const overtime=entries.reduce((s,x)=>s+((x.status==='present'||x.status==='half')?x.overtime:0),0);
    const parts=entries.map(attendancePayParts).filter(x=>x.currency===state.profile.currency);
    const wage=parts.reduce((sum,x)=>sum+x.regularPay,0);
    const overtimePay=parts.reduce((sum,x)=>sum+x.overtimePay,0);
    const adjustments=(state.salaryAdjustments||[]).filter(x=>monthOf(x.date)===m);
    const bonus=adjustments.filter(x=>x.type==='bonus').reduce((a,b)=>a+b.amount,0);
    const deduction=adjustments.filter(x=>x.type==='deduction').reduce((a,b)=>a+b.amount,0);
    return {present,half,absent,leave,hours,overtime,wage,overtimePay,bonus,deduction,salary:Math.max(0,wage+overtimePay+bonus-deduction),count:entries.length,percent:entries.length?Math.round((present+half*.5)/entries.length*100):0};
  };
  const totals = m => {
    const tx=byMonth(state.transactions,m).filter(inProfileCurrency20);const att=attData(m);
    const income=tx.filter(x=>x.type==='income').reduce((s,x)=>s+x.amount,0);
    const walletMath=window.HisabWallet20;
    const canonical=walletMath&&state.transfers.length?walletMath.snapshot(state).moves:[];
    const linked=new Set(canonical.map(move=>move.id));
    const transferFees=canonical.filter(move=>monthOf(move.date)===m&&move.from.currency===currency()).reduce((s,move)=>s+move.fee,0n);
    // A transfer's fee metadata and linked expense mirror are one financial charge.
    const expenses=tx.filter(x=>x.type==='expense'&&!linked.has(x.transferId)).reduce((s,x)=>s+x.amount,0)+(transferFees?walletMath.numberOf(transferFees,currency()):0);
    const deposits=state.transactions.filter(x=>x.type==='saving-in'&&inProfileCurrency20(x)).reduce((s,x)=>s+x.amount,0);
    const withdrawals=state.transactions.filter(x=>x.type==='saving-out'&&inProfileCurrency20(x)).reduce((s,x)=>s+x.amount,0);
    const goalSavings=state.goals.reduce((s,x)=>s+x.saved,0);
    return {...att,income,expenses,totalIncome:income+att.salary,savings:deposits-withdrawals+goalSavings,balance:income+att.salary-expenses};
  };
  const notifyCount = () => state.bills.filter(x=>!x.paidMonths.includes(todayMonth()) && x.dueDay<=Number(todayDate().slice(8))).length + ((state.budgets?.[todayMonth()]??state.profile.monthlyBudget)>0 && totals(todayMonth()).expenses>(state.budgets?.[todayMonth()]??state.profile.monthlyBudget)?1:0);
  const metric = (title,value,extra='') => `<div class="summary-pill"><div class="label">${title}</div><div class="value">${value}</div>${extra}</div>`;
  const empty = (title,subtitle='নতুন রেকর্ড যোগ করে শুরু করুন') => `<div class="empty-state">${icon('book',31)}<strong>${title}</strong><p>${subtitle}</p></div>`;
  const heading = (title,subtitle='',right='') => `<div class="page-heading"><div><h1>${title}</h1>${subtitle?`<p>${subtitle}</p>`:''}</div>${right}</div>`;
  const pane = (title,body,extra='') => `<section class="panel"><div class="panel-header"><h2 class="panel-title">${title}</h2>${extra}</div>${body}</section>`;
  const monthControls = () => `<div class="month-strip"><button type="button" class="month-arrow" data-action="month-prev" aria-label="আগের মাস">${icon('chevronLeft',25)}</button><strong>${esc(monthName(ui.month))}</strong><button type="button" class="month-arrow" data-action="month-next" aria-label="পরের মাস">${icon('chevronRight',25)}</button></div>`;
  const demoBanner = () => state.demo?`<div class="demo-banner"><span>${icon('info',15)} এটি <b>নমুনা হিসাব</b>—নিজের হিসাব শুরু করলে নমুনা মুছে যাবে।</span><button data-action="clear-demo" type="button">নিজের হিসাব শুরু</button></div>`:'';
  const statTile = (cls,emoji,title,val,target) => `<button type="button" class="stat-tile ${cls}" data-nav="${target}"><span class="tile-art" aria-hidden="true">${emoji}</span><span class="tile-content"><span class="tile-label">${title}</span><span class="tile-value">${val}</span></span><span class="tile-arrow">${icon('chevronRight',25)}</span></button>`;
  const navItems = [{id:'home',name:'হোম',ic:'home'},{id:'attendance',name:'হাজিরা',ic:'clipboard'},{id:'add',name:'যোগ করুন',ic:'plus'},{id:'reports',name:'রিপোর্ট',ic:'chart'},{id:'more',name:'আরও',ic:'menu'}];
  const navMarkup = () => navItems.map(item=>`<button type="button" class="nav-item ${((item.id==='more' && !['home','attendance','reports'].includes(ui.view)) || item.id===ui.view)?'is-active':''} ${item.id==='add'?'add-nav':''}" ${item.id==='add'?'data-modal="quick"':`data-nav="${item.id}"`} aria-label="${item.name}" ${item.id===ui.view?'aria-current="page"':''}>${item.id==='add'?`<span class="nav-add-icon">${icon(item.ic)}</span>`:icon(item.ic)}<span>${item.name}</span></button>`).join('');
  function renderHome(){
    const t=totals(ui.month), selected=dateObj(ui.selectedDate);
    const first=new Date(selected);first.setDate(first.getDate()-first.getDay());
    const week=Array.from({length:7},(_,i)=>{const d=new Date(first);d.setDate(first.getDate()+i);const date=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;const att=state.attendance.find(x=>x.date===date);return {date,d,att}});
    const recent=[...state.transactions].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4);
    return `${demoBanner()}
      <section class="welcome-row"><div class="profile-card"><span class="avatar-ring"><img src="./assets/avatar.svg" alt="প্রোফাইল ছবি"></span><div><div class="hello">শুভ ${new Date().getHours()<11?'সকাল':new Date().getHours()<17?'বিকাল':'সন্ধ্যা'}! <span class="hello-check">${icon('check',17)}</span></div><div class="profile-name">${esc(state.profile.name)}</div><div class="date-label">${icon('calendar',18)} ${formatDate(todayDate(),{day:'numeric',month:'long',year:'numeric'})}</div></div></div><div class="quote-card">“সঠিক হিসাব<br> সফল জীবনের চাবিকাঠি”</div></section>
      <section class="salary-hero" aria-label="বেতন ও কাজের হিসাব"><div class="hero-main"><span class="money-illustration" aria-hidden="true">💰</span><div><div class="hero-label">মোট প্রাপ্য বেতন</div><div class="hero-amount">${money(t.salary)} <small>${esc(currency())}</small></div><span class="hero-chip">${icon('arrowUp',18)} এই মাসের আয়</span></div></div><div class="hero-stats"><div class="hero-stat"><span class="hero-stat-icon">${icon('calendar',23)}</span><span class="hero-stat-copy">কাজের দিন</span><span class="hero-stat-value">${money(t.present+t.half*.5)} দিন</span></div><div class="hero-stat"><span class="hero-stat-icon">${icon('clock',23)}</span><span class="hero-stat-copy">কাজের ঘণ্টা</span><span class="hero-stat-value">${money(t.hours)} ঘণ্টা</span></div><div class="hero-stat"><span class="hero-stat-icon">${icon('wallet',23)}</span><span class="hero-stat-copy">দৈনিক বেতন</span><span class="hero-stat-value">${money(state.profile.dailyWage)} ${esc(currency())}</span></div></div></section>
      <div class="quick-stats">${statTile('stat-blue','👛','মোট আয়',amountHtml(t.totalIncome),'ledger')}${statTile('stat-green','🛒','মোট খরচ',amountHtml(t.expenses),'ledger')}${statTile('stat-purple','🐷','সঞ্চয়',amountHtml(t.savings),'goals')}${statTile('stat-orange','🕒','ওভারটাইম',`${money(t.overtime)} <small>ঘণ্টা</small>`,'attendance')}</div>
      <section class="panel"><div class="panel-header"><h2 class="panel-title">${icon('calendar',29)} হাজিরা বোর্ড</h2><button class="link-pill" type="button" data-nav="attendance">সব দেখুন ${icon('arrowRight',18)}</button></div><div class="attendance-summary"><div class="att-metric"><span class="metric-symbol symbol-present">${icon('check',31)}</span><div><div class="metric-number">${money(t.present)}</div><div class="metric-label">উপস্থিত</div></div></div><div class="att-metric"><span class="metric-symbol symbol-absent">${icon('x',27)}</span><div><div class="metric-number">${money(t.absent)}</div><div class="metric-label">অনুপস্থিত</div></div></div><div class="att-metric"><span class="metric-symbol symbol-leave">☂️</span><div><div class="metric-number">${money(t.leave)}</div><div class="metric-label">ছুটি</div></div></div><div class="attendance-ring" style="--p:${t.percent}%"><span class="ring-center">${t.percent}%<small>উপস্থিতি</small></span></div></div>${monthControls()}<div class="week-calendar">${week.map(({date,d,att})=>`<div class="weekday-cell"><div class="weekday-name">${['রবি','সোম','মঙ্গল','বুধ','বৃহঃ','শুক্র','শনি'][d.getDay()]}</div><button type="button" class="day-button ${att?'is-'+att.status:''} ${date===ui.selectedDate?'is-selected':''} ${date===todayDate()?'is-today':''} ${monthOf(date)!==ui.month?'is-other':''}" data-date="${date}" data-action="select-day" aria-label="${formatDate(date)}; ${att?STATUS_NAME[att.status]:'হাজিরা নেই'}">${d.getDate()}</button></div>`).join('')}</div></section>
      <div class="home-lower">${pane(`${icon('history',24)} সাম্প্রতিক লেনদেন`,recent.length?`<div class="activity-list">${recent.map(row=>activityRow(row)).join('')}</div>`:empty('কোনো লেনদেন নেই'),`<button type="button" class="link-pill" data-nav="ledger">সব হিসাব ${icon('arrowRight',16)}</button>`)}${pane(`${icon('sparkle',24)} আজকের ছোট্ট পরামর্শ`,`<div class="inline-note">দিন শেষে এক মিনিট সময় নিয়ে আয়, খরচ ও হাজিরা লিখে রাখুন। আপনার মাসিক হিসাব নিজে থেকেই প্রস্তুত হবে।</div><div class="soft-divider"></div><div class="split"><span class="muted">মাসিক বাজেট</span><strong>${amountText(state.budgets?.[ui.month]??state.profile.monthlyBudget)}</strong></div><div class="progress-track"><div class="progress-fill ${state.profile.monthlyBudget && t.expenses>state.profile.monthlyBudget?'warn':''}" style="width:${Math.min(100,state.profile.monthlyBudget?t.expenses/state.profile.monthlyBudget*100:0)}%"></div></div><p class="card-note">${state.profile.monthlyBudget?`${amountText(Math.max(0,state.profile.monthlyBudget-t.expenses))} বাকি আছে`:'বাজেট সেট করলে খরচের সীমা দেখতে পাবেন।'}</p><button type="button" class="secondary-btn small-btn" style="margin-top:12px" data-nav="budget">${icon('target',17)} বাজেট দেখুন</button>`)}</div>`;
  }
  function activityRow(tx){return `<button class="activity-row" type="button" data-edit="transaction" data-id="${esc(tx.id)}"><span class="activity-icon ${tx.type}">${icon(tx.type==='income'?'arrowDown':tx.type==='expense'?'arrowUp':'pig',20)}</span><span class="record-main"><span class="activity-name">${esc(tx.category)}</span><span class="activity-date" style="display:block">${formatDate(tx.date)}${tx.note?' · '+esc(tx.note):''}</span></span><span class="activity-amount ${tx.type==='expense'||tx.type==='saving-out'?'negative':'positive'}">${tx.type==='expense'||tx.type==='saving-out'?'-':'+'}${txnAmount20(tx)}</span></button>`}
  function calendarMarkup(){
    const [year,month]=ui.month.split('-').map(Number);const start=new Date(year,month-1,1).getDay();const days=new Date(year,month,0).getDate();
    const head=['রবি','সোম','মঙ্গল','বুধ','বৃহঃ','শুক্র','শনি'].map(n=>`<div class="weekday-name">${n}</div>`).join('');
    const blanks=Array.from({length:start},()=>'<div class="calendar-square is-blank"></div>').join('');
    const dates=Array.from({length:days},(_,i)=>{const date=`${ui.month}-${String(i+1).padStart(2,'0')}`;const a=state.attendance.find(x=>x.date===date);return `<button type="button" class="calendar-square ${a?'is-'+a.status:''} ${date===todayDate()?'is-today':''}" data-modal="attendance" data-date="${date}" aria-label="${formatDate(date)} ${a?STATUS_NAME[a.status]:''}"><span class="calendar-date">${i+1}</span><span class="calendar-status">${a?STATUS_NAME[a.status]:'＋ যোগ'}</span></button>`}).join('');
    return `<div class="month-full-grid">${head}${blanks}${dates}</div>`;
  }
  function renderAttendance(){const t=attData(ui.month);return `${heading('হাজিরা ও বেতন','প্রতিদিনের কাজ, ছুটি এবং ওভারটাইমের হিসাব',`<button class="primary-btn" data-modal="attendance" data-date="${todayDate()}">${icon('plus',18)} হাজিরা দিন</button>`)}${demoBanner()}<div class="summary-pills">${metric('মোট উপস্থিত',`${money(t.present+t.half*.5)} দিন`)}${metric('মোট কাজ',`${money(t.hours)} ঘণ্টা`)}${metric('বেতন',amountHtml(t.salary))}</div><section class="panel" style="margin-top:0">${monthControls()}${calendarMarkup()}<p class="card-note">যে কোনো তারিখে চাপ দিয়ে হাজিরা, অর্ধদিবস, ছুটি বা ওভারটাইম লিখুন।</p></section><div class="content-grid" style="margin-top:19px">${pane(`${icon('clock',23)} বেতনের বিস্তারিত`,`<div class="setting-line"><span>পূর্ণদিন (${t.present} × ${money(state.profile.dailyWage)})</span><strong>${amountText(t.present*state.profile.dailyWage)}</strong></div><div class="setting-line"><span>অর্ধদিবস (${t.half})</span><strong>${amountText(t.half*state.profile.dailyWage/2)}</strong></div><div class="setting-line"><span>ওভারটাইম (${money(t.overtime)} ঘণ্টা)</span><strong>${amountText(t.overtimePay)}</strong></div><div class="setting-line"><strong>প্রাপ্য বেতন</strong><strong class="positive">${amountText(t.salary)}</strong></div>`)}${pane(`${icon('clipboard',23)} হাজিরার তালিকা`,byMonth(state.attendance,ui.month).length?`<div class="records">${byMonth(state.attendance,ui.month).sort((a,b)=>b.date.localeCompare(a.date)).map(a=>`<div class="record-card"><span class="activity-icon ${a.status==='present'?'income':a.status==='absent'?'expense':''}">${icon(a.status==='present'?'check':a.status==='absent'?'x':a.status==='leave'?'umbrella':'clock',21)}</span><div class="record-main"><div class="record-title">${formatDate(a.date)} — ${STATUS_NAME[a.status]}</div><div class="record-subtitle">${money(a.hours)} ঘণ্টা কাজ · ${money(a.overtime)} ঘণ্টা OT</div></div><button class="mini-icon" type="button" data-modal="attendance" data-date="${a.date}" aria-label="সম্পাদনা">${icon('pencil',17)}</button></div>`).join('')}</div>`:empty('এই মাসে হাজিরা নেই'))}</div>`}
  function renderLedger(){const t=totals(ui.month);let tx=byMonth(state.transactions,ui.month).sort((a,b)=>b.date.localeCompare(a.date));if(ui.filter!=='all')tx=tx.filter(x=>x.type===ui.filter);if(ui.search.trim())tx=tx.filter(x=>`${x.category} ${x.note}`.toLowerCase().includes(ui.search.trim().toLowerCase()));return `${heading('আয়–ব্যয়ের খাতা','প্রতিদিনের সব লেনদেন এক জায়গায়',`<button class="primary-btn" data-modal="transaction">${icon('plus',18)} নতুন লেনদেন</button>`)}${demoBanner()}<div class="summary-pills">${metric('মোট আয়',amountHtml(t.totalIncome))}${metric('মোট খরচ',amountHtml(t.expenses))}${metric('ব্যালেন্স',amountHtml(t.balance))}</div><section class="panel" style="margin-top:0">${monthControls()}<div class="filters">${[['all','সব'],['income','আয়'],['expense','খরচ'],['saving-in','জমা'],['saving-out','উত্তোলন']].map(([id,n])=>`<button class="filter-chip ${ui.filter===id?'active':''}" type="button" data-filter="${id}">${n}</button>`).join('')}</div><div class="ledger-toolbar"><input class="search-input" type="search" id="ledger-search" placeholder="লেনদেন খুঁজুন..." value="${esc(ui.search)}" aria-label="লেনদেন খুঁজুন"><button class="secondary-btn" type="button" data-action="clear-search" title="সার্চ মুছুন">${icon('x',19)}</button></div><div class="records">${tx.length?tx.map(x=>activityRow(x)).join(''):empty('কোনো লেনদেন পাওয়া যায়নি','ফিল্টার বদলান অথবা নতুন লেনদেন যোগ করুন')}</div></section><p class="card-note" style="margin:14px">নোট: মোট আয়ের মধ্যে হাজিরা থেকে গণনা করা বেতনও অন্তর্ভুক্ত। সঞ্চয় জমা/উত্তোলনকে আলাদা হিসাব ধরা হয়।</p>`}
  function renderReports(){const t=totals(ui.month);const recent=Array.from({length:6},(_,i)=>monthShift(ui.month,i-5));const graph=recent.map(m=>{const r=totals(m);return {month:m,income:r.totalIncome,expense:r.expenses}});const max=Math.max(...graph.flatMap(g=>[g.income,g.expense]),1);const categoryTotals={};byMonth(state.transactions,ui.month).filter(x=>x.type==='expense'&&inProfileCurrency20(x)).forEach(x=>categoryTotals[x.category]=(categoryTotals[x.category]||0)+x.amount);const cat=Object.entries(categoryTotals).sort((a,b)=>b[1]-a[1]);return `${heading('ফাইন্যান্স রিপোর্ট','আপনার অর্থ কোথায় আসছে, কোথায় যাচ্ছে')}${demoBanner()}<div class="summary-pills">${metric('মোট আয়',amountHtml(t.totalIncome))}${metric('মোট খরচ',amountHtml(t.expenses))}${metric('অবশিষ্ট',amountHtml(t.balance))}</div><div class="content-grid"><section class="panel">${monthControls()}<h3>শেষ ৬ মাসের তুলনা</h3><div class="chart-bars" role="img" aria-label="ছয় মাসের আয় ও খরচের বার চার্ট">${graph.map(g=>`<div class="bar-group"><div class="bar-pair"><div class="bar income" title="আয় ${amountText(g.income)}" style="height:${Math.max(1,g.income/max*100)}%"></div><div class="bar expense" title="খরচ ${amountText(g.expense)}" style="height:${Math.max(1,g.expense/max*100)}%"></div></div><span class="bar-caption">${formatDate(g.month+'-01',{month:'short'})}</span></div>`).join('')}</div><div class="chart-legend"><span><i class="legend-dot"></i> আয়</span><span><i class="legend-dot expense"></i> খরচ</span></div></section>${pane(`${icon('chart',23)} খরচের বিভাগ`,cat.length?cat.map(([name,amt])=>`<div class="category-row"><div class="category-row-head"><strong>${esc(name)}</strong><span>${amountText(amt)}</span></div><div class="progress-track"><div class="progress-fill purple" style="width:${Math.min(100,amt/Math.max(1,t.expenses)*100)}%"></div></div></div>`).join(''):empty('এই মাসে খরচ নেই'))}</div><div class="content-grid" style="margin-top:19px">${pane(`${icon('briefcase',22)} কাজের রিপোর্ট`,`<div class="info-two"><div class="info-item"><small>উপস্থিতি</small><strong>${t.percent}%</strong></div><div class="info-item"><small>কাজের ঘণ্টা</small><strong>${money(t.hours)}</strong></div><div class="info-item"><small>ওভারটাইম</small><strong>${money(t.overtime)} ঘণ্টা</strong></div><div class="info-item"><small>প্রাপ্য বেতন</small><strong>${amountText(t.salary)}</strong></div></div>`)}${pane(`${icon('pig',22)} সঞ্চয় ও বাজেট`,`<div class="setting-line"><span>বর্তমান সঞ্চয়</span><strong>${amountText(t.savings)}</strong></div><div class="setting-line"><span>মাসের বাজেট</span><strong>${amountText(state.budgets?.[ui.month]??state.profile.monthlyBudget)}</strong></div><div class="setting-line"><span>বাজেট অবশিষ্ট</span><strong class="${(state.budgets?.[ui.month]??state.profile.monthlyBudget)<t.expenses?'negative':'positive'}">${amountText((state.budgets?.[ui.month]??state.profile.monthlyBudget)-t.expenses)}</strong></div><button class="secondary-btn small-btn" style="margin-top:15px" type="button" data-action="download-backup">${icon('download',18)} সম্পূর্ণ ব্যাকআপ</button>`)}</div>`}
  function renderMore(){
    const tools=[['ledger','receipt','আয়–ব্যয়ের খাতা','প্রতিদিনের লেনদেন','blue'],['attendance','calendar','হাজিরা ও বেতন','কাজ, ছুটি, OT',''],['goals','pig','সঞ্চয় ও লক্ষ্য','স্বপ্নের জন্য জমা','purple'],['debts','debt','ধার–দেনা','পাওনা ও পরিশোধ','orange'],['bills','receipt','মাসিক বিল','বিলের সময়সূচি','red'],['budget','target','বাজেট প্ল্যান','খরচের সীমা',''],['calculator','calculator','ক্যালকুলেটর','দ্রুত হিসাব করুন','blue'],['reports','chart','সব রিপোর্ট','মাসিক বিশ্লেষণ','purple'],['settings','settings','সেটিংস ও ব্যাকআপ','প্রোফাইল ও ডেটা','orange']];
    return `${heading('সব হিসাবের টুলস','আপনার দৈনন্দিন জীবনের হিসাব—একটি অ্যাপেই')}${demoBanner()}<section class="panel" style="margin-top:0"><div class="tool-grid">${tools.map(([id,ic,name,sub,color])=>`<button class="tool-card" type="button" data-nav="${id}"><span class="tool-icon ${color}">${icon(ic,25)}</span><span><span class="tool-title">${name}</span><span class="tool-hint" style="display:block">${sub}</span></span></button>`).join('')}</div></section>${pane(`${icon('shield',23)} আপনার ডেটা, আপনার নিয়ন্ত্রণ`,`<p class="muted">সমস্ত হিসাব আপনার এই ব্রাউজারেই থাকে। কোনো অ্যাকাউন্ট ছাড়াই কাজ করে। নিয়মিত JSON ব্যাকআপ ডাউনলোড করে রাখুন।</p><div class="form-actions" style="justify-content:flex-start"><button class="secondary-btn" type="button" data-action="download-backup">${icon('download',18)} ব্যাকআপ নিন</button><button class="secondary-btn" type="button" data-nav="settings">${icon('settings',18)} সেটিংস</button></div>`)}`;
  }
  function renderDebts(){const sum=state.debts.reduce((s,x)=>{s[x.direction]+=Math.max(0,x.total-x.paid);return s},{borrowed:0,lent:0});return `${heading('ধার–দেনার হিসাব','কার কাছে কত টাকা পাওনা বা দিতে হবে',`<button class="primary-btn" type="button" data-modal="debt">${icon('plus',17)} ধার যোগ করুন</button>`)}${demoBanner()}<div class="summary-pills">${metric('আমার দেনা',amountHtml(sum.borrowed))}${metric('আমার পাওনা',amountHtml(sum.lent))}${metric('মোট রেকর্ড',state.debts.length)}</div><section class="panel" style="margin-top:0"><div class="panel-header"><h2 class="panel-title">${icon('debt',23)} ধার–দেনার তালিকা</h2></div><div class="content-grid">${state.debts.length?state.debts.map(d=>`<div class="mini-card"><h3>${esc(d.name)} <span class="tag ${d.direction==='borrowed'?'warn':''}">${d.direction==='borrowed'?'দিতে হবে':'পেতে হবে'}</span></h3><p>${esc(d.note||'কোনো মন্তব্য নেই')}${d.dueDate?' · শেষ তারিখ: '+formatDate(d.dueDate):''}</p><div class="split"><span class="muted">বাকি</span><strong class="large-number">${amountHtml(Math.max(0,d.total-d.paid))}</strong></div><div class="progress-track"><div class="progress-fill" style="width:${Math.min(100,d.total?d.paid/d.total*100:100)}%"></div></div><div class="split muted"><span>মোট ${amountText(d.total)}</span><span>পরিশোধ ${amountText(d.paid)}</span></div><div class="record-actions"><button class="primary-btn small-btn" data-modal="debt-payment" data-id="${esc(d.id)}" type="button">${icon('plus',16)} পরিশোধ</button><button class="secondary-btn small-btn" data-modal="debt" data-id="${esc(d.id)}" type="button">${icon('pencil',16)} সম্পাদনা</button><button class="mini-icon" data-action="delete-debt" data-id="${esc(d.id)}" type="button" aria-label="মুছুন">${icon('trash',17)}</button></div></div>`).join(''):empty('এখনো ধার–দেনা নেই')}</div></section>`}
  function renderBills(){const mk=ui.month;const paid=state.bills.filter(b=>b.paidMonths.includes(mk));const sum=state.bills.reduce((s,x)=>s+x.amount,0);return `${heading('মাসিক বিল','নিয়মিত বিলের তালিকা ও পরিশোধ',`<button class="primary-btn" type="button" data-modal="bill">${icon('plus',18)} বিল যোগ করুন</button>`)}${demoBanner()}<div class="summary-pills">${metric('মোট বিল',amountHtml(sum))}${metric('পরিশোধিত',paid.length+' টি')}${metric('বাকি',amountHtml(state.bills.filter(b=>!b.paidMonths.includes(mk)).reduce((s,b)=>s+b.amount,0)))}</div><section class="panel" style="margin-top:0">${monthControls()}<div class="content-grid">${state.bills.length?state.bills.map(b=>{const isPaid=b.paidMonths.includes(mk);return `<div class="mini-card"><h3>${esc(b.name)} <span class="tag ${isPaid?'':'warn'}">${isPaid?'পরিশোধিত':'বাকি'}</span></h3><p>প্রতি মাসের ${b.dueDay} তারিখ · ${esc(b.category)}</p><div class="large-number">${amountHtml(b.amount)}</div><div class="record-actions"><button type="button" class="${isPaid?'secondary-btn':'primary-btn'} small-btn" data-action="bill-toggle" data-id="${esc(b.id)}">${icon('check',17)} ${isPaid?'বাকি করুন':'পরিশোধ হয়েছে'}</button><button type="button" class="secondary-btn small-btn" data-modal="bill" data-id="${esc(b.id)}">${icon('pencil',16)} সম্পাদনা</button><button type="button" class="mini-icon" data-action="delete-bill" data-id="${esc(b.id)}" aria-label="মুছুন">${icon('trash',16)}</button></div></div>`}).join(''):empty('বিল যোগ করা হয়নি')}</div><p class="card-note">বিল পরিশোধের চিহ্ন শুধু ট্র্যাকিংয়ের জন্য। টাকা খরচ হয়েছে দেখাতে চাইলে আয়–ব্যয়ের খাতাতেও একটি খরচ যোগ করুন।</p></section>`}
  function renderGoals(){const saved=state.goals.reduce((s,g)=>s+g.saved,0);const target=state.goals.reduce((s,g)=>s+g.target,0);const ledgerSavings=state.transactions.filter(inProfileCurrency20).reduce((s,x)=>s+(x.type==='saving-in'?x.amount:x.type==='saving-out'?-x.amount:0),0);return `${heading('সঞ্চয় ও লক্ষ্য','আপনার ভবিষ্যতের জন্য ছোট ছোট সঞ্চয়',`<button class="primary-btn" type="button" data-modal="goal">${icon('plus',18)} নতুন লক্ষ্য</button>`)}${demoBanner()}<div class="summary-pills">${metric('লক্ষ্যে জমা',amountHtml(saved))}${metric('লক্ষ্যমাত্রা',amountHtml(target))}${metric('সঞ্চয়ের খাতা',amountHtml(ledgerSavings))}</div><section class="panel" style="margin-top:0"><div class="panel-header"><h2 class="panel-title">${icon('target',25)} আমার সঞ্চয়ের লক্ষ্য</h2></div><div class="content-grid">${state.goals.length?state.goals.map(g=>{const p=g.target?Math.round(g.saved/g.target*100):0;return `<div class="mini-card"><h3>${esc(g.name)} <span class="tag">${p}%</span></h3><p>${esc(g.note||'স্বপ্ন পূরণের যাত্রা শুরু করুন')}</p><div class="split"><strong class="large-number">${amountHtml(g.saved)}</strong><span class="muted">লক্ষ্য ${amountText(g.target)}</span></div><div class="progress-track"><div class="progress-fill purple" style="width:${Math.max(0,Math.min(100,p))}%"></div></div><div class="record-actions"><button class="primary-btn small-btn" data-modal="goal-deposit" data-id="${esc(g.id)}" type="button">${icon('plus',16)} জমা/উত্তোলন</button><button class="secondary-btn small-btn" data-modal="goal" data-id="${esc(g.id)}" type="button">${icon('pencil',16)} সম্পাদনা</button><button class="mini-icon" data-action="delete-goal" data-id="${esc(g.id)}" type="button" aria-label="মুছুন">${icon('trash',16)}</button></div></div>`}).join(''):empty('সঞ্চয়ের কোনো লক্ষ্য নেই')}</div><div class="inline-note" style="margin-top:14px">লক্ষ্যে জমা টাকা এবং সাধারণ সঞ্চয়ের খাতার টাকা আলাদাভাবে রাখা হয়, যাতে একই টাকা দুইবার না গোনা হয়।</div></section><section class="panel"><div class="panel-header"><h2 class="panel-title">${icon('pig',24)} সাধারণ সঞ্চয়ের খাতা</h2><button class="link-pill" type="button" data-modal="transaction" data-type="saving-in">জমা দিন ${icon('plus',16)}</button></div><div class="large-number positive">${amountHtml(ledgerSavings)}</div><p class="muted">সঞ্চয় জমা ও উত্তোলনের মোট হিসাব।</p></section>`}
  function renderBudget(){const t=totals(ui.month),limit=state.budgets?.[ui.month]??state.profile.monthlyBudget,remaining=limit-t.expenses,ratio=limit?t.expenses/limit*100:0;return `${heading('মাসিক বাজেট','আগেই ঠিক করুন কত খরচ করবেন',`<button class="primary-btn" type="button" data-modal="budget">${icon('pencil',17)} বাজেট সেট করুন</button>`)}${demoBanner()}<section class="panel" style="margin-top:0">${monthControls()}<div class="summary-pills">${metric('বাজেট',amountHtml(limit))}${metric('খরচ',amountHtml(t.expenses))}${metric('অবশিষ্ট',amountHtml(remaining))}</div><div class="progress-track" style="height:18px"><div class="progress-fill ${ratio>=90?'warn':''}" style="width:${Math.max(0,Math.min(100,ratio))}%"></div></div><div class="split"><span class="muted">বাজেট ব্যবহার হয়েছে</span><strong>${Math.round(ratio)}%</strong></div><div class="inline-note ${remaining<0?'warning-note':''}" style="margin-top:18px">${!limit?'মাসিক বাজেট সেট করলে খরচের অগ্রগতি এখানে দেখতে পারবেন।':remaining>=0?`ভালো চলছে! বাজেটের মধ্যে এখনো ${amountText(remaining)} আছে।`:`সতর্কতা: বাজেটের চেয়ে ${amountText(Math.abs(remaining))} বেশি খরচ হয়েছে।`}</div></section>${pane(`${icon('receipt',23)} এই মাসের খরচ`,byMonth(state.transactions,ui.month).filter(x=>x.type==='expense').length?`<div class="activity-list">${byMonth(state.transactions,ui.month).filter(x=>x.type==='expense').sort((a,b)=>b.date.localeCompare(a.date)).map(activityRow).join('')}</div>`:empty('এখনো কোনো খরচ নেই'))}`}
  function renderCalculator(){return `${heading('দ্রুত ক্যালকুলেটর','ছোটখাটো যোগ–বিয়োগ, গুণ ও ভাগ')}${pane(`${icon('calculator',24)} ক্যালকুলেটর`,`<div class="calculator-display" id="calc-display" aria-live="polite">${esc(ui.calc)}</div><div class="calculator-keys">${[['C','clear'],['⌫','back'],['÷','operator'],['×','operator'],['7',''],['8',''],['9',''],['−','operator'],['4',''],['5',''],['6',''],['+','operator'],['1',''],['2',''],['3',''],['=','equal'],['0',''],['00',''],['.',''],['=','equal']].map(([key,cls])=>`<button class="calc-key ${cls}" data-calc="${key}" type="button">${key}</button>`).join('')}</div><p class="card-note">এখানে হিসাব করলে লেনদেনে কোনো পরিবর্তন হয় না। লেনদেন রাখতে হলে ‘যোগ করুন’ ব্যবহার করুন।</p>`)}`}
  function renderSettings(){return `${heading('সেটিংস ও ব্যাকআপ','অ্যাপকে আপনার মতো সাজিয়ে নিন')}${demoBanner()}<div class="content-grid">${pane(`${icon('settings',23)} প্রোফাইল ও বেতন`,`<form id="settings-form" class="form-grid"><div class="field full"><label for="profile-name">আপনার নাম</label><input id="profile-name" name="name" maxlength="65" required value="${esc(state.profile.name)}"></div><div class="field"><label for="wage">দৈনিক বেতন</label><input id="wage" name="dailyWage" type="number" min="0" step="0.01" required value="${state.profile.dailyWage}"></div><div class="field"><label for="hours">দৈনিক কাজের ঘণ্টা</label><input id="hours" name="workHours" type="number" min="0.5" max="24" step="0.5" required value="${state.profile.workHours}"></div><div class="field"><label for="ot-rate">OT গুণক (যেমন 1.5)</label><input id="ot-rate" name="otMultiplier" type="number" min="1" max="5" step="0.1" required value="${state.profile.otMultiplier}"></div><div class="field"><label for="currency">মুদ্রা</label><select id="currency" name="currency">${CURRENCIES.map(c=>`<option value="${c}" ${state.profile.currency===c?'selected':''}>${c}</option>`).join('')}</select></div><div class="field full"><button class="primary-btn" type="submit">${icon('check',18)} সেটিংস সেভ করুন</button></div></form>`)}${pane(`${icon('shield',23)} ডেটা ও নিরাপত্তা`,`<p class="muted">আপনার তথ্য ডিভাইসের ব্রাউজারে থাকে। অন্য ফোনে নিতে JSON ব্যাকআপ ব্যবহার করুন। ব্রাউজারের ডেটা মুছে ফেললে ব্যাকআপ ছাড়া তথ্য ফেরানো যাবে না।</p><div class="soft-divider"></div><div class="setting-line"><div><strong>JSON ব্যাকআপ</strong><span style="display:block">সব হিসাবের একটি ফাইল</span></div><button class="secondary-btn small-btn" type="button" data-action="download-backup">${icon('download',16)} ডাউনলোড</button></div><div class="setting-line"><div><strong>JSON রিস্টোর</strong><span style="display:block">আগের ফাইল থেকে তথ্য আনুন</span></div><button class="secondary-btn small-btn" type="button" data-action="import-backup">${icon('upload',16)} ইমপোর্ট</button></div><div class="setting-line"><div><strong>সব ডেটা মুছুন</strong><span style="display:block">এটি ফেরানো যাবে না</span></div><button class="danger-btn small-btn" type="button" data-action="reset-data">${icon('trash',16)} রিসেট</button></div>`)}</div>${pane(`${icon('phone',22)} অ্যাপ ইনস্টল করুন`,`<p class="muted">GitHub Pages-এর HTTPS লিংক Chrome-এ খুলে ব্রাউজারের মেনু থেকে <b>Add to Home screen</b> বা <b>Install app</b> বেছে নিন।</p><button type="button" class="secondary-btn" style="margin-top:14px" data-action="install-app">${icon('download',18)} ইনস্টল চেষ্টা করুন</button><p class="card-note">Hisab Pro v1.1 · GitHub Pages PWA · অফলাইনেও আগের হিসাব দেখা ও লেখা যায়।</p>`)}`}
  function render(){
    const renderers={home:renderHome,attendance:renderAttendance,ledger:renderLedger,reports:renderReports,more:renderMore,debts:renderDebts,bills:renderBills,goals:renderGoals,budget:renderBudget,calculator:renderCalculator,settings:renderSettings};
    $('#app-main').innerHTML=(renderers[ui.view]||renderHome)();
    $('#bottom-nav').innerHTML=navMarkup();
    const n=notifyCount();$('#notification-icon').innerHTML=icon('bell',26);$('#settings-icon').innerHTML=icon('settings',26);$('#notification-badge').textContent=n;$('#notification-badge').hidden=n===0;if(window.HisabProV11?.onRender)window.HisabProV11.onRender();if(window.HisabProV12?.onRender)window.HisabProV12.onRender();if(window.HisabProV121?.onRender)window.HisabProV121.onRender();if(window.HisabProV122?.onRender)window.HisabProV122.onRender();if(window.HisabProV13?.onRender)window.HisabProV13.onRender();if(window.HisabProV131?.onRender)window.HisabProV131.onRender();if(window.HisabProV132?.onRender)window.HisabProV132.onRender();if(window.HisabProV14?.onRender)window.HisabProV14.onRender();if(window.HisabProV15?.onRender)window.HisabProV15.onRender();if(window.HisabProV16?.onRender)window.HisabProV16.onRender();if(window.HisabProV17?.onRender)window.HisabProV17.onRender();
  }
  const field = (name,label,input,full=false) => `<div class="field ${full?'full':''}"><label for="form-${name}">${label}</label>${input.replace(' id="',` id="form-`)}</div>`;
  const inp = (name,type,value,attrs='') => `<input id="${name}" name="${name}" type="${type}" value="${esc(value)}" ${attrs}>`;
  const select = (name,options,val) => `<select id="${name}" name="${name}">${options.map(([v,l])=>`<option value="${esc(v)}" ${v===val?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
  const noteField = (val='') => `<div class="field full"><label for="form-note">নোট (ঐচ্ছিক)</label><textarea id="form-note" name="note" maxlength="250" placeholder="বিস্তারিত লিখুন">${esc(val)}</textarea></div>`;
  const modalShell = (title,inner,formKind=null,recordId='') => `<div class="modal-overlay" id="overlay" data-action="close-overlay"${formKind?' data-hp28-sheet':''}><section class="modal-box" role="dialog" aria-modal="true" aria-label="${esc(title)}"${formKind?' data-hp28-form tabindex="-1"':''}><div class="modal-head"><h2>${esc(title)}</h2><button class="modal-close" type="button" data-action="close-modal" aria-label="বন্ধ করুন">${icon('x',21)}</button></div>${formKind?`<form id="entity-form" class="hp28-entity-form" data-kind="${esc(formKind)}" data-id="${esc(recordId)}"><div class="form-grid hp28-modal-fields" data-hp28-fields>${inner}</div><div class="hp28-form-footer" data-hp28-footer><p class="hp28-form-error" data-hp28-error role="alert" hidden></p><div class="form-actions">${recordId&&formKind==='attendance'?`<button type="button" class="danger-btn" data-action="delete-att" data-id="${esc(recordId)}">${icon('trash',17)} মুছুন</button>`:''}${recordId&&formKind==='transaction'?`<button type="button" class="danger-btn" data-action="delete-transaction" data-id="${esc(recordId)}">${icon('trash',17)} মুছুন</button>`:''}<button class="secondary-btn" type="button" data-action="close-modal">বাতিল</button><button class="primary-btn" type="submit">${icon('check',18)} সংরক্ষণ</button></div></div></form>`:inner}</section></div>`;
  function openModal(kind,id='',extra={}){
    let html='';let title='';let isForm=true;
    if(kind==='quick'){
      isForm=false;title='কোন হিসাব যোগ করবেন?';
      const choices=[['transaction','arrowDown','আয় যোগ','income'],['transaction','arrowUp','খরচ যোগ','expense'],['attendance','calendar','হাজিরা লিখুন'],['transaction','pig','সঞ্চয় জমা','saving-in'],['debt','debt','ধার / পাওনা'],['bill','clock','মাসিক বিল'],['goal','target','সঞ্চয়ের লক্ষ্য'],['budget','chart','মাসিক বাজেট']];
      html=`<div class="choice-list">${choices.map(([k,ic,label,type])=>`<button type="button" class="choice-button" data-modal="${k}"${type?` data-type="${type}"`:''}>${icon(ic,23)} ${label}</button>`).join('')}</div>`;
    }
    else if(kind==='transaction'){
      const tx=state.transactions.find(x=>x.id===id);if(tx&&(state.businessInvoices||[]).some(inv=>(inv.payments||[]).some(p=>p.txId===id))){showToast('ব্যবসার পেমেন্ট পরিবর্তন করতে ব্যবসার খাতা খুলুন');navigate('business');return;}title=tx?'লেনদেন সম্পাদনা':'নতুন লেনদেন';
      const type=tx?.type||extra.type||'expense';
      const selectedWallet=tx?.walletId||(state.wallets.some(w=>w.id===extra.walletId)?extra.walletId:null)||state.wallets.find(w=>walletCurrency20(w.id)===currency())?.id||DEFAULT_WALLET_ID;
      const selectedCurrency=walletCurrency20(selectedWallet), quantum=walletDigits20(selectedCurrency)===3?'0.001':'0.01';
      html=field('type','হিসাবের ধরন',select('type',Object.entries(TYPE_NAME),type),true)+field('amount',`টাকার পরিমাণ (${selectedCurrency})`,inp('amount','number',tx?.amount??'',`min="${quantum}" step="${quantum}" placeholder="0" required`))+field('date','তারিখ',inp('date','date',tx?.date||todayDate(),'required'))+field('category','খাত / বিভাগ',select('category',[...new Set(Object.values(CATEGORIES).flat().concat(tx?.category||[]))].map(x=>[x,x]),tx?.category||CATEGORIES[type][0]),true)+field('method','পেমেন্ট পদ্ধতি',select('method',[['cash','নগদ'],['bank','ব্যাংক'],['card','কার্ড'],['mobile','মোবাইল ওয়ালেট'],['other','অন্যান্য']],tx?.method||'cash'))+field('walletId','যে ওয়ালেটে টাকা আসবে/যাবে',select('walletId',state.wallets.map(w=>[w.id,w.name+' · '+walletCurrency20(w.id)]),selectedWallet),true)+field('party','কার সাথে লেনদেন',inp('party','text',tx?.party||'','maxlength="80" placeholder="ঐচ্ছিক"'))+field('reference','রেফারেন্স / রসিদ নম্বর',inp('reference','text',tx?.reference||'','maxlength="80" placeholder="ঐচ্ছিক"'),true)+noteField(tx?.note||'');
    }
    else if(kind==='attendance'){
      const date=extra.date||todayDate();const att=state.attendance.find(x=>x.date===date&&String(x.jobId||'')===String(extra.jobId||''));title=att?'হাজিরা সম্পাদনা':'হাজিরা যোগ করুন';id=att?.id||'';
      const atWord20=(bn,en)=>window.HisabLanguage14?.t?.(bn,en)??bn;
      const hourlyFields='<details class="hp20-at20-hours-box field full"'+(att?.hourlySAR!=null?' open':'')+'><summary>'+
        atWord20('ঘণ্টাপ্রতি রিয়াল (ঐচ্ছিক)','Hourly SAR pay (optional)')+'</summary><div class="hp20-at20-fields">'+
        field('hourlySAR',atWord20('ডিউটির রেট (SAR/ঘণ্টা)','Duty rate (SAR/hr)'),inp('hourlySAR','number',att?.hourlySAR??'','min="0.01" max="50000" step="0.01" inputmode="decimal"'))+
        field('overtimeSAR',atWord20('ওভারটাইম রেট (SAR/ঘণ্টা)','Overtime rate (SAR/hr)'),inp('overtimeSAR','number',att?.overtimeSAR??'','min="0" max="100000" step="0.01" inputmode="decimal"'))+
        '</div><p class="hp20-note">'+atWord20('ডিউটির রেট লিখলে এই দিন ঘণ্টা ধরে হিসাব হবে। ওভারটাইমের রেট খালি রাখলে আগের গুণক লাগবে।','Enter a duty rate to calculate this day by the hour. A blank overtime rate uses your existing multiplier.')+'</p></details>';
      html=field('jobId','চাকরি / কোম্পানি',select('jobId',[['','প্রধান চাকরি'],...(state.jobs||[]).map(j=>[j.id,j.name])],att?.jobId||extra.jobId||''),true)+field('date','তারিখ',inp('date','date',att?.date||date,'required'))+field('status','হাজিরার অবস্থা',select('status',Object.entries(STATUS_NAME),att?.status||'present'))+field('hours','কাজের ঘণ্টা',inp('hours','number',att?.hours??state.profile.workHours,'min="0" max="24" step="0.01" required'))+field('overtime','ওভারটাইম (ঘণ্টা)',inp('overtime','number',att?.overtime??0,'min="0" max="24" step="0.01" required'))+field('wageOverride','এই দিনের বেতন (ঐচ্ছিক)',inp('wageOverride','number',att?.wageOverride||'','min="0" step="0.01" placeholder="খালি রাখলে স্বাভাবিক বেতন"'))+hourlyFields+noteField(att?.note||'');
    }
    else if(kind==='debt'){
      const x=state.debts.find(d=>d.id===id);title=x?'ধার সম্পাদনা':'নতুন ধার–দেনা';
      html=field('name','ব্যক্তি বা হিসাবের নাম',inp('name','text',x?.name||'','required maxlength="80" placeholder="যেমন: করিম ভাই"'),true)+field('direction','ধরন',select('direction',[['borrowed','আমি ধার নিয়েছি'],['lent','আমি ধার দিয়েছি']],x?.direction||'borrowed'))+field('total','মোট টাকা',inp('total','number',x?.total??'','min="0.01" step="0.01" required'))+field('paid','ইতিমধ্যে পরিশোধ',inp('paid','number',x?.paid??0,'min="0" step="0.01" required'))+field('dueDate','শেষ তারিখ (ঐচ্ছিক)',inp('dueDate','date',x?.dueDate||''))+field('installmentAmount','প্রতি কিস্তি (ঐচ্ছিক)',inp('installmentAmount','number',x?.installmentAmount||'','min="0" step="0.01"'))+field('installmentDay','প্রতি মাসের কিস্তির দিন',inp('installmentDay','number',x?.installmentDay||1,'min="1" max="31"'))+noteField(x?.note||'');
    }
    else if(kind==='debt-payment'){
      const d=state.debts.find(x=>x.id===id);if(!d)return;title='ধার পরিশোধ';
      html=`<div class="field full"><div class="inline-note">${esc(d.name)} · বাকি ${amountText(Math.max(0,d.total-d.paid))}</div></div>`+field('amount','কত টাকা পরিশোধ হয়েছে?',inp('amount','number','','min="0.01" step="0.01" required'),true)+field('date','কিস্তির তারিখ',inp('date','date',todayDate(),'required'))+noteField();
    }
    else if(kind==='bill'){
      const b=state.bills.find(x=>x.id===id);title=b?'বিল সম্পাদনা':'নতুন নিয়মিত বিল';
      html=field('name','বিলের নাম',inp('name','text',b?.name||'','required maxlength="80" placeholder="যেমন: বিদ্যুৎ বিল"'),true)+field('amount','বিলের পরিমাণ',inp('amount','number',b?.amount??'','min="0.01" step="0.01" required'))+field('dueDay','প্রতি মাসের কত তারিখ',inp('dueDay','number',b?.dueDay??10,'min="1" max="31" required'))+field('category','খরচের বিভাগ',select('category',CATEGORIES.expense.map(c=>[c,c]),b?.category||'বিল'),true);
    }
    else if(kind==='goal'){
      const g=state.goals.find(x=>x.id===id);title=g?'সঞ্চয়ের লক্ষ্য সম্পাদনা':'নতুন সঞ্চয়ের লক্ষ্য';
      html=field('name','লক্ষ্যের নাম',inp('name','text',g?.name||'','required maxlength="80" placeholder="যেমন: নতুন ফোন"'),true)+field('target','মোট লক্ষ্য',inp('target','number',g?.target??'','min="0.01" step="0.01" required'))+field('saved','ইতিমধ্যে জমা',inp('saved','number',g?.saved??0,'min="0" step="0.01" required'))+field('monthlyPlan','মাসিক সঞ্চয়ের লক্ষ্য (ঐচ্ছিক)',inp('monthlyPlan','number',g?.monthlyPlan||'','min="0" step="0.01"'))+noteField(g?.note||'');
    }
    else if(kind==='goal-deposit'){
      const g=state.goals.find(x=>x.id===id);if(!g)return;title='সঞ্চয়ের লক্ষ্যে টাকা দিন';
      html=`<div class="field full"><div class="inline-note">${esc(g.name)} · জমা আছে ${amountText(g.saved)}</div></div>`+field('direction','ধরন',select('direction',[['deposit','জমা'],['withdraw','উত্তোলন']],'deposit'))+field('amount','টাকার পরিমাণ',inp('amount','number','','min="0.01" step="0.01" required'))+field('date','তারিখ',inp('date','date',todayDate(),'required'))+noteField();
    }
    else if(kind==='budget'){
      title='মাসিক বাজেট সেট করুন';html=field('monthlyBudget',`মাসিক খরচের সীমা (${currency()})`,inp('monthlyBudget','number',state.budgets?.[ui.month]??state.profile.monthlyBudget,'min="0" step="0.01" required'),true)+`<div class="field full"><p class="form-help">এই বাজেটটি শুধু নির্বাচিত মাসের জন্য প্রযোজ্য হবে।</p></div>`;
    }
    else if(kind==='notifications'){
      isForm=false;title='নোটিফিকেশন';const due=state.bills.filter(x=>!x.paidMonths.includes(todayMonth())&&x.dueDay<=Number(todayDate().slice(8)));
      const over=state.profile.monthlyBudget>0&&totals(todayMonth()).expenses>state.profile.monthlyBudget;
      html=due.map(b=>`<div class="inline-note warning-note" style="margin-bottom:9px">${icon('alert',18)} ${esc(b.name)}: ${amountText(b.amount)} · ${b.dueDay} তারিখের বিল এখনো বাকি।</div>`).join('')+(over?`<div class="inline-note warning-note">${icon('alert',18)} মাসিক বাজেট ছাড়িয়ে গেছে।</div>`:'');
      if(!html)html=empty('কোনো নতুন নোটিফিকেশন নেই','আপনার হিসাব আপডেট আছে।');
    } else return;
    $('#modal-root').innerHTML=modalShell(title,html,isForm?kind:null,id);
    ui.modal={kind,id};document.body.style.overflow='hidden';
    const initialFocus=isForm?'[data-hp28-form]':'input:not([type="hidden"]),select,button:not(.modal-close)';
    $('#modal-root').querySelector(initialFocus)?.focus({preventScroll:true});
  }
  const closeModal = () => {$('#modal-root').innerHTML='';ui.modal=null;document.body.style.overflow=''};
  function navigate(view){
    if(!['home','attendance','ledger','reports','more','debts','bills','goals','budget','calculator','settings','wallets','market','find','backup','customize','familyhub','jobmanager','business','prayer'].includes(view))return;
    closeModal();ui.view=view;ui.search='';ui.filter='all';render();window.scrollTo({top:0,behavior:'instant'});
  }
  function submitForm(form){
    const f=new FormData(form),get=k=>String(f.get(k)??'').trim(),num=k=>Number(f.get(k));
    const kind=form.dataset.kind,id=form.dataset.id;
    try{
      if(kind==='transaction'){
        const type=get('type'),amount=num('amount'),date=get('date');
        if(!TYPE_NAME[type]||!Number.isFinite(amount)||amount<=0||!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new Error('সঠিক লেনদেন ও পরিমাণ লিখুন');
        const old=state.transactions.find(x=>x.id===id);
        if(old?.transferId)throw new Error('ট্রান্সফার চার্জ পরিবর্তন করতে হলে ট্রান্সফার মুছে আবার যোগ করুন');
        if(old&&(state.businessInvoices||[]).some(inv=>(inv.payments||[]).some(p=>p.txId===old.id)))throw new Error('ব্যবসার পেমেন্ট পরিবর্তন করতে ব্যবসার খাতা খুলুন');
        const walletId=get('walletId')||old?.walletId||DEFAULT_WALLET_ID;
        if(!state.wallets.some(w=>w.id===walletId))throw new Error('সঠিক ওয়ালেট নির্বাচন করুন');
        const recordedCurrency=walletCurrency20(walletId), divisor=10**walletDigits20(recordedCurrency);
        if(old&&txnCurrency20(old)!==recordedCurrency)throw new Error(window.HisabLanguage14?.t?.('সম্পাদনার সময় মুদ্রা বদলানো যাবে না।','Editing a transaction cannot change its currency.')||'সম্পাদনার সময় মুদ্রা বদলানো যাবে না।');
        if(amount>1e12||Math.abs(amount-Math.round(amount*divisor)/divisor)>1e-8)throw new Error(window.HisabLanguage14?.t?.('এই মুদ্রায় সঠিক পরিমাণ লিখুন।','Enter an amount with the correct precision for this currency.')||'এই মুদ্রায় সঠিক পরিমাণ লিখুন।');
        const row={id:old?.id||nextId(),type,amount,currency:recordedCurrency,date,category:get('category').slice(0,50)||'অন্যান্য',note:get('note').slice(0,250),method:get('method')||'cash',party:get('party').slice(0,80),reference:get('reference').slice(0,80),walletId,transferId:old?.transferId||'',marketItems:old?.amount===amount?old?.marketItems||[]:[]};
        state.transactions=old?state.transactions.map(x=>x.id===old.id?row:x):[...state.transactions,row];
      }
      else if(kind==='attendance'){
        const date=get('date'),status=get('status'),old=state.attendance.find(x=>x.id===id);
        if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!STATUS_NAME[status])throw new Error('তারিখ ও হাজিরার অবস্থা দেখুন');
        let hours=num('hours'),overtime=num('overtime');
        if(!Number.isFinite(hours)||!Number.isFinite(overtime)||hours<0||hours>24||overtime<0||overtime>24||hours+overtime>24)throw new Error('ডিউটি ও ওভারটাইম মিলিয়ে সর্বোচ্চ ২৪ ঘণ্টা লিখুন');
        if(status==='absent'||status==='leave'){hours=0;overtime=0}
        const jobId=get('jobId');if(jobId&&!state.jobs.some(j=>j.id===jobId))throw new Error('সঠিক কোম্পানি নির্বাচন করুন');
        if(state.attendance.some(x=>x.date===date&&String(x.jobId||'')===jobId&&x.id!==id))throw new Error('এই তারিখ ও চাকরির জন্য হাজিরা আগে আছে। ক্যালেন্ডার থেকে খুলে সম্পাদনা করুন।');
        const hourlySAR=attendanceRate20(get('hourlySAR'),.01,50000),overtimeSAR=attendanceRate20(get('overtimeSAR'),0,100000);
        if((get('hourlySAR')&&hourlySAR===null)||(get('overtimeSAR')&&(overtimeSAR===null||hourlySAR===null)))throw new Error('সঠিক ডিউটির রেট দিয়ে ওভারটাইমের রেট লিখুন');
        const row={id:old?.id||nextId(),date,status,hours,overtime,wageOverride:Math.max(0,num('wageOverride')||0),jobId,hourlySAR,overtimeSAR,note:get('note').slice(0,250)};
        state.attendance=state.attendance.filter(x=>!(x.date===date&&String(x.jobId||'')===jobId)&&x.id!==id).concat(row);
        ui.selectedDate=date;ui.month=monthOf(date);
      }
      else if(kind==='debt'){
        const total=num('total'),paid=num('paid');if(!get('name')||!Number.isFinite(total)||!Number.isFinite(paid)||total<=0||paid<0||paid>total)throw new Error('মোট টাকা ও পরিশোধের পরিমাণ সঠিক দিন');
        const old=state.debts.find(x=>x.id===id);
        const row={id:old?.id||nextId(),name:get('name').slice(0,80),direction:get('direction')==='lent'?'lent':'borrowed',total,paid,dueDate:get('dueDate'),installmentAmount:Math.max(0,num('installmentAmount')||0),installmentDay:Math.max(1,Math.min(31,num('installmentDay')||1)),note:get('note').slice(0,250)};
        state.debts=old?state.debts.map(x=>x.id===id?row:x):[...state.debts,row];
      }
      else if(kind==='debt-payment'){
        const d=state.debts.find(x=>x.id===id),amount=num('amount');
        if(!d||!Number.isFinite(amount)||amount<=0||amount>Math.max(0,d.total-d.paid))throw new Error('বাকি টাকার মধ্যে সঠিক পরিমাণ দিন');
        d.paid=Math.round((d.paid+amount)*100)/100;state.debtPayments=state.debtPayments||[];state.debtPayments.push({id:nextId(),debtId:id,amount,date:get('date')||todayDate(),note:get('note').slice(0,180)});
      }
      else if(kind==='bill'){
        const amount=num('amount'),dueDay=num('dueDay');
        if(!get('name')||!Number.isFinite(amount)||amount<=0||!Number.isInteger(dueDay)||dueDay<1||dueDay>31)throw new Error('বিলের তথ্য ঠিক করুন');
        const old=state.bills.find(x=>x.id===id);
        const row={id:old?.id||nextId(),name:get('name').slice(0,80),amount,dueDay,category:get('category'),paidMonths:old?.paidMonths||[]};
        state.bills=old?state.bills.map(x=>x.id===id?row:x):[...state.bills,row];
      }
      else if(kind==='goal'){
        const target=num('target'),saved=num('saved');
        if(!get('name')||!Number.isFinite(target)||target<=0||!Number.isFinite(saved)||saved<0)throw new Error('সঞ্চয়ের লক্ষ্য ও জমার পরিমাণ ঠিক করুন');
        const old=state.goals.find(x=>x.id===id);
        const row={id:old?.id||nextId(),name:get('name').slice(0,80),target,saved,monthlyPlan:Math.max(0,num('monthlyPlan')||0),note:get('note').slice(0,250)};
        state.goals=old?state.goals.map(x=>x.id===id?row:x):[...state.goals,row];
      }
      else if(kind==='goal-deposit'){
        const g=state.goals.find(x=>x.id===id),amount=num('amount');
        if(!g||!Number.isFinite(amount)||amount<=0)throw new Error('সঠিক পরিমাণ লিখুন');
        if(get('direction')==='withdraw'&&amount>g.saved)throw new Error('জমার চেয়ে বেশি উত্তোলন করা যাবে না');
        g.saved=Math.round((g.saved+(get('direction')==='withdraw'?-amount:amount))*100)/100;state.savingMovements=state.savingMovements||[];state.savingMovements.push({id:nextId(),goalId:id,direction:get('direction')==='withdraw'?'withdraw':'deposit',amount,date:get('date')||todayDate(),note:get('note').slice(0,180)});
      }
      else if(kind==='budget'){
        if(!Number.isFinite(num('monthlyBudget'))||num('monthlyBudget')<0)throw new Error('সঠিক বাজেট লিখুন');
        state.budgets=state.budgets||{};state.budgets[ui.month]=num('monthlyBudget');
      }
      else return;
      save();closeModal();render();showToast('হিসাব সফলভাবে সংরক্ষিত হয়েছে ✓');
    }catch(error){
      const text=error.message||'সংরক্ষণ করা যায়নি', line=form.querySelector('[data-hp28-error]');
      if(line){line.hidden=false;line.textContent=text;}
      else showToast(text);
    }
  }
  function deleteItem(kind,id){
    const keys={debt:'debts',bill:'bills',goal:'goals',transaction:'transactions',att:'attendance'},k=keys[kind];if(!k)return;
    if(kind==='transaction'&&state.transactions.find(x=>x.id===id)?.transferId){showToast('ট্রান্সফার চার্জ মুছতে ওয়ালেট থেকে ট্রান্সফারটি মুছুন');return}
    if(kind==='transaction'&&(state.businessInvoices||[]).some(inv=>(inv.payments||[]).some(p=>p.txId===id))){showToast('ব্যবসার পেমেন্ট মুছতে ইনভয়েস থেকে সংশোধন করুন');return}
    if(!window.confirm('এই রেকর্ডটি স্থায়ীভাবে মুছে ফেলতে চান?'))return;
    state[k]=state[k].filter(x=>x.id!==id);if(kind==='debt')state.debtPayments=(state.debtPayments||[]).filter(x=>x.debtId!==id);if(kind==='goal')state.savingMovements=(state.savingMovements||[]).filter(x=>x.goalId!==id);save();closeModal();render();showToast('রেকর্ড মুছে ফেলা হয়েছে');
  }
  function resetData(){return {version:1,demo:false,profile:{...state.profile,dailyWage:0,monthlyBudget:0},attendance:[],transactions:[],debts:[],bills:[],goals:[],salaryAdjustments:[],debtPayments:[],savingMovements:[],budgets:{},categoryBudgets:{},wallets:[{id:DEFAULT_WALLET_ID,name:'নগদ টাকা',openingBalance:0,kind:'cash',currency:state.profile.currency}],walletAdjustments:[],transfers:[],familyMembers:[],recurringRules:[],remittances:[],jobs:[],salaryAdvances:[],businessParties:[],businessInvoices:[],dashboardPrefs:{compact:false,order:['wallets','cashflow','budget','shortcuts','recent'],hidden:[]}}}
  function downloadBackup(){
    const payload={...state,exportedAt:new Date().toISOString(),app:'Hisab Pro',version:1};
    // The Android APK uses its native Save As dialog; browser/PWA uses Blob download.
    if (window.HisabProNative && typeof window.HisabProNative.saveBackup === 'function') {
      window.HisabProNative.saveBackup(JSON.stringify(payload,null,2),`hisab-pro-backup-${todayDate()}.json`);
      return;
    }
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`hisab-pro-backup-${todayDate()}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);showToast('ব্যাকআপ ডাউনলোড শুরু হয়েছে');
  }
  function calculate(expression){
    const str=expression.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-');
    if(!/^\d+(?:\.\d+)?(?:[+*/-]\d+(?:\.\d+)?)*$/.test(str))return 'ত্রুটি';
    const tokens=str.match(/\d+(?:\.\d+)?|[+*/-]/g)||[];
    for(let i=1;i<tokens.length-1;){if(tokens[i]==='*'||tokens[i]==='/'){const result=tokens[i]==='*'?Number(tokens[i-1])*Number(tokens[i+1]):Number(tokens[i-1])/Number(tokens[i+1]);tokens.splice(i-1,3,String(result));i=1}else i+=2}
    let result=Number(tokens[0]);for(let i=1;i<tokens.length;i+=2)result=tokens[i]==='+'?result+Number(tokens[i+1]):result-Number(tokens[i+1]);
    return Number.isFinite(result)?String(Math.round(result*1e8)/1e8):'ত্রুটি';
  }
  function calcClick(key){
    if(key==='C')ui.calc='0';
    else if(key==='⌫')ui.calc=ui.calc.length>1?ui.calc.slice(0,-1):'0';
    else if(key==='=')ui.calc=calculate(ui.calc);
    else if(ui.calc.length<40){
      if(ui.calc==='ত্রুটি')ui.calc='0';
      if(['+','−','×','÷'].includes(key)){
        if(/[+−×÷.]$/.test(ui.calc))ui.calc=ui.calc.slice(0,-1)+key;
        else ui.calc+=key;
      }else if(key==='.'){
        const segment=ui.calc.split(/[+−×÷]/).pop();if(!segment.includes('.'))ui.calc+='.';
      }else ui.calc=(ui.calc==='0'?key:ui.calc+key);
    }
    const screen=$('#calc-display');if(screen)screen.textContent=ui.calc;
  }
  document.addEventListener('click',e=>{
    const clicked=e.target.closest('button');
    if(e.target.id==='overlay'){closeModal();return}
    if(!clicked)return;
    if(clicked.dataset.nav){navigate(clicked.dataset.nav);return}
    if(clicked.dataset.edit){openModal(clicked.dataset.edit,clicked.dataset.id);return}
    if(clicked.dataset.modal){
      const kind=clicked.dataset.modal,id=clicked.dataset.id||'',date=clicked.dataset.date||'';
      const type=clicked.dataset.type||'';openModal(kind,id,{date,type});return;
    }
    if(clicked.dataset.filter){ui.filter=clicked.dataset.filter;render();return}
    if(clicked.dataset.calc){calcClick(clicked.dataset.calc);return}
    const action=clicked.dataset.action;if(!action)return;
    if(action==='close-modal'){closeModal();return}
    if(action==='month-prev'||action==='month-next'){
      ui.month=monthShift(ui.month,action==='month-prev'?-1:1);
      const selectedDay=Math.min(Number(ui.selectedDate.slice(-2)),new Date(...ui.month.split('-').map((n,i)=>i===1?Number(n):Number(n)),0).getDate());
      ui.selectedDate=`${ui.month}-${String(selectedDay).padStart(2,'0')}`;
      render();return;
    }
    if(action==='select-day'){
      ui.selectedDate=clicked.dataset.date;ui.month=monthOf(ui.selectedDate);openModal('attendance','',{date:ui.selectedDate});return;
    }
    if(action==='notifications'){openModal('notifications');return}
    if(action==='clear-search'){ui.search='';render();return}
    if(action.startsWith('delete-')){const kind=action.slice(7);deleteItem(kind,clicked.dataset.id);return}
    if(action==='bill-toggle'){
      const bill=state.bills.find(x=>x.id===clicked.dataset.id);if(!bill)return;
      const mk=ui.month;bill.paidMonths=bill.paidMonths.includes(mk)?bill.paidMonths.filter(m=>m!==mk):[...bill.paidMonths,mk];save();render();showToast('বিলের অবস্থা আপডেট হয়েছে');return;
    }
    if(action==='download-backup'){downloadBackup();return}
    if(action==='import-backup'){$('#import-file').click();return}
    if(action==='clear-demo'){
      if(!window.confirm('নমুনা হিসাব মুছে নিজের খালি হিসাব শুরু করবেন?'))return;
      state=resetData();save();render();showToast('নিজের হিসাব শুরু হয়েছে');return;
    }
    if(action==='reset-data'){
      if(!window.confirm('সতর্কতা! আপনার সব হিসাব মুছে যাবে। আগে ব্যাকআপ নিন। মুছতে চান?'))return;
      if(!window.confirm('শেষ নিশ্চিতকরণ: সব লেনদেন, হাজিরা, বিল ও সঞ্চয়ের লক্ষ্য মুছবেন?'))return;
      state=resetData();save();render();showToast('সমস্ত হিসাব মুছে দেওয়া হয়েছে');return;
    }
    if(action==='install-app'){
      if(deferredInstall){deferredInstall.prompt();deferredInstall.userChoice.then(()=>deferredInstall=null)}
      else showToast('ব্রাউজারের মেনু থেকে Add to Home screen বেছে নিন');return;
    }
  });
  document.addEventListener('submit',e=>{
    if(e.target.id==='entity-form'){e.preventDefault();submitForm(e.target)}
    if(e.target.id==='settings-form'){
      e.preventDefault();const data=new FormData(e.target);const wage=Number(data.get('dailyWage')),hours=Number(data.get('workHours')),rate=Number(data.get('otMultiplier'));
      if(!data.get('name')||!Number.isFinite(wage)||wage<0||!Number.isFinite(hours)||hours<.5||hours>24||!Number.isFinite(rate)||rate<1||rate>5){showToast('সঠিক প্রোফাইল তথ্য লিখুন');return}
      state.profile.name=String(data.get('name')).slice(0,65);state.profile.dailyWage=wage;state.profile.workHours=hours;state.profile.otMultiplier=rate;state.profile.currency=CURRENCIES.includes(data.get('currency'))?data.get('currency'):'SAR';save();render();showToast('প্রোফাইল ও বেতন সেভ হয়েছে');
    }
  });
  document.addEventListener('input',e=>{
    if(e.target.id==='ledger-search'){
      const input=e.target;ui.search=input.value;
      const start=input.selectionStart;
      // Render only the records list to preserve focus and typing position.
      const t=totals(ui.month);void t;
      let rows=byMonth(state.transactions,ui.month).sort((a,b)=>b.date.localeCompare(a.date));
      if(ui.filter!=='all')rows=rows.filter(x=>x.type===ui.filter);
      if(ui.search.trim())rows=rows.filter(x=>`${x.category} ${x.note}`.toLowerCase().includes(ui.search.trim().toLowerCase()));
      const container=$('.panel .records');if(container)container.innerHTML=rows.length?rows.map(activityRow).join(''):empty('কোনো লেনদেন পাওয়া যায়নি');
      try{input.setSelectionRange(start,start)}catch{}
    }
  });
  document.addEventListener('change',e=>{
    const txForm=e.target.closest?.('#entity-form[data-kind="transaction"]');
    if(txForm&&e.target.name==='walletId'){
      const code=walletCurrency20(e.target.value), step=walletDigits20(code)===3?'0.001':'0.01';
      const field=txForm.querySelector('input[name="amount"]');
      if(field){
        field.step=step;field.min=step;
        const label=field.closest('.field')?.querySelector('label');
        if(label)label.textContent=(window.HisabLanguage14?.t?.('টাকার পরিমাণ','Amount')||'টাকার পরিমাণ')+' ('+code+')';
      }
    }
    if(e.target.name==='type'&&e.target.closest('#entity-form')){
      const category=$('#form-category'),opts=CATEGORIES[e.target.value]||CATEGORIES.expense;
      if(category)category.innerHTML=opts.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');
    }
  });
  $('#import-file').addEventListener('change',async e=>{
    const file=e.target.files?.[0];e.target.value='';if(!file)return;
    if(file.size>2e6){showToast('২ MB-এর ছোট JSON ফাইল দিন');return}
    try{
      const parsed=JSON.parse(await file.text());
      if(!parsed||parsed.app!=='Hisab Pro'||parsed.version!==1||!Array.isArray(parsed.transactions)||!Array.isArray(parsed.attendance))throw new Error('এটি Hisab Pro v1 ব্যাকআপ নয়');
      const restored=validate(parsed);
      if(!window.confirm('ইমপোর্ট করলে বর্তমান সব হিসাব বদলে যাবে। আগে ব্যাকআপ নেওয়া ভালো। চালাবেন?'))return;
      try{localStorage.setItem('hisab-pro-pre-restore-v12',localStorage.getItem(KEY)||'')}catch{}
      state=restored;ui.month=todayMonth();save();navigate('home');showToast('ব্যাকআপ রিস্টোর হয়েছে');
    }catch(error){showToast(error.message||'ফাইলটি পড়া যায়নি')}
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&ui.modal)closeModal()});
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e});
  window.HisabProAPI={attendancePayParts,state:()=>state,ui:()=>ui,save,render,openModal,navigate,toast:showToast,closeModal,amountText,money,monthShift,totals,todayDate,formatDate,walletCurrency20,txnCurrency20,commitWallet20};
  if(!window.HisabProNative && 'serviceWorker' in navigator && location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(err=>console.warn('SW',err)));
  render();
})();
