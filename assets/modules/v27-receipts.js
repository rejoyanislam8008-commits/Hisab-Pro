/* 023 · optional, local receipt images. No wallet or transaction fields are changed. */
(() => {
'use strict';
const KEY='receipts.v1', MAX_COUNT=12, MAX_FILE=8*1024*1024, MAX_IMAGE=150*1024, MAX_TOTAL=640*1024;
const CHUNK=8192, MAX_DIMENSION=7000, MAX_PIXELS=16000000, MAX_STORED_EDGE=1440;
const own=(v,k)=>Object.prototype.hasOwnProperty.call(v,k);
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const validId=s=>typeof s==='string'&&/^[A-Za-z0-9_.:-]{1,160}$/.test(s)&&!['__proto__','constructor','prototype'].includes(s);
const fresh=()=>({version:1,items:[]});
const sum=(a,b)=>a+b;
const u16=(b,p)=>b[p]*256+b[p+1];
const u24le=(b,p)=>b[p]+b[p+1]*256+b[p+2]*65536;
const u32=(b,p)=>b[p]*16777216+b[p+1]*65536+b[p+2]*256+b[p+3];
const u32le=(b,p)=>b[p]+b[p+1]*256+b[p+2]*65536+b[p+3]*16777216;
const tag=(a,p,s)=>p+s.length<=a.length&&[...s].every((ch,i)=>ch.charCodeAt(0)===a[p+i]);
const pixelOK=({width,height})=>Number.isInteger(width)&&Number.isInteger(height)&&width>=1&&height>=1&&width<=MAX_DIMENSION&&height<=MAX_DIMENSION&&width*height<=MAX_PIXELS;
const sameKeys=(x,keys)=>plain(x)&&Object.keys(x).length===keys.length&&keys.every(k=>own(x,k));

function jpegInfo(b,stored=false){
  if(b.length<12||b[0]!==255||b[1]!==216||b[b.length-2]!==255||b[b.length-1]!==217)return null;
  let p=2, shape=null;
  const startsFrame=m=>m>=192&&m<=207&&![196,200,204].includes(m);
  while(p<b.length-2){
    if(b[p++]!==255)return null;
    while(p<b.length-2&&b[p]===255)p++;
    const mark=b[p++];
    if(mark===218){
      const size=u16(b,p);
      if(!Number.isInteger(size)||size<6||p+size>=b.length-2)return null;
      return shape;
    }
    if(mark===216||mark===217||mark===0||p+2>b.length-2)return null;
    const n=u16(b,p);
    if(!Number.isInteger(n)||n<2||p+n>b.length-2)return null;
    // Stored JPEGs have no camera/location, application or comment segments.
    if(stored&&((mark>=224&&mark<=239)||mark===254))return null;
    if(startsFrame(mark)){
      if(shape||n<11||b[p+2]!==8)return null;
      shape={mime:'image/jpeg',width:u16(b,p+5),height:u16(b,p+3)};
    }
    p+=n;
  }
  return null;
}
function stripJpegMetadata(b){
  if(!jpegInfo(b))return null;
  const ranges=[[0,2]];
  let p=2;
  while(p<b.length-2){
    const start=p;
    p++;while(b[p]===255)p++;
    const mark=b[p++];
    if(mark===218){ranges.push([start,b.length]);break;}
    const end=p+u16(b,p);
    if(!((mark>=224&&mark<=239)||mark===254))ranges.push([start,end]);
    p=end;
  }
  const out=new Uint8Array(ranges.reduce((n,[a,c])=>n+c-a,0));
  let offset=0;
  for(const [a,c] of ranges){out.set(b.subarray(a,c),offset);offset+=c-a;}
  return jpegInfo(out,true)?out:null;
}
function imageInfo(b){
  if(!(b instanceof Uint8Array)||b.length<12||b.length>MAX_FILE)return null;
  if(b[0]===255&&b[1]===216)return jpegInfo(b);
  const signature=[137,80,78,71,13,10,26,10];
  if(b.length>=33&&signature.every((n,i)=>b[i]===n)){
    if(u32(b,8)!==13||!tag(b,12,'IHDR'))return null;
    return {mime:'image/png',width:u32(b,16),height:u32(b,20)};
  }
  if(!tag(b,0,'RIFF')||!tag(b,8,'WEBP')||u32le(b,4)!==b.length-8)return null;
  for(let p=12;p+8<=b.length;){
    const n=u32le(b,p+4), q=p+8, end=q+n;
    if(end>b.length)return null;
    if(tag(b,p,'VP8X')&&n>=10)return {mime:'image/webp',width:u24le(b,q+4)+1,height:u24le(b,q+7)+1};
    if(tag(b,p,'VP8L')&&n>=5&&b[q]===47){
      const k=u32le(b,q+1);
      return {mime:'image/webp',width:(k&0x3fff)+1,height:((k>>>14)&0x3fff)+1};
    }
    if(tag(b,p,'VP8 ')&&n>=10&&b[q+3]===157&&b[q+4]===1&&b[q+5]===42)
      return {mime:'image/webp',width:(b[q+6]+256*b[q+7])&0x3fff,height:(b[q+8]+256*b[q+9])&0x3fff};
    p=end+(n%2);
  }
  return null;
}
function toChunks(bytes){
  let raw='';
  for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
  const b64=btoa(raw);
  return b64.match(/.{1,8192}/g)||[];
}
function decodeChunks(chunks){
  if(!Array.isArray(chunks)||!chunks.length||chunks.length>Math.ceil(MAX_IMAGE*4/3/CHUNK))return null;
  if(!chunks.every((c,i)=>typeof c==='string'&&c.length>0&&c.length<=CHUNK&&(i===chunks.length-1||c.length===CHUNK)))return null;
  const raw=chunks.join('');
  if(raw.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(raw))return null;
  try{
    const decoded=atob(raw);
    if(decoded.length>MAX_IMAGE||btoa(decoded)!==raw)return null;
    return Uint8Array.from(decoded,c=>c.charCodeAt(0));
  }catch{return null;}
}
function checkedReceipt(entry){
  if(!sameKeys(entry,['entryId','addedAt','chunks'])||!validId(entry.entryId)||!Number.isSafeInteger(entry.addedAt)||entry.addedAt<0||entry.addedAt>8640000000000000)
    return null;
  const bytes=decodeChunks(entry.chunks), shape=bytes&&jpegInfo(bytes,true);
  return shape&&pixelOK(shape)&&Math.max(shape.width,shape.height)<=MAX_STORED_EDGE?bytes:null;
}
function transactionIds(rows){
  if(!Array.isArray(rows))return null;
  const accepted=new Set(), repeats=new Set();
  for(const x of rows){
    if(!x||!validId(x.id))continue;
    if(accepted.has(x.id))repeats.add(x.id);
    accepted.add(x.id);
  }
  for(const id of repeats)accepted.delete(id);
  return accepted;
}
function validate(v,transactions){
  if(!sameKeys(v,['version','items'])||v.version!==1||!Array.isArray(v.items)||v.items.length>MAX_COUNT)return false;
  const ids=transactions===undefined?null:transactionIds(transactions), seen=new Set();
  if(transactions!==undefined&&!ids)return false;
  let total=0;
  for(const x of v.items){
    const b=checkedReceipt(x);
    if(!b||seen.has(x.entryId)||(ids&&!ids.has(x.entryId)))return false;
    total+=b.length;
    if(total>MAX_TOTAL)return false;
    seen.add(x.entryId);
  }
  return true;
}
function snapshotOf(v,transactions){
  if(!validate(v))throw Error('invalid-receipts');
  const ids=transactionIds(transactions);
  if(!ids)throw Error('transactions-required');
  return {version:1,items:v.items.filter(x=>ids.has(x.entryId)).map(x=>({...x,chunks:x.chunks.slice()}))};
}
async function sanitize(file){
  if(!file||!Number.isInteger(file.size)||file.size<12||file.size>MAX_FILE||typeof file.arrayBuffer!=='function')throw Error('input-size');
  const bytes=new Uint8Array(await file.arrayBuffer()), info=imageInfo(bytes);
  if(!info||!pixelOK(info)||(file.type&&file.type!==info.mime))throw Error('unsupported-image');
  const blob=new Blob([bytes],{type:info.mime});
  let bitmap=null,url='';
  try{
    if(typeof createImageBitmap==='function'){
      try {bitmap=await createImageBitmap(blob,{imageOrientation:'from-image'});}catch{}
    }
    if(!bitmap){
      url=URL.createObjectURL(blob);
      bitmap=await new Promise((resolve,reject)=>{
        const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('unsupported-image'));img.src=url;
      });
    }
    const width=bitmap.naturalWidth||bitmap.width,height=bitmap.naturalHeight||bitmap.height;
    if(!pixelOK({width,height}))throw Error('unsupported-image');
    const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx)throw Error('image-unsupported-device');
    const maximum=Math.min(MAX_STORED_EDGE,Math.max(width,height));
    for(const factor of [1,.85,.7,.55]){
      const proportion=(maximum/Math.max(width,height))*factor;
      canvas.width=Math.max(1,Math.round(width*proportion));canvas.height=Math.max(1,Math.round(height*proportion));
      ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      for(const quality of [.84,.7,.56,.44]){
        const result=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
        if(!result||result.type!=='image/jpeg'||result.size>MAX_IMAGE)continue;
        const out=stripJpegMetadata(new Uint8Array(await result.arrayBuffer())), dimensions=out&&jpegInfo(out,true);
        if(dimensions&&pixelOK(dimensions)&&Math.max(dimensions.width,dimensions.height)<=MAX_STORED_EDGE)return toChunks(out);
      }
    }
    throw Error('image-size');
  }finally{
    if(url)URL.revokeObjectURL(url);
    bitmap?.close?.();
  }
}

