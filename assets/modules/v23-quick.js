/* Update 018 • one-hand Quick Hisab. Calculations never write to the ledger. */
(() => {
'use strict';
const hub=window.Hisab15;
if(!hub)return;
const MAX_EXPRESSION=88, MAX_MONEY_MAJOR=999999999n;
const magnitude=n=>n<0n?-n:n;
function gcd(a,b){a=magnitude(a);b=magnitude(b);while(b){const x=a%b;a=b;b=x;}return a||1n;}
function rational(n,d=1n){
  if(!d)throw Error('divide');
  if(d<0n){d=-d;n=-n;}
  const g=gcd(n,d);n/=g;d/=g;
  if(magnitude(n)>10n**65n||d>10n**65n)throw Error('large');
  return {n,d};
}
function add(a,b){return rational(a.n*b.d+b.n*a.d,a.d*b.d);}
function sub(a,b){return rational(a.n*b.d-b.n*a.d,a.d*b.d);}
function mul(a,b){return rational(a.n*b.n,a.d*b.d);}
function div(a,b){return rational(a.n*b.d,a.d*b.n);}
function asAscii(s){
  return String(s??'').trim().replace(/[০-৯]/g,c=>String(c.charCodeAt(0)-0x09e6))
    .replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x0660)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-0x06f0))
    .replace(/[٫,]/g,'.');
}
function fromDecimal(s){
  if(!/^\d{1,16}(?:\.\d{0,10})?$/.test(s))throw Error('invalid');
  const [left,right='']=s.split('.');
  return rational(BigInt(left+right),10n**BigInt(right.length));
}
function evaluate(raw){
  const s=asAscii(raw).replace(/[×]/g,'*').replace(/[÷]/g,'/').replace(/[−]/g,'-').replace(/\s/g,'');
  if(!s||s.length>MAX_EXPRESSION||!/^[-+*\/().\d]+$/.test(s))throw Error('invalid');
  let i=0;
  function sum(){
    let n=product();
    while(s[i]==='+'||s[i]==='-'){const op=s[i++],r=product();n=op==='+'?add(n,r):sub(n,r);}
    return n;
  }
  function product(){
    let n=atom();
    while(s[i]==='*'||s[i]==='/'){const op=s[i++],r=atom();n=op==='*'?mul(n,r):div(n,r);}
    return n;
  }
  function atom(){
    if(s[i]==='-'){i++;const p=atom();return rational(-p.n,p.d);}
    if(s[i]==='+'){i++;return atom();}
    if(s[i]==='('){
      i++;const n=sum();if(s[i++]!==')')throw Error('invalid');
      return n;
    }
    const m=s.slice(i).match(/^\d+(?:\.\d*)?/);
    if(!m)throw Error('invalid');i+=m[0].length;return fromDecimal(m[0]);
  }
  const n=sum();
  if(i!==s.length)throw Error('invalid');
  return n;
}
function quantize(frac,places){
  const factor=10n**BigInt(places), amount=magnitude(frac.n)*factor;
  let q=amount/frac.d;
  if((amount%frac.d)*2n>=frac.d)q++;
  return frac.n<0n?-q:q;
}
function canonical(cents,places){
  const digits=magnitude(cents).toString().padStart(places+1,'0');
  return (cents<0n?'-':'')+(places?digits.slice(0,-places)+'.'+digits.slice(-places):digits);
}
function localized(cents,places,locale,trim=false){
  const sign=cents<0n?'−':'', [left,tail='']=canonical(magnitude(cents),places).split('.');
  const nf=new Intl.NumberFormat(locale), whole=nf.format(BigInt(left));
  const digits=trim?tail.replace(/0+$/,''):tail;
  if(!digits)return sign+whole;
  const point=nf.formatToParts(1.2).find(x=>x.type==='decimal')?.value||'.';
  return sign+whole+point+Array.from(digits,d=>nf.format(Number(d))).join('');
}
function moneyLimit(x,places=2){return x>0n&&x<(MAX_MONEY_MAJOR+1n)*10n**BigInt(places);}
function moneyInput(s,places=2){
  const n=asAscii(s);
  if(!/^\d{1,9}(?:\.\d{1,3})?$/.test(n)||(n.split('.')[1]||'').length>places)throw Error('money');
  const value=quantize(fromDecimal(n),places);
  if(!moneyLimit(value,places))throw Error('money');
  return value;
}
function splitAmount(total,count,places=2){
  const amount=moneyInput(total,places), people=Number(asAscii(count));
  if(!/^\d{1,3}$/.test(asAscii(count))||!Number.isInteger(people)||people<2||people>200)throw Error('people');
  const div=BigInt(people), base=amount/div, extra=Number(amount%div);
  return {base,plus:extra?base+1n:base,extra,plain:people-extra};
}
function percentAmount(total, rate,places=2){
  const money=moneyInput(total,places), text=asAscii(rate);
  if(!/^\d{1,5}(?:\.\d{1,4})?$/.test(text))throw Error('rate');
  return quantize(mul(rational(money,100n),fromDecimal(text)),0);
}
function openCore(ctx,type,prefill,places=2,currency){
  if((type!=='income'&&type!=='expense')||typeof ctx.api?.openModal!=='function')return false;
  try{ctx.api.openModal('transaction','',{type});}catch{return false;}
  const form=document.querySelector('#modal-root #entity-form[data-kind="transaction"]');
  if(!form||form.dataset.id!==''||form.querySelector('select[name="type"]')?.value!==type)return false;
  const amount=form.querySelector('input[type="number"][name="amount"]');
  if(!amount)return false;
  if(typeof prefill==='bigint'&&moneyLimit(prefill,places)&&amount.value===''){
    const wallet=form.querySelector('select[name="walletId"]');
    if(currency&&wallet&&typeof ctx.api.walletCurrency20==='function'&&ctx.api.walletCurrency20(wallet.value)!==currency){
      ctx.toast(ctx.t('ফর্ম খোলা হয়েছে। অন্য মুদ্রার ওয়ালেট হওয়ায় অঙ্ক বসানো হয়নি।','Form opened. The amount was not filled because the wallet uses another currency.'));
    }else{
      amount.value=canonical(prefill,places);
      amount.dispatchEvent(new Event('input',{bubbles:true}));
    }
  }
  // Focus without requesting submission; users still review and save through the core modal.
  amount.focus({preventScroll:true});
  return true;
}
function mount(container,ctx){
  const {t,esc}=ctx, locale=t('bn-BD','en-GB');
  const raw=String(ctx.api.state?.()?.profile?.currency||'');
  const currency=/^[A-Z]{3}$/.test(raw)?raw:t('অ্যাপের মুদ্রা','app currency');
  const places=currency==='KWD'?3:2, allowed=value=>moneyLimit(value,places), precision=10n**BigInt(places);
  let mode='calc', expression='', calculated=false, transfer=null;
  const text=(bn,en)=>esc(t(bn,en));
  const button=(label,attr,cls='')=>'<button type="button" '+attr+(cls?' class="'+cls+'"':'')+'>'+label+'</button>';
  const flow=(type,prefilled)=>button(type==='income'?(prefilled?text('আয়ের ফর্মে নিন','Use in income'):text('আয় যোগ','Add income')):(prefilled?text('খরচের ফর্মে নিন','Use in expense'):text('খরচ যোগ','Add expense')),
    'data-qh-flow="'+type+'"'+(prefilled?' data-qh-amount':''),'qh23-'+type);
  function paint(){
    const modes=[['calc','ক্যালকুলেটর','Calculator'],['split','ভাগ করুন','Split amount'],['percent','শতাংশ','Percent']];
    const field=(caption,key,placeholder,inputmode='decimal')=>'<label>'+caption+'<input type="text" inputmode="'+inputmode+'" autocomplete="off" maxlength="20" placeholder="'+placeholder+'" data-qh-input="'+key+'"></label>';
    container.innerHTML='<section class="hp20-card qh23-shell"><div class="qh23-intro"><div><p class="qh23-kicker">HISAB PRO</p><h2>'+text('হাতে হাতেই হিসাব','Quick Hisab')+'</h2><p class="hp20-note">'+text('আয় বা খরচের ফর্ম এক চাপেই খুলুন।','Open the income or expense form in one tap.')+'</p></div><span class="qh23-currency">'+esc(currency)+'</span></div>'
      +'<div class="hp20-actions qh23-flows">'+flow('income',false)+flow('expense',false)+'</div></section>'
      +'<section class="hp20-card qh23-controls"><div class="qh23-modes" role="group" aria-label="'+text('হিসাবের ধরন','Calculation mode')+'">'+modes.map(([id,bn,en])=>button(text(bn,en),'data-qh-mode="'+id+'" aria-pressed="'+String(mode===id)+'"')).join('')+'</div>'
      +(mode==='calc'?'<div class="qh23-display"><p data-qh-expression class="qh23-expression"></p><output data-qh-result aria-live="polite"></output></div>'
        +'<div class="qh23-pad" role="group" aria-label="'+text('ক্যালকুলেটর বোতাম','Calculator buttons')+'">'
        +[['C',text('সব মুছুন','Clear all')],['⌫',text('এক ঘর মুছুন','Backspace')],['(',text('বন্ধনী শুরু','Open parenthesis')],[')',text('বন্ধনী শেষ','Close parenthesis')],
          ['৭','7'],['৮','8'],['৯','9'],['÷',text('ভাগ','Divide')],['৪','4'],['৫','5'],['৬','6'],['×',text('গুণ','Multiply')],
          ['১','1'],['২','2'],['৩','3'],['−',text('বিয়োগ','Subtract')],['০','0'],['.','Decimal'],['=',text('সমান','Equals')],['+',text('যোগ','Add')]]
        .map(([display,label])=>{
          const k=asAscii(display), shown=/^\d$/.test(k)&&locale==='en-GB'?k:display;
          return button(esc(shown),'data-qh-key="'+esc(k)+'" aria-label="'+esc(label)+'"',k==='='?'qh23-equals':(/[+−×÷]/.test(k)?'qh23-operator':''));
        }).join('')+'</div>'
       :'<div class="qh23-fields">'+field(text('মোট টাকা','Amount'),'total',esc(currency))
         +(mode==='split'?field(text('কতজন','Number of people'),'people','2','numeric'):field(text('শতাংশ (%)','Percent (%)'),'rate','10'))
        +'</div><output data-qh-result class="qh23-answer" aria-live="polite">—</output>')
      +'<div data-qh-transfer></div></section>';
    draw();
  }
  function error(ex){
    switch(ex.message){
      case 'divide': return text('শূন্য দিয়ে ভাগ করা যায় না।','Cannot divide by zero.');
      case 'large': return text('হিসাবটি অনেক বড়।','The calculation is too large.');
      case 'money': return text('ধনাত্মক পরিমাণ দিন; মুদ্রার দশমিক সীমা: ','Enter a positive amount. Currency decimal limit: ')+places;
      case 'people': return text('২ থেকে ২০০ জন লিখুন।','Enter between 2 and 200 people.');
      case 'rate': return text('সঠিক শতাংশ লিখুন; দশমিকের পর সর্বোচ্চ চার ঘর।','Enter a valid percent with up to four decimal places.');
      default: return text('হিসাবটি পূর্ণ করুন।','Complete the expression.');
    }
  }
  function draw(showError=false){
    const result=container.querySelector('[data-qh-result]'), target=container.querySelector('[data-qh-transfer]');
    if(!result||!target)return;
    transfer=null;
    let note='', shown='—', splitOptions='', hint='';
    if(mode==='calc'){
      container.querySelector('[data-qh-expression]').textContent=expression||'0';
      if(expression){
        try{
          const ratio=evaluate(expression), rounded=quantize(ratio,8), cents=quantize(ratio,places);
          shown=localized(rounded,8,locale,true);
          if(rounded*ratio.d!==ratio.n*100000000n)shown='≈ '+shown;
          if(allowed(cents)){
            transfer=cents;
            if(ratio.n*precision!==cents*ratio.d)note=text('ফর্মের জন্য মুদ্রার দশমিক ঘরে: ','Form amount rounded to this currency’s precision: ')+esc(localized(cents,places,locale)+' '+currency)+'.';
          }
        }catch(ex){if(showError||ex.message==='divide'||ex.message==='large')shown=error(ex);}
      }
    }else{
      const total=container.querySelector('[data-qh-input="total"]')?.value||'';
      const other=container.querySelector('[data-qh-input="'+(mode==='split'?'people':'rate')+'"]')?.value||'';
      if(total.trim()&&other.trim()){
        try{
          if(mode==='split'){
            const s=splitAmount(total,other,places), amount=(n)=>esc(localized(n,places,locale)+' '+currency);
            if(s.extra===0){shown=text('জনপ্রতি','Each person')+': '+amount(s.base);if(allowed(s.base))transfer=s.base;}
            else{
              shown=esc(localized(BigInt(s.extra),0,locale))+' '+text('জন দেন','people pay')+' '+amount(s.plus)+' · '+esc(localized(BigInt(s.plain),0,locale))
                +' '+text('জন দেন','people pay')+' '+amount(s.base);
              note=text('মোট ঠিক মেলাতে কয়েকজন সামান্য বেশি দেবেন। ফর্মে নিতে ভাগের অঙ্ক বাছুন।','A few people pay one minor unit more so the split totals exactly. Choose a share to use in the form.');
              splitOptions='<label class="qh23-choice">'+text('ভাগের অঙ্ক','Share amount')+'<select data-qh-choice><option value="">'+text('বেছে নিন','Choose a share')+'</option>'
                +(allowed(s.base)?'<option value="'+s.base+'">'+amount(s.base)+'</option>':'')+(allowed(s.plus)?'<option value="'+s.plus+'">'+amount(s.plus)+'</option>':'')+'</select></label>';
            }
          }else{
            const n=percentAmount(total,other,places);
            shown=esc(localized(n,places,locale)+' '+currency);
            if(allowed(n))transfer=n;
          }
        }catch(ex){shown=error(ex);}
      }else hint=text('ফল দেখতে দুটো ঘর পূরণ করুন।','Fill in both fields to see the result.');
    }
    result.textContent=shown;
    const flows='<div class="hp20-actions qh23-flows" data-qh-transfer-buttons'+(transfer===null?' hidden':'')+'>'
      +flow('income',true)+flow('expense',true)+'</div>';
    const advice=text('ফল নিয়ে ফর্ম খুলবে। সেভ না করা পর্যন্ত হিসাবে যোগ হবে না।','The result opens a form. Nothing is recorded until you save it.');
    target.innerHTML=(note?'<p class="hp20-note">'+note+'</p>':'')+(hint?'<p class="hp20-note">'+hint+'</p>':'')+splitOptions
      +((transfer!==null||splitOptions)?'<p class="hp20-note">'+advice+'</p>'+flows:'');
  }
  function keyPress(k){
    if(k==='C'){expression='';calculated=false;return draw();}
    if(k==='⌫'){expression=expression.slice(0,-1);calculated=false;return draw();}
    if(k==='='){
      try{evaluate(expression);calculated=true;}catch{calculated=false;}
      return draw(true);
    }
    if(!/^(?:[0-9.]|[+−×÷()]|[-*/])$/.test(k))return;
    const op=/^[+−×÷*/-]$/.test(k);
    if(calculated){
      expression=op?'('+expression+')':'';
      calculated=false;
    }
    if(expression.length>=MAX_EXPRESSION-1)return;
    const end=expression.at(-1);
    if(k==='.'&&/[0-9.]/.test(end||'')&&/(?:\d+\.\d*)$/.test(expression))return;
    if(k==='.'&&!/[0-9)]/.test(end||'')){expression+='0.';}
    else if(op&&end&&/^[+−×÷*/-]$/.test(end)&&k!=='−'&&k!=='-')expression=expression.slice(0,-1)+k;
    else expression+=k;
    draw();
  }
  container.addEventListener('input',e=>{if(e.target.matches('[data-qh-input]'))draw();});
  container.addEventListener('change',e=>{
    if(!e.target.matches('[data-qh-choice]'))return;
    const v=e.target.value;
    transfer=/^\d{1,12}$/.test(v)&&allowed(BigInt(v))?BigInt(v):null;
    const buttons=container.querySelector('[data-qh-transfer-buttons]');if(buttons)buttons.hidden=transfer===null;
  });
  container.addEventListener('click',e=>{
    const b=e.target.closest?.('button');if(!b)return;
    if(b.dataset.qhMode&&['calc','split','percent'].includes(b.dataset.qhMode)){if(mode!==b.dataset.qhMode){mode=b.dataset.qhMode;paint();container.querySelector('[data-qh-mode="'+mode+'"]')?.focus({preventScroll:true});}return;}
    if(b.dataset.qhKey){keyPress(b.dataset.qhKey);return;}
    if(!b.dataset.qhFlow)return;
    const explicit=b.hasAttribute('data-qh-amount');
    if(explicit&&transfer===null)return;
    if(!openCore(ctx,b.dataset.qhFlow,explicit?transfer:null,places,currency))ctx.toast(t('সাধারণ আয়/খরচের ফর্ম খোলা যায়নি।','The standard income/expense form could not be opened.'));
  });
  container.addEventListener('keydown',e=>{
    if(mode!=='calc'||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select,textarea,[contenteditable]'))return;
    const key=e.key==='Backspace'?'⌫':e.key==='Escape'?'':e.key;
    if(!/^(?:[0-9.]|[+−×÷()]|[-*/=]|⌫)$/.test(key))return;
    e.preventDefault();keyPress(key);
  });
  paint();
}
hub.register({id:'quickhisab',title:['কুইক হিসাব','Quick Hisab'],summary:['এক চাপে আয়–খরচ, ক্যালকুলেটর, ভাগ ও শতাংশ','One-tap income and expense, calculator, splits and percentages'],glyph:'±',noMonth:true,mount});
})();
