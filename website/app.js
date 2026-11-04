const root = document.documentElement;
const toggle = document.querySelector('#theme-toggle');
const colors = [
  ['macaron', '彩色', '#d4e8df', '#ded9ef', '#f1d8d1', '#5667ae', '#bac8ff'],
  ['mint', '薄荷绿', '#c6e9dd', '#d5e7f3', '#e5daf0', '#246850', '#8edfc0'],
  ['sky', '天空蓝', '#c8def5', '#d8cff1', '#e6d8e7', '#375fa1', '#a5c7fa'],
  ['lavender', '薰衣紫', '#d9d0ef', '#eee0ef', '#d7e5ef', '#655192', '#c7b6f1'],
  ['peach', '蜜桃橙', '#f2d5c1', '#ecd2d7', '#e8e0cf', '#87503b', '#f2c4a9'],
  ['rose', '玫瑰粉', '#ebcddd', '#e5d9ee', '#f0e1d4', '#8d4564', '#edb2cf'],
  ['ice', '冰川青', '#c5e6ec', '#d1ddf1', '#d0e8e0', '#2c647b', '#a1dcea'],
  ['lemon', '奶油黄', '#eee7bd', '#dce8c9', '#f0dfd2', '#606c30', '#d9df9c'],
  ['cocoa', '可可棕', '#e8d8ca', '#e6dfd6', '#dbd4d8', '#725344', '#dec5b4'],
  ['industrial', '工业废土', '#d6d0c3', '#c8c5bc', '#ddd6c7', '#8c421c', '#f4b47d']
];
let selected = 'macaron';
try { selected = localStorage.getItem('chronos-monitoring-site-color') || localStorage.getItem('chronos-pages-color') || selected; } catch {}
if (!colors.some(c => c[0] === selected)) selected = 'macaron';
colors.forEach(([id, name, color, second]) => {
  const button = document.createElement('button');
  button.className = 'swatch';
  button.dataset.palette = id;
  button.setAttribute('aria-label', name);
  button.title = name;
  button.style.setProperty('--swatch', id === 'macaron' ? `linear-gradient(135deg,${color},${second},#f2cec1)` : color);
  button.addEventListener('click', () => { selected = id; reflect(); });
  document.querySelector('.swatches').append(button);
});
function reflect() {
  const dark = root.dataset.theme === 'dark';
  const color = colors.find(c => c[0] === selected);
  root.dataset.palette = selected;
  const mix = (hex, factor) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * factor).toString(16).padStart(2, '0')).join('');
  ['--glow1', '--glow2', '--glow3'].forEach((key, i) => root.style.setProperty(key, dark ? mix(color[i + 2], .25) : color[i + 2]));
  root.style.setProperty('--accent', color[dark ? 6 : 5]);
  toggle.setAttribute('aria-label', `切换到${dark ? '浅色' : '深色'}模式`);
  toggle.setAttribute('aria-pressed', String(dark));
  document.querySelector('#hero-preview').src = `assets/workspace-${dark ? 'dark' : 'light'}.png`;
  document.querySelector('#hero-preview').alt = `Chronos 工作台彩色主题${dark ? '深色' : '浅色'}总览，课程、设备和资讯全部为虚构演示数据`;
  document.querySelectorAll('.swatch').forEach(button => {
    button.classList.toggle('selected', button.dataset.palette === selected);
    button.setAttribute('aria-pressed', String(button.dataset.palette === selected));
  });
  document.querySelector('#palette-name').textContent = color[1];
  const demo = `demo/?theme=${selected}&mode=${dark ? 'dark' : 'light'}`;
  document.querySelectorAll('.demo-link').forEach(link => { link.href = demo; });
  document.querySelector('#preview-open').href = demo;
  document.querySelector('meta[name="theme-color"]').content = dark ? '#111623' : '#f4f5f9';
  try {
    localStorage.setItem('chronos-monitoring-site-theme', dark ? 'dark' : 'light');
    localStorage.setItem('chronos-monitoring-site-color', selected);
  } catch {}
}
toggle.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  reflect();
});
const panels = {
  next: '<div class="focus-kicker">下一门课 · 明天 09:00</div><h4>信息可视化</h4><p>设计楼 A302 · 示例教师</p><div class="focus-detail"><span>ICS 只读订阅</span><span>日 / 周 / 月 ↗</span></div>',
  pulse: '<div class="focus-kicker">3 台设备 · 独立采样</div><div class="focus-devices"><span>云服务器<b>12<small>%</small></b></span><span>家庭 NAS<b>18<small>%</small></b></span><span>我的电脑<b>24<small>%</small></b></span></div><div class="sample-line"></div><div class="focus-detail"><span>CPU 使用率 · 虚构读数</span><span>24h 历史 ↗</span></div>',
  sites: '<div class="focus-kicker">云服务器探测 · 600 秒一次</div><h4>网站与证书</h4><div class="site-demo-row"><span>项目主页 <i class="status-dot"></i></span><b>47 天</b></div><div class="site-demo-row"><span>资讯站点 <i class="status-dot"></i></span><b>58 天</b></div><div class="focus-detail"><span>示例证书剩余天数</span><span>服务详情 ↗</span></div>'
};
const tabs = [...document.querySelectorAll('[data-focus]')];
function setTab(button) {
  tabs.forEach(tab => {
    tab.setAttribute('aria-selected', String(tab === button));
    tab.tabIndex = tab === button ? 0 : -1;
  });
  const panel = document.querySelector('#focus-panel');
  panel.innerHTML = panels[button.dataset.focus];
  panel.setAttribute('aria-labelledby', button.id);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (panel.getAnimations) panel.getAnimations().forEach(animation => animation.cancel());
    panel.animate([{opacity: .25, transform: 'translateY(6px)'}, {opacity: 1, transform: 'none'}], {duration: 220, easing: 'cubic-bezier(.22,1,.36,1)'});
  }
}
tabs.forEach((button, i) => {
  button.addEventListener('click', () => setTab(button));
  button.addEventListener('keydown', event => {
    let index;
    if (event.key === 'ArrowRight') index = (i + 1) % tabs.length;
    if (event.key === 'ArrowLeft') index = (i - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') index = 0;
    if (event.key === 'End') index = tabs.length - 1;
    if (index !== undefined) { event.preventDefault(); tabs[index].focus(); setTab(tabs[index]); }
  });
});
const paths = {
  calendar:'M7 3v4m10-4v4M4 10h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1ZM8 14h1m6 0h1m-8 3h1m6 0h1',
  server:'M4 4h16v6H4zM4 14h16v6H4zM7 7h.1M7 17h.1M12 7h5m-5 10h5',
  shield:'M12 3 4 6v6c0 4 4 7 8 9 4-2 8-5 8-9V6Zm-4 9 3 3 5-6',
  grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  branch:'M6 6v12m12-12v3a6 6 0 0 1-6 6H6M8 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm0 16a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM20 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  news:'M5 3h14v18H5zM8 7h8M8 11h3m3 0h2M8 15h8M8 18h8',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
  bell:'M4 17h16l-2-3v-4a6 6 0 0 0-12 0v4Zm6 3h4',
  settings:'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6'
};
document.querySelectorAll('[data-icon]').forEach(element => {
  element.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[element.dataset.icon]}"/></svg>`;
});
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
  }), {threshold: .08});
  document.querySelectorAll('.reveal').forEach(element => { element.classList.add('will-reveal'); observer.observe(element); });
}
reflect();