if(typeof module==='object'&&module.exports)module.exports={KEY,MAX_COUNT,MAX_FILE,MAX_IMAGE,MAX_TOTAL,MAX_STORED_EDGE,fresh,validId,imageInfo,pixelOK,jpegInfo,stripJpegMetadata,toChunks,decodeChunks,checkedReceipt,transactionIds,validate,snapshotOf,sanitize};
if(typeof window==='undefined')return;
const hub=window.Hisab15,api=window.HisabProAPI;
if(!hub||!api)return;
const t=(bn,en)=>hub.t?.(bn,en)??bn;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stateRows=()=>api.state()?.transactions||[];
const key=hub.prefix+KEY;
let previous, memo=null;
function read(){
  const raw=window.localStorage.getItem(key);
  if(raw===null)return fresh();
  if(raw===previous){if(memo===null)throw Error('invalid-receipts');return memo;}
  previous=raw;memo=null;
  const v=JSON.parse(raw);
  if(!validate(v))throw Error('invalid-receipts');
  memo=v;return v;
}
function receipt(id){
  try{return read().items.find(x=>x.entryId===id)||null;}catch{return null;}
}
function snapshot(transactions=stateRows()){return snapshotOf(read(),transactions);}
function has(id){
  return validId(id)&&Boolean(receipt(id))&&transactionIds(stateRows())?.has(id)===true;
}
const sectionRenderers=new WeakMap(), busy=new WeakSet();
function content(p,id,live=true){
  const data=receipt(id);
  const button=(action,bn,en)=>'<button type="button" data-hp27-receipt-action="'+action+'">'+esc(t(bn,en))+'</button>';
  p.dataset.hp27Receipt=id;
  p.innerHTML=
    '<p class="hp27-receipt-note">'+esc(live?t('ছবি শুধু এই ডিভাইসে থাকে। শেয়ার বা সুরক্ষিত ব্যাকআপ বেছে নিলে তবেই বাইরে যাবে।','Photos stay on this device unless you choose to share them or include them in a protected backup.')
      :t('মূল লেনদেনটি এখন নেই। ছবিটি দেখতে বা আলাদা করে সরাতে পারেন।','The original transaction is no longer here. You can still view or remove its photo.'))+'</p>'
    +'<div class="hp27-receipt-actions">'+(live?button('pick',data?'ছবি বদলাও':'রসিদের ছবি যোগ করো',data?'Replace photo':'Attach receipt photo'):'')
    +(data?button('view','ছবি দেখো','View photo')+button('share','ছবি শেয়ার / সেভ','Share or save photo')+button('remove','শুধু ছবি সরাও','Remove photo only'):'')+'</div>'
    +(live?'<input type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" data-hp27-receipt-file hidden aria-label="'+esc(t('রসিদের ছবি বেছে নাও','Choose receipt photo'))+'">'
      +'<p class="hp27-receipt-note">'+esc(t('JPEG, PNG বা WebP · সর্বোচ্চ ৮ MB। সেভের আগে ছবি ছোট করে লোকেশনসহ ক্যামেরা তথ্য বাদ দেওয়া হবে।','JPEG, PNG or WebP · up to 8 MB. Saved copies are resized and camera metadata is stripped.'))+'</p>':'')
    +'<p class="hp27-receipt-note" data-hp27-receipt-status role="status" hidden></p><div data-hp27-receipt-preview hidden></div>';
}
function say(p,bn,en){
  const line=p.querySelector('[data-hp27-receipt-status]');
  if(line){line.textContent=t(bn,en);line.hidden=false;}
}
function decorate(){
  const root=document.getElementById('modal-root');
  const form=root?.querySelector('#entity-form[data-kind="transaction"]');
  if(!form||form.querySelector('[data-hp27-receipt-box]'))return;
  const id=form.dataset.id, exists=validId(id)&&transactionIds(stateRows())?.has(id)===true;
  const slot=document.createElement(exists?'details':'div');
  slot.className='field full hp27-receipt';
  slot.dataset.hp27ReceiptBox='';slot.dataset.hisab15='';slot.dataset.printExclude='';
  const scrollFields=form.querySelector('[data-hp28-fields]');
  const anchor=form.lastElementChild;
  if(!exists){
    slot.textContent=t('রসিদের ছবি দিতে লেনদেন সেভ করে আবার খোলো।','Save the entry, then open it again to attach a receipt photo.');
  }else{
    const title=document.createElement('summary'), panel=document.createElement('div');
    title.textContent=has(id)?t('রসিদের ছবি আছে','Receipt photo attached'):t('রসিদের ছবি (ঐচ্ছিক)','Receipt photo (optional)');
    content(panel,id);
    sectionRenderers.set(panel,()=>{
      title.textContent=has(id)?t('রসিদের ছবি আছে','Receipt photo attached'):t('রসিদের ছবি (ঐচ্ছিক)','Receipt photo (optional)');
      content(panel,id);
    });
    slot.append(title,panel);
  }
  if(scrollFields)scrollFields.append(slot);else if(anchor)anchor.before(slot);else form.append(slot);
}
const updatePanel=p=>sectionRenderers.get(p)?.();
const visibleLive=id=>transactionIds(stateRows())?.has(id)===true;
document.addEventListener('change',async e=>{
  const input=e.target;
  if(!input?.matches?.('[data-hp27-receipt-file]'))return;
  const panel=input.closest('[data-hp27-receipt]'), file=input.files?.[0];
  input.value='';
  if(!panel||!file||busy.has(panel))return;
  const id=panel.dataset.hp27Receipt;
  if(!visibleLive(id))return;
  if(receipt(id)&&!window.confirm(t('এই লেনদেনের রসিদের ছবিটি বদলাবে?','Replace the receipt photo on this entry?')))return;
  busy.add(panel);
  say(panel,'ছবিটি প্রস্তুত হচ্ছে…','Preparing the image…');
  try{
    const chunks=await sanitize(file);
    if(!panel.isConnected||panel.dataset.hp27Receipt!==id||!visibleLive(id))return;
    const base=read(), existing=base.items.some(x=>x.entryId===id);
    if(!existing&&base.items.length>=MAX_COUNT)throw Error('vault-limit');
    const v={version:1,items:base.items.filter(x=>x.entryId!==id).concat({entryId:id,addedAt:Date.now(),chunks})};
    if(!validate(v))throw Error('vault-limit');
    if(hub.save(KEY,v)===false)throw Error('storage');
    updatePanel(panel);
    if(panel.isConnected)say(panel,'লেনদেনের সঙ্গে ছবি সেভ হয়েছে।','Photo saved with this entry.');
    else api.toast?.(t('লেনদেনের সঙ্গে ছবি সেভ হয়েছে।','Photo saved with this entry.'));
  }catch(e){
    if(!panel.isConnected)return;
    if(e.message==='vault-limit')say(panel,'রসিদের ভল্ট পূর্ণ। পুরোনো ছবি সরিয়ে আবার চেষ্টা করো।','The receipt vault is full. Remove an older photo and try again.');
    else if(e.message==='input-size'||e.message==='image-size'||e.message==='unsupported-image')say(panel,'এই ছবি রাখা যায়নি। ছোট JPEG, PNG বা WebP ছবি বেছে নাও।','Could not use this image. Choose a smaller JPEG, PNG or WebP.');
    else say(panel,'ছবি সেভ হয়নি। আগের ছবি ও হিসাব অপরিবর্তিত।','The photo was not saved. Existing images and financial records are unchanged.');
  }finally{busy.delete(panel);}
});
function shareSelected(panel,data){
  const bytes=checkedReceipt(data);
  if(!bytes)return;
  const blob=new Blob([bytes],{type:'image/jpeg'});
  let file;
  try{file=new File([blob],'hisab-receipt.jpg',{type:'image/jpeg'});}catch{}
  if(file&&navigator.share&&navigator.canShare?.({files:[file]})){
    Promise.resolve(navigator.share({files:[file]})).catch(e=>{
      if(e?.name!=='AbortError')say(panel,'এই ফোনে ছবিটি সরাসরি শেয়ার করা গেল না।','Could not share the photo directly on this phone.');
    });
    return;
  }
  if(window.HisabProNative){
    say(panel,'এই APK-তে সরাসরি ছবি শেয়ার নেই। প্রয়োজনে রসিদসহ সুরক্ষিত ব্যাকআপ সেভ করো।','This APK cannot share photos directly. You can save a protected backup with receipts instead.');
    return;
  }
  const url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url;a.download='hisab-receipt.jpg';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2500);
  say(panel,'ছবিটি ডাউনলোডের অনুরোধ করা হয়েছে।','Requested an image download in the browser.');
}
document.addEventListener('click',e=>{
  const b=e.target?.closest?.('[data-hp27-receipt-action]');
  if(!b)return;
  const panel=b.closest('[data-hp27-receipt]'),id=panel?.dataset.hp27Receipt;
  if(!panel||!validId(id)||busy.has(panel))return;
  const action=b.dataset.hp27ReceiptAction,picture=receipt(id);
  if(action==='pick'){
    if(visibleLive(id))panel.querySelector('[data-hp27-receipt-file]')?.click();
  }else if(action==='view'&&picture){
    const prev=panel.querySelector('[data-hp27-receipt-preview]');
    if(!prev)return;
    if(!prev.hidden){
      prev.replaceChildren();prev.hidden=true;b.textContent=t('ছবি দেখো','View photo');return;
    }
    const img=document.createElement('img');img.alt=t('সেভ করা রসিদের ছবি','Saved receipt photo');
    img.src='data:image/jpeg;base64,'+picture.chunks.join('');
    prev.replaceChildren(img);prev.hidden=false;b.textContent=t('ছবি লুকাও','Hide photo');
  }else if(action==='share'&&picture){
    try{shareSelected(panel,picture);}catch{say(panel,'ছবিটি শেয়ার হয়নি।','The photo was not shared.');}
  }else if(action==='remove'&&picture){
    if(!window.confirm(t('শুধু রসিদের ছবি সরাবে? লেনদেন থাকবে।','Remove only the receipt photo? The transaction stays.')))return;
    try{
      if(hub.save(KEY,{version:1,items:read().items.filter(x=>x.entryId!==id)})===false)throw Error('storage');
      updatePanel(panel);
      if(panel.isConnected)say(panel,'ছবি সরানো হয়েছে।','Photo removed.');
      else api.toast?.(t('ছবি সরানো হয়েছে।','Photo removed.'));
    }catch{say(panel,'ছবি সরানো যায়নি।','The photo could not be removed.');}
  }
});
function vault(container){
  let selected=[];
  try{selected=read().items.slice().reverse();}catch{
    container.textContent=t('রসিদের ভল্ট পড়া যাচ্ছে না। কোনো ছবি বা হিসাব বদলায়নি।','The receipt vault could not be read. No photos or financial records were changed.');return;
  }
  const rows=stateRows(), ids=transactionIds(rows), items=new Map(rows.filter(x=>x&&ids?.has(x.id)).map(x=>[x.id,x]));
  container.innerHTML='<div class="hp27-receipt" data-hisab15 data-print-exclude><section class="hp20-card"><h2>'+esc(t('রসিদের ছবি','Receipt photos'))+'</h2>'
    +'<p>'+esc(t('রসিদ যোগ করতে খাতায় সেভ করা লেনদেন খুলে রসিদের ছবির অংশ দেখো। স্টোরেজের সীমা: ১২টি ছবি, মোট সংকুচিত আকার ৬৪০ KB।','To attach a receipt, open a saved ledger entry and expand its receipt photo section. Limit: 12 photos, 640 KB total compressed.'))+'</p>'
    +'<div class="hp20-actions"><button type="button" data-nav="ledger">'+esc(t('লেনদেনের খাতা খোলো','Open the ledger'))+'</button></div></section></div>';
  const outer=container.firstElementChild;
  if(!selected.length){
    const empty=document.createElement('p');empty.textContent=t('এখনও কোনো রসিদের ছবি নেই।','No receipt photos yet.');outer.append(empty);
  }
  for(const r of selected){
    const tx=items.get(r.entryId), wrapper=document.createElement('details'), title=document.createElement('summary'), panel=document.createElement('div');
    wrapper.className='hp20-card'; title.textContent=tx
      ?[tx.date,tx.category].filter(Boolean).join(' · ')
      :t('মূল লেনদেন ছাড়া ছবি','Photo without its original transaction');
    content(panel,r.entryId,!!tx);
    sectionRenderers.set(panel,()=>vault(container));
    wrapper.append(title,panel);outer.append(wrapper);
  }
}
hub.register({id:'receipts',title:['রসিদের ছবি','Receipt photos'],summary:['সেভ করা লেনদেনের সঙ্গে রসিদ রাখো','Keep receipt photos with saved transactions'],noMonth:true,mount:vault});
window.HisabReceipt23=Object.freeze({key:KEY,validate,snapshot,decorate,has,maxCount:MAX_COUNT,maxImageBytes:MAX_IMAGE,maxTotalBytes:MAX_TOTAL});
return; // 024: retain receipt backup/validation, not receipt controls in daily entry.
const modal=document.getElementById('modal-root');
if(modal&&typeof MutationObserver==='function'){
  new MutationObserver(decorate).observe(modal,{childList:true,subtree:true});
}
decorate();
})();
