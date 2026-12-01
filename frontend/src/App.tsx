import { useEffect, useState, type ReactNode } from 'react';
import { Check, RefreshCw, Trash2, TriangleAlert, X } from 'lucide-react';
import type { Course } from './types';
import { useThemeSystem } from './theme/themes';
import { useWorkspace } from './hooks/useWorkspace';
import { useRustDesk } from './hooks/useRustDesk';
import AppShell, { ALL_ROUTES, type RouteKey } from './layout/AppShell';
import { AppearancePicker } from './components/AppearancePicker';
import { BrandMark, EmptyState, Modal } from './components/UI';
import LoginPage from './pages/LoginPage';
import OverviewPage from './pages/OverviewPage';
import RustDeskPage from './pages/RustDeskPage';
import InfrastructurePage from './pages/InfrastructurePage';
import CalendarPage from './pages/CalendarPage';
import EntriesPage from './pages/EntriesPage';
import GithubPage from './pages/GithubPage';
import NewsPage from './pages/NewsPage';
import SettingsPage from './pages/SettingsPage';
import { ago, dayLabel, formatTime } from './utils/format';

function resolveRoute(): RouteKey {
  const hash = location.hash.slice(1) || 'home';
  if (hash === 'design') return 'settings';
  return ALL_ROUTES.find((r) => r.key === hash)?.key ?? 'home';
}

