import type { ReactNode } from 'react';
import {
  Activity,
  Bell,
  CalendarDays,
  Command,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Monitor,
  Moon,
  MoreHorizontal,
  Newspaper,
  Palette,
  RefreshCw,
  Server,
  Settings2,
  Sun,
} from 'lucide-react';
import { BrandMark } from '../components/UI';
import type { ResolvedMode } from '../theme/themes';

export type RouteKey = 'home' | 'calendar' | 'entries' | 'services' | 'rustdesk' | 'github' | 'news' | 'settings';

export type NavItem = { key: RouteKey; label: string; icon: typeof LayoutDashboard };

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: '工作台',
    items: [
      { key: 'home', label: '总览', icon: LayoutDashboard },
      { key: 'calendar', label: '个人课表', icon: CalendarDays },
      { key: 'entries', label: '常用入口', icon: Command },
    ],
  },
  {
    label: '基础设施',
    items: [
      { key: 'services', label: '设备与服务', icon: Server },
      { key: 'rustdesk', label: 'RustDesk 远控', icon: Monitor },
    ],
  },
  {
    label: '动态与管理',
    items: [
      { key: 'github', label: 'GitHub', icon: GitBranch },
      { key: 'news', label: 'AI 资讯', icon: Newspaper },
      { key: 'settings', label: '系统设置', icon: Settings2 },
    ],
  },
];

export const ALL_ROUTES: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

const MOBILE_DOCK_KEYS: { key: RouteKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'home', label: '总览', icon: LayoutDashboard },
  { key: 'calendar', label: '课表', icon: CalendarDays },
  { key: 'services', label: '设备', icon: Server },
  { key: 'rustdesk', label: '远控', icon: Monitor },
];

export default function AppShell({
  route,
  onNavigate,
  username,
  resolvedTheme,
  onToggleTheme,
  onOpenAppearance,
  onOpenAlerts,
  onRefresh,
  refreshing,
  activeAlertsCount,
  rustdeskOnline,
  onLogout,
  moreOpen,
  setMoreOpen,
  children,
}: {
  route: RouteKey;
  onNavigate: (next: RouteKey) => void;
  username: string;
  resolvedTheme: ResolvedMode;
  onToggleTheme: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onOpenAppearance: () => void;
  onOpenAlerts: () => void;
  onRefresh: () => void;
  refreshing: boolean;
  activeAlertsCount: number;
  rustdeskOnline: number | null | undefined;
  onLogout: () => void;
  moreOpen: boolean;
  setMoreOpen: (v: boolean) => void;
  children: ReactNode;
}) {
  const currentTitle = ALL_ROUTES.find((r) => r.key === route)?.label ?? '总览';

  return (
    <div className="cs-shell">
      <div className="cs-backdrop" aria-hidden="true" />

      <aside className="cs-sidebar">
        <a
          href="#home"
          aria-label="Chronos 工作台总览"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('home');
          }}
        >
          <BrandMark />
        </a>

        <nav className="cs-nav" aria-label="主导航">
          {NAV_GROUPS.map((group) => (
            <div className="cs-nav-group" key={group.label}>
              <div className="cs-nav-label">{group.label}</div>
              {group.items.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  className={`cs-nav-item ${route === key ? 'active' : ''}`}
                  aria-current={route === key ? 'page' : undefined}
                  title={label}
                  onClick={() => onNavigate(key)}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                  {key === 'rustdesk' && typeof rustdeskOnline === 'number' && (
                    <span className="cs-nav-badge">{rustdeskOnline}</span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="cs-sidebar-foot">
          <span className="cs-avatar" aria-hidden="true">
            {(username || 'Z').slice(0, 1).toUpperCase()}
          </span>
          <div className="cs-account-meta">
            <strong>{username || '已登录'}</strong>
            <small>个人控制中心</small>
          </div>
          <button type="button" className="cs-icon-btn" aria-label="退出登录" title="退出登录" onClick={onLogout}>
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      <div className="cs-content-wrap">
        <header className="cs-topbar">
          <div className="cs-topbar-left">
            <span className="cs-mobile-brand" aria-hidden="true">
              <Activity size={17} strokeWidth={2.5} />
            </span>
            <strong className="cs-topbar-title">{currentTitle}</strong>
          </div>

          <div className="cs-topbar-right">
            <button type="button" className="cs-icon-btn" aria-label="刷新数据" title="刷新数据" onClick={onRefresh}>
              <RefreshCw size={17} className={refreshing ? 'cs-spin' : ''} />
            </button>
            <button type="button" className="cs-icon-btn" aria-label="外观与配色" title="外观与配色" onClick={onOpenAppearance}>
              <Palette size={17} />
            </button>
            <button
              type="button"
              className="cs-icon-btn"
              aria-label={resolvedTheme === 'dark' ? '切换浅色' : '切换深色'}
              title={resolvedTheme === 'dark' ? '切换浅色' : '切换深色'}
              onClick={onToggleTheme}
            >
              {resolvedTheme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button type="button" className="cs-icon-btn" aria-label="提醒中心" title="提醒中心" onClick={onOpenAlerts}>
              <Bell size={17} />
              {activeAlertsCount > 0 && <span className="cs-dot-badge" aria-hidden="true" />}
            </button>
          </div>
        </header>

        <main className="cs-main" key={route}>
          {children}
        </main>
      </div>

      <nav className="cs-mobile-dock" aria-label="手机导航">
        {MOBILE_DOCK_KEYS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            className={route === key && !moreOpen ? 'active' : ''}
            aria-current={route === key ? 'page' : undefined}
            onClick={() => onNavigate(key)}
          >
            <Icon size={19} />
            <span>{label}</span>
          </button>
        ))}
        <button
          type="button"
          aria-expanded={moreOpen}
          className={moreOpen || !MOBILE_DOCK_KEYS.some((m) => m.key === route) ? 'active' : ''}
          onClick={() => setMoreOpen(!moreOpen)}
        >
          <MoreHorizontal size={19} />
          <span>更多</span>
        </button>
      </nav>

      {moreOpen && (
        <>
          <button type="button" className="cs-sheet-backdrop" aria-label="关闭更多菜单" onClick={() => setMoreOpen(false)} />
          <section className="cs-more-sheet" aria-label="更多页面">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <strong style={{ fontSize: 15 }}>全部功能</strong>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{username}</span>
            </div>
            <div className="cs-more-grid">
              {ALL_ROUTES.filter((item) => !MOBILE_DOCK_KEYS.some((m) => m.key === item.key)).map(
                ({ key, label, icon: Icon }) => (
                  <button key={key} type="button" onClick={() => onNavigate(key)}>
                    <Icon size={17} style={{ color: 'var(--accent)' }} />
                    <span>{label}</span>
                  </button>
                ),
              )}
              <button type="button" onClick={onLogout}>
                <LogOut size={17} style={{ color: 'var(--danger)' }} />
                <span>退出登录</span>
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
