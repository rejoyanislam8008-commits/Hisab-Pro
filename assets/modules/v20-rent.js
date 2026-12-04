/* Hisab Pro v2 • offline shared accommodation ledger. All monetary values are integer halalas. */
(() => {
  'use strict';
  const hub = window.Hisab15;
  if (!hub) return;

  const KEY = 'rent.v1';
  let requestedTab='month',paymentDraft=null;
  function openPaymentDraft(residentId,amount){
    if(!allowedId(residentId)||!isMoney(amount)||amount<=0)return false;
    const s=hub.db(KEY,null),today=hub.today?.()||window.HisabProAPI?.todayDate?.();
    const m=typeof today==='string'?today.slice(0,7):'';
    if(!monthValid(m)||!validate(s)||!s.residents.some(p=>p.id===residentId&&!p.archived)||!lookup(getMonth(s,m),residentId))return false;
    paymentDraft={residentId,amount,month:m};return openTab('month');
  }
  function openTab(tab) {
    if(!['month','members','invoices'].includes(tab))return false;
    requestedTab=tab;
    if(window.location?.hash==='#hisab-015-rent')hub.paint?.();
    else hub.open?.('rent');
    return true;
  }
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
  function planSplit(s, month, ids, enteredTotal, mode, custom) {
    if (!monthValid(month)) return {ok:false,reason:'month'};
    if (!Array.isArray(ids) || !ids.length) return {ok:false,reason:'selection'};
    if (new Set(ids).size!==ids.length || ids.some(id=>!allowedId(id))) return {ok:false,reason:'residents'};
    if (!['equal','custom','default'].includes(mode)) return {ok:false,reason:'mode'};
    const picked=new Set(ids), residents=s.residents.filter(p=>!p.archived&&picked.has(p.id));
    if (residents.length!==ids.length) return {ok:false,reason:'residents'};
    const specified=mode==='default'?null:halalas(enteredTotal);
    if (mode!=='default'&&specified===null) return {ok:false,reason:'total'};
    const equal=mode==='equal'?eachShare(specified,residents.length):[];
    const existing=getMonth(s,month);
    const rows=residents.map((p,i)=>{
      const was=lookup(existing,p.id), amount=mode==='equal'?equal[i]:mode==='custom'?halalas(lookup(custom,p.id)):p.defaultRent;
      return {id:p.id,name:was?.name||p.name,room:was?.room??p.room,amount,oldRent:was?.rent??null,extra:was?.extra||0,paid:total(was).paid};
    });
    const allocated=rows.reduce((a,r)=>a+(r.amount??0),0), target=specified??allocated;
    const missing=rows.some(r=>r.amount===null);
    return {ok:!missing&&allocated===target,reason:missing?'amount':allocated!==target?'mismatch':'',
      rows,allocated,target,difference:target-allocated,changes:rows.filter(r=>r.oldRent!==null&&r.oldRent!==r.amount).length};
  }
  function applySplit(s, month, ids, enteredTotal, mode, custom) {
    const plan=planSplit(s,month,ids,enteredTotal,mode,custom);
    if (!plan.ok) return plan;
    const rows=s.ledger[month] ||= {};
    for(const row of plan.rows){
      const existing=lookup(rows,row.id);
      if(existing) existing.rent=row.amount;
      else {
        const resident=s.residents.find(p=>p.id===row.id);
        rows[row.id]={...defaultCharge(resident),rent:row.amount};
      }
    }
    return plan;
  }
  function summaryFor(s, month) {
    if(!monthValid(month)||!validate(s))return null;
    const current=getMonth(s,month), get=rollup(current);
    const previous=Object.entries(s.ledger).reduce((n,[key,records])=>key<month?n+rollup(records).outstanding:n,0);
    return Object.freeze({month,currency:'SAR',charged:get.charge/100,paid:get.paid/100,outstanding:get.outstanding/100,
      credit:get.credit/100,priorOutstanding:previous/100,activeResidents:s.residents.filter(x=>!x.archived).length,
      assignedResidents:Object.keys(current).length});
  }
  function summary(month) {
    try {
      if (month===undefined) {
        const selected=new Intl.DateTimeFormat('en',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit'}).formatToParts(new Date());
        month=selected.find(p=>p.type==='year').value+'-'+selected.find(p=>p.type==='month').value;
      }
      return summaryFor(hub.db(KEY,blank()),month);
    } catch {return null;}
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
  function phoneOf(raw) {
    const text=digits(raw);
    if(!text)return '';
    if(!/^\+?[0-9][0-9 .()\-]*$/.test(text))return null;
    const cleaned=(text.startsWith('+')?'+':'')+text.replace(/\D/g,'');
    return /^\+?\d{7,15}$/.test(cleaned)?cleaned:null;
  }
  function duplicateResident(a,b) {
    if(a.phone&&b.phone&&a.phone===b.phone)return true;
    return Boolean(a.name&&b.name&&a.name.toLowerCase()===b.name.toLowerCase()&&a.room.toLowerCase()===b.room.toLowerCase());
  }
  const invoiceTotals = (o) => ['charge','paid','outstanding','credit'].every(key=>Number.isSafeInteger(o[key])&&o[key]>=0&&o[key]<=300000000000)
    && o.outstanding===Math.max(0,o.charge-o.paid)&&o.credit===Math.max(0,o.paid-o.charge);
  function createInvoice(s, month, residentId, date, invoiceId) {
    if(!monthValid(month)||!dateValid(date)||!allowedId(residentId)||!allowedId(invoiceId))return {error:'invalid'};
    const record=lookup(getMonth(s,month),residentId);
    if(!record||!s.residents.some(p=>p.id===residentId))return {error:'missing'};
    const math=total(record), history=s.invoices||[];
    const entry={id:invoiceId,code:'MESS-'+month.replace('-','')+'-'+invoiceId.slice(-12).toUpperCase(),
      residentId,month,issuedOn:date,name:record.name,room:record.room,...math};
    const same=history.find(x=>x.residentId===residentId&&x.month===month&&x.name===entry.name&&x.room===entry.room
      &&x.charge===entry.charge&&x.paid===entry.paid);
    if(same)return {invoice:same,existing:true};
    if(history.length>=600)return {error:'limit'};
    if(history.some(x=>x.id===invoiceId||x.code===entry.code))return {error:'identity'};
    s.invoices=[...history,entry];
    return {invoice:entry,existing:false};
  }
  function validate(s) {
    if(!dataObject(s)||s.v!==1||!Array.isArray(s.residents)||s.residents.length>250||!dataObject(s.ledger))return false;
    const residentIds=new Set();
    for(const r of s.residents){
      if(!dataObject(r)||!allowedId(r.id)||residentIds.has(r.id)||!stringLimit(r.name,60)||(!r.name.trim()&&!r.phone)||
         (r.phone!==undefined&&(typeof r.phone!=='string'||phoneOf(r.phone)!==r.phone))||
         !stringLimit(r.room,30)||!isMoney(r.defaultRent)||typeof r.archived!=='boolean')return false;
      residentIds.add(r.id);
    }
    for(const [month,map] of Object.entries(s.ledger)){
      if(!monthValid(month)||!dataObject(map))return false;
      for(const [id,c] of Object.entries(map)){
        if(!allowedId(id)||!residentIds.has(id)||!dataObject(c)||!stringLimit(c.name,60)||!stringLimit(c.room,30)||
           !isMoney(c.rent)||!isMoney(c.extra)||!stringLimit(c.memo,100)||!Array.isArray(c.payments)||c.payments.length>300)return false;
        const ids=new Set();
        for(const p of c.payments){
          if(!dataObject(p)||!allowedId(p.id)||ids.has(p.id)||!isMoney(p.amount)||p.amount===0||typeof p.date!=='string'||
             !dateValid(p.date)||!METHODS.includes(p.method)||!stringLimit(p.note,100))return false;
          ids.add(p.id);
        }
      }
    }
    if(s.invoices!==undefined){
      if(!Array.isArray(s.invoices)||s.invoices.length>600)return false;
      const keys=new Set(), codes=new Set();
      for(const v of s.invoices){
        if(!dataObject(v)||!allowedId(v.id)||keys.has(v.id)||!residentIds.has(v.residentId)||!monthValid(v.month)||
           !dateValid(v.issuedOn)||!stringLimit(v.name,60)||!stringLimit(v.room,30)||!invoiceTotals(v)||
           typeof v.code!=='string'||v.code!=='MESS-'+v.month.replace('-','')+'-'+v.id.slice(-12).toUpperCase()||codes.has(v.code))return false;
        keys.add(v.id);codes.add(v.code);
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
    const moneyText = h => String(ctx.money(h/100,'SAR'));
    const cash = h => esc(moneyText(h));
    const displayName=(name,id)=>name?.trim()||t('সদস্য','Resident')+' #'+id.slice(-8).toUpperCase();
    const dateTitle=date=>{
      try{return new Intl.DateTimeFormat(t('bn-BD','en-GB'),{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));}
      catch{return date;}
    };
    const openHistory = new Set();
    let month = monthValid(ctx.month || '') ? ctx.month : now().slice(0,7);
    let editor = null, splitDraft = null, feedback = '', showCopy = false, activeTab = requestedTab, revealPayment = '', search = '';
    requestedTab='month';
    let prepared=paymentDraft;paymentDraft=null;
    if(prepared){month=prepared.month;editor={kind:'payment',id:prepared.residentId,pid:''};}
    const invoicePanels=new Set();
    let editorTrigger=null;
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
      focusRentTrigger();
      return true;
    };
    function fail(bn,en) {
      feedback=t(bn,en);
      const box=(editor&&container.querySelector('[data-rent-form-message]'))||container.querySelector('[data-rent-status]');
      if (box) {box.textContent=feedback; box.hidden=false;}
    }
    function focusRentTrigger() {
      if(!editorTrigger)return;
      const origin=editorTrigger;editorTrigger=null;
      const buttons=[...container.querySelectorAll('button[data-rent-action]')];
      const find=(action,id,pid='')=>buttons.find(b=>b.dataset.rentAction===action&&(b.dataset.id||'')===id&&(b.dataset.pid||'')===pid);
      const target=find(origin.action,origin.id,origin.pid)
        || (origin.action==='charge'?find('payment',origin.id):null)
        || find('person','');
      target?.scrollIntoView?.({block:'nearest'});
      target?.focus?.();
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
    const pill=(label,v,kind='')=>'<div class="hp20-card hp20-rent-stat '+kind+'"><span>'+label+'</span><strong>'+cash(v)+'</strong></div>';
    const metric=(label,v,kind='')=>'<div class="'+kind+'"><dt>'+label+'</dt><dd>'+cash(v)+'</dd></div>';
    function monthButton(action,bn,en,glyph) {
      const label=tr(bn,en);
      return '<button type="button" data-rent-action="'+action+'" aria-label="'+label+'" aria-describedby="hp20-rent-current-month" title="'+label+'"><span aria-hidden="true">'+glyph+'</span></button>';
    }
    function shownMembers(s) {
      return s.residents.filter(p=>!p.archived&&(!splitDraft.room||p.room===splitDraft.room));
    }
    function readPlan(s) {
      return planSplit(s,month,[...splitDraft.selected],splitDraft.amount,splitDraft.mode,splitDraft.custom);
    }
    function planNotice(plan) {
      if(plan.ok)return tr('ভাগ মিলে গেছে। সেভ করলে শুধু বাছাই করা সদস্যদের এই মাসের ভাড়া বদলাবে।','The split matches. Saving updates this month’s rent for selected residents only.');
      switch(plan.reason) {
        case 'selection':return tr('অন্তত একজন সদস্য বাছাই করুন।','Pick at least one resident.');
        case 'residents':return tr('সদস্য তালিকা বদলেছে। ভাগের ফর্ম খুলে আবার বাছাই করুন।','The resident list changed. Reopen the split and select members again.');
        case 'total':return tr('মোট ভাড়া লিখুন। দশমিকের পরে সর্বোচ্চ দুই ঘর দিতে পারবেন।','Enter the total rent with up to two decimal places.');
        case 'amount':return tr('প্রত্যেক বাছাই করা সদস্যের সঠিক অঙ্ক লিখুন।','Enter a valid amount for every selected resident.');
        case 'mismatch':return plan.difference>0
          ? tr('এখনও ভাগ করা বাকি','Still to allocate')+' · '+cash(plan.difference)
          : tr('মোটের চেয়ে বেশি ভাগ হয়েছে','Allocated above the total')+' · '+cash(-plan.difference);
        default:return tr('ভাগের তথ্য আবার দেখুন।','Check the split details.');
      }
    }
    function previewHTML(plan) {
      const lines=(plan.rows||[]).map(row=>'<li><span>'+esc(displayName(row.name,row.id))+(row.room?' <small>'+esc(row.room)+'</small>':'')
        +'</span><strong>'+(row.amount===null?'—':cash(row.amount))+'</strong></li>').join('');
      const math=plan.rows?'<div class="hp20-rent-split-totals"><span>'+tr('মোট ভাড়া','Total rent')+' <strong>'+cash(plan.target)
        +'</strong></span><span>'+tr('ভাগ হয়েছে','Allocated')+' <strong>'+cash(plan.allocated)+'</strong></span></div>':'';
      return '<h4>'+tr('সেভের আগে দেখুন','Preview before saving')+'</h4>'+math+(lines?'<ul class="hp20-rent-split-preview">'+lines+'</ul>':'')
        +(plan.changes?'<p class="hp20-note">'+esc(plan.changes)+' '+tr('জনের সেভ করা ভাড়ার অঙ্ক বদলাবে। আগের পেমেন্ট ও অন্য চার্জ থাকবে।','existing rent amounts will change. Payments and other charges stay in place.')+'</p>':'')
        +'<p class="hp20-note '+(plan.ok?'hp20-rent-split-ok':'')+'" role="status">'+planNotice(plan)+'</p>';
    }
    function splitHTML(s,records) {
      if(!splitDraft)return '';
      const draft=splitDraft, rooms=[...new Set(s.residents.filter(x=>!x.archived).map(x=>x.room).filter(Boolean))];
      const eligible=shownMembers(s);
      const labels={equal:['সমান ভাগ','Equal split'],custom:['নিজে অঙ্ক দিন','Custom amounts'],default:['সেভ করা ভাড়া','Saved defaults']};
      const selected=s.residents.filter(x=>!x.archived&&draft.selected.has(x.id));
      const roomPicker=rooms.length?'<label class="hp20-rent-field"><span>'+tr('দেখানোর রুম','Show room')+'</span><select data-rent-split-room id="hp20-rent-split-room"><option value="">'+tr('সব রুম','All rooms')+'</option>'
        +rooms.map(room=>'<option value="'+esc(room)+'"'+(room===draft.room?' selected':'')+'>'+esc(room)+'</option>').join('')+'</select></label>':'';
      return '<div class="hp20-rent-split"><fieldset><legend>'+tr('১. সদস্য বাছাই','1. Select residents')+'</legend>'
        +'<div class="hp20-actions">'+btn('split-pick','দেখানো সবাই','Select visible')+btn('split-clear','সব বাদ দিন','Clear selection')+'</div>'+roomPicker
        +'<p class="hp20-note">'+esc(selected.length)+' '+tr('জন বাছাই করা হয়েছে','selected')+'</p>'
        +'<div class="hp20-rent-split-people">'+eligible.map(p=>'<label class="hp20-rent-split-person"><input id="hp20-rent-split-person-'+esc(p.id)
          +'" type="checkbox" data-rent-split-member value="'+esc(p.id)+'"'+(draft.selected.has(p.id)?' checked':'')+'>'
          +'<span><strong>'+esc(displayName(p.name,p.id))+'</strong>'+(p.room?'<small> · '+esc(p.room)+'</small>':'')
          +(lookup(records,p.id)?'<small> · '+tr('ভাড়া বসানো আছে','Rent already set')+'</small>':'')+'</span></label>').join('')+'</div></fieldset>'
        +'<fieldset><legend>'+tr('২. মোট ভাড়া ও ভাগের পদ্ধতি','2. Rent total and split method')+'</legend>'
        +'<div class="hp20-rent-split-modes">'+Object.entries(labels).map(([mode,label])=>'<label><input type="radio" name="rent-split-mode" id="hp20-rent-split-'
          +mode+'" value="'+mode+'" data-rent-split-mode'+(mode===draft.mode?' checked':'')+'> '+tr(...label)+'</label>').join('')+'</div>'
        +(draft.mode!=='default'?field(tr('ভাগ করার মোট ভাড়া (SAR)','Total rent to split (SAR)'),'split-total',draft.amount,'text','data-rent-split-total inputmode="decimal" autocomplete="off" maxlength="12" placeholder="0.00"'): 
        '<p class="hp20-note">'+tr('বাছাই করা সদস্যদের সেভ করা সাধারণ ভাড়া বসবে।','The selected residents’ saved default rent will be used.')+'</p>')
        +(draft.mode==='custom'?'<div class="hp20-grid hp20-rent-split-amounts">'+selected.map(p=>field(esc(displayName(p.name,p.id)), 'custom-'+p.id,lookup(draft.custom,p.id)||'','text',
          'data-rent-split-custom="'+esc(p.id)+'" inputmode="decimal" autocomplete="off" maxlength="12" placeholder="0.00"')).join('')+'</div>':'')
        +'</fieldset><section data-rent-preview>'+previewHTML(readPlan(s))+'</section></div>';
    }
    function updateSplitPreview() {
      if(editor?.kind!=='bulk'||!splitDraft)return;
      const s=read(), preview=container.querySelector('[data-rent-preview]');
      if(!s||!preview)return;
      const plan=readPlan(s), commit=container.querySelector('[data-rent-split-save]');
      preview.innerHTML=previewHTML(plan);
      if(commit)commit.disabled=!plan.ok;
    }
    function splitRender(focusId) {
      const offset=container.querySelector('.hp20-rent-editor-body')?.scrollTop||0;
      render();
      const body=container.querySelector('.hp20-rent-editor-body');
      if(body)body.scrollTop=offset;
      if(focusId&&/^hp20-rent-split-[A-Za-z0-9_-]+$/.test(focusId))container.querySelector('#'+focusId)?.focus?.({preventScroll:true});
    }
    function editorHTML(s, records) {
      if (!editor) return '';
      const {kind,id,pid} = editor;
      const p=s.residents.find(r=>r.id===id), record=lookup(records,id);
      let fields='', title='';
      if (kind==='person') {
        title=id ? tr('সদস্য সম্পাদনা','Edit resident') : tr('সদস্য যোগ করুন','Add resident');
        fields=field(tr('নাম (ঐচ্ছিক)','Name (optional)'),'name',p?.name,'text','maxlength="60" autocomplete="off"')
          +field(tr('ফোন নম্বর (ঐচ্ছিক)','Phone number (optional)'),'phone',p?.phone,'tel','maxlength="30" autocomplete="off" placeholder="+966..."')
          +'<p class="hp20-note">'+tr('নাম বা ফোনের অন্তত একটি দিন। ফোন নম্বর শেয়ার করা ইনভয়েসে যাবে না।','Enter at least a name or phone. The phone number is not included in shared invoices.')+'</p>'
          +field(tr('রুম নম্বর / নাম (ঐচ্ছিক)','Room number or name (optional)'),'room',p?.room,'text','maxlength="30" autocomplete="off"')
          +amountInput('সাধারণ মাসিক ভাড়া (SAR)','Default monthly rent (SAR)','rent',p ? (p.defaultRent/100).toFixed(2) : '');
      } else if (kind==='charge' && p) {
        title=tr('মাসের ভাড়া ও খরচ','Monthly rent & charges')+' · '+esc(displayName(record?.name??p.name,p.id));
        fields=amountInput('এই মাসের ভাড়া (SAR)','Rent this month (SAR)','rent',((record?.rent??p.defaultRent)/100).toFixed(2),true)
          +amountInput('বিদ্যুৎ / পানি / অন্য ভাগ (SAR)','Utilities / other share (SAR)','extra',record?.extra?(record.extra/100).toFixed(2):'')
          +field(tr('চার্জের নোট (ঐচ্ছিক)','Charge note (optional)'),'memo',record?.memo,'text','maxlength="100" autocomplete="off"');
      } else if (kind==='payment' && p && record) {
        const old=record.payments.find(q=>q.id===pid);
        title=(old?tr('পেমেন্ট সম্পাদনা','Edit payment'):tr('পেমেন্ট লিখুন','Record payment'))+' · '+esc(displayName(record.name,p.id));
        fields=amountInput('কত দিয়েছেন (SAR)','Amount received (SAR)','amount',old?(old.amount/100).toFixed(2):prepared?.residentId===id?(prepared.amount/100).toFixed(2):'',true)
          +(!old&&total(record).outstanding>0?'<div class="hp20-actions">'+btn('fill-due','বাকি পুরো অঙ্ক বসান','Use full amount due',id)+'</div>':'')
          +field(tr('দেওয়ার তারিখ','Date paid'),'date',old?.date||now(),'date','required')
          +'<label class="hp20-rent-field"><span>'+tr('পেমেন্টের মাধ্যম','Payment method')+'</span><select name="method">'
          +METHODS.map(m=>'<option value="'+m+'"'+(m===(old?.method||'cash')?' selected':'')+'>'+esc(methodName(m))+'</option>').join('')+'</select></label>'
          +field(tr('নোট / রেফারেন্স (ঐচ্ছিক)','Note / reference (optional)'),'note',old?.note,'text','maxlength="100" autocomplete="off"')
          +'<p class="hp20-note">'+tr('পেমেন্টটি উপরে দেখানো ভাড়ার মাসেই যোগ হবে, দেওয়ার তারিখ আলাদা হলেও।','This payment applies to the rent month above, even if the actual date paid is in another month.')+'</p>';
      } else if (kind==='bulk') {
        title=tr('মাসের ভাড়া ভাগ করুন','Split monthly rent');
        fields=splitHTML(s,records);
      }
      if (!fields) return '';
      const submitLabel={
        person:['সদস্য সেভ করুন','Save resident'],charge:['মাসের ভাড়া সেভ করুন','Save monthly rent'],
        payment:['ভাড়ার জমা সেভ করুন','Save rent payment'],bulk:['ভাড়ার ভাগ সেভ করুন','Save rent split']
      }[kind];
      return '<form data-rent-form class="hp20-card hp20-rent-editor" aria-labelledby="hp20-rent-editor-title">'
        +'<header><h3 id="hp20-rent-editor-title" tabindex="-1">'+title+'</h3><p class="hp20-note">'+esc(localeMonth(month))+'</p></header>'
        +'<div class="hp20-rent-editor-body"><div class="hp20-grid hp20-rent-fields">'+fields+'</div></div>'
        +'<p class="hp20-note hp20-rent-form-message" role="alert" data-rent-form-message hidden></p>'
        +'<div class="hp20-actions hp20-rent-submitbar">'
        +'<button type="submit" class="hp20-rent-primary"'+(kind==='bulk'?' data-rent-split-save'+(readPlan(s).ok?'':' disabled'):'')+'>'+tr(...submitLabel)+'</button>'+btn('cancel','বাতিল','Cancel')+'</div></form>';
    }
    function card(p, record, oldDue, monthText, s) {
      const id=esc(p.id), x=total(record);
      const name=esc(displayName(record?.name??p.name,p.id)), room=esc(record?.room??p.room);
      const label=!record?tr('এই মাসের ভাড়া বসানো হয়নি','Rent not set for this month'):x.outstanding?tr('বাকি আছে','Payment due'):x.credit?tr('বেশি জমা','Overpaid'):tr('মিলেছে','Settled');
      const cls=!record?'unprepared':x.outstanding?'due':x.credit?'credit':'settled';
      const list=record?.payments || [];
      const payments=list.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(q=>'<li><div class="hp20-rent-line"><strong>'+cash(q.amount)+'</strong> <span>'+esc(q.date)+' · '+esc(methodName(q.method))+'</span>'
        +(q.note?'<p class="hp20-note">'+esc(q.note)+'</p>':'')+'</div><div class="hp20-actions">'
        +'<button type="button" data-rent-action="payment" data-id="'+id+'" data-pid="'+esc(q.id)+'">'+tr('সম্পাদনা','Edit')+'</button>'
        +'<button type="button" data-rent-action="delete-payment" data-id="'+id+'" data-pid="'+esc(q.id)+'">'+tr('মুছুন','Remove')+'</button></div></li>').join('');
      return '<section class="hp20-card hp20-rent-person" data-rent-match="'+esc(displayName(record?.name??p.name,p.id)+' '+(record?.room??p.room))+'"><div class="hp20-rent-person-head"><div><h3>'+name+'</h3>'
        +(room?'<span class="hp20-note">'+tr('রুম','Room')+' · '+room+'</span>':'')
        +(p.archived?' <span class="hp20-note">'+tr('সাবেক সদস্য','Former resident')+'</span>':'')+'</div><span class="hp20-rent-badge '+cls+'">'+label+'</span></div>'
        + (record?'<dl class="hp20-rent-balances" aria-label="'+tr('মাসের হিসাব','Rent for')+' · '+esc(monthText)+'">'
          +metric(tr('মাসের পাওনা','Charged'),x.charge)
          +metric(tr('দিয়েছেন','Paid'),x.paid,'hp20-rent-paid-value')
          +metric(tr('বাকি','Due'),x.outstanding,x.outstanding?'hp20-rent-due-value':'')+'</dl>'
          +(x.credit?'<p class="hp20-rent-credit-line"><span>'+tr('এই মাসে বেশি জমা','Overpaid this month')+'</span><strong>'+cash(x.credit)+'</strong></p>':'')
          :'<p class="hp20-note">'+tr('সাধারণ ভাড়া, এই মাসে ধার্য নয়','Default rent, not yet charged this month')+' · '+cash(p.defaultRent)+'</p>')
        +(record?.memo?'<p class="hp20-note">'+esc(record.memo)+'</p>':'')
        +(oldDue?'<p class="hp20-note hp20-rent-arrears">'+tr('আগের মাসের আলাদা বাকি','Earlier months’ outstanding balance')+' · <strong>'+cash(oldDue)+'</strong></p>':'')
        +'<div class="hp20-actions hp20-rent-next-action">'+(record
          ?btn('payment','ভাড়ার টাকা জমা লিখুন','Record rent payment',p.id,'hp20-rent-primary')
          :btn('charge','এই মাসের ভাড়া বসান','Set rent for this month',p.id,'hp20-rent-primary'))+'</div>'
        + (record?'<details class="hp20-rent-card-options" data-rent-history="'+id+'"'+(openHistory.has(p.id)?' open':'')+'><summary>'
          +tr('পেমেন্টের তালিকা ও অন্যান্য কাজ','Payment history and other actions')+' ('+list.length+')</summary>'
          +'<div class="hp20-actions hp20-rent-statement-actions">'+btn('charge','ভাড়া বা অতিরিক্ত বিল বদলান','Edit rent or shared charges',p.id)+'</div>'
          +(list.length?'<ul class="hp20-rent-payments">'+payments+'</ul>':'<p class="hp20-note">'+tr('এই মাসের পেমেন্ট নেই।','No payments for this month.')+'</p>')
          +'<div class="hp20-actions hp20-rent-statement-actions">'+btn('invoice-generate','এই মাসের ইনভয়েস বানান','Create this month’s invoice',p.id)
          +(printReady()?btn('print-resident','এই সদস্যের হিসাব প্রিন্ট / PDF','Print this resident’s statement',p.id):'')+'</div>'
          +invoiceList(s,p.id,month)
          +'</details>':'')+'</section>';
    }
    function invoiceList(s, memberId, selectedMonth=''){
      const entries=(s.invoices||[]).filter(v=>v.residentId===memberId&&(!selectedMonth||v.month===selectedMonth)).slice().reverse();
      if(!entries.length)return '';
      const scope=(selectedMonth?'month-':'all-')+memberId;
      return '<details class="hp20-rent-invoices" data-rent-invoices="'+esc(scope)+'"'+(invoicePanels.has(scope)?' open':'')+'><summary>'
        +tr('ইনভয়েসের ইতিহাস','Invoice history')+' ('+entries.length+')</summary><ul class="hp20-rent-payments">'
        +entries.map(v=>'<li><div><strong>'+esc(v.code)+'</strong> <span class="hp20-note">'+esc(localeMonth(v.month))+' · '+esc(dateTitle(v.issuedOn))
          +'</span></div><p class="hp20-note">'+tr('বাকি','Due')+' · '+cash(v.outstanding)+'</p>'+
          '<div class="hp20-actions hp20-rent-invoice-actions"><button type="button" data-rent-action="invoice-share" data-id="'+esc(memberId)
          +'" data-pid="'+esc(v.id)+'">'+tr('ইনভয়েস দেখুন / শেয়ার করুন','View / share PDF')+'</button></div></li>').join('')+'</ul></details>';
    }
    function peopleHTML(s,msg){
      const ordered=s.residents.slice().sort((a,b)=>Number(a.archived)-Number(b.archived));
      return '<section class="hp20-card hp20-rent-people" data-rent-people><div class="hp20-rent-person-head"><div><h3>'
        +tr('মেসের সদস্যরা','Mess residents')+'</h3><p class="hp20-note">'+tr('কার নামে ভাড়া রাখবেন, আগে তাকে সদস্য হিসেবে যোগ করুন। নাম বা ফোন দিলেই হবে।','Add the people whose rent you want to track. A name or phone number is enough to start.')+'</p></div>'
        +'<div class="hp20-actions">'+btn('person','সদস্য যোগ করুন','Add resident','','hp20-rent-primary')+'</div></div>'
        +msg+editorHTML(s,getMonth(s,month))+'</section>'
        +(ordered.length?'<div class="hp20-grid hp20-rent-list">'+ordered.map(p=>'<section class="hp20-card hp20-rent-person"><div class="hp20-rent-person-head"><div><h3>'
          +esc(displayName(p.name,p.id))+'</h3><p class="hp20-note">'+[p.room,p.phone,p.archived?t('সাবেক','Archived'):''].filter(Boolean).map(esc).join(' · ')+'</p></div></div>'
          +'<div class="hp20-actions hp20-rent-next-action">'+btn('person','সদস্যের তথ্য বদলান','Edit resident details',p.id,'hp20-rent-primary')+'</div>'
          +'<details class="hp20-rent-card-options"><summary>'+tr('সদস্য রাখুন বা সরান','Membership options')+'</summary><div class="hp20-actions">'
          +btn('archive',p.archived?'সক্রিয় সদস্যে ফেরান':'সক্রিয় তালিকা থেকে সরান',p.archived?'Return to active residents':'Remove from active residents',p.id)+'</div></details>'
          +invoiceList(s,p.id)+'</section>').join('')+'</div>':'');
    }
    function historyHTML(s){
      const people=s.residents.filter(p=>(s.invoices||[]).some(i=>i.residentId===p.id));
      return '<section class="hp20-card"><h3>'+tr('সেভ করা ইনভয়েস','Saved invoices')+'</h3>'
        +'<p class="hp20-note">'+tr(people.length?'ইনভয়েসে তৈরির সময়ের অঙ্ক থাকে। নতুন অঙ্কের জন্য মাসের হিসাব খুলুন।':'ইনভয়েস করতে মাসের হিসাব খুলুন, একজন সদস্যের পেমেন্টের তালিকা ও অন্যান্য কাজ খুলে ইনভয়েস বানান।',
          people.length?'Invoices keep the amounts as issued. For updated amounts, open the monthly ledger.':'To make an invoice, open the monthly ledger, expand a resident’s payment history and other actions, then choose Create invoice.')+'</p>'
        +'<div class="hp20-actions">'+btn('tab-month','মাসের হিসাবে যান','Go to monthly ledger')+'</div></section>'
        +(people.length?'<div class="hp20-grid hp20-rent-list">'+people.map(p=>'<section class="hp20-card hp20-rent-person"><h3>'
          +esc(displayName(p.name,p.id))+'</h3>'+invoiceList(s,p.id)+'</section>').join('')+'</div>'
          :'<p class="hp20-note">'+tr('এখনও কোনো ইনভয়েস তৈরি হয়নি।','No invoices have been generated yet.')+'</p>');
    }
    function invoiceFor(v) {
      const labels=[t('নাম','Resident'),t('রুম','Room'),t('মোট ধার্য','Charged'),t('পরিশোধ','Paid'),t('বাকি','Due'),t('বেশি জমা','Overpaid')];
      return {kind:'invoice',accent:'rent',title:t('মেসের ভাড়ার ইনভয়েস','Shared rent invoice'),
        context:[v.code,localeMonth(v.month),t('ইস্যুর তারিখ','Issued')+' · '+dateTitle(v.issuedOn),'SAR'],
        sections:[{title:t('সদস্যের হিসাব','Resident totals'),columns:[t('বিবরণ','Item'),t('পরিমাণ / তথ্য','Amount / details')],
          rows:[[labels[0],displayName(v.name,v.residentId)],[labels[1],v.room||'—'],...['charge','paid','outstanding','credit'].map((k,i)=>[labels[i+2],moneyText(v[k])])]}]};
    }
    function statementFor(view, s, residentId='') {
      const records=getMonth(s,view);
      if(residentId&&!lookup(records,residentId))return null;
      const entries=Object.entries(records).filter(([id])=>allowedId(id)&&(!residentId||residentId===id));
      const amount=residentId?total(entries[0][1]):rollup(records);
      const labels=[t('মোট ধার্য','Charged'),t('দিয়েছেন','Paid'),t('বাকি','Due'),t('বেশি জমা','Overpaid')];
      const keys=['charge','paid','outstanding','credit'];
      const values=x=>keys.map(k=>moneyText(x[k]));
      return {
        title:residentId?t('সদস্যের মাসিক ভাড়ার বিবরণ','Resident rent statement'):t('মেসের মাসিক হিসাব','Shared rent statement'),
        context:[localeMonth(view),t('ভাড়ার যে মাসে টাকা ধরা হয়েছে, সেই মাসের হিসাব · SAR','Totals belong to the selected rent month · SAR')],
        sections:[
          {title:residentId?t('সদস্যের মোট','Resident’s totals'):t('মাসিক মোট','Month totals'),columns:[t('বিবরণ','Item'),t('পরিমাণ','Amount')],
            rows:labels.map((l,i)=>[l,values(amount)[i]])},
          {title:residentId?t('সদস্যের বিবরণ','Resident details'):t('সদস্যদের হিসাব','Resident totals'),columns:[t('নাম','Resident'),t('রুম','Room'),...labels],
            rows:entries.map(([id,c])=>[displayName(c.name,id),c.room||'—',...values(total(c))])}
        ]
      };
    }
    function noteFor(view,s) {
      const statement=statementFor(view,s), [overall,people]=statement.sections;
      if(!people.rows.length)return '';
      const header=[statement.title+' · '+statement.context[0],overall.rows.map(([name,value])=>name+' '+value).join(' · '),''];
      const rows=people.rows.map(([name,room,...amounts])=>[name,room==='—'?'':room,
        ...amounts.map((value,i)=>people.columns[i+2]+' '+value)].filter(Boolean).join(' · '));
      return header.concat(rows).join('\n');
    }
    function printReady() {return typeof window.HisabPrint19?.open==='function';}
    function render(focus=false) {
      for (const details of container.querySelectorAll('details[data-rent-history]')) {
        if (details.open) openHistory.add(details.dataset.rentHistory);
        else openHistory.delete(details.dataset.rentHistory);
      }
      if(revealPayment){openHistory.add(revealPayment);revealPayment='';}
      for(const panel of container.querySelectorAll('details[data-rent-invoices]')){
        if(panel.open)invoicePanels.add(panel.dataset.rentInvoices);else invoicePanels.delete(panel.dataset.rentInvoices);
      }
      const s=read();
      if(!s){container.innerHTML='<p class="hp20-note" role="alert">'+tr('মেসের ডেটা পড়া যায়নি; কোনো হিসাব বদলানো হয়নি।','Could not read the shared rent data. No records were changed.')+'</p>';return;}
      const records=getMonth(s,month), all=rollup(records), monthText=localeMonth(month);
      const visible=s.residents.filter(p=>!p.archived||lookup(records,p.id));
      const active=s.residents.filter(p=>!p.archived), assigned=Object.keys(records).length;
      const openAmounts=active.filter(p=>!lookup(records,p.id)).length;
      const guide=!active.length
        ?tr('প্রথমে একজন সদস্য যোগ করুন। তারপর ভাড়া বসিয়ে, টাকা পাওয়ার পর জমা লিখুন।','Start by adding a resident. Then set their rent and record each payment you receive.')
        :!assigned
          ?tr('সদস্য আছে। নিচে একজনের ভাড়া বসান, অথবা কয়েকজনের ভাড়া একসঙ্গে ভাগ করুন।','Your residents are ready. Set someone’s rent below, or split the rent across several residents.')
          :tr('যাঁর কাছ থেকে টাকা পেয়েছেন, তাঁর কার্ডে ভাড়ার টাকা জমা লিখুন।','On the resident’s card, choose Record rent payment when you receive money.');
      const tabs='<nav class="hp20-rent-tabs" aria-label="'+tr('মেসের বিভাগ','Shared rent sections')+'">'
        +'<button type="button" data-rent-action="tab-month" aria-pressed="'+(activeTab==='month')+'">'+tr('মাসের হিসাব','Monthly ledger')+'</button>'
        +'<button type="button" data-rent-action="tab-members" aria-pressed="'+(activeTab==='members')+'">'+tr('সদস্য','Members')+'</button>'
        +'<button type="button" data-rent-action="tab-invoices" aria-pressed="'+(activeTab==='invoices')+'">'+tr('ইনভয়েস','Invoices')+'</button></nav>';
      const status='<p class="hp20-note hp20-rent-status" role="status" data-rent-status'+(feedback?'':' hidden')+'>'+esc(feedback)+'</p>';
      if(activeTab==='invoices'){
        container.innerHTML='<div class="hp20-rent">'+tabs+status+historyHTML(s)+'</div>';
        return;
      }
      if(activeTab==='members'){
        container.innerHTML='<div class="hp20-rent">'+tabs+peopleHTML(s,status)+'</div>';
        if(focus)focusEditor();
        return;
      }
      container.innerHTML='<div class="hp20-rent">'+tabs+'<header class="hp20-card hp20-rent-overview"><div class="hp20-rent-heading"><div>'
        +'<h3>'+tr('মাসের ভাড়া • SAR','Monthly rent • SAR')+'</h3><p class="hp20-note">'+guide+'</p></div></div>'
        +'<nav class="hp20-rent-month" aria-label="'+tr('ভাড়ার মাস বাছাই','Select rent month')+'">'+monthButton('prev','আগের মাস','Previous month','‹')
        +'<strong id="hp20-rent-current-month" data-rent-selected-month>'+esc(monthText)+'</strong>'+monthButton('next','পরের মাস','Next month','›')+'</nav>'
        +(assigned?'<div class="hp20-grid hp20-rent-stats" aria-label="'+tr('বাছাই করা মাসের মোট','Totals for the selected month')+'">'+pill(tr('মোট পাওনা','Total charged'),all.charge)
          +pill(tr('পাওয়া গেছে','Total paid'),all.paid,'hp20-rent-paid-value')+pill(tr('এই মাসের বাকি','Due this month'),all.outstanding,all.outstanding?'hp20-rent-due-value':'')
          +pill(tr('বেশি জমা','Overpaid'),all.credit)+'</div>':'')
        +'<div class="hp20-actions hp20-rent-main-actions">'+(!active.length?btn('person','প্রথম সদস্য যোগ করুন','Add a resident','','hp20-rent-primary'):'')
        +(active.length?btn('bulk','ভাড়া ভাগ করুন','Split rent','',openAmounts>1?'hp20-rent-primary':''):'')
        +(assigned?btn('summary',showCopy?'মাসের বিবরণ লুকান':'সবার মাসিক বিবরণ',showCopy?'Hide monthly statement':'View full monthly statement'):'')+'</div></header>'
        +'<p class="hp20-note hp20-rent-status" role="status" data-rent-status'+(feedback?'':' hidden')+'>'+esc(feedback)+'</p>'
        +editorHTML(s,records)
        +(showCopy&&Object.keys(records).length?'<section class="hp20-card hp20-rent-statement" data-rent-statement><h3 tabindex="-1">'
          +tr('মাসের বিবরণ','Monthly statement')+' · '+esc(monthText)+'</h3><p class="hp20-note">'
          +tr('সদস্যদের নাম, রুম এবং এই মাসের মোট অঙ্ক থাকবে; পেমেন্টের নোট ও তারিখ থাকবে না।','Includes resident names, rooms and this month’s totals. Payment notes and dates are excluded.')+'</p>'
          +'<textarea aria-label="'+tr('মাসিক সারাংশ','Monthly statement')+'" readonly rows="6">'+esc(noteFor(month,s))+'</textarea>'
          +'<div class="hp20-actions hp20-rent-statement-actions">'+btn('copy','সারাংশ কপি করুন','Copy statement')
          +(printReady()?btn('print','প্রিন্ট / PDF','Print / PDF'):'')+'</div></section>':'')
        +(visible.length>2?'<label class="hp20-rent-field"><span>'+tr('নাম বা রুম দিয়ে খুঁজুন','Find by name or room')+'</span><input type="search" data-rent-search value="'+esc(search)+'"></label><p class="hp20-note" data-rent-not-found hidden>'+tr('এই নামে বা রুমে কোনো সদস্য নেই।','No residents match this name or room.')+'</p>':'')
        +'<div class="hp20-grid hp20-rent-list">'+(visible.length?visible.map(p=>card(p,lookup(records,p.id),priorDue(s,month,p.id),monthText,s)).join(''):
          '<section class="hp20-card"><h3>'+tr('এই মাসের খাতা এখনো খালি','This month’s ledger is empty')+'</h3><p class="hp20-note">'+(s.residents.length?tr('আগের হিসাব দেখতে মাস বদলান। সাবেক সদস্য ফেরাতে সদস্য ট্যাব খুলুন।','Switch months to view past records. Open Members to reactivate a former resident.')
          :tr('সদস্য যোগ করলে তাঁর ভাড়া ও জমা এখানে দেখা যাবে।','After you add a resident, their rent and payments will appear here.'))+'</p></section>')+'</div>'
        +'</div>';
      filter();
      if(focus)focusEditor();
    }
    function focusEditor() {
      const form=container.querySelector('[data-rent-form]');
      form?.scrollIntoView?.({block:'start'});
      form?.querySelector('h3')?.focus?.({preventScroll:true});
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
      const target=ev.target;
      if(target.matches('[data-rent-search]')) {search=target.value;filter();return;}
      if(editor?.kind!=='bulk'||!splitDraft)return;
      if(target.matches('[data-rent-split-total]'))splitDraft.amount=target.value;
      else if(target.matches('[data-rent-split-custom]')&&splitDraft.selected.has(target.dataset.rentSplitCustom))
        splitDraft.custom[target.dataset.rentSplitCustom]=target.value;
      else return;
      updateSplitPreview();
    });
    container.addEventListener('change',ev=>{
      if(editor?.kind!=='bulk'||!splitDraft)return;
      const target=ev.target;
      if(target.matches('[data-rent-split-room]')) splitDraft.room=target.value;
      else if(target.matches('[data-rent-split-mode]')&&target.checked&&['equal','custom','default'].includes(target.value))splitDraft.mode=target.value;
      else if(target.matches('[data-rent-split-member]')&&allowedId(target.value)){
        if(target.checked)splitDraft.selected.add(target.value);else splitDraft.selected.delete(target.value);
      }else return;
      splitRender(target.id);
    });
    container.addEventListener('submit', ev => {
      if (!ev.target.matches('[data-rent-form]')||!editor) return;
      ev.preventDefault();
      const form=ev.target, f=new FormData(form), s=read(), {kind,id,pid}=editor;
      if(!s)return render();
      if (kind==='person') {
        const name=short(f.get('name'),60), room=short(f.get('room'),30), phone=phoneOf(f.get('phone')), rent=halalas(f.get('rent')||'0');
        if((!name&&!phone)||phone===null||rent===null)return fail('নাম বা সঠিক ফোন দিন। ভাড়ায় সর্বোচ্চ দুই ঘর দশমিক।','Enter a name or valid phone. Use at most two decimal places for rent.');
        const existing=s.residents.find(p=>p.id===id), candidate={name,room,phone,defaultRent:rent};
        if(id&&!existing)return fail('সদস্যটি পাওয়া যায়নি।','Resident not found.');
        if(s.residents.some(x=>x.id!==id&&!x.archived&&duplicateResident(x,candidate)))
          return fail('একই ফোন বা একই রুমে এই নামে সদস্য আছেন।','That phone or a resident with that name in this room already exists.');
        if(existing)Object.assign(existing,candidate);
        else {
          if(s.residents.length>=250)return fail('সদস্যের সীমা পূর্ণ।','Resident limit reached.');
          s.residents.push({id:freshId(ctx),...candidate,archived:false});
        }
        return save(s,'সদস্য সেভ হয়েছে।','Resident saved.');
      }
      if(kind==='bulk') {
        if(!splitDraft)return;
        const ids=[...splitDraft.selected], p=readPlan(s);
        if(!p.ok)return updateSplitPreview();
        if(p.changes&&!window.confirm(t('এই মাসে আগে বসানো ভাড়ার অঙ্ক বদলাবে। পুরোনো পেমেন্ট আর অন্য মাসের হিসাব অপরিবর্তিত থাকবে। সেভ করবেন?','Update rent amounts already set for this month? Existing payments and other months will stay unchanged.')))return;
        const outcome=applySplit(s,month,ids,splitDraft.amount,splitDraft.mode,splitDraft.custom);
        if(outcome.ok&&save(s,'এই মাসের ভাড়া ভাগ করে সেভ হয়েছে।','Rent split saved for this month.'))splitDraft=null;
        return;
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
        editor=null;editorTrigger=null;splitDraft=null;showCopy=false;openHistory.clear();render();
        container.querySelector('[data-rent-action="'+action+'"]')?.focus?.({preventScroll:true});return;
      }
      if(['tab-month','tab-members','tab-invoices'].includes(action)){
        activeTab=action.slice(4);
        editor=null;editorTrigger=null;splitDraft=null;render();container.querySelector('[data-rent-action="'+action+'"]')?.focus?.({preventScroll:true});return;
      }
      if(action==='cancel'){editor=null;splitDraft=null;render();focusRentTrigger();return;}
      if(action==='summary'){
        showCopy=!showCopy;render();
        container.querySelector(showCopy?'[data-rent-statement] h3':'[data-rent-action="summary"]')?.focus?.({preventScroll:true});
        return;
      }
      if(action==='copy'){
        const input=container.querySelector('textarea[readonly]');
        if(!input)return;
        try {await navigator.clipboard.writeText(input.value);fail('সারাংশ কপি হয়েছে।','Statement copied.');}
        catch {input?.focus();input?.select();fail('লেখা বাছাই করা হয়েছে, ফোনের Copy চাপুন।','Text selected. Use your device’s Copy command.');} return;
      }
      const s=read();
      if(!s)return render();
      if(action==='invoice-generate'){
        const roomPanel=button.closest?.('details[data-rent-history]');
        if(!allowedId(id)||!roomPanel?.open||roomPanel.dataset.rentHistory!==id)return;
        const result=createInvoice(s,month,id,now(),freshId(ctx));
        if(!result.invoice)return fail(
          result.error==='limit'?'ইনভয়েসের ইতিহাসের সীমা পূর্ণ।':'এই মাসের ভাড়া থেকে ইনভয়েস করা যায়নি।',
          result.error==='limit'?'Invoice history is full.':'Could not create an invoice for this month.');
        if(result.existing)fail('একই অঙ্কের ইনভয়েস আছে। ইতিহাস থেকে খুলুন।','An invoice for these amounts already exists. Open it from history.');
        else if(!save(s,'ইনভয়েস সেভ হয়েছে।','Invoice saved.'))return;
        const scope='month-'+id;
        invoicePanels.add(scope);
        const panel=[...container.querySelectorAll('details[data-rent-invoices]')].find(e=>e.dataset.rentInvoices===scope);
        if(panel)panel.open=true;
        return;
      }
      if(action==='invoice-share'){
        const panel=button.closest?.('details[data-rent-invoices]');
        const snap=(s.invoices||[]).find(v=>v.id===pid&&v.residentId===id);
        const scope=panel?.dataset.rentInvoices;
        if(!snap||!panel?.open||(scope!=='all-'+id&&(scope!=='month-'+id||snap.month!==month)))return;
        try{
          if(!printReady())throw new Error('unavailable');
          const opened=await window.HisabPrint19.open(invoiceFor(snap));
          if(opened===false)throw new Error('unavailable');
        }catch{fail('ইনভয়েস এখনও সেভ আছে; এখন PDF প্রিভিউ খোলা যাচ্ছে না।','The invoice is saved, but the PDF preview could not open.');}
        return;
      }
      if(action==='print'||action==='print-resident'){
        if(action==='print'&&!showCopy)return;
        if(action==='print-resident'){
          const details=button.closest?.('details[data-rent-history]');
          if(!allowedId(id)||!details?.open||details.dataset.rentHistory!==id)return;
        }
        const statement=statementFor(month,s,action==='print-resident'?id:'');
        if(!statement?.sections[1].rows.length)return;
        try {
          if(!printReady())throw new Error('unavailable');
          const opened=await window.HisabPrint19.open(statement);
          if(opened===false)throw new Error('unavailable');
        }catch {
          fail('প্রিন্ট প্রিভিউ খোলা যায়নি। মাসের বিবরণ থেকে সারাংশ কপি করতে পারেন।','Could not open the print preview. You can still copy the monthly statement.');
        }
        return;
      }
      if(action==='split-pick'||action==='split-clear'){
        if(!splitDraft)return;
        if(action==='split-clear')splitDraft.selected.clear();
        else for(const p of shownMembers(s))splitDraft.selected.add(p.id);
        splitRender();container.querySelector('[data-rent-action="'+action+'"]')?.focus?.({preventScroll:true});return;
      }
      if(action==='person'||action==='bulk'||action==='charge'||action==='payment'){
        if(action==='bulk'){
          const recorded=getMonth(s,month);
          splitDraft={amount:'',mode:'equal',room:'',custom:Object.create(null),
            selected:new Set(s.residents.filter(p=>!p.archived&&!lookup(recorded,p.id)).map(p=>p.id))};
        }else splitDraft=null;
        editorTrigger={action,id,pid};editor={kind:action,id,pid};render(true);return;
      }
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
        if(p.archived&&s.residents.some(r=>r.id!==id&&!r.archived&&duplicateResident(r,p))) {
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
    render(!!prepared);prepared=null;
  }
  hub.register({id:'rent',title:['মেসের হিসাব','Shared rent'],summary:['রুমভাড়া, কিস্তি ও বাকি — নাম ধরে','Room rent, installments and balances by resident'],glyph:'⌂',noMonth:true,mount,validateStorage:(key,data)=>key===KEY&&validate(data)});
  window.HisabRent15=Object.freeze({key:KEY,validate,summary,openTab,openPaymentDraft});
  if (typeof module==='object' && module.exports) module.exports={halalas,monthValid,dateValid,total,rollup,eachShare,bootstrap,priorDue,blank,withCharge,validate,planSplit,applySplit,summaryFor,phoneOf,createInvoice};
})();
