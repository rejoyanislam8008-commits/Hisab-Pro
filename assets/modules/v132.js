/* Hisab Pro v1.3.2 - visual theme only; never modify finance records. */
(() => {
  'use strict';
  const KEY = 'hisab-pro-visual-theme-v132';
  const root = document.documentElement;
  const icons = {
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.6 8.6 0 1 0 20.5 14.5Z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>'
  };
  let theme = root.classList.contains('hp-dark') ? 'dark' : 'light';
  function setTheme(next) {
    theme = next === 'light' ? 'light' : 'dark';
    root.classList.toggle('hp-dark', theme === 'dark');
    root.setAttribute('data-hp-theme', theme);
    root.style.colorScheme = theme;
    try { localStorage.setItem(KEY, theme); } catch (_) {}
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#071720' : '#eef5f1';
    updateControls();
  }
  function updateControls() {
    const btn = document.getElementById('hp-theme-toggle');
    if (btn) {
      btn.innerHTML = theme === 'dark' ? icons.sun : icons.moon;
      btn.title = theme === 'dark' ? 'লাইট থিম চালু করুন' : 'ডার্ক থিম চালু করুন';
      btn.setAttribute('aria-label', btn.title);
      btn.setAttribute('aria-pressed', String(theme === 'dark'));
    }
    document.querySelectorAll('[data-hp-set-theme]').forEach(el=>{
      el.setAttribute('aria-pressed', String(el.dataset.hpSetTheme === theme));
    });
  }
  function ensureHeader() {
    const parent = document.querySelector('.top-actions');
    if(!parent || document.getElementById('hp-theme-toggle')) return;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'hp-theme-toggle';
    btn.className = 'icon-button hp-theme-toggle';
    btn.setAttribute('data-hp-theme-toggle','');
    parent.insertBefore(btn,parent.firstChild);
  }
  function ensureSettings() {
    const main = document.getElementById('app-main');
    if (!main || window.HisabProAPI?.ui?.().view !== 'settings' || main.querySelector('.ed-theme-settings')) return;
    const section = document.createElement('section');
    section.className = 'ed-theme-settings';
    section.innerHTML = `<h2>অ্যাপের রং ও থিম</h2><p>আপনার পছন্দমতো Light বা Dark নির্বাচন করুন। পরিবর্তন সেভ থাকবে; হিসাবের ডেটা অপরিবর্তিত থাকবে।</p><div class="ed-theme-options"><button type="button" class="ed-theme-option" data-hp-set-theme="light">${icons.sun} লাইট থিম</button><button type="button" class="ed-theme-option" data-hp-set-theme="dark">${icons.moon} ডার্ক থিম</button></div>`;
    main.prepend(section);
  }
  const smallIcon = (path) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  const smallIcons = [
    smallIcon('<path d="M4 17 10 11 14 15 20 7"/><path d="M15 7h5v5"/>'),
    smallIcon('<path d="M12 3v18M4 7h16M5 12h14M7 17h10"/>'),
    smallIcon('<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M7 5V3m10 2V3M3 10h18"/>')
  ];
  function decorateHome(){
    const main = document.querySelector('.ed-home');
    if(!main)return;
    main.querySelectorAll('.ed-metric').forEach((el,i)=>{
      if(!el.querySelector('.hp-metric-icon')){
        const icon = document.createElement('span');icon.className='hp-metric-icon';icon.innerHTML=smallIcons[i]||smallIcons[0];el.append(icon);
      }
    });
    const paths = [
      '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 10h18M7 15h4"/>',
      '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
      '<path d="M3 18h18M5 15l5-5 4 3 5-8"/>'
    ];
    main.querySelectorAll('.ed-section-head h2').forEach((el,i)=>{
      if(!el.querySelector('.hp-heading-icon')){
        const span=document.createElement('span');span.className='hp-heading-icon';span.innerHTML=smallIcon(paths[i]||paths[0]);el.prepend(span);
      }
    });
  }
  function onRender(){
    root.classList.add('ed-editorial');
    ensureHeader();
    ensureSettings();
    decorateHome();
    updateControls();
  }
  document.addEventListener('click', e => {
    const direct = e.target.closest('[data-hp-theme-toggle]');
    if (direct) { e.preventDefault();setTheme(theme === 'dark' ? 'light' : 'dark');return; }
    const selected = e.target.closest('[data-hp-set-theme]');
    if(selected){e.preventDefault();setTheme(selected.dataset.hpSetTheme);}
  });
  window.HisabProV132 = { onRender, setTheme };
  setTheme(theme);
  window.HisabProAPI?.render?.();
})();