export default function App() {
  const theme = useThemeSystem();
  const workspace = useWorkspace();
  const [route, setRoute] = useState<RouteKey>(resolveRoute);
  const [now, setNow] = useState(() => new Date());
  const [selectedNode, setSelectedNode] = useState('server');
  const [refreshTick, setRefreshTick] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const [moreOpen, setMoreOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [noticeModal, setNoticeModal] = useState<{ title: string; body: ReactNode } | null>(null);

  const rustdeskSummary = useRustDesk('1h', refreshTick, workspace.auth === true && route !== 'rustdesk');

  useEffect(() => {
    const onHash = () => {
      setRoute(resolveRoute());
      setMoreOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    const clock = window.setInterval(() => {
      if (!document.hidden) setNow(new Date());
    }, 1000);
    return () => clearInterval(clock);
  }, []);

  function navigate(next: RouteKey) {
    location.hash = next;
    setMoreOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function openNode(id: string) {
    setSelectedNode(id);
    navigate('services');
  }

  async function handleRefresh() {
    setRefreshing(true);
    setRefreshTick((t) => t + 1);
    try {
      await workspace.refresh();
    } finally {
      setTimeout(() => setRefreshing(false), 380);
    }
  }

  function openAlertsModal() {
    setAlertsOpen(true);
    if (workspace.data?.alerts.some((a) => !a.seen)) {
      void workspace.markAlertsSeen();
    }
  }

  if (workspace.auth === null) {
    return (
      <div className="cs-login-shell">
        <div className="cs-backdrop" aria-hidden="true" />
        <section className="cs-card" style={{ padding: 32, display: 'grid', gap: 14, minWidth: 280, textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <BrandMark />
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>
            {workspace.error || '正在安全连接工作台会话…'}
          </p>
          {workspace.error && (
            <button type="button" className="cs-btn cs-btn-primary" onClick={() => location.reload()}>
              重新连接
            </button>
          )}
        </section>
      </div>
    );
  }

  if (!workspace.auth) {
    return (
      <LoginPage
        onLogin={workspace.login}
        resolvedTheme={theme.resolved}
        onToggleTheme={theme.toggleMode}
      />
    );
  }

  const { data, config, history } = workspace;
  const unreadAlerts = data?.alerts.filter((a) => !a.resolved && !a.seen) ?? [];

  return (
    <AppShell
      route={route}
      onNavigate={navigate}
      username={config?.username || '管理员'}
      resolvedTheme={theme.resolved}
      onToggleTheme={theme.toggleMode}
      onOpenAppearance={() => setAppearanceOpen(true)}
      onOpenAlerts={openAlertsModal}
      onRefresh={() => void handleRefresh()}
      refreshing={refreshing}
      activeAlertsCount={unreadAlerts.length}
      rustdeskOnline={rustdeskSummary.response?.snapshot.data?.data?.online}
      onLogout={() =>
        workspace.logout().catch((err) => setNoticeModal({ title: '退出失败', body: (err as Error).message }))
      }
      moreOpen={moreOpen}
      setMoreOpen={setMoreOpen}
    >
      {workspace.error && (
        <div className="cs-banner" role="alert" style={{ marginBottom: 'var(--gap)', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <TriangleAlert size={16} />
            <span>{workspace.error}</span>
          </div>
          <button type="button" className="cs-btn cs-btn-sm" onClick={() => void handleRefresh()}>
            重试
          </button>
        </div>
      )}

      {route === 'rustdesk' ? (
        <RustDeskPage refreshSignal={refreshTick} />
      ) : !data || !config ? (
        <section className="cs-card" style={{ padding: 48, display: 'grid', placeItems: 'center', gap: 12 }}>
          <RefreshCw size={22} className="cs-spin" style={{ color: 'var(--accent)' }} />
          <p style={{ color: 'var(--text-muted)' }}>正在读取实时监控与课表数据…</p>
        </section>
      ) : route === 'home' ? (
        <OverviewPage
          data={data}
          history={history}
          rustdesk={rustdeskSummary.response}
          now={now}
          onNavigate={navigate}
          onOpenNode={openNode}
          onOpenCourse={setSelectedCourse}
          onOpenAlerts={openAlertsModal}
          onClearAlerts={() => void workspace.clearAlerts()}
        />
      ) : route === 'calendar' ? (
        <CalendarPage calendar={data.calendar} onOpenCourse={setSelectedCourse} />
      ) : route === 'entries' ? (
        <EntriesPage items={data.entries} onSave={(items) => workspace.save({ entries: items })} />
      ) : route === 'services' ? (
        <InfrastructurePage data={data} selectedNode={selectedNode} onSelectNode={setSelectedNode} />
      ) : route === 'github' ? (
        <GithubPage source={data.github} />
      ) : route === 'news' ? (
        <NewsPage source={data.news} />
      ) : (
        <SettingsPage
          config={config}
          onSave={workspace.save}
          onRefresh={workspace.refresh}
          appearance={theme.appearance}
          onChangeAppearance={theme.setAppearance}
        />
      )}

      {data && (
        <footer className="cs-footer">
          <span>Chronos Studio · 个人综合控制中心</span>
          <span>服务器数据同步于 {ago(data.server_time)}</span>
        </footer>
      )}

      {appearanceOpen && (
        <Modal title="外观与配色" onClose={() => setAppearanceOpen(false)}>
          <AppearancePicker value={theme.appearance} onChange={theme.setAppearance} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
            <button
              type="button"
              className="cs-btn cs-btn-sm"
              onClick={() => {
                setAppearanceOpen(false);
                navigate('settings');
              }}
            >
              更多外观设置
            </button>
          </div>
        </Modal>
      )}

      {selectedCourse && (
        <Modal title="课程详情" onClose={() => setSelectedCourse(null)}>
          <div style={{ display: 'grid', gap: 10 }}>
            <h3 style={{ fontSize: 20, fontWeight: 720 }}>{selectedCourse.title}</h3>
            <p style={{ color: 'var(--text-secondary)' }}>
              {dayLabel(selectedCourse.start)} ·{' '}
              {selectedCourse.untimed
                ? '时间待定'
                : selectedCourse.all_day
                  ? '全天'
                  : `${formatTime(selectedCourse.start)}—${formatTime(selectedCourse.end)}`}
            </p>
            <p>地点：{selectedCourse.location || '地点待定'}</p>
            {selectedCourse.teacher && <p>教师：{selectedCourse.teacher}</p>}
            {selectedCourse.periods && <p>节次：{selectedCourse.periods}</p>}
            {selectedCourse.warning && (
              <div className="cs-banner" style={{ padding: '8px 12px' }}>
                <TriangleAlert size={15} />
                <span>{selectedCourse.warning}</span>
              </div>
            )}
            <pre
              style={{
                whiteSpace: 'pre-wrap',
                fontFamily: 'inherit',
                fontSize: 13,
                color: 'var(--text-muted)',
                paddingTop: 12,
                borderTop: '1px solid var(--border)',
              }}
            >
              {selectedCourse.description || '暂无额外备注'}
            </pre>
            <small style={{ color: 'var(--text-muted)' }}>日历来源：{selectedCourse.calendar}</small>
          </div>
        </Modal>
      )}

      {alertsOpen && (
        <Modal title="提醒中心" onClose={() => setAlertsOpen(false)}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              恢复后会自动消除；手动清除的异常在恢复前不会重复提醒
            </span>
            {Boolean(data?.alerts.length) && (
              <button
                type="button"
                className="cs-btn cs-btn-sm"
                onClick={() => void workspace.clearAlerts()}
              >
                <Trash2 size={13} />
                清空全部
              </button>
            )}
          </div>
          <div className="cs-list-stack">
            {data?.alerts.length ? (
              data.alerts.map((alert) => (
                <article
                  key={alert.id}
                  style={{
                    padding: 14,
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--surface-inset)',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      {alert.resolved ? (
                        <Check size={15} style={{ color: 'var(--good)' }} />
                      ) : (
                        <TriangleAlert size={15} style={{ color: 'var(--warn)' }} />
                      )}
                      <strong style={{ fontSize: 13.5 }}>{alert.title}</strong>
                    </div>
                    {alert.detail && <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{alert.detail}</p>}
                    <small style={{ display: 'block', marginTop: 6, fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {ago(alert.created)} · {alert.resolved ? '已恢复' : '待关注'}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="cs-icon-btn"
                    style={{ width: 32, height: 32, flexShrink: 0 }}
                    aria-label={`清除提醒 ${alert.title}`}
                    title="清除此条提醒"
                    onClick={() => void workspace.dismissAlert(alert.id)}
                  >
                    <X size={15} />
                  </button>
                </article>
              ))
            ) : (
              <EmptyState>当前运行平稳，没有未处理的提醒</EmptyState>
            )}
          </div>
        </Modal>
      )}

      {noticeModal && (
        <Modal title={noticeModal.title} onClose={() => setNoticeModal(null)}>
          {noticeModal.body}
        </Modal>
      )}
    </AppShell>
  );
}
