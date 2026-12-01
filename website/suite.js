(() => {
  const root = document.documentElement;
  const theme = document.getElementById('site-theme');
  const language = document.getElementById('site-language');
  function read(name) {
    try { return localStorage.getItem('chronos-pages-' + name); }
    catch { return null; }
  }
  function write(name, value) {
    try { localStorage.setItem('chronos-pages-' + name, value); }
    catch {}
  }
  function applyTheme() {
    root.dataset.theme = theme.value;
  }
  function applyLanguage() {
    const en = language.value === 'en';
    root.lang = en ? 'en' : 'zh-CN';
    for(const node of document.querySelectorAll('[data-en][data-zh]')) {
      const value = en ? node.dataset.en : node.dataset.zh;
      if(node.parentElement.id === 'product-heading' && !en) {
        const parts = value.split('<br>');
        node.replaceChildren(parts[0], document.createElement('br'), parts[1] || '');
      } else {
        node.textContent = value;
      }
    }
  }
  const savedTheme = read('theme');
  theme.value = ['system','light','dark','tactical'].includes(savedTheme) ? savedTheme : 'system';
  const savedLanguage = read('language');
  language.value = ['zh','en'].includes(savedLanguage) ? savedLanguage : (navigator.language.startsWith('zh') ? 'zh' : 'en');
  applyTheme();
  applyLanguage();
  theme.addEventListener('change', () => { applyTheme(); write('theme', theme.value); });
  language.addEventListener('change', () => { applyLanguage(); write('language', language.value); });
  const image = document.querySelector('.preview-frame img');
  const buttons = [...document.querySelectorAll('.preview-choice')];
  let pending;
  for(const button of buttons) {
    button.addEventListener('click', async () => {
      pending = button;
      const preview = new Image();
      preview.src = button.dataset.src;
      try { await preview.decode(); } catch { return; }
      if(pending !== button) return;
      image.classList.remove('is-changing');
      image.src = preview.src;
      requestAnimationFrame(() => { if(pending === button) image.classList.add('is-changing'); });
      for(const choice of buttons) choice.setAttribute('aria-pressed', String(choice === button));
    });
  }
})();
