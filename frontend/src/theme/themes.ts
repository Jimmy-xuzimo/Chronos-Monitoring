import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

export const THEME_PRESETS = [
  {
    id: 'arknights',
    name: '明日方舟',
    subtitle: '工业切角 · 战术琥珀 · PRTS',
    swatches: ['#b8840a', '#d8dde3', '#191c22'],
    light: {
      accent: '#a97704',
      accentStrong: '#b8840a',
      accentSoft: 'rgba(184, 132, 10, 0.14)',
      accentGlow: 'rgba(184, 132, 10, 0.24)',
      chartRx: '#b8840a',
      chartTx: '#2b5f89',
      orb1: 'transparent',
      orb2: 'transparent',
      orb3: 'transparent',
    },
    dark: {
      accent: '#facc15',
      accentStrong: '#eab308',
      accentSoft: 'rgba(234, 179, 8, 0.16)',
      accentGlow: 'rgba(234, 179, 8, 0.28)',
      chartRx: '#facc15',
      chartTx: '#38bdf8',
      orb1: 'transparent',
      orb2: 'transparent',
      orb3: 'transparent',
    },
  },
  {
    id: 'wasteland',
    name: '工业废土',
    subtitle: '锈铁铆钉 · 警戒条纹 · 硬派机械',
    swatches: ['#b84918', '#d5cfc2', '#556844'],
    light: {
      accent: '#a84214',
      accentStrong: '#b84918',
      accentSoft: 'rgba(184, 73, 24, 0.13)',
      accentGlow: 'rgba(184, 73, 24, 0.22)',
      chartRx: '#b84918',
      chartTx: '#4e6b48',
      orb1: 'transparent',
      orb2: 'transparent',
      orb3: 'transparent',
    },
    dark: {
      accent: '#f08245',
      accentStrong: '#e06424',
      accentSoft: 'rgba(224, 100, 36, 0.18)',
      accentGlow: 'rgba(224, 100, 36, 0.28)',
      chartRx: '#f08245',
      chartTx: '#73b38c',
      orb1: 'transparent',
      orb2: 'transparent',
      orb3: 'transparent',
    },
  },
  {
    id: 'slate',
    name: '曜石蓝',
    subtitle: '冷静精确 · 默认指挥舱',
    swatches: ['#2563eb', '#38bdf8', '#0f172a'],
    light: {
      accent: '#2563eb',
      accentStrong: '#1d4ed8',
      accentSoft: 'rgba(37, 99, 235, 0.10)',
      accentGlow: 'rgba(37, 99, 235, 0.22)',
      chartRx: '#2563eb',
      chartTx: '#0d9488',
      orb1: 'rgba(56, 189, 248, 0.22)',
      orb2: 'rgba(99, 102, 241, 0.16)',
      orb3: 'rgba(14, 165, 233, 0.12)',
    },
    dark: {
      accent: '#60a5fa',
      accentStrong: '#3b82f6',
      accentSoft: 'rgba(96, 165, 250, 0.14)',
      accentGlow: 'rgba(96, 165, 250, 0.28)',
      chartRx: '#60a5fa',
      chartTx: '#2dd4bf',
      orb1: 'rgba(37, 99, 235, 0.24)',
      orb2: 'rgba(14, 165, 233, 0.15)',
      orb3: 'rgba(99, 102, 241, 0.14)',
    },
  },
  {
    id: 'teal',
    name: '清岚青',
    subtitle: '通透自然 · 舒缓低疲劳',
    swatches: ['#0d9488', '#34d399', '#134e4a'],
    light: {
      accent: '#0f766e',
      accentStrong: '#115e59',
      accentSoft: 'rgba(15, 118, 110, 0.10)',
      accentGlow: 'rgba(15, 118, 110, 0.22)',
      chartRx: '#0f766e',
      chartTx: '#2563eb',
      orb1: 'rgba(45, 212, 191, 0.22)',
      orb2: 'rgba(56, 189, 248, 0.15)',
      orb3: 'rgba(16, 185, 129, 0.12)',
    },
    dark: {
      accent: '#2dd4bf',
      accentStrong: '#14b8a6',
      accentSoft: 'rgba(45, 212, 191, 0.14)',
      accentGlow: 'rgba(45, 212, 191, 0.26)',
      chartRx: '#2dd4bf',
      chartTx: '#60a5fa',
      orb1: 'rgba(13, 148, 136, 0.24)',
      orb2: 'rgba(6, 182, 212, 0.15)',
      orb3: 'rgba(16, 185, 129, 0.12)',
    },
  },
  {
    id: 'graphite',
    name: '极简石墨',
    subtitle: '克制中性 · Apple 工业美学',
    swatches: ['#18181b', '#71717a', '#0ea5e9'],
    light: {
      accent: '#18181b',
      accentStrong: '#09090b',
      accentSoft: 'rgba(24, 24, 27, 0.08)',
      accentGlow: 'rgba(24, 24, 27, 0.16)',
      chartRx: '#27272a',
      chartTx: '#0284c7',
      orb1: 'rgba(148, 163, 184, 0.18)',
      orb2: 'rgba(203, 213, 225, 0.18)',
      orb3: 'rgba(125, 211, 252, 0.10)',
    },
    dark: {
      accent: '#e4e4e7',
      accentStrong: '#ffffff',
      accentSoft: 'rgba(228, 228, 231, 0.12)',
      accentGlow: 'rgba(228, 228, 231, 0.22)',
      chartRx: '#e4e4e7',
      chartTx: '#38bdf8',
      orb1: 'rgba(113, 113, 122, 0.18)',
      orb2: 'rgba(63, 63, 70, 0.16)',
      orb3: 'rgba(56, 189, 248, 0.10)',
    },
  },
  {
    id: 'sand',
    name: '暖砂岩',
    subtitle: '温润陶土 · 舒适长阅读',
    swatches: ['#c2410c', '#f59e0b', '#431407'],
    light: {
      accent: '#b45309',
      accentStrong: '#92400e',
      accentSoft: 'rgba(180, 83, 9, 0.10)',
      accentGlow: 'rgba(180, 83, 9, 0.20)',
      chartRx: '#b45309',
      chartTx: '#0f766e',
      orb1: 'rgba(251, 191, 36, 0.20)',
      orb2: 'rgba(251, 146, 60, 0.14)',
      orb3: 'rgba(244, 114, 182, 0.10)',
    },
    dark: {
      accent: '#fbbf24',
      accentStrong: '#f59e0b',
      accentSoft: 'rgba(251, 191, 36, 0.13)',
      accentGlow: 'rgba(251, 191, 36, 0.24)',
      chartRx: '#fbbf24',
      chartTx: '#34d399',
      orb1: 'rgba(180, 83, 9, 0.22)',
      orb2: 'rgba(217, 119, 6, 0.14)',
      orb3: 'rgba(190, 24, 93, 0.10)',
    },
  },
  {
    id: 'indigo',
    name: '暮光紫',
    subtitle: '优雅深邃 · 沉浸暗夜体验',
    swatches: ['#6366f1', '#a855f7', '#1e1b4b'],
    light: {
      accent: '#4f46e5',
      accentStrong: '#4338ca',
      accentSoft: 'rgba(79, 70, 229, 0.10)',
      accentGlow: 'rgba(79, 70, 229, 0.22)',
      chartRx: '#4f46e5',
      chartTx: '#0891b2',
      orb1: 'rgba(129, 140, 248, 0.22)',
      orb2: 'rgba(192, 132, 252, 0.16)',
      orb3: 'rgba(56, 189, 248, 0.12)',
    },
    dark: {
      accent: '#818cf8',
      accentStrong: '#6366f1',
      accentSoft: 'rgba(129, 140, 248, 0.15)',
      accentGlow: 'rgba(129, 140, 248, 0.28)',
      chartRx: '#818cf8',
      chartTx: '#22d3ee',
      orb1: 'rgba(79, 70, 229, 0.25)',
      orb2: 'rgba(147, 51, 234, 0.16)',
      orb3: 'rgba(14, 165, 233, 0.12)',
    },
  },
] as const;

