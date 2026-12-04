/* Update 020 · counted-once, denomination-aware local wallet balances. */
(() => {
'use strict';
const CURRENCIES=['SAR','BDT','USD','AED','INR','KWD','QAR'];
const DIGITS={KWD:3};
const isCurrency=x=>CURRENCIES.includes(x);
const places=(code)=>DIGITS[code]||2;
const scale=code=>10**places(code);
const A=x=>Array.isArray(x)?x:[];
const MAX=1e12;
const str=x=>String(x??'');
const dateOk=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
const profileCurrency=s=>isCurrency(s?.profile?.currency)?s.profile.currency:'SAR';
const currencyOf=(s,w)=>isCurrency(w?.currency)?w.currency:profileCurrency(s);
const safeId=id=>typeof id==='string'&&id.length>0&&id.length<=90;
const amountUnits=(x,code)=>{
  if(x===null||x===undefined||x===''||!['number','string'].includes(typeof x))return null;
  const n=Number(x);
  if (!Number.isFinite(n)||n<0||n>MAX)return null;
  // Convert once to the currency's standard minor unit, then sum as integers.
  return BigInt(Math.round((n+Math.min(Number.EPSILON*n,0.000001))*scale(code)));
};
const readUnits=(raw,code,allowZero)=>{
  const v=str(raw).trim().replace(/[০-৯]/g,x=>String(x.charCodeAt(0)-2534)).replace(/[٠-٩]/g,x=>String(x.charCodeAt(0)-1632)).replace(/٫/g,'.');
  if(!new RegExp('^\\d{1,13}(?:\\.\\d{1,'+places(code)+'})?$').test(v))return null;
  const n=amountUnits(v,code);
  return n===null||(!allowZero&&n===0n)?null:n;
};
const numberOf=(u,code)=>Number(u)/scale(code);
const direction={income:1n,'saving-out':1n,expense:-1n,'saving-in':-1n};

function snapshot(s,through='9999-12-31'){
  const wallets=new Map(), balances=new Map(), groups=new Map(), moves=[], corrections=[], warnings=new Map();
  const flag=key=>warnings.set(key,1+(warnings.get(key)||0));
  const included=d=>dateOk(d)&&d<=through;
  for(const w of A(s?.wallets)){
    if(!w||!safeId(w.id)||wallets.has(w.id)){flag('wallet');continue;}
    const currency=currencyOf(s,w), opening=amountUnits(w.openingBalance??0,currency);
    if(opening===null)flag('opening');
    wallets.set(w.id,{...w,currency,opening:opening??0n});
    balances.set(w.id,opening??0n);
  }
  const cash=wallets.has('wallet-cash')?'wallet-cash':wallets.keys().next().value;
  const plus=(k,v)=>balances.set(k,balances.get(k)+v);
  const guardedTransfers=new Map(), linked=new Map(), seenTransactions=new Set();
  for(const x of A(s?.transactions)){
    if(x?.type==='expense'&&safeId(x.transferId)&&included(x.date)){
      if(!linked.has(x.transferId))linked.set(x.transferId,[]);
      linked.get(x.transferId).push(x);
    }
  }
  for(const tr of A(s?.transfers)){
    if(!tr||!included(tr.date))continue;
    if(!safeId(tr.id)||guardedTransfers.has(tr.id)){flag('transfer');continue;}
    const from=wallets.get(tr.fromId),to=wallets.get(tr.toId);
    if(!from||!to||from.id===to.id){flag('transfer');continue;}
    const a=from.currency,b=to.currency;
    const sent=amountUnits(tr.amount,a);
    const received=amountUnits(tr.received??(a===b?tr.amount:null),b);
    if((tr.fromCurrency&&tr.fromCurrency!==a)||(tr.toCurrency&&tr.toCurrency!==b)||
       sent===null||sent<=0n||received===null||received<=0n||(a===b&&sent!==received)){flag('transfer');continue;}
    const links=(linked.get(tr.id)||[]).filter(x=>String(x.walletId||cash)===tr.fromId);
    const feeOnTransfer=amountUnits(tr.fee??0,a);
    // A valid legacy charge line and tr.fee describe the same fee. Never add both.
    // For legacy records with blank fee metadata, preserve their recorded charge.
    const linkedFee=links.length?amountUnits(links[0].amount,a):0n;
    if(links.length>1||(feeOnTransfer>0n&&links.length&&linkedFee!==feeOnTransfer)||feeOnTransfer===null)flag('fee');
    const fee=feeOnTransfer>0n?feeOnTransfer:linkedFee??0n;
    guardedTransfers.set(tr.id,tr);
    moves.push({id:tr.id,date:tr.date,from,to,sent,received,fee,note:str(tr.note)});
    plus(from.id,-sent-fee);plus(to.id,received);
  }
  for(const tx of A(s?.transactions)){
    if(!tx||!included(tx.date))continue;
    if(safeId(tx.id)&&seenTransactions.has(tx.id)){flag('transaction');continue;}
    if(safeId(tx.id))seenTransactions.add(tx.id);
    if(tx.type==='expense'&&guardedTransfers.has(tx.transferId)){
      const tr=guardedTransfers.get(tx.transferId);
      if(tx.walletId&&tx.walletId!==tr.fromId)flag('fee');
      continue;
    }
    const id=tx.walletId||cash,w=wallets.get(id),sign=direction[tx.type];
    if(!w||typeof sign!=='bigint'||(tx.currency&&tx.currency!==w.currency)){flag('transaction');continue;}
    const n=amountUnits(tx.amount,w.currency);
    if(n===null){flag('transaction');continue;}
    plus(id,sign*n);
  }
  const seenCorrections=new Set();
  for(const x of A(s?.walletAdjustments)){
    if(!x||!included(x.date))continue;
    const w=wallets.get(x.walletId);
    if(!safeId(x.id)||seenCorrections.has(x.id)||!w||!['increase','decrease'].includes(x.direction)||
      (x.currency&&x.currency!==w.currency)){flag('adjustment');continue;}
    const n=amountUnits(x.amount,w.currency);
    if(n===null||n<=0n){flag('adjustment');continue;}
    seenCorrections.add(x.id);
    plus(w.id,x.direction==='increase'?n:-n);
    corrections.push({id:x.id,w,date:x.date,note:str(x.note),direction:x.direction,units:n});
  }
  for(const [id,w] of wallets)groups.set(w.currency,(groups.get(w.currency)||0n)+balances.get(id));
  return {wallets,balances,groups,moves,corrections,warnings};
}
function makeTransfer(s,input,id,through){
  const {wallets,balances}=snapshot(s,through),from=wallets.get(input.from),to=wallets.get(input.to);
  if(!from||!to||from.id===to.id)return {error:'wallet'};
  if(!dateOk(input.date)||input.date>through)return {error:'date'};
  const a=from.currency,b=to.currency;
  const sent=readUnits(input.amount,a,false),fee=readUnits(str(input.fee)||'0',a,true);
  const received=a===b?sent:readUnits(input.received,b,false);
  if(sent===null||fee===null||received===null)return {error:'amount'};
  if(balances.get(from.id)<sent+fee)return {error:'funds'};
  const transfer={id,fromId:from.id,toId:to.id,date:input.date,amount:numberOf(sent,a),fee:numberOf(fee,a),
    received:numberOf(received,b),fromCurrency:a,toCurrency:b,note:str(input.note).trim().slice(0,200)};
  const charge=fee===0n?null:{id:input.feeId,date:input.date,type:'expense',category:'ট্রান্সফার চার্জ',amount:transfer.fee,
    currency:a,note:'ওয়ালেট ট্রান্সফারের চার্জ',method:'other',party:to.name,reference:'',marketItems:[],walletId:from.id,transferId:id};
  return {transfer,charge};
}
function makeCorrection(s,input,id,through){
  const {wallets}=snapshot(s,through),w=wallets.get(input.wallet);
  if(!w)return {error:'wallet'};
  if(!dateOk(input.date)||input.date>through)return {error:'date'};
  const units=readUnits(input.amount,w.currency,false),note=str(input.note).trim().slice(0,200);
  if(units===null)return {error:'amount'};
  if(!note)return {error:'note'};
  if(!['increase','decrease'].includes(input.direction))return {error:'amount'};
  return {entry:{id,walletId:w.id,currency:w.currency,date:input.date,direction:input.direction,amount:numberOf(units,w.currency),note}};
}
const exports={CURRENCIES,places,scale,numberOf,amountUnits,readUnits,snapshot,makeTransfer,makeCorrection,currencyOf,profileCurrency};
if(typeof module!=='undefined'&&module.exports)module.exports=exports;
if(typeof window==='undefined')return;
window.HisabWallet20=exports;
const api=window.HisabProAPI,hook=window.HisabProV17;
if(!api||!hook)return;
const esc=v=>str(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const t=(bn,en)=>window.HisabLanguage14?.t?.(bn,en)??(document.documentElement.lang==='en'?en:bn);
const state=()=>api.state();
const today=()=>api.todayDate();
const E=window.HisabProV12;
if(E){
  // Public wallet API remains available to older dashboard renderers. Its scalar is
  // the profile currency only; explicit multi-currency screens use snapshot.groups.
  E.walletTotal=()=>{const s=state(),c=profileCurrency(s);return numberOf(snapshot(s,today()).groups.get(c)||0n,c);};
  E.totals=()=>Object.fromEntries([...snapshot(state(),today()).balances].map(([id,v])=>[id,numberOf(v,currencyOf(state(),state().wallets.find(w=>w.id===id)))]));
}
function msg(key){
  return ({
    wallet:[t('আলাদা ও সঠিক ওয়ালেট বেছে নিন।','Choose valid, separate wallets.')],
    date:[t('আজকের বা আগের একটি তারিখ দিন।','Choose today or an earlier date.')],
    amount:[t('মুদ্রা অনুযায়ী সঠিক পরিমাণ লিখুন।','Enter valid amounts using the wallet’s currency.')],
    funds:[t('ফিসহ পাঠানোর জন্য ওয়ালেটে যথেষ্ট টাকা নেই।','This wallet does not have enough to send the amount and fee.')],
    note:[t('সংশোধনের কারণ লিখুন।','Enter a reason for the adjustment.')],
    name:[t('ওয়ালেটের নাম দিন।','Enter a wallet name.')],
    existing:[t('এই ওয়ালেটে হিসাব আছে। তাই এটি মুছতে পারবেন না।','This wallet cannot be deleted because it has records.')],
    save:[t('সেভ হয়নি; আগের হিসাব ঠিক আছে।','Nothing was saved; existing records are unchanged.')],
  })[key]?.[0]||t('সঠিক তথ্য দিন।','Check the details.');
}
function money(units,currency){
  const d=places(currency),factor=BigInt(scale(currency)), u=units<0n?-units:units;
  const locale=t('bn-BD','en-GB'), int=new Intl.NumberFormat(locale,{maximumFractionDigits:0}).format(u/factor);
  const decimal=new Intl.NumberFormat(locale,{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:false}).format(Number(u%factor)/Number(factor));
  const fraction=decimal.slice(1);
  return (units<0n?'−':'')+int+fraction+' '+currency;
}
exports.money=money;
const formBox=()=>document.querySelector('[data-hp25-wallet-formbox]');
const action=(name,bn,en,id,primary=false)=>'<button type="button" class="hp25-wallet-button'+(primary?' hp25-wallet-primary':'')+'" data-hp25-wallet="'+name+'"'+(id?' data-wallet-id="'+esc(id)+'"':'')+'>'+esc(t(bn,en))+'</button>';
const caption=(w)=>esc(w.name)+' · '+esc(w.currency);
const day=d=>dateOk(d)?new Intl.DateTimeFormat(t('bn-BD','en-GB'),{dateStyle:'medium',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z')):'—';
const nameInput=(w)=>'<label>'+esc(t('ওয়ালেটের নাম','Wallet name'))+'<input name="name" type="text" maxlength="55" required value="'+esc(w?.name||'')+'"></label>';
const dateField=()=>'<label>'+esc(t('তারিখ','Date'))+'<input type="date" name="date" value="'+today()+'" max="'+today()+'" required></label>';
const amountField=(name,bn,en,{value='',extra='',optional=false}={})=>'<label '+extra+'><span>'+esc(t(bn,en))+'</span><input type="text" inputmode="decimal" name="'+name+'" maxlength="17" value="'+esc(value)+'"'+(optional?'':' required')+'></label>';
const reasonField=optional=>'<label>'+esc(optional?t('নোট (ঐচ্ছিক)','Note (optional)'):t('সংশোধনের কারণ','Reason for adjustment'))+'<input type="text" name="note" maxlength="200" '+(optional?'':'required')+'></label>';
const walletOpts=(m,selected)=>[...m.values()].map(w=>'<option value="'+esc(w.id)+'" '+(selected===w.id?' selected':'')+'>'+caption(w)+'</option>').join('');
const walletPick=(name,bn,en,m,selected)=>'<label>'+esc(t(bn,en))+'<select name="'+name+'" required>'+walletOpts(m,selected)+'</select></label>';
const kindNames=[['cash','নগদ','Cash'],['bank','ব্যাংক','Bank'],['mobile','মোবাইল ওয়ালেট','Mobile wallet'],['other','অন্যান্য','Other']];
const expandedWallets=new Set();
let walletOrigin=null;
function focusWalletOrigin(){
  if(!walletOrigin)return;
  const origin=walletOrigin;walletOrigin=null;
  if(origin.element?.isConnected){origin.element.scrollIntoView?.({block:'nearest'});origin.element.focus?.();return;}
  const wrap=document.querySelector('[data-hp25-wallets]');
  if(!wrap)return;
  const buttons=[...wrap.querySelectorAll('button[data-hp25-wallet]')];
  const button=buttons.find(b=>b.dataset.hp25Wallet===origin.action&&(b.dataset.walletId||'')===origin.id);
  const disclosure=button?.closest('details');
  if(disclosure&&!disclosure.open)disclosure.open=true;
  (button||buttons.find(b=>b.dataset.hp25Wallet==='new'))?.focus?.();
}
function view(main){
  const s=state(),v=snapshot(s,today());
  const totals=[...v.groups].map(([code,u])=>'<div data-wallet20-print-row="currency"><span data-wallet20-print-name>'+esc(code)+'</span><strong data-wallet20-print-amount>'+esc(money(u,code))+'</strong></div>').join('');
  const cards=[...v.wallets.values()].map(w=>{
    const enabled=typeof api.commitWallet20==='function';
    const edit=action('edit','ওয়ালেটের নাম বা ধরন বদলান','Change wallet name or type',w.id);
    const adjust=action('adjust','গরমিল হওয়া ব্যালেন্স ঠিক করুন','Correct a balance mismatch',w.id);
    const trash=canDelete(s,w)?action('remove','খালি ওয়ালেট সরান','Remove empty wallet',w.id):'';
    const records='<div class="hp25-wallet-actions hp25-wallet-record-actions">'+action('income','আয় লিখুন','Add income',w.id,true)
      +action('expense','খরচ লিখুন','Add expense',w.id)+'</div>';
    const options=enabled?'<details class="hp25-wallet-card-options" data-hp25-wallet-panel="'+esc(w.id)+'"'+(expandedWallets.has(w.id)?' open':'')+'>'
      +'<summary>'+esc(t('ওয়ালেট সেটিংস','Wallet settings'))+'</summary>'
      +'<div class="hp25-wallet-manage"><div class="hp25-wallet-actions">'+edit+adjust+trash+'</div></div></details>':'';
    return '<article class="hp25-wallet-card" data-wallet20-print-row="wallet"><header><div><small>'+esc(t(...(kindNames.find(x=>x[0]===w.kind)||kindNames[3]).slice(1)))
      +'</small><h2 data-wallet20-print-name>'+esc(w.name)+'</h2></div><span class="hp25-wallet-code">'+w.currency+'</span></header>'
      +'<p class="hp25-wallet-balance" data-wallet20-print-amount>'+esc(money(v.balances.get(w.id),w.currency))+'</p>'
      +'<p class="hp25-wallet-note">'+esc(t('শুরুর ব্যালেন্স: ','Opening balance: ')+money(w.opening,w.currency))+'</p>'+records+options+'</article>';
  }).join('');
  const newest=r=>r.slice().reverse().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,50);
  const moves=newest(v.moves).map(m=>'<li><strong>'+esc(m.from.name)+' → '+esc(m.to.name)+'</strong><p>'+esc(day(m.date))+' · '+esc(t('পাঠানো: ','Sent: ')+money(m.sent,m.from.currency))+' · '+esc(t('পাওয়া: ','Received: ')+money(m.received,m.to.currency))+(m.fee?(' · '+esc(t('ফি: ','Fee: ')+money(m.fee,m.from.currency))):'')+'</p>'+(m.note?'<p>'+esc(m.note)+'</p>':'')+'</li>').join('');
  const corrections=newest(v.corrections).map(m=>'<li><strong>'+esc(m.w.name)+' · '+(m.direction==='decrease'?'−':'+')+esc(money(m.units,m.w.currency))+'</strong><p>'+esc(day(m.date))+' · '+esc(m.note)+'</p></li>').join('');
  const warnings=v.warnings.size?'<p class="hp25-wallet-warning" role="status">'+esc(t('কিছু পুরোনো রেকর্ড মেলেনি। যে রেকর্ডে ওয়ালেট বা মুদ্রা নিশ্চিত নয়, তা আন্দাজ করে যোগ করা হয়নি; রেকর্ডগুলো মুছিনি।','Some old records need review. Entries with unverified wallets or currencies were not guessed; no records were deleted.'))+'</p>':'';
  const enabled=typeof api.commitWallet20==='function', count=v.wallets.size;
  const saveControls=enabled
    ?(count>=2?action('transfer','ওয়ালেটের মধ্যে টাকা সরানোর হিসাব','Record a transfer between wallets',null,true):'')
      +action('new',count?'আরেকটি ওয়ালেট যোগ করুন':'প্রথম ওয়ালেট যোগ করুন',count?'Add a wallet':'Add your first wallet',null,count<2)
    :'<p class="hp25-wallet-warning">'+esc(t('ওয়ালেট বদলাতে সম্পূর্ণ আপডেট ইনস্টল করুন।','Install the complete update to edit wallets.'))+'</p>';
  const guide=count
    ?t('যে ওয়ালেটে টাকা এসেছে বা যেখান থেকে খরচ হয়েছে, সেই ওয়ালেটে আয় বা খরচ লিখুন।','Choose Add income or Add expense on the wallet you used.')
    :t('হাতে নগদ, ব্যাংক বা মোবাইল অ্যাকাউন্ট আলাদা রাখতে প্রথম ওয়ালেট যোগ করুন।','Add your first wallet to keep track of cash, a bank account, or a mobile account.');
  const empty=count?'':'<p class="hp25-wallet-empty hp25-wallet-note">'+esc(t('ওয়ালেট যোগ করলে তার ব্যালেন্স ও লেনদেনের কাজ এখানে আসবে।','After you add a wallet, its balance and transaction options will appear here.'))+'</p>';
  main.innerHTML='<section class="hp25-wallets" data-hisab15 data-hp25-wallets><header class="hp25-wallet-hero"><div><span class="hp25-wallet-kicker">HISAB PRO</span><h1>'
    +esc(t('আমার ওয়ালেট','My wallets'))+'</h1><p>'+esc(t('আজকের ব্যালেন্স মুদ্রা ধরে আলাদা। ভবিষ্যতের লেনদেন বা হাতে না-পাওয়া বেতন এতে নেই।','Today’s balances are separate by currency and exclude future transactions and unpaid salary.'))
    +'</p></div>'+(totals?'<div class="hp25-wallet-totals">'+totals+'</div>':'')+'</header>'
    +'<section class="hp25-wallet-guide" aria-label="'+esc(t('এরপর কী করবেন','What to do next'))+'"><p class="hp25-wallet-note">'+esc(guide)+'</p>'
    +'<div class="hp25-wallet-actions">'+saveControls+(count?'<button type="button" class="hp25-wallet-button" data-nav="find">'+esc(t('পুরোনো লেনদেন খুঁজুন','Find a past transaction'))+'</button>':'')+'</div></section>'
    +warnings+'<div data-hp25-wallet-formbox hidden></div>'+empty+'<div class="hp25-wallet-grid">'+cards+'</div>'
    +'<details class="hp25-wallet-history"><summary>'+esc(t('ওয়ালেটের মধ্যে টাকা সরানোর ইতিহাস','Wallet transfer history'))+'</summary>'
    +(moves?'<ol>'+moves+'</ol>':'<p>'+esc(t('এখনও দুই ওয়ালেটের মধ্যে টাকা সরানোর হিসাব নেই।','No transfers between wallets have been recorded.'))+'</p>')+'</details>'
    +'<details class="hp25-wallet-history"><summary>'+esc(t('ব্যালেন্স ঠিক করার ইতিহাস','Balance adjustment history'))+'</summary>'
    +(corrections?'<ol>'+corrections+'</ol>':'<p>'+esc(t('এখনও ব্যালেন্সের গরমিল ঠিক করা হয়নি।','No balance corrections have been recorded.'))+'</p>')+'</details></section>';

}
function cleanName(s){return str(s).trim().slice(0,55);}
function canDelete(s,w){
  return w.id!=='wallet-cash'&&w.opening===0n&&
    !A(s.transactions).some(x=>x.walletId===w.id)&&
    !A(s.transfers).some(x=>x.fromId===w.id||x.toId===w.id)&&
    !A(s.walletAdjustments).some(x=>x.walletId===w.id)&&
    !A(s.recurringRules).some(x=>x.walletId===w.id)&&
    !A(s.remittances).some(x=>x.walletId===w.id)&&
    !A(s.businessInvoices).some(x=>A(x.payments).some(p=>p.walletId===w.id));
}
function activeForm(kind,id){
  const box=formBox(),s=state();if(!box)return;
  const v=snapshot(s,today()),w=v.wallets.get(id);
  let labels,fields;
  if(kind==='new'||kind==='edit'){
    if(kind==='edit'&&!w)return;
    labels=kind==='edit'?['নাম ও ধরন বদলান','Edit wallet name and type']:['নতুন ওয়ালেট','New wallet'];
    fields=nameInput(w)+'<label>'+esc(t('ওয়ালেটের ধরন','Wallet type'))+'<select name="kind">'+kindNames.map(([key,bn,en])=>'<option value="'+key+'" '+(w?.kind===key?'selected':'')+'>'+esc(t(bn,en))+'</option>').join('')+'</select></label>';
    if(kind==='new'){
      fields+='<label>'+esc(t('মুদ্রা','Currency'))+'<select name="currency">'+CURRENCIES.map(c=>'<option value="'+c+'" '+(c===profileCurrency(s)?'selected':'')+'>'+c+'</option>').join('')+'</select></label>'+
        amountField('opening','শুরুর ব্যালেন্স','Opening balance',{value:'0'})+'<p class="hp25-wallet-note">'+esc(t('শুরুর টাকা ও মুদ্রা পরে বদলাবে না। ভুল হলে ব্যালেন্স সংশোধন করুন।','The original amount and currency are preserved. Use a balance adjustment if needed.'))+'</p>';
    }else fields+='<p class="hp25-wallet-note">'+esc(t('মুদ্রা ও শুরুর ব্যালেন্স অপরিবর্তিত।','Currency and opening balance stay unchanged.'))+'</p>';
  }else if(kind==='transfer'){
    if(v.wallets.size<2){api.toast(t('ট্রান্সফারের জন্য অন্তত দুইটি ওয়ালেট লাগবে।','Add at least two wallets to transfer money.'));return;}
    labels=['ওয়ালেটের মধ্যে টাকা সরানোর হিসাব','Record a transfer between wallets'];
    const ids=[...v.wallets.keys()];
    fields=walletPick('from','যে ওয়ালেট থেকে','From wallet',v.wallets,ids[0])+walletPick('to','যে ওয়ালেটে যাবে','To wallet',v.wallets,ids[1])+
      amountField('amount','পাঠানো টাকা','Amount sent',{extra:'data-hp25-unit="amount"'})+
      amountField('received','প্রাপকের ওয়ালেটে পাওয়া','Amount received',{extra:'data-hp25-unit="received"'})+
      amountField('fee','ফি (ঐচ্ছিক)','Fee (optional)',{value:'0',optional:true,extra:'data-hp25-unit="fee"'})+
      dateField()+reasonField(true)+'<p class="hp25-wallet-note" data-hp25-transfer-hint></p>'
      +'<p class="hp25-wallet-note">'+esc(t('এটি শুধু হিসাব রাখে, কোনো ব্যাংক বা মোবাইল অ্যাকাউন্টে টাকা পাঠায় না।','This records a move only. It does not send money to any bank or mobile account.'))+'</p>';
  }else if(kind==='adjust'&&w){
    labels=['গরমিল হওয়া ব্যালেন্স ঠিক করুন','Correct a balance mismatch'];
    fields='<p class="hp25-wallet-note">'+caption(w)+' · '+esc(money(v.balances.get(w.id),w.currency))+'</p><label>'+esc(t('সংশোধনের ধরন','Adjustment direction'))+'<select name="direction"><option value="increase">'+esc(t('বাড়ান','Increase'))+'</option><option value="decrease">'+esc(t('কমান','Decrease'))+'</option></select></label>'+
      amountField('amount','পার্থক্যের পরিমাণ','Difference amount')+dateField()+reasonField(false)+'<p class="hp25-wallet-note">'+esc(t('এটি শুধু ওয়ালেটের ব্যালেন্স সংশোধন করে; নতুন আয় বা খরচ নয়।','This corrects the wallet balance only. It is not new income or an expense.'))+'</p>';
  }else return;
  const submitLabel={
    new:['ওয়ালেট সেভ করুন','Save wallet'],edit:['পরিবর্তন সেভ করুন','Save changes'],
    transfer:['ট্রান্সফার সেভ করুন','Save transfer'],adjust:['সংশোধন সেভ করুন','Save adjustment']
  }[kind];
  box.innerHTML='<form class="hp25-wallet-form" data-hp25-form="'+kind+'" data-wallet-id="'+esc(id||'')+'" aria-labelledby="hp25-wallet-form-title">'
    +'<h2 id="hp25-wallet-form-title" tabindex="-1">'+esc(t(...labels))+'</h2>'
    +'<div class="hp25-wallet-form-body"><div class="hp25-wallet-fields">'+fields+'</div></div>'
    +'<p class="hp25-wallet-error" role="alert" hidden></p><div class="hp25-wallet-actions hp25-wallet-submitbar"><button type="submit" class="hp25-wallet-button hp25-wallet-primary">'+esc(t(...submitLabel))+'</button>'
    +action('cancel','বাতিল','Cancel')+'</div></form>';
  box.hidden=false;
  const form=box.querySelector('form');
  if(kind==='transfer')preview(form);
  box.scrollIntoView?.({block:'start'});
  form.querySelector('h2')?.focus?.({preventScroll:true});
}
function preview(form){
  const w=snapshot(state(),today()).wallets;
  const a=w.get(form.elements.from.value),b=w.get(form.elements.to.value),cross=!!(a&&b&&a.currency!==b.currency);
  const rec=form.elements.received;rec.required=cross;rec.disabled=!cross;
  rec.closest('label').hidden=!cross;
  for(const [key,code,label] of [['amount',a?.currency,t('পাঠানো টাকা','Amount sent')],['fee',a?.currency,t('ফি (ঐচ্ছিক)','Fee (optional)')],['received',b?.currency,t('প্রাপকের ওয়ালেটে পাওয়া','Amount received')]])form.querySelector('[data-hp25-unit="'+key+'"] > span').textContent=label+(code?' ('+code+')':'');
  form.querySelector('[data-hp25-transfer-hint]').textContent=cross?
   t('প্রাপকের ওয়ালেটে প্রকৃত কত জমা হয়েছে লিখুন। অ্যাপ এখানে বিনিময় হার অনুমান করে না।','Enter the actual amount credited in the destination currency. The app does not guess an exchange rate.'):
   t('একই মুদ্রায় যেমন পাঠাবেন, প্রাপকের ওয়ালেটে ঠিক ততই যোগ হবে। ফি শুধু প্রেরকের ওয়ালেট থেকে যাবে।','Same currency: the amount sent is credited to the destination. The fee is paid only by the source wallet.');
}
function commit(patch){return api.commitWallet20(patch);}
function success(){api.render();focusWalletOrigin();api.toast(t('সেভ হয়েছে।','Saved.'));}
function removeWallet(id){
  const s=state(),w=snapshot(s,today()).wallets.get(id);
  if(!w||!canDelete(s,w)){api.toast(msg('existing'));return;}
  if(!window.confirm(t('শুধু খালি ওয়ালেটটি সরাবেন?','Remove only this empty wallet?')))return;
  try{commit({wallets:s.wallets.filter(x=>x.id!==id)});success();}catch{api.toast(msg('save'));}
}
const uid=()=>window.Hisab15?.uid?.()||globalThis.crypto?.randomUUID?.()||'w20-'+Date.now()+'-'+Math.random().toString(36).slice(2);
function submit(form){
 const get=x=>str(new FormData(form).get(x)).trim(),kind=form.dataset.hp25Form,id=form.dataset.walletId, s=state(),err=form.querySelector('.hp25-wallet-error');
 const fail=x=>{err.textContent=msg(x);err.hidden=false;};
 err.hidden=true;
 try{
   if(kind==='new'||kind==='edit'){
     const name=cleanName(get('name')),type=get('kind'),kindKnown=kindNames.some(x=>x[0]===type);
     if(!name||!kindKnown){fail('name');return;}
     if(kind==='new'){
       const currency=get('currency'),units=isCurrency(currency)?readUnits(get('opening'),currency,true):null;
       if(units===null){fail('amount');return;}
       if(A(s.wallets).length>=75){err.textContent=t('সর্বোচ্চ ৭৫টি ওয়ালেট রাখা যাবে।','You can keep up to 75 wallets.');err.hidden=false;return;}
       commit({wallets:[...s.wallets,{id:uid(),name,kind:type,currency,openingBalance:numberOf(units,currency)}]});
     }else{
       if(!A(s.wallets).some(w=>w.id===id)){fail('wallet');return;}
       commit({wallets:s.wallets.map(w=>w.id===id?{...w,name,kind:type}:w)});
     }
   }else if(kind==='transfer'){
     if(A(s.transfers).length>=5000||A(s.transactions).length>=5000&&Number(get('fee'))){fail('save');return;}
     const r=makeTransfer(s,{from:get('from'),to:get('to'),date:get('date'),amount:get('amount'),received:get('received'),fee:get('fee'),note:get('note'),feeId:uid()},uid(),today());
     if(r.error){fail(r.error);return;}
     if(r.charge&&A(s.transactions).length>=5000){fail('save');return;}
     const patch={transfers:[...A(s.transfers),r.transfer]};if(r.charge)patch.transactions=[...s.transactions,r.charge];
     commit(patch);
   }else if(kind==='adjust'){
     if(A(s.walletAdjustments).length>=5000){fail('save');return;}
     const r=makeCorrection(s,{wallet:id,date:get('date'),direction:get('direction'),amount:get('amount'),note:get('note')},uid(),today());
     if(r.error){fail(r.error);return;}
     commit({walletAdjustments:[...A(s.walletAdjustments),r.entry]});
   }else return;
   success();
 }catch{fail('save');}
}
function home(main){
 const slot=main.querySelector('.hp16-balance');
 if(!slot)return;
 const s=state(),v=snapshot(s,today()),c=profileCurrency(s),amount=slot.querySelector(':scope > strong:not(.hp18-mask)');
 if(amount){
  const value=money(v.groups.get(c)||0n,c),i=value.lastIndexOf(' ');
  const u=document.createElement('small');u.textContent=c;
  amount.replaceChildren(document.createTextNode(value.slice(0,i)+' '),u);
 }
 mapHomeRecent(main,s);
 slot.querySelector('[data-hp25-other-currencies]')?.remove();
 if([...v.groups.keys()].some(code=>code!==c)){
  const hint=document.createElement('small');hint.dataset.hp25OtherCurrencies='';hint.dataset.hisab15='';
  hint.textContent=t('অন্য মুদ্রাগুলো আলাদা। ওয়ালেটে দেখুন।','Other currencies are listed separately in Wallets.');
  slot.append(hint);
 }
}
function mapHomeRecent(main,s){
 const all=new Map(A(s.transactions).map(x=>[x.id,x]));
 for(const item of main.querySelectorAll('.hp16-entry[data-edit="transaction"]')){
  const x=all.get(item.dataset.id),amount=item.querySelector(':scope > b');
  if(!x||!amount)continue;
  const c=localTxnCurrency(s,x),n=amountUnits(x.amount,c);
  if(n===null)continue;
  amount.textContent=(direction[x.type]===-1n?'−':'+')+money(n,c);
 }
}
function localTxnCurrency(s,tx){
 return api.txnCurrency20?.(tx)|| (isCurrency(tx.currency)?tx.currency:currencyOf(s,A(s.wallets).find(w=>w.id===(tx.walletId||'wallet-cash'))));
}
function cleanSearch(main){
 // v12 redraws this static subtree directly on input/change. Repair only
 // clearly identified currency captions and displayed aggregate, not the filters.
 const r=main.querySelector('#v12-search-results'), strong=r?.querySelector('.v12-result-head > strong');
 if(!strong||typeof E?.filtered!=='function')return;
 const s=state(),tx=A(E.filtered()),byId=new Map(tx.map(x=>[x.id,x])),groups=new Map(),seen=new Set();
 for(const x of tx){
   const c=localTxnCurrency(s,x),n=amountUnits(x.amount,c);
   if(n===null||seen.has(x.id)||!['income','expense'].includes(x.type))continue;
   if(safeId(x.id))seen.add(x.id);
   if(!groups.has(c))groups.set(c,{income:0n,expense:0n});
   groups.get(c)[x.type]+=n;
 }
 strong.textContent=[...groups].map(([c,entry])=>
   t('আয় ','Income ')+money(entry.income,c)+' · '+t('খরচ ','Expenses ')+money(entry.expense,c)).join(' | ')||t('কোনো আয় বা খরচ নেই','No income or expenses');
 strong.dataset.hisab15='';
 for(const item of r.querySelectorAll('.v12-results .v12-row')){
   const id=item.querySelector('[data-v12="edit-record"]')?.dataset.id,x=byId.get(id);
   const amount=item.querySelector(':scope > b');
   if(!amount||!x)continue;
   const c=localTxnCurrency(s,x),n=amountUnits(x.amount,c);
   if(n===null)continue;
   amount.textContent=money(n,c);
   amount.dataset.hisab15='';
 }
}
function paint(){
 const main=document.getElementById('app-main');
 if(!main||main.querySelector('[data-hp20-screen]'))return;
 if(api.ui()?.view==='wallets'){view(main);window.HisabDashboard20?.decorate?.(main);return;}
 if(api.ui()?.view==='home'){home(main);return;}
 if(api.ui()?.view==='find')cleanSearch(main);
}
const previous=hook.onRender;
hook.onRender=function(...args){const result=previous?.apply(this,args);paint();return result;};
document.addEventListener('click',e=>{
 const btn=e.target.closest?.('[data-hp25-wallet]');if(!btn||!btn.closest('[data-hp25-wallets]'))return;
 const key=btn.dataset.hp25Wallet,id=btn.dataset.walletId;
 if(key==='cancel'){const box=formBox();if(box){box.hidden=true;box.replaceChildren();}focusWalletOrigin();return;}
 if(key==='income'||key==='expense'){api.openModal('transaction','',{type:key,walletId:id});return;}
 walletOrigin={action:key,id:id||'',element:btn};
 if(key==='remove'){removeWallet(id);return;}
 activeForm(key,id);
});
document.addEventListener('toggle',e=>{
 const node=e.target;
 if(!node?.matches?.('details[data-hp25-wallet-panel]'))return;
 const id=node.dataset.hp25WalletPanel;
 if(node.open)expandedWallets.add(id);else expandedWallets.delete(id);
},true);
for(const event of ['input','change','click']){
 document.addEventListener(event,e=>{
  if(api.ui()?.view!=='find'||!e.target.closest?.('[data-v12filter],[data-v12="clear-filters"]'))return;
  const main=document.getElementById('app-main');if(main)cleanSearch(main);
 });
}
document.addEventListener('change',e=>{const form=e.target.closest?.('[data-hp25-form="transfer"]');if(form&&(e.target.name==='from'||e.target.name==='to'))preview(form);});
document.addEventListener('submit',e=>{
 const form=e.target.closest?.('[data-hp25-form]');
 if(form&&form.closest('[data-hp25-wallets]')){e.preventDefault();submit(form);return;}
 // Legacy forms (bills, shopping, recurring rules, invoices and remittances)
 // use profile-denominated amounts. A foreign-wallet choice must not relabel them.
 if(form||e.target.id==='entity-form')return;
 const select=e.target.querySelector?.('select[name="walletId"]');
 if(!select)return;
 const s=state(),w=A(s.wallets).find(x=>x.id===select.value);
 if(!w||currencyOf(s,w)===profileCurrency(s))return;
 e.preventDefault();e.stopImmediatePropagation();
 api.toast(t('এই ফর্মের জন্য প্রোফাইলের মুদ্রায় থাকা ওয়ালেট বেছে নিন। অন্য মুদ্রার আয় বা খরচ ওয়ালেট থেকেই লিখতে পারেন।','Choose a wallet in the profile currency for this form. For another currency, add the income or expense from Wallets.'));
},true);
paint();
})();
