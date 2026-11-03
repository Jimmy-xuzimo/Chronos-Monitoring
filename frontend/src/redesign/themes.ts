import { useEffect, useState } from 'react';

export const themes = [
  { id:'macaron',name:'彩色',colors:['#d4e8df','#ded9ef','#f1d8d1'],accent:'#42566d',dark:'#d5e1f4',secondary:'#896c98' },
  { id:'mint',name:'薄荷绿',colors:['#c6e9dd','#d5e7f3','#e5daf0'],accent:'#246850',dark:'#8edfc0',secondary:'#58769a' },
  { id:'sky',name:'天空蓝',colors:['#c8def5','#d8cff1','#e6d8e7'],accent:'#375fa1',dark:'#a5c7fa',secondary:'#8972ad' },
  { id:'lavender',name:'薰衣紫',colors:['#d9d0ef','#eee0ef','#d7e5ef'],accent:'#655192',dark:'#c7b6f1',secondary:'#99758a' },
  { id:'peach',name:'蜜桃橙',colors:['#f2d5c1','#ecd2d7','#e8e0cf'],accent:'#87503b',dark:'#f2c4a9',secondary:'#9f697e' },
  { id:'rose',name:'玫瑰粉',colors:['#ebcddd','#e5d9ee','#f0e1d4'],accent:'#8d4564',dark:'#edb2cf',secondary:'#7b71a0' },
  { id:'ice',name:'冰川青',colors:['#c5e6ec','#d1ddf1','#d0e8e0'],accent:'#2c647b',dark:'#a1dcea',secondary:'#6578a0' },
  { id:'lemon',name:'奶油黄',colors:['#eee7bd','#dce8c9','#f0dfd2'],accent:'#606c30',dark:'#d9df9c',secondary:'#8c7957' },
  { id:'cocoa',name:'可可棕',colors:['#e8d8ca','#e6dfd6','#dbd4d8'],accent:'#725344',dark:'#dec5b4',secondary:'#89758b' },
  { id:'industrial',name:'工业废土',colors:['#d6d0c3','#c8c5bc','#ddd6c7'],accent:'#8c421c',dark:'#f4b47d',secondary:'#69706b' },
] as const;
export type ThemeId = typeof themes[number]['id'];
export type Appearance = { themeId:ThemeId; mode:'light'|'dark'; density:'compact'|'standard'; effects:'standard'|'enhanced'|'low' };
const key='workspace-v3-appearance';
const stored=(name:string)=>{try{return localStorage.getItem(name);}catch{return null;}};
const valid=(id:unknown):id is ThemeId=>themes.some(t=>t.id===id);
export function readAppearance():Appearance {
  let saved:any={};try{const value=JSON.parse(stored(key)||'{}');saved=value&&typeof value==='object'?value:{};}catch{}
  const old=stored('workspace-v2-palette');
  const migrated:Record<string,ThemeId>={aurora:'lavender',sunset:'peach',ocean:'ice'};
  const oldMode=stored('workspace-v2-mode');
  return {themeId:valid(saved.themeId)?saved.themeId:migrated[old||'']||'macaron',mode:saved.mode==='dark'||saved.mode==='light'?saved.mode:oldMode==='dark'||oldMode==='light'?oldMode:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light',density:saved.density==='standard'?'standard':'compact',effects:['standard','enhanced','low'].includes(saved.effects)?saved.effects:'standard'};
}
export function themeTokens(id:ThemeId,mode:'light'|'dark') {
  const t=themes.find(x=>x.id===id)||themes[0],dark=mode==='dark',industrial=id==='industrial';
  return {
    '--bg':industrial?(dark?'#191b1b':'#dcd7cb'):(dark?'#131922':'#f2f5f6'),
    '--text':industrial?(dark?'#f6f1e8':'#292b27'):(dark?'#f4f7fc':'#1d293b'),
    '--muted':industrial?(dark?'#d2cec3':'#55594f'):(dark?'#c9d3e2':'#4e5e74'),
    '--accent':dark?t.dark:t.accent,'--accent-strong':t.accent,'--accent-second':t.secondary,
    '--g1':t.colors[0],'--g2':t.colors[1],'--g3':t.colors[2],
    '--line':dark?'rgba(197,213,230,.21)':'rgba(60,78,100,.18)',
    '--glass':industrial?(dark?'rgba(35,38,37,.98)':'rgba(232,228,218,.97)'):(dark?'rgba(29,38,52,.97)':'rgba(255,255,255,.89)'),
    '--glass-inner':dark?'rgba(255,255,255,.035)':'rgba(255,255,255,.38)',
    '--hover':dark?'rgba(196,212,244,.1)':'rgba(65,92,133,.07)',
    '--selection':dark?'rgba(196,212,244,.13)':'rgba(65,92,133,.09)',
    '--edge':dark?'rgba(224,238,252,.2)':'rgba(255,255,255,.94)',
    '--shine':industrial?'transparent':dark?'rgba(227,237,255,.045)':'rgba(255,255,255,.24)',
    '--warning':dark?'#ffd197':'#885014','--success':dark?'#8be0b9':'#236747',
    '--radius':industrial?'5px':'20px','--radius-inner':industrial?'4px':'12px','--radius-control':industrial?'4px':'10px',
    '--shadow':industrial?(dark?'3px 4px 0 #0005':'3px 4px 0 #565c4826'):(dark?'0 8px 28px #0003':'0 8px 24px #354d7312'),
    '--tone-peach':dark?'#f4c6a6':'#795134','--tone-mint':dark?'#a9e3d3':'#2d6a5a',
    '--tone-lavender':dark?'#d6c7f2':'#665086','--tone-sage':dark?'#c4dfb4':'#4f6b36',
    '--tone-rose':dark?'#efbfd5':'#87516b','--tone-sky':dark?'#b4d7f4':'#3c637f',
  };
}
export function useThemeSystem() {
  const [appearance,setAppearance]=useState<Appearance>(readAppearance);
  useEffect(()=>{
    const root=document.documentElement;
    root.dataset.glassTheme=appearance.mode;root.dataset.glassPalette=appearance.themeId;
    root.dataset.density=appearance.density;root.dataset.effects=appearance.effects;
    Object.entries(themeTokens(appearance.themeId,appearance.mode)).forEach(([k,v])=>root.style.setProperty(k,v));
    root.style.colorScheme=appearance.mode;
    try{localStorage.setItem(key,JSON.stringify(appearance));}catch{/* Appearance still works when browser storage is unavailable. */}
    const color=themes.find(t=>t.id===appearance.themeId)![appearance.mode==='dark'?'dark':'accent'];
    const icon=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="${appearance.themeId==='industrial'?4:13}" fill="${color}"/><g fill="none" stroke="${appearance.mode==='dark'?'#17202b':'#fff'}" stroke-width="2.5" stroke-linecap="round"><rect x="10" y="11" width="28" height="21" rx="2"/><path d="M18 38h12m-6-6v6M16 18l4 3-4 3m9 0h6"/></g></svg>`;
    document.querySelector<HTMLLinkElement>('link[rel=icon]')?.setAttribute('href','data:image/svg+xml,'+encodeURIComponent(icon));
  },[appearance]);
  return {appearance,setAppearance,toggle:()=>setAppearance(a=>({...a,mode:a.mode==='dark'?'light':'dark'}))};
}
