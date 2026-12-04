/* Dashboard cash uses posted transactions through today, not earned pay. */
(()=>{
'use strict';
const arr=v=>Array.isArray(v)?v:[];
function homeCash(s,m,day,wallet,txnCurrency){
 const code=wallet.profileCurrency(s), digits=wallet.places(code);
 let moves=[];
 try{moves=wallet.snapshot(s,day).moves;}catch{}
 const tied=new Set(moves.map(x=>x.id)),seen=new Set();
 const rows=[];let income=0n,out=0n,savings=0n;
 for(const r of arr(s.transactions)){
  if(!r||typeof r.date!=='string'||!/^20\d{2}-\d{2}-\d{2}$/.test(r.date)||!r.date.startsWith(m+'-')||r.date>day||
      txnCurrency(r)!==code||r.type==='expense'&&tied.has(r.transferId)||r.id&&seen.has(r.id))continue;
  const x=wallet.amountUnits(r.amount,code);
  if(x===null)continue;
  if(r.id)seen.add(r.id);
  if(r.type==='income'||r.type==='expense'){
   if(r.type==='income')income+=x;else out+=x;
   rows.push({date:r.date,type:r.type,amount:wallet.numberOf(x,code)});
  }else if(r.type==='saving-in')savings+=x;else if(r.type==='saving-out')savings-=x;
 }
 for(const x of moves){
  if(x.date.startsWith(m+'-')&&x.from.currency===code&&x.fee>0n){
   out+=x.fee;rows.push({date:x.date,type:'expense',amount:wallet.numberOf(x.fee,code)});
  }
 }
 return {income:wallet.numberOf(income,code),expenses:wallet.numberOf(out,code),savings:wallet.numberOf(savings,code),code,digits,rows:rows.sort((a,b)=>a.date.localeCompare(b.date))};
}
if(typeof module==='object'&&module.exports){module.exports=homeCash;return;}
window.HisabHome24={cash:homeCash};
})();
