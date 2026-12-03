/* Hisab Pro v2 • offline shared accommodation ledger. All monetary values are integer halalas. */
(() => {
  'use strict';
  const hub = window.Hisab15;
  if (!hub) return;

  const KEY = 'rent.v1';
  const METHODS = ['cash', 'bank', 'mobile', 'other'];
  const digits = s => String(s ?? '').trim()
    .replace(/[০-৯]/g, c => String(c.charCodeAt(0) - 0x9e6))
    .replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 0x6f0))
    .replace(/٫/g, '.');
  function halalas(value) {
    const m = digits(value).match(/^(\d{1,7})(?:\.(\d{1,2}))?$/);
    return m ? Number(m[1]) * 100 + Number((m[2] || '').padEnd(2, '0')) : null;
  }
  const blank = () => ({v: 1, residents: [], ledger: {}});
  const monthValid = m => typeof m==='string' && /^(?:19|20|21)\d{2}-(0[1-9]|1[0-2])$/.test(m);
  function dateValid(inValue) {
    if (!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(inValue)) return false;
    const d = new Date(inValue + 'T00:00:00Z');
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === inValue;
  }
  const allowedId = id => typeof id==='string' && /^[0-9A-Za-z_-]{1,100}$/.test(id) && id !== '__proto__' && id !== 'constructor' && id !== 'prototype';
  const isMoney = n => Number.isSafeInteger(n) && n >= 0 && n < 1000000000;
  const short = (s, limit) => String(s ?? '').trim().slice(0, limit);
  const lookup = (o, k) => o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;
  function getMonth(s, month) { return lookup(s.ledger, month) || {}; }
  function total(c) {
    const payments = Array.isArray(c?.payments) ? c.payments : [];
    const paid = payments.reduce((n, p) => n + (isMoney(p.amount) ? p.amount : 0), 0);
    const charge = (isMoney(c?.rent) ? c.rent : 0) + (isMoney(c?.extra) ? c.extra : 0);
    return {charge, paid, outstanding: Math.max(0, charge - paid), credit: Math.max(0, paid - charge)};
  }
  function rollup(c) {
    return Object.values(c).reduce((a, row) => {
      const b = total(row);
      for (const k of Object.keys(a)) a[k] += b[k];
      return a;
    }, {charge:0, paid:0, outstanding:0, credit:0});
  }
  function eachShare(sum, count) {
    if (!isMoney(sum) || !Number.isInteger(count) || count < 1) return [];
    const low = Math.floor(sum / count), extra = sum % count;
    return Array.from({length:count}, (_,i)=>low+(i<extra?1:0));
  }
  function defaultCharge(person) {
    return {name:person.name, room:person.room, rent:person.defaultRent, extra:0, memo:'', payments:[]};
  }
  function bootstrap(s, month, residents, split) {
    if (!monthValid(month)) throw new Error('month');
    const records = s.ledger[month] ||= {};
    const pending = residents.filter(p => allowedId(p.id) && !p.archived && !lookup(records, p.id));
    const shares = split == null ? [] : eachShare(split, pending.length);
    pending.forEach((p, i) => {
      records[p.id] = defaultCharge(p);
      if (split != null) records[p.id].rent = shares[i];
    });
    return pending.length;
  }
  function priorDue(s, month, id) {
    let n=0;
    for (const [key, records] of Object.entries(s.ledger)) {
      if (monthValid(key) && key < month) n += total(lookup(records,id)).outstanding;
    }
    return n;
  }
  function withCharge(s, month, id) {
    const p = s.residents.find(row=>row.id===id);
    if (!p || !monthValid(month) || !allowedId(id)) return null;
    const records=s.ledger[month] ||= {};
    if (!lookup(records,id)) records[id] = defaultCharge(p);
    return records[id];
  }
  const dataObject = v => v!==null && typeof v==='object' && !Array.isArray(v);
  const stringLimit = (v,n,required=false) => typeof v==='string' && v.length<=n && (!required||Boolean(v.trim()));
  function validate(s) {
    if(!dataObject(s)||s.v!==1||!Array.isArray(s.residents)||s.residents.length>250||!dataObject(s.ledger))return false;
    const residentIds=new Set();
    for(const r of s.residents){
      if(!dataObject(r)||!allowedId(r.id)||residentIds.has(r.id)||!stringLimit(r.name,60,true)||
         !stringLimit(r.room,30)||!isMoney(r.defaultRent)||typeof r.archived!=='boolean')return false;
      residentIds.add(r.id);
    }
    for(const [month,map] of Object.entries(s.ledger)){
      if(!monthValid(month)||!dataObject(map))return false;
      for(const [id,c] of Object.entries(map)){
        if(!allowedId(id)||!residentIds.has(id)||!dataObject(c)||!stringLimit(c.name,60,true)||!stringLimit(c.room,30)||
           !isMoney(c.rent)||!isMoney(c.extra)||!stringLimit(c.memo,100)||!Array.isArray(c.payments)||c.payments.length>300)return false;
        const ids=new Set();
        for(const p of c.payments){
          if(!dataObject(p)||!allowedId(p.id)||ids.has(p.id)||!isMoney(p.amount)||p.amount===0||typeof p.date!=='string'||
             !dateValid(p.date)||!METHODS.includes(p.method)||!stringLimit(p.note,100))return false;
          ids.add(p.id);
        }
      }
    }
    return true;
  }
  function freshId(ctx) {
    let x = typeof ctx.uid === 'function' ? String(ctx.uid()) : '';
    if (!allowedId(x)) x = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2);
    return x;
  }

  function mount(container, ctx) {
    const {t, esc} = ctx;
    const tr = (bn,en) => esc(t(bn,en));
    const now = () => ctx.today();
    const cash = h => esc(String(ctx.money(h/100,'SAR')));
    const openHistory = new Set();
    let month = monthValid(ctx.month || '') ? ctx.month : now().slice(0,7);
    let editor = null, feedback = '', showCopy = false, showEditPeople = false, revealPayment = '', search = '';
    const read = () => {
      const x = ctx.db(KEY, null);
      return x===null?blank():validate(x)?x:null;
    };
    const save = (s, bn, en) => {
      try {
        if(!validate(s))throw new Error('schema');
        const result=ctx.save(KEY,s);
        if(result===false) throw new Error('storage');
      } catch {
        fail('হিসাব সেভ হয়নি। ডিভাইসের স্টোরেজ দেখে আবার চেষ্টা করুন।','Could not save. Check device storage and try again.');
        return false;
      }
      editor=null;
      feedback=t(bn,en);
      render();
      return true;
    };
    function fail(bn,en) {
      feedback=t(bn,en);
      const box=container.querySelector('[data-rent-status]');
      if (box) {box.textContent=feedback; box.hidden=false;}
    }
    const btn = (action, bn, en, id='', cls='') => '<button type="button" '+(cls?'class="'+cls+'" ':'')+'data-rent-action="'+action+'"'+(id?' data-id="'+esc(id)+'"':'')+'>'+tr(bn,en)+'</button>';
    const field = (label, name, val='', kind='text', attrs='') => '<label class="hp20-rent-field"><span>'+label+'</span><input name="'+name+'" type="'+kind+'" value="'+esc(val)+'" '+attrs+'></label>';
    const amountInput = (bn,en,name,val,req=false) => field(tr(bn,en),name,val,'text','inputmode="decimal" autocomplete="off" '+(req?'required ':'')+'maxlength="12" placeholder="0.00"');
    const localeMonth = (m) => {
      try {
        return new Intl.DateTimeFormat(t('bn-BD','en-GB'),{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(m+'-15T12:00:00Z'));
      } catch {return m;}
    };
    const methodName = m => ({
      cash:t('নগদ','Cash'), bank:t('ব্যাংক ট্রান্সফার','Bank transfer'),
      mobile:t('মোবাইল পেমেন্ট','Mobile payment'), other:t('অন্য উপায়','Other')
    })[m] || '—';
    const pill = (label,v) => '<div class="hp20-card hp20-rent-stat"><span>'+label+'</span><strong>'+cash(v)+'</strong></div>';
    function editorHTML(s, records) {
      if (!editor) return '';
      const {kind,id,pid} = editor;
      const p=s.residents.find(r=>r.id===id), record=lookup(records,id);
      let fields='', title='';
      if (kind==='person') {
        title=id ? tr('সদস্য সম্পাদনা','Edit resident') : tr('সদস্য যোগ করুন','Add resident');
        fields=field(tr('নাম','Name'),'name',p?.name,'text','required maxlength="60" autocomplete="off"')
          +field(tr('রুম নম্বর / নাম (ঐচ্ছিক)','Room number or name (optional)'),'room',p?.room,'text','maxlength="30" autocomplete="off"')
          +amountInput('সাধারণ মাসিক ভাড়া (SAR)','Default monthly rent (SAR)','rent',p ? (p.defaultRent/100).toFixed(2) : '');
      } else if (kind==='charge' && p) {
        title=tr('মাসের ভাড়া ও খরচ','Monthly rent & charges')+' · '+esc(record?.name||p.name);
        fields=amountInput('এই মাসের ভাড়া (SAR)','Rent this month (SAR)','rent',((record?.rent??p.defaultRent)/100).toFixed(2),true)
          +amountInput('বিদ্যুৎ / পানি / অন্য ভাগ (SAR)','Utilities / other share (SAR)','extra',record?.extra?(record.extra/100).toFixed(2):'')
          +field(tr('চার্জের নোট (ঐচ্ছিক)','Charge note (optional)'),'memo',record?.memo,'text','maxlength="100" autocomplete="off"');
      } else if (kind==='payment' && p && record) {
        const old=record.payments.find(q=>q.id===pid);
        title=(old?tr('পেমেন্ট সম্পাদনা','Edit payment'):tr('পেমেন্ট লিখুন','Record payment'))+' · '+esc(record.name||p.name);
        fields=amountInput('কত দিয়েছেন (SAR)','Amount received (SAR)','amount',old?(old.amount/100).toFixed(2):'',true)
          +(!old&&total(record).outstanding>0?'<div class="hp20-actions">'+btn('fill-due','বাকি পুরো অঙ্ক বসান','Use full amount due',id)+'</div>':'')
          +field(tr('দেওয়ার তারিখ','Date paid'),'date',old?.date||now(),'date','required')
          +'<label class="hp20-rent-field"><span>'+tr('পেমেন্টের মাধ্যম','Payment method')+'</span><select name="method">'
          +METHODS.map(m=>'<option value="'+m+'"'+(m===(old?.method||'cash')?' selected':'')+'>'+esc(methodName(m))+'</option>').join('')+'</select></label>'
          +field(tr('নোট / রেফারেন্স (ঐচ্ছিক)','Note / reference (optional)'),'note',old?.note,'text','maxlength="100" autocomplete="off"')
          +'<p class="hp20-note">'+tr('পেমেন্টটি উপরে দেখানো ভাড়ার মাসেই যোগ হবে, দেওয়ার তারিখ আলাদা হলেও।','This payment applies to the rent month above, even if the actual date paid is in another month.')+'</p>';
      } else if (kind==='bulk') {
        title=tr('একসঙ্গে মাসের ভাড়া বসান','Set up monthly rent in bulk');
        const rooms=[...new Set(s.residents.filter(x=>!x.archived).map(x=>x.room).filter(Boolean))];
        fields='<label class="hp20-rent-field"><span>'+tr('রুম','Room')+'</span><select name="room"><option value="">'+tr('সব রুম','All rooms')+'</option>'
          + rooms.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('')+'</select></label>'
          +amountInput('ভাগ করার মোট ভাড়া (SAR, ঐচ্ছিক)','Total rent to split (SAR, optional)','split','')
          +'<p class="hp20-note">'+tr('মোট ভাড়া খালি রাখলে প্রত্যেকের সাধারণ ভাড়া বসবে। অঙ্ক দিলে শুধু বাছাই করা রুমের সক্রিয়, চার্জ না-বসানো সদস্যদের মধ্যে সমান ভাগ হবে। আগে বসানো চার্জ বদলাবে না।','Leave the total blank to use each resident’s default. Enter a total to split it evenly among active residents in the selected room who have no charge yet. Existing charges stay unchanged.')+'</p>';
      }
      if (!fields) return '';
      return '<form data-rent-form class="hp20-card hp20-rent-editor"><h3>'+title+'</h3><p class="hp20-note">'+esc(localeMonth(month))+'</p>'
        +'<div class="hp20-grid hp20-rent-fields">'+fields+'</div><div class="hp20-actions">'
        +'<button type="submit" class="hp20-rent-primary">'+tr('সেভ করুন','Save')+'</button>'+btn('cancel','বাতিল','Cancel')+'</div></form>';
    }
    function card(p, record, oldDue) {
      const id=esc(p.id), x=total(record);
      const name=esc(record?.name||p.name), room=esc(record?.room??p.room);
      const label=!record?tr('চার্জ বসানো হয়নি','Not set up'):x.outstanding?tr('বাকি আছে','Outstanding'):x.credit?tr('বেশি জমা','Overpaid'):tr('মিলেছে','Settled');
      const cls=!record?'unprepared':x.outstanding?'due':x.credit?'credit':'settled';
      const list=record?.payments || [];
      const payments=list.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(q=>'<li><div class="hp20-rent-line"><strong>'+cash(q.amount)+'</strong> <span>'+esc(q.date)+' · '+esc(methodName(q.method))+'</span>'
        +(q.note?'<p class="hp20-note">'+esc(q.note)+'</p>':'')+'</div><div class="hp20-actions">'
        +'<button type="button" data-rent-action="payment" data-id="'+id+'" data-pid="'+esc(q.id)+'">'+tr('সম্পাদনা','Edit')+'</button>'
        +'<button type="button" data-rent-action="delete-payment" data-id="'+id+'" data-pid="'+esc(q.id)+'">'+tr('মুছুন','Remove')+'</button></div></li>').join('');
      return '<section class="hp20-card hp20-rent-person" data-rent-match="'+esc((record?.name||p.name)+' '+(record?.room??p.room))+'"><div class="hp20-rent-person-head"><div><h3>'+name+'</h3>'
        +(room?'<span class="hp20-note">'+tr('রুম','Room')+' · '+room+'</span>':'')
        +(p.archived?' <span class="hp20-note">'+tr('সাবেক সদস্য','Former resident')+'</span>':'')+'</div><span class="hp20-rent-badge '+cls+'">'+label+'</span></div>'
        + (record?'<dl class="hp20-rent-balances"><div><dt>'+tr('মোট ধার্য','Charged')+'</dt><dd>'+cash(x.charge)+'</dd></div>'
          +'<div><dt>'+tr('দিয়েছেন','Paid')+'</dt><dd>'+cash(x.paid)+'</dd></div>'
          +'<div><dt>'+ (x.credit?tr('বেশি জমা','Credit'):tr('বাকি','Due')) +'</dt><dd>'+cash(x.credit||x.outstanding)+'</dd></div></dl>':'<p class="hp20-note">'+tr('সাধারণ ভাড়া','Default rent')+' · '+cash(p.defaultRent)+'</p>')
        +(record?.memo?'<p class="hp20-note">'+esc(record.memo)+'</p>':'')
        +(oldDue?'<p class="hp20-note">'+tr('আগের মাসগুলোর বাকি','Outstanding from earlier months')+' · <strong>'+cash(oldDue)+'</strong></p>':'')
        +'<div class="hp20-actions">'+(record?btn('payment','পেমেন্ট লিখুন','Record payment',p.id,'hp20-rent-primary'):'')+btn('charge',record?'চার্জ দেখুন / বদলান':'ভাড়া বসান',record?'Edit charges':'Set rent',p.id)+'</div>'
        + (list.length?'<details data-rent-history="'+id+'"'+(openHistory.has(p.id)?' open':'')+'><summary>'+tr('পেমেন্টের তালিকা','Payment history')+' ('+list.length+')</summary><ul class="hp20-rent-payments">'+payments+'</ul></details>':'')+'</section>';
    }
    function peopleHTML(s) {
      const list=s.residents.map(p=>'<li><div><strong>'+esc(p.name)+'</strong> <span class="hp20-note">'+esc(p.room)
        +(p.archived?' · '+tr('সাবেক','Archived'):'')+'</span></div><div class="hp20-actions">'+btn('person','সম্পাদনা','Edit',p.id)
        +btn('archive',p.archived?'আবার সক্রিয় করুন':'সাবেক সদস্য করুন',p.archived?'Reactivate':'Archive',p.id)+'</div></li>').join('');
      return list?'<details class="hp20-card hp20-rent-manage" data-rent-people'+(showEditPeople?' open':'')+'><summary>'+tr('সদস্য পরিচালনা','Manage residents')+'</summary><ul class="hp20-rent-payments">'+list+'</ul></details>':'';
    }
    function noteFor(view, s) {
      const records=getMonth(s,view), all=rollup(records);
      const original=formatCash=>{
        const {charge,paid,outstanding,credit}=all;
        const lines=[t('মেসের হিসাব','Shared rent ledger')+' · '+localeMonth(view),
          [t('মোট ধার্য','Charged'),formatCash(charge),t('পাওয়া গেছে','Paid'),formatCash(paid),t('বাকি','Due'),formatCash(outstanding),t('বেশি জমা','Overpaid'),formatCash(credit)].join(' · '),''];
        for (const [id,c] of Object.entries(records)) {
          if (!allowedId(id)) continue;
          const x=total(c);
          lines.push([c.name, c.room, t('ধার্য','Charged')+' '+formatCash(x.charge), t('দিয়েছেন','Paid')+' '+formatCash(x.paid),t('বাকি','Due')+' '+formatCash(x.outstanding),t('বেশি জমা','Credit')+' '+formatCash(x.credit)].filter(Boolean).join(' · '));
        }
        return lines.join('\n');
      };
      return original(h=>String(ctx.money(h/100,'SAR')));
    }
    function render(focus=false) {
      for (const details of container.querySelectorAll('details[data-rent-history]')) {
        if (details.open) openHistory.add(details.dataset.rentHistory);
        else openHistory.delete(details.dataset.rentHistory);
      }
      if(revealPayment){openHistory.add(revealPayment);revealPayment='';}
      const peoplePanel=container.querySelector('[data-rent-people]');
      if (peoplePanel) showEditPeople=peoplePanel.open;
      const s=read();
      if(!s){container.innerHTML='<p class="hp20-note" role="alert">'+tr('মেসের ডেটা পড়া যায়নি; কোনো হিসাব বদলানো হয়নি।','Could not read the shared rent data. No records were changed.')+'</p>';return;}
      const records=getMonth(s,month), all=rollup(records);
      const visible=s.residents.filter(p=>!p.archived||lookup(records,p.id));
      container.innerHTML='<div class="hp20-rent"><header class="hp20-card hp20-rent-overview"><div class="hp20-rent-heading"><div>'
        +'<h3>'+tr('মাসের ভাড়া • SAR','Monthly rent • SAR')+'</h3><p class="hp20-note">'+tr('কে কত দিয়েছেন, মাস ধরে হিসাব মেলান। ব্যক্তিগত ওয়ালেট এখানে বদলাবে না।','Match each resident’s payments by month. This ledger does not change your personal wallets.')+'</p></div></div>'
        +'<div class="hp20-rent-month">'+btn('prev','আগের মাস','Previous month')+'<strong>'+esc(localeMonth(month))+'</strong>'+btn('next','পরের মাস','Next month')+'</div>'
        +'<div class="hp20-grid hp20-rent-stats">'+pill(tr('মোট ধার্য','Total charged'),all.charge)+pill(tr('পাওয়া গেছে','Total paid'),all.paid)
        +pill(tr('এই মাসের বাকি','Due this month'),all.outstanding)+pill(tr('বেশি জমা','Overpaid'),all.credit)+'</div>'
        +'<div class="hp20-actions">'+btn('person','সদস্য যোগ করুন','Add resident','','hp20-rent-primary')
        +(s.residents.some(x=>!x.archived)?btn('bulk','একসঙ্গে ভাড়া বসান','Set up monthly rent'):'')
        +(Object.keys(records).length?btn('summary',showCopy?'সারাংশ লুকান':'সারাংশ দেখুন',showCopy?'Hide statement':'Show statement'):'')+'</div></header>'
        +'<p class="hp20-note hp20-rent-status" role="status" data-rent-status'+(feedback?'':' hidden')+'>'+esc(feedback)+'</p>'
        +editorHTML(s,records)
        +(showCopy?'<section class="hp20-card"><h3>'+tr('কপি করার মতো মাসিক সারাংশ','Monthly statement to copy')+'</h3>'
          +'<textarea aria-label="'+tr('মাসিক সারাংশ','Monthly statement')+'" readonly rows="7">'+esc(noteFor(month,s))+'</textarea><div class="hp20-actions">'
          +btn('copy','সারাংশ কপি করুন','Copy statement')+'</div></section>':'')
        +(visible.length>2?'<label class="hp20-rent-field"><span>'+tr('নাম বা রুম দিয়ে খুঁজুন','Find by name or room')+'</span><input type="search" data-rent-search value="'+esc(search)+'"></label><p class="hp20-note" data-rent-not-found hidden>'+tr('এই নামে বা রুমে কোনো সদস্য নেই।','No residents match this name or room.')+'</p>':'')
        +'<div class="hp20-grid hp20-rent-list">'+(visible.length?visible.map(p=>card(p,lookup(records,p.id),priorDue(s,month,p.id))).join(''):
          '<section class="hp20-card"><h3>'+tr('এই মাসে কোনো সদস্য নেই','No residents this month')+'</h3><p class="hp20-note">'+tr('নাম ও রুম লিখে সদস্য যোগ করুন, তারপর ভাড়া বসান।','Add a resident with their name and room, then set their rent.')+'</p></section>')+'</div>'
        +peopleHTML(s)+'</div>';
      filter();
      if(focus) {
        const form=container.querySelector('[data-rent-form]');
        form?.scrollIntoView?.({block:'nearest'});
        form?.querySelector('input,select')?.focus?.({preventScroll:true});
      }
    }
    function filter(){
      const q=search.trim().toLowerCase();
      let count=0;
      for(const card of container.querySelectorAll('[data-rent-match]')){
        const show=!q||card.dataset.rentMatch.toLowerCase().includes(q);
        card.style.display=show?'':'none';
        if(show)count++;
      }
      const empty=container.querySelector('[data-rent-not-found]');
      if(empty)empty.hidden=Boolean(count);
    }
    container.addEventListener('input',ev=>{
      if(ev.target.matches('[data-rent-search]')) {search=ev.target.value;filter();}
    });
    container.addEventListener('submit', ev => {
      if (!ev.target.matches('[data-rent-form]')||!editor) return;
      ev.preventDefault();
      const form=ev.target, f=new FormData(form), s=read(), {kind,id,pid}=editor;
      if(!s)return render();
      if (kind==='person') {
        const name=short(f.get('name'),60), room=short(f.get('room'),30), rent=halalas(f.get('rent')||'0');
        if (!name||rent===null) return fail('নাম ও ভাড়ার সঠিক অঙ্ক দিন। সর্বোচ্চ দুই ঘর দশমিক।','Enter a name and valid rent, with at most two decimal places.');
        const existing=s.residents.find(p=>p.id===id);
        if(id&&!existing) return fail('সদস্যটি পাওয়া যায়নি।','Resident not found.');
        if (s.residents.some(x=>x.id!==id&&!x.archived&&x.name.toLowerCase()===name.toLowerCase()&&x.room.toLowerCase()===room.toLowerCase())) {
          return fail('এই রুমে একই নামে একজন সক্রিয় সদস্য আছেন। আলাদা করে চেনার জন্য নামের পাশে কিছু যোগ করুন।','An active resident with that name already uses this room. Add a distinguishing detail to the name.');
        }
        if(existing) Object.assign(existing,{name,room,defaultRent:rent});
        else {
          if(s.residents.length>=250) return fail('সদস্যের সীমা পূর্ণ।','Resident limit reached.');
          s.residents.push({id:freshId(ctx),name,room,defaultRent:rent,archived:false});
        }
        return save(s,'সদস্য সেভ হয়েছে।','Resident saved.');
      }
      if(kind==='bulk') {
        const room=short(f.get('room'),30), raw=String(f.get('split')??'').trim(), split=raw?halalas(raw):null;
        if(raw&&split===null) return fail('সঠিক SAR অঙ্ক দিন।','Enter a valid SAR amount.');
        const residents=s.residents.filter(p=>!p.archived&&(!room||p.room===room));
        const made=bootstrap(s,month,residents,split);
        if(!made) return fail('ভাড়া বসানোর মতো নতুন সক্রিয় সদস্য নেই।','No eligible active residents without a rent charge.');
        return save(s,'এই মাসের ভাড়া বসানো হয়েছে।','Monthly rent set up.');
      }
      if(kind==='charge') {
        const rent=halalas(f.get('rent')), extra=halalas(f.get('extra')||'0');
        if(rent===null||extra===null) return fail('ভাড়া ও অতিরিক্ত খরচের সঠিক অঙ্ক দিন।','Enter valid rent and additional charges.');
        const record=withCharge(s,month,id);
        if(!record) return fail('সদস্যটি পাওয়া যায়নি।','Resident not found.');
        const prev=total(record);
        if(prev.paid>0 && prev.charge!==rent+extra && !window.confirm(t('এই মাসে পেমেন্ট আছে। চার্জ বদলে নতুন বাকি হিসাব করবেন?','This month already has payments. Change the charges and recalculate the balance?')))return;
        Object.assign(record,{rent,extra,memo:short(f.get('memo'),100)});
        return save(s,'এই মাসের চার্জ সেভ হয়েছে।','Monthly charges saved.');
      }
      if(kind==='payment') {
        const record=lookup(getMonth(s,month),id), amount=halalas(f.get('amount')), date=String(f.get('date')||'');
        const method=String(f.get('method')||'');
        if(!record||amount===null||amount<=0||!dateValid(date)||date>now()||!METHODS.includes(method))
          return fail('শূন্যের বেশি অঙ্ক ও আজ বা আগের সঠিক তারিখ দিন।','Enter a positive amount and a valid date not in the future.');
        const old=pid?record.payments.find(x=>x.id===pid):null;
        if(pid&&!old) return fail('পেমেন্টটি পাওয়া যায়নি।','Payment not found.');
        if(!old && record.payments.length>=300)return fail('এই মাসে পেমেন্টের সীমা পূর্ণ।','Payment limit reached for this resident and month.');
        if(old&&!window.confirm(t('আগের পেমেন্টটি সংশোধন করবেন?','Update this recorded payment?')))return;
        const x=total(record);
        if(x.paid-(old?.amount||0)+amount>x.charge && !window.confirm(t('এই অঙ্কে ভাড়ার চেয়ে বেশি জমা হবে। ঠিক থাকলে সেভ করুন।','This would overpay the rent. Save it as a credit?'))) return;
        const item={id:old?.id||freshId(ctx),amount,date,method,note:short(f.get('note'),100)};
        if(old) Object.assign(old,item); else record.payments.push(item);
        revealPayment=id;
        return save(s,'পেমেন্ট সেভ হয়েছে। বাকি মিলিয়ে দেখুন।','Payment saved. Check the updated balance.');
      }
    });
    container.addEventListener('click', async (ev) => {
      const button=ev.target.closest?.('[data-rent-action]');
      if(!button||!container.contains(button)) return;
      const {rentAction:action,id='',pid=''}=button.dataset;
      feedback='';
      if(action==='prev'||action==='next'){
        const next=ctx.monthShift(month,action==='prev'?-1:1);
        if(monthValid(next||'')) month=next;
        editor=null;showCopy=false;openHistory.clear();render();return;
      }
      if(action==='cancel'){editor=null;render();return;}
      if(action==='summary'){showCopy=!showCopy;render();return;}
      if(action==='copy'){
        const input=container.querySelector('textarea[readonly]');
        if(!input)return;
        try {await navigator.clipboard.writeText(input.value);fail('সারাংশ কপি হয়েছে।','Statement copied.');}
        catch {input?.focus();input?.select();fail('লেখা বাছাই করা হয়েছে, ফোনের Copy চাপুন।','Text selected. Use your device’s Copy command.');} return;
      }
      if(action==='person'||action==='bulk'||action==='charge'||action==='payment'){
        editor={kind:action,id,pid};render(true);return;
      }
      const s=read();
      if(!s)return render();
      if(action==='fill-due'){
        const field=container.querySelector('[data-rent-form] input[name=amount]');
        const row=lookup(getMonth(s,month),id);
        if(field&&row){field.value=(total(row).outstanding/100).toFixed(2);field.focus();}
        return;
      }
      if(action==='archive') {
        const p=s.residents.find(x=>x.id===id);
        if(!p)return;
        if(!p.archived&&!window.confirm(t('সদস্যকে সাবেক করবেন? আগের চার্জ ও পেমেন্ট থাকবে।','Archive this resident? Existing charges and payments stay in the ledger.')))return;
        if(p.archived&&s.residents.some(r=>r.id!==id&&!r.archived&&r.name.toLowerCase()===p.name.toLowerCase()&&r.room.toLowerCase()===p.room.toLowerCase())) {
          return fail('এই নামে এই রুমে সক্রিয় সদস্য আছেন। আগে সাবেক সদস্যের নাম আলাদা করুন।','An active resident with that name is in this room. Give this resident a distinguishing name first.');
        }
        p.archived=!p.archived;
        return save(s,'সদস্যের অবস্থা বদলেছে।','Resident status updated.');
      }
      if(action==='delete-payment') {
        const c=lookup(getMonth(s,month),id);
        if(!c||!c.payments.some(q=>q.id===pid))return;
        if(!window.confirm(t('এই পেমেন্ট সরাবেন? বাকি নতুন করে হিসাব হবে।','Remove this payment? The outstanding balance will be recalculated.')))return;
        c.payments=c.payments.filter(q=>q.id!==pid);
        return save(s,'পেমেন্ট সরানো হয়েছে।','Payment removed.');
      }
    });
    render();
  }
  hub.register({id:'rent',title:['মেসের হিসাব','Shared rent'],summary:['রুমভাড়া, কিস্তি ও বাকি — নাম ধরে','Room rent, installments and balances by resident'],glyph:'⌂',noMonth:true,mount,validateStorage:(key,data)=>key===KEY&&validate(data)});
  window.HisabRent15=Object.freeze({key:KEY,validate});
  if (typeof module==='object' && module.exports) module.exports={halalas,monthValid,dateValid,total,rollup,eachShare,bootstrap,priorDue,blank,withCharge,validate};
})();
