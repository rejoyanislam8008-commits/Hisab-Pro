/* Update 023 · denomination-safe period and category comparison, source records untouched. */
(() => {
'use strict';
const days = 86400000, maxDays = 366, currencies = ['SAR','BDT','USD','AED','INR','KWD','QAR'];
const scopes = ['income','expense'], pageSize = 20;
const array = value => Array.isArray(value) ? value : [];
const isCode = code => currencies.includes(code);
const pastDate = value => typeof value === 'string' && /^(19|20|21)\d\d-\d\d-\d\d$/.test(value) &&
  Number.isFinite(Date.parse(value + 'T00:00:00Z')) && new Date(value + 'T00:00:00Z').toISOString().slice(0,10) === value;
const epoch = date => Date.parse(date + 'T00:00:00Z');
const iso = ms => new Date(ms).toISOString().slice(0,10);
const shift = (date,n) => iso(epoch(date) + n*days);
function calendar(month) {
  if (typeof month !== 'string' || !pastDate(month+'-01')) return null;
  const d = new Date(epoch(month+'-01'));
  const next = new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)).toISOString().slice(0,10);
  const previous = new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-1,1)).toISOString().slice(0,10);
  if (!pastDate(previous)) return null;
  return {current:[month+'-01',shift(next,-1)],prior:[previous,shift(month+'-01',-1)],month,priorMonth:previous.slice(0,7)};
}
function custom(start,end) {
  if (!pastDate(start)||!pastDate(end)||start>end) return null;
  const span = (epoch(end)-epoch(start))/days+1;
  if (span>maxDays) return null;
  const previous = shift(start,-span);
  return pastDate(previous) ? {current:[start,end],prior:[previous,shift(start,-1)],span} : null;
}
const inRange = (date,pair) => date>=pair[0] && date<=pair[1];
const places = code => code==='KWD'?3:2;
function units(raw,code) {
  if ((typeof raw!=='number' && typeof raw!=='string') || String(raw).trim()==='') return null;
  const n=Number(raw);
  if (!Number.isFinite(n)||n<0||n>1e12) return null;
  return BigInt(Math.round((n+Math.min(Number.EPSILON*n,0.000001))*10**places(code)));
}
const bucket = () => ({income:0n,expense:0n,estimated:0n,hasEstimate:false,rows:0,categories:{income:new Map(),expense:new Map()}});
const cap = n => n<0n?-n:n;
const maximum = (a,b) => a>b?a:b;
const sortAmount = (a,b) => a===b?0:a>b?-1:1;
function compare(state, period, walletEngine, attendance, api) {
  const groups=new Map(), profile = isCode(state?.profile?.currency) ? state.profile.currency : 'SAR';
  const wallets = new Map(array(state?.wallets).filter(w=>w && w.id).map(w=>[w.id,w]));
  const touch = code => {
    if (!groups.has(code)) groups.set(code,{code,current:bucket(),prior:bucket()});
    return groups.get(code);
  };
  touch(profile);
  const walletCodes=new Set([...wallets.values()].map(w=>w.currency));
  for (const code of currencies) if (walletCodes.has(code)) touch(code);
  const side = date => !pastDate(date)?null:inRange(date,period.current)?'current':inRange(date,period.prior)?'prior':null;
  const codeOf = row => {
    if (isCode(row.currency)) return row.currency;
    const wallet=wallets.get(row.walletId||'wallet-cash')?.currency;
    if (isCode(wallet)) return wallet;
    const resolved=api?.txnCurrency20?.(row);
    return isCode(resolved)?resolved:profile;
  };
  const record = (which,code,kind,minor,key,label) => {
    if (!which||!isCode(code)||!scopes.includes(kind)||typeof minor!=='bigint'||minor<=0n) return;
    const target=touch(code)[which], aggregate=target.categories[kind];
    target[kind]+=minor;
    target.rows++;
    aggregate.set(key,{key,label,amount:(aggregate.get(key)?.amount??0n)+minor});
  };
  const invoices=new Map();
  for (const entry of array(state?.businessInvoices)) {
    if (!entry||!['purchase','sale'].includes(entry.kind)) continue;
    for (const payment of array(entry.payments)) if (payment?.txId && !invoices.has(payment.txId)) invoices.set(payment.txId,entry.kind);
  }
  // Use the wallet's counted-once fee source. Existing legacy posted fee lines are used
  // only when a canonical move did not supply that fee. Never book shifted principal.
  let moves=[];
  if (array(state?.transfers).length && typeof walletEngine?.snapshot==='function') {
    try { moves=array(walletEngine.snapshot(state).moves); } catch {}
  }
  const canonical=new Set(moves.filter(m=>m && m.id).map(m=>m.id));
  const linkedPaid=new Set(), seen=new Set();
  const feeKey='@transfer-fee';
  for (const row of array(state?.transactions)) {
    if (!row||!scopes.includes(row.type)||!pastDate(row.date)) continue;
    if (row.id&&seen.has(row.id)) continue;
    if (row.id) seen.add(row.id);
    const which=side(row.date);
    if (!which) continue;
    const code=codeOf(row),minor=units(row.amount,code);
    if (minor===null||minor<=0n) continue;
    if (row.transferId) {
      if (row.type!=='expense'||canonical.has(row.transferId)||linkedPaid.has(row.transferId)) continue;
      // Very old data may retain only its actual expense charge, not a usable wallet move.
      linkedPaid.add(row.transferId);
      record(which,code,'expense',minor,feeKey,null); continue;
    }
    const invoice=invoices.get(row.id), category=String(row.category??'').trim().replace(/\s+/g,' ').slice(0,120);
    const key=invoice==='purchase'&&row.type==='expense'?'@purchase':invoice==='sale'&&row.type==='income'?'@sale':
      category && !['অন্যান্য','Other'].includes(category) ? 'user:'+category : '@other';
    record(which,code,row.type,minor,key,key.startsWith('user:')?category:null);
  }
  const counted=new Set();
  for (const move of moves) {
    if (!move||!move.id||counted.has(move.id)) continue;
    counted.add(move.id);
    record(side(move.date),move.from?.currency,'expense',move.fee,feeKey,null);
  }
  if (period.month && typeof attendance?.month==='function') {
    for (const [side,month] of [['current',period.month],['prior',period.priorMonth]]) {
      try {
        const worked=attendance.month(month);
        if (worked?.period!==month) continue;
        for (const row of array(worked.wages)) {
          if (!isCode(row?.currency)) continue;
          const minor=units(row.amount,row.currency);
          if (minor===null) continue;
          const target=touch(row.currency)[side];
          target.estimated+=minor;
          target.hasEstimate=true;
        }
      } catch {}
    }
  }
  return {profile,groups};
}
function categories(group,kind) {
  const now=group.current.categories[kind], before=group.prior.categories[kind];
  return [...new Set([...now.keys(),...before.keys()])].map(key=>({key,label:now.get(key)?.label??before.get(key)?.label??null,
    current:now.get(key)?.amount??0n,prior:before.get(key)?.amount??0n}))
    .sort((a,b)=>sortAmount(maximum(a.current,a.prior),maximum(b.current,b.prior))||a.key.localeCompare(b.key));
}
function money(code,locale,minor,withSign=false) {
  const decimals=places(code), scale=10n**BigInt(decimals), n=cap(minor);
  const integer=new Intl.NumberFormat(locale).format(n/scale);
  const fractional=new Intl.NumberFormat(locale,{minimumIntegerDigits:decimals,useGrouping:false}).format(n%scale);
  const decimal=new Intl.NumberFormat(locale).formatToParts(1.1).find(part=>part.type==='decimal')?.value||'.';
  return (minor<0n?'−':withSign&&minor>0n?'+':'')+integer+decimal+fractional+' '+code;
}
const ratio = (part,full) => full<=0n?0:(Number(part)*100/Number(full)).toFixed(2);
const texts = {
  title:['রিপোর্ট তুলনা','Report comparison'], summary:['আগের সময়ের সঙ্গে আয়, খরচ ও খাত মিলিয়ে দেখুন।','Compare income, expenses and categories with the previous period.'],
  actual:['রেকর্ড করা লেনদেন','Recorded cash flow'], income:['রেকর্ড করা আয়','Recorded income'], expense:['রেকর্ড করা খরচ','Recorded expenses'],
  net:['আয় থেকে খরচ বাদে','Income minus expenses'], estimate:['আনুমানিক হাজিরার বেতন','Estimated attendance pay'],
  thisPeriod:['এই সময়','Current'], lastPeriod:['আগের সময়','Previous'], change:['পার্থক্য','Change'], item:['বিবরণ','Measure'],
  fee:['ওয়ালেট ট্রান্সফার ফি','Wallet transfer fee'], purchase:['ক্রয় ইনভয়েসে পরিশোধ','Purchase invoice payments'],
  sale:['বিক্রয় ইনভয়েসে প্রাপ্তি','Sale invoice receipts'], other:['অন্যান্য','Other'], noRows:['এই দুই সময়ে এই মুদ্রায় কোনো রেকর্ড করা আয় বা খরচ নেই।','No recorded income or expenses in this currency for either period.'],
  notes:['হিসাবের নিয়ম','What is counted'], cashNote:['শুধু রেকর্ড করা আয় ও খরচ। ওয়ালেটের মধ্যে পাঠানো মূল টাকা ও অপরিশোধিত ইনভয়েস ধরা হয়নি। ওয়ালেট ট্রান্সফারের ফি একবার ধরা হয়েছে।','Recorded income and expenses only. Wallet transfer principal and unpaid invoices are excluded. Wallet transfer fees are counted once.'],
  forecastNote:['নিয়মিত কাজ ও ওভারটাইমের হিসাব। বোনাস বা কাটতি বাদে, নগদ আয়ে যোগ হয়নি।','Regular work and overtime, before adjustments. Not added to cash income.'],
  rangeError:['সঠিক তারিখ দিন। একসঙ্গে সর্বোচ্চ ৩৬৬ দিন তুলনা করা যাবে।','Choose a valid date range of up to 366 days.'],
  expenseCategories:['খরচের খাত','Expense categories'], incomeCategories:['আয়ের খাত','Income categories']
};
function reportData({group,period,kind,locale,t,listing,showEstimate}) {
  const word=k=>t(...texts[k]), label=row=>row.label || word(({'@transfer-fee':'fee','@purchase':'purchase','@sale':'sale','@other':'other'})[row.key]||'other');
  const amount=(minor,sign)=>money(group.code,locale,minor,sign);
  const date = new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'UTC'});
  const range = x=>x[0]===x[1]?date.format(epoch(x[0])):date.format(epoch(x[0]))+' – '+date.format(epoch(x[1]));
  const columns=[word('item'),word('thisPeriod'),word('lastPeriod'),word('change')];
  const summarize=(name,current,prior)=>[word(name),amount(current),amount(prior),amount(current-prior,true)];
  const a=group.current,b=group.prior;
  const totals=[summarize('income',a.income,b.income),summarize('expense',a.expense,b.expense),summarize('net',a.income-a.expense,b.income-b.expense)];
  const categoryRows=listing.map(x=>[label(x),amount(x.current),amount(x.prior),amount(x.current-x.prior,true)]);
  const sections=[{title:word('actual'),columns,rows:totals}];
  let estimate=null;
  if (showEstimate) {
    estimate = [word('estimate'),a.hasEstimate?amount(a.estimated):'—',b.hasEstimate?amount(b.estimated):'—',
      a.hasEstimate&&b.hasEstimate?amount(a.estimated-b.estimated,true):'—'];
    sections.push({title:word('estimate'),columns,rows:[estimate]});
  }
  const title=word(kind==='income'?'incomeCategories':'expenseCategories');
  if (categoryRows.length) sections.push({title,columns,rows:categoryRows});
  const notes=[word('cashNote'),...(showEstimate?[word('forecastNote')]:[])];
  sections.push({title:word('notes'),columns:[word('item')],rows:notes.map(x=>[x])});
  const context=[word('thisPeriod')+': '+range(period.current),word('lastPeriod')+': '+range(period.prior),
    t('মুদ্রা: ','Currency: ')+group.code];
  return {title,categoryRows,totals,estimate,context,notes,columns,doc:{kind:'report',title:word('title'),context:[...context],sections}};
}
function mount(container,ctx) {
  const {t,esc}=ctx, s=x=>esc(x), tr=(bn,en)=>s(t(bn,en)), word=k=>t(...texts[k]), locale=t('bn-BD','en-GB');
  const defaultPeriod=calendar(ctx.month)||calendar(ctx.today().slice(0,7));
  if (!defaultPeriod) {container.innerHTML='<p class="hp20-note">'+s(word('rangeError'))+'</p>'; return;}
  let mode='month', period=defaultPeriod, state, currency=null, kind='expense', page=0;
  let snapshot=null, payload=null;
  const tag=(code,label)=>'<label for="hp27-compare-'+code+'">'+s(label)+'</label>';
  container.innerHTML='<section class="hp20-card hp27-compare-filter" data-hp27-compare><h2>'+tr('কোন সময় তুলনা করবেন?','Choose periods to compare')+'</h2>'+
    '<form data-hp27-filter><div class="hp27-compare-options">'+
    '<div>'+tag('mode',t('সময়ের ধরন','Period type'))+'<select id="hp27-compare-mode" name="mode"><option value="month">'+tr('নির্বাচিত মাস ও আগের মাস','Selected month vs previous month')+'</option><option value="custom">'+tr('নিজের তারিখ বাছাই','Custom dates')+'</option></select></div>'+
    '<div>'+tag('currency',t('মুদ্রা','Currency'))+'<select id="hp27-compare-currency" name="currency"></select></div>'+
    '</div><div class="hp27-compare-options" data-hp27-custom hidden>'+
    '<div>'+tag('start',t('শুরুর তারিখ','Start date'))+'<input type="date" id="hp27-compare-start" name="start" value="'+s(defaultPeriod.current[0])+'" min="1900-01-02" max="2199-12-31"></div>'+
    '<div>'+tag('end',t('শেষের তারিখ','End date'))+'<input type="date" id="hp27-compare-end" name="end" value="'+s(defaultPeriod.current[1])+'" min="1900-01-02" max="2199-12-31"></div>'+
    '<p class="hp20-note">'+tr('আগের সময় হবে শুরুর তারিখের ঠিক আগের সমান সংখ্যক দিন।','The previous period is the same number of days immediately before your start date.')+'</p>'+
    '<div class="hp20-actions"><button type="submit" class="hp20-primary">'+tr('তুলনা দেখুন','Compare dates')+'</button></div></div></form><p data-hp27-compare-error role="alert" hidden></p></section>'+
    '<div data-hp27-compare-output></div>';
  const form=container.querySelector('[data-hp27-filter]'), customFields=container.querySelector('[data-hp27-custom]'),
    result=container.querySelector('[data-hp27-compare-output]'), error=container.querySelector('[data-hp27-compare-error]');
  function sync(newPeriod) {
    period=newPeriod;
    state=ctx.api.state();
    snapshot=compare(state,period,window.HisabWallet20,window.HisabAttendance20,ctx.api);
    const alive=[...snapshot.groups.keys()];
    currency=snapshot.groups.has(currency)?currency:snapshot.profile;
    form.elements.currency.innerHTML=alive.map(code=>'<option value="'+s(code)+'">'+s(code)+'</option>').join('');
    form.elements.currency.value=currency;
    page=0;
    draw();
  }
  const htmlTable=(columns, rows)=>'<table class="hp27-compare-table"><thead><tr>'+
    columns.map(x=>'<th scope="col">'+s(x)+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(r=>'<tr><th scope="row">'+s(r[0])+'</th>'+r.slice(1).map(x=>'<td>'+s(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  function draw(){
    const group=snapshot.groups.get(currency), a=group.current,b=group.prior;
    const rows=categories(group,kind), maxPage=Math.max(0,Math.ceil(rows.length/pageSize)-1);
    page=Math.min(maxPage,Math.max(0,page));
    const listing=rows.slice(page*pageSize,(page+1)*pageSize), showEstimate=!!period.month&&(a.hasEstimate||b.hasEstimate);
    const view=reportData({group,period,kind,locale,t,listing,showEstimate});
    const pageText=rows.length>pageSize
      ?t('খাত: ','Categories: ')+new Intl.NumberFormat(locale).format(page*pageSize+1)+'–'+new Intl.NumberFormat(locale).format(page*pageSize+listing.length)+' / '+new Intl.NumberFormat(locale).format(rows.length):'';
    if(pageText)view.doc.context.push(pageText);
    payload=view.doc;
    const hasCash = !!(a.rows||b.rows);
    const larger=[a.income,a.expense,b.income,b.expense].reduce(maximum,0n);
    const graph = hasCash ? '<div class="hp27-compare-graph" aria-hidden="true">'+
      ['income','expense'].map(type=>'<div><b>'+s(word(type))+'</b><div class="hp27-compare-bars"><i style="width:'+ratio(a[type],larger)+'%"></i><i style="width:'+ratio(b[type],larger)+'%"></i></div></div>').join('')+
      '<div class="hp27-compare-legend"><span>'+s(word('thisPeriod'))+'</span><span>'+s(word('lastPeriod'))+'</span></div></div>' : '';
    result.innerHTML='<section class="hp20-card hp27-compare-overview"><div class="hp27-compare-head"><div><h2>'+s(word('actual'))+'</h2>'+
      '<p>'+view.context.map(x=>'<span>'+s(x)+'</span>').join('')+'</p></div>'+
      (typeof window.HisabPrint19?.open==='function'?'<button type="button" class="hp20-primary" data-hp27-pdf>'+tr('PDF দেখুন','PDF preview')+'</button>':'')+
      '</div>'+(state?.demo?'<p class="hp20-note">'+tr('এগুলো নমুনা হিসাব।','These are sample records.')+'</p>':'')+
      (hasCash?'':'<p class="hp20-note">'+s(word('noRows'))+'</p>')+graph+htmlTable(view.columns,view.totals)+'</section>'+
      (showEstimate?'<section class="hp20-card"><h2>'+s(word('estimate'))+'</h2>'+htmlTable(view.columns,[view.estimate])+
      '<p class="hp20-note">'+s(word('forecastNote'))+'</p></section>':'')+
      '<section class="hp20-card"><div class="hp27-compare-head"><h2>'+s(view.title)+'</h2><div>'+tag('category',t('খাতের ধরন','Category type'))+
      '<select id="hp27-compare-category" data-hp27-category><option value="expense"'+(kind==='expense'?' selected':'')+'>'+tr('খরচ','Expenses')+
      '</option><option value="income"'+(kind==='income'?' selected':'')+'>'+tr('আয়','Income')+'</option></select></div></div>'+
      (listing.length?htmlTable(view.columns,view.categoryRows):'<p class="hp20-note">'+tr('এই মুদ্রা ও খাতের ধরনে তুলনার রেকর্ড নেই।','No category records for this currency and type.')+'</p>')+
      (pageText?'<div class="hp20-actions hp27-compare-pages"><button type="button" data-hp27-page="-1"'+(page===0?' disabled':'')+'>'+tr('আগের পাতা','Previous page')+
      '</button><span>'+s(pageText)+'</span><button type="button" data-hp27-page="1"'+(page===maxPage?' disabled':'')+'>'+tr('পরের পাতা','Next page')+
      '</button></div>':'')+'</section><p class="hp20-note">'+s(view.notes[0])+'</p>';
    if(state?.demo)payload.context.push(t('নমুনা হিসাব','Sample records'));
  }
  function issue(message) {error.hidden=!message;error.textContent=message||'';}
  form.elements.mode.addEventListener('change',()=>{
    mode=form.elements.mode.value==='custom'?'custom':'month';
    customFields.hidden=mode!=='custom';
    for(const input of [form.elements.start,form.elements.end]) input.required=mode==='custom';
    issue(null);
    if (mode==='month') sync(defaultPeriod);
    else form.elements.start.focus();
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (mode!=='custom') return;
    const candidate=custom(form.elements.start.value,form.elements.end.value);
    if (!candidate) {issue(word('rangeError'));return;}
    issue(null); sync(candidate);
  });
  form.elements.currency.addEventListener('change',()=>{
    if(snapshot.groups.has(form.elements.currency.value)){currency=form.elements.currency.value;page=0;draw();}
  });
  result.addEventListener('change',event=>{
    if (!event.target.matches('[data-hp27-category]') || !scopes.includes(event.target.value)) return;
    kind=event.target.value;page=0;draw();
    result.querySelector('[data-hp27-category]')?.focus();
  });
  result.addEventListener('click',event=>{
    const button=event.target.closest?.('[data-hp27-page],[data-hp27-pdf]');
    if(!button) return;
    if(button.hasAttribute('data-hp27-pdf')) {
      if(payload)window.HisabPrint19?.open?.(payload);
    } else {
      const shift=Number(button.dataset.hp27Page);
      if(![-1,1].includes(shift)) return;
      page+=shift;draw();
      const next=result.querySelector('[data-hp27-page="'+shift+'"]:enabled')||result.querySelector('[data-hp27-page]:enabled');
      next?.focus();
    }
  });
  sync(defaultPeriod);
}
const feature={id:'compare',title:texts.title,summary:texts.summary,mount};
if (typeof module==='object'&&module.exports) module.exports={calendar,custom,compare,categories,money,reportData,feature};
if (typeof window==='undefined'||!window.Hisab15) return;
const hub=window.Hisab15;
hub.register(feature);
const hook=window.HisabProV17, api=window.HisabProAPI;
if (!hook||!api) return;
const before=hook.onRender;
hook.onRender=function(...args){
  const value=before?.apply(this,args);
  if(api.ui()?.view!=='reports') return value;
  const main=document.getElementById('app-main');
  if(!main||main.querySelector('[data-hp20-screen],[data-hp27-report-compare]'))return value;
  const heading=main.querySelector('.page-heading');
  if(!heading)return value;
  const panel=document.createElement('section');
  panel.className='hp27-compare-entry';
  panel.setAttribute('data-hisab15','');
  panel.setAttribute('data-hp27-report-compare','');
  panel.innerHTML=hub.renderLinks(['compare']);
  heading.after(panel);
  return value;
};
})();
