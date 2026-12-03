(() => {
'use strict';
const app=window.HisabProAPI,hook=window.HisabProV17;
if(!app||!hook)return;
const before=hook.onRender;
hook.onRender=function(...args){
 const result=before.apply(this,args);
 const main=document.getElementById('app-main');
 if(main){
   const view=app.ui()?.view||'home';
   main.dataset.hp21View=view;
   if(view==='attendance'&&!main.querySelector('[data-hp20-screen],[data-hp21-attendance-link]')&&window.HisabAttendance16){
     const l=(bn,en)=>window.HisabLanguage14?.t?.(bn,en)||bn;
     const lines=main.querySelectorAll('.summary-pills > .summary-pill');
     const report=window.HisabAttendance16.summary?.(app.ui()?.month);
     if(lines.length>=3&&report&&(report.enabled||report.autoDays||report.offDays)){
       const fmt=n=>new Intl.NumberFormat(l('bn-BD','en-GB'),{maximumFractionDigits:2}).format(Number(n)||0);
       const pay=fmt(report.earnings)+' SAR';
       const foreign=report.manualCurrency&&report.manualCurrency!=='SAR'&&Number(report.manualEarnings)?' + '+fmt(report.manualEarnings)+' '+report.manualCurrency:'';
       const vals=[[l('কাজের দিন','Days worked'),fmt(report.days)+' '+l('দিন','days')],[l('কাজের ঘণ্টা','Hours worked'),fmt(report.hours)+' '+l('ঘণ্টা','h')],[l('আনুমানিক আয়','Estimated earned'),pay+foreign]];
       vals.forEach(([label,value],i)=>{const v=lines[i].querySelector('.value'),caption=lines[i].querySelector('.label');if(v)v.textContent=value;if(caption)caption.textContent=label;});
     }
     const duty=window.Hisab15?.db?.('attendance16Settings',null);
     if(duty?.enabled===true&&Number.isInteger(duty.offDay)&&duty.offDay>=0&&duty.offDay<7){
       try{
         const parts=new Intl.DateTimeFormat('en-GB',{timeZone:duty.zone||'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts();
         const bit=x=>parts.find(p=>p.type===x)?.value;
         const today=bit('year')+'-'+bit('month')+'-'+bit('day');
         for(const tile of main.querySelectorAll('.calendar-square[data-date]')){
           const day=tile.dataset.date;
           if(!/^20\d{2}-\d{2}-\d{2}$/.test(day||'')||day<=today||day<(duty.startDate||today)
             ||tile.matches('.is-present,.is-half,.is-absent,.is-leave,[data-at16-calendar]')
             ||new Date(day+'T12:00:00Z').getUTCDay()!==duty.offDay)continue;
           tile.classList.add('is-leave');tile.dataset.hp21PlannedOff='';
           const label=tile.querySelector('.calendar-status');if(label)label.textContent=l('ছুটি','Off');
           tile.setAttribute('aria-label',day+' · '+l('পরিকল্পিত সাপ্তাহিক ছুটি','Planned weekly day off'));
         }
       }catch{}
     }
     const heading=main.querySelector('.page-heading');
     if(heading){
       const row=document.createElement('div');row.className='hp21-attendance-link';row.dataset.hp21AttendanceLink='';row.dataset.hisab15='';
       const b=document.createElement('button');b.type='button';b.dataset.hp20Open='autoattendance';
       b.textContent=window.HisabLanguage14?.t?.('অটো হাজিরা সেটিংস','Automatic attendance settings')||'অটো হাজিরা সেটিংস';
       row.append(b);heading.after(row);
     }
   }
 }
 return result;
};
})();
