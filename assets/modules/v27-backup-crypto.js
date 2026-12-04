/* Password-protected local backup. The password is never stored or sent. */
(()=>{
'use strict';
const LIMIT=4200000, ITERATIONS=600000, NAME='Hisab Pro encrypted backup';
const B64=/^[A-Za-z0-9+/]*={0,2}$/;
const enc=new TextEncoder(), decoder=new TextDecoder('utf-8',{fatal:true});
const aad=enc.encode('Hisab Pro encrypted backup v1');
const available=()=>!!globalThis.crypto?.subtle;
const acceptable=value=>typeof value==='string'&&Array.from(value).length>=10&&value.length<=256;
function encode(bytes){
 let s='';
 for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));
 return btoa(s);
}
function decode(s,max){
 if(typeof s!=='string'||s.length%4!==0||s.length>Math.ceil(max/3)*4||!B64.test(s))throw Error('format');
 const str=atob(s);if(str.length>max)throw Error('format');
 return Uint8Array.from(str,c=>c.charCodeAt(0));
}
function inspect(value){
 if(value?.app!==NAME)return null;
 if(value.version!==1||value.alg!=='AES-GCM'||value.kdf!=='PBKDF2-SHA256'||value.iterations!==ITERATIONS||
    Object.keys(value).sort().join(',')!=='alg,app,cipher,iterations,iv,kdf,salt,version')throw Error('format');
 const salt=decode(value.salt,16),iv=decode(value.iv,12),cipher=decode(value.cipher,LIMIT+16);
 if(salt.length!==16||iv.length!==12||cipher.length<17)throw Error('format');
 return {salt,iv,cipher};
}
async function key(password,salt){
 if(!available()||!acceptable(password))throw Error('password');
 const bits=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:ITERATIONS,hash:'SHA-256'},bits,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function wrap(snapshot,password){
 const raw=enc.encode(JSON.stringify(snapshot));if(raw.length>LIMIT)throw Error('size');
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},await key(password,salt),raw);
 return {app:NAME,version:1,alg:'AES-GCM',kdf:'PBKDF2-SHA256',iterations:ITERATIONS,salt:encode(salt),iv:encode(iv),cipher:encode(new Uint8Array(data))};
}
async function unwrap(envelope,password){
 const p=inspect(envelope);if(!p)throw Error('format');
 const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:p.iv,additionalData:aad,tagLength:128},await key(password,p.salt),p.cipher);
 return decoder.decode(data);
}
const result={available,acceptable,wrap,unwrap,inspect,MAX_ENVELOPE:5601200,NAME};
if(typeof module==='object'&&module.exports){module.exports=result;return;}
window.HisabBackupCrypto27=result;
})();