export type ThemeId = (typeof THEME_PRESETS)[number]['id'];
export type ModePreference = 'system' | 'light' | 'dark';
export type ResolvedMode = 'light' | 'dark';
export type Appearance = {
  themeId: ThemeId;
  mode: ModePreference;
  density: 'compact' | 'standard';
  effects: 'standard' | 'enhanced' | 'low';
};

const STORAGE_KEY = 'chronos-studio-v4-ark-appearance';

function readStorage(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function getSystemMode(): ResolvedMode {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function readAppearance(): Appearance {
  let saved: any = {};
  try {
    saved = JSON.parse(readStorage(STORAGE_KEY) || '{}') || {};
  } catch {
    saved = {};
  }
  const themeId: ThemeId = THEME_PRESETS.some((t) => t.id === saved.themeId) ? saved.themeId : 'arknights';
  const mode: ModePreference = ['system', 'light', 'dark'].includes(saved.mode) ? saved.mode : 'system';
  const density = saved.density === 'compact' ? 'compact' : 'standard';
  const effects = ['standard', 'enhanced', 'low'].includes(saved.effects) ? saved.effects : 'standard';
  return { themeId, mode, density, effects };
}

function applyThemeToDocument(appearance: Appearance, resolved: ResolvedMode) {
  const preset = THEME_PRESETS.find((t) => t.id === appearance.themeId) || THEME_PRESETS[0];
  const palette = preset[resolved];
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.dataset.glassTheme = resolved; // preserve compatibility with any existing tests/selectors
  root.dataset.palette = appearance.themeId;
  root.dataset.density = appearance.density;
  root.dataset.effects = appearance.effects;
  root.style.colorScheme = resolved;

  root.style.setProperty('--accent', palette.accent);
  root.style.setProperty('--accent-strong', palette.accentStrong);
  root.style.setProperty('--accent-soft', palette.accentSoft);
  root.style.setProperty('--accent-glow', palette.accentGlow);
  root.style.setProperty('--chart-rx', palette.chartRx);
  root.style.setProperty('--chart-tx', palette.chartTx);
  root.style.setProperty('--orb-1', palette.orb1);
  root.style.setProperty('--orb-2', palette.orb2);
  root.style.setProperty('--orb-3', palette.orb3);

  const isSquareMark = appearance.themeId === 'arknights' || appearance.themeId === 'wasteland';
  const isDarkInk = appearance.themeId === 'arknights' || (resolved === 'dark' && appearance.themeId === 'graphite');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="${isSquareMark ? 3 : 14}" fill="${palette.accentStrong}"/><path d="M10 25h6.5l3.5-9.5 6 18 4-11.5H38" fill="none" stroke="${isDarkInk ? '#14171c' : '#ffffff'}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  document.querySelector<HTMLLinkElement>('link[rel=icon]')?.setAttribute('href', 'data:image/svg+xml,' + encodeURIComponent(svg));
}

export function useThemeSystem() {
  const [appearance, setAppearanceState] = useState<Appearance>(readAppearance);
  const [systemMode, setSystemMode] = useState<ResolvedMode>(getSystemMode);
  const toggleCount = useRef(0);
  const transitioning = useRef(false);
  const resolved: ResolvedMode = appearance.mode === 'system' ? systemMode : appearance.mode;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemMode(mq.matches ? 'dark' : 'light');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    applyThemeToDocument(appearance, resolved);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appearance));
    } catch {
      /* ignore storage errors */
    }
  }, [appearance, resolved]);

  function setAppearance(next: Appearance) {
    setAppearanceState(next);
  }

  function toggleMode(event?: React.MouseEvent<HTMLElement>) {
    if (transitioning.current) return;
    const nextMode: ResolvedMode = resolved === 'dark' ? 'light' : 'dark';
    const nextAppearance: Appearance = { ...appearance, mode: nextMode };
    const reduceMotion =
      appearance.effects === 'low' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const startVT = (document as any).startViewTransition?.bind(document);

    if (!startVT || reduceMotion) {
      setAppearanceState(nextAppearance);
      return;
    }

    transitioning.current = true;
    toggleCount.current += 1;
    const isExpand = toggleCount.current % 2 === 1;
    const rect = event?.currentTarget?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 48;
    const y = rect ? rect.top + rect.height / 2 : 32;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const root = document.documentElement;
    root.dataset.themeTransition = isExpand ? 'expand' : 'collapse';

    const transition = startVT(() => {
      applyThemeToDocument(nextAppearance, nextMode);
      flushSync(() => {
        setAppearanceState(nextAppearance);
      });
    });

    transition.ready
      .then(() => {
        const clipStart = `circle(0px at ${x}px ${y}px)`;
        const clipEnd = `circle(${maxRadius}px at ${x}px ${y}px)`;
        document.documentElement.animate(
          { clipPath: isExpand ? [clipStart, clipEnd] : [clipEnd, clipStart] },
          {
            duration: 480,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'both',
            pseudoElement: isExpand ? '::view-transition-new(root)' : '::view-transition-old(root)',
          },
        );
      })
      .catch(() => {});

    transition.finished.finally(() => {
      delete root.dataset.themeTransition;
      transitioning.current = false;
    });
  }

  return { appearance, resolved, setAppearance, toggleMode };
}
