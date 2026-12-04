/* Add existing Rent destinations to the native-looking quick add sheet. */
(()=>{
'use strict';
const api=window.HisabProAPI,hub=window.Hisab15,modal=document.getElementById('modal-root');
if(!api||!hub||!modal)return;
const copy={
 smartnote:['নোট থেকে হিসাব','Smart note','<path d="M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h5"/>'],
 members:['মেসের সদস্য যোগ','Add mess member','<path d="M3 20v-2a4 4 0 0 1 4-4h5m5 0v8m-4-4h8"/><circle cx="9" cy="7" r="4"/>'],
 invoices:['মেসের ইনভয়েস','Mess invoices','<path d="M5 3h10l4 4v14H5zM14 3v5h5M8 12h8m-8 4h8"/>']
};
function paint(){
 const list=modal.querySelector('.choice-list');
 if(!list||list.querySelector('[data-hp25-rent-shortcut]')||!list.querySelector('[data-modal="attendance"]'))return;
 for(const [id,[bn,en,shape]] of Object.entries(copy)){
   const button=document.createElement('button');
   button.type='button';button.className='choice-button';button.dataset.hp25RentShortcut=id;
   button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+shape+'</svg>';
   button.append(document.createTextNode(hub.t(bn,en)));list.append(button);
 }
}
new MutationObserver(paint).observe(modal,{childList:true});
modal.addEventListener('click',event=>{
 const button=event.target.closest?.('[data-hp25-rent-shortcut]'),key=button?.dataset.hp25RentShortcut;
 if(!Object.hasOwn(copy,key||''))return;
 event.preventDefault();event.stopPropagation();
 api.closeModal();
 if(key==='smartnote'){hub.open(key);return;}
 if(typeof window.HisabRent15?.openTab==='function'){
   window.HisabRent15.openTab(key);
   if(key==='members')document.querySelector('.hp20-rent-people button[data-rent-action="person"]:not([data-id])')?.click();
 }else hub.open('rent');
},true);
paint();
})();
