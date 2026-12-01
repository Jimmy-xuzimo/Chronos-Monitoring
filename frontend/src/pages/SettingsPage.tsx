import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Copy, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../api';
import { AppearancePicker } from '../components/AppearancePicker';
import { iconNames } from '../components/EntryIcons';
import type { Appearance } from '../theme/themes';

const TABS = [
  ['appearance', '外观主题'],
  ['calendar', '课表订阅'],
  ['websites', '网站探测'],
  ['entries', '常用入口'],
  ['sources', '数据源'],
  ['weather', '天气城市'],
  ['agents', '设备节点'],
  ['retention', '数据保留'],
  ['security', '账户安全'],
] as const;

type TabKey = (typeof TABS)[number][0];

export default function SettingsPage({
  config,
  onSave,
  onRefresh,
  appearance,
  onChangeAppearance,
}: {
  config: any;
  onSave: (payload: any) => Promise<void>;
  onRefresh: () => Promise<void>;
  appearance: Appearance;
  onChangeAppearance: (a: Appearance) => void;
}) {
  const [tab, setTab] = useState<TabKey>('appearance');
  const [form, setForm] = useState<any>(() => structuredClone(config));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [ghToken, setGhToken] = useState('');
  const [clearToken, setClearToken] = useState(false);

  const [cityQuery, setCityQuery] = useState('');
  const [locations, setLocations] = useState<any[]>([]);
  const [searchingCity, setSearchingCity] = useState(false);

  const [newAgentName, setNewAgentName] = useState('');
  const [newAgentKind, setNewAgentKind] = useState<'windows' | 'nas' | 'linux'>('windows');
  const [issuedAgent, setIssuedAgent] = useState<{ id: string; name: string; token: string } | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);

  const [account, setAccount] = useState({ current_password: '', new_username: '', new_password: '' });

  useEffect(() => {
    if (!dirty) setForm(structuredClone(config));
  }, [config, dirty]);

  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [dirty]);

  function setField(key: string, value: any) {
    setForm((old: any) => ({ ...old, [key]: value }));
    setDirty(true);
    setMessage('');
    setError('');
  }

  function switchTab(next: TabKey) {
    if (dirty && !window.confirm('当前修改尚未保存，确定放弃并切换吗？')) return;
    setDirty(false);
    setForm(structuredClone(config));
    setGhToken('');
    setClearToken(false);
    setAccount({ current_password: '', new_username: '', new_password: '' });
    setMessage('');
    setError('');
    setTab(next);
  }

  const listKey = tab === 'calendar' ? 'calendars' : tab === 'websites' ? 'services' : 'entries';
  const rows: any[] = form[listKey] || [];

  function updateRow(id: string, field: string, value: any) {
    setField(
      listKey,
      rows.map((r) => (r.id === id ? { ...r, [field]: value } : r)),
    );
  }

  function addRow() {
    const id = crypto.randomUUID().slice(0, 8);
    const blank =
      tab === 'calendar'
        ? { id, name: '新日历', url: '', color: '#2563eb' }
        : tab === 'websites'
          ? { id, name: '新网站', url: '', expected: [200] }
          : { id, name: '新入口', url: '', group: '自托管服务', pinned: false };
    setField(listKey, [...rows, blank]);
  }

  function moveRow(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= rows.length) return;
    const next = [...rows];
    [next[index], next[target]] = [next[target], next[index]];
    setField(listKey, next);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    setError('');
    try {
      if (tab === 'security') {
        await api('/credentials', 'POST', account);
        setAccount({ current_password: '', new_username: '', new_password: '' });
        await onRefresh();
        setMessage('账户凭据已更新，其他设备会话需重新登录。');
      } else {
        const payload =
          tab === 'calendar'
            ? { calendars: form.calendars, semester_start: form.semester_start, semester_weeks: form.semester_weeks }
            : tab === 'websites'
              ? {
                  services: rows.map(({ _codes, ...rest }: any) => ({
                    ...rest,
                    expected:
                      _codes === undefined
                        ? rest.expected
                        : String(_codes)
                            .split(/[,，\s]+/)
                            .filter(Boolean)
                            .map(Number),
                  })),
                }
              : tab === 'entries'
                ? { entries: rows }
                : tab === 'sources'
                  ? {
                      github_user: form.github_user,
                      news_url: form.news_url,
                      ...(clearToken ? { github_token: '' } : ghToken ? { github_token: ghToken } : {}),
                    }
                  : tab === 'weather'
                    ? { weather_location: form.weather_location }
                    : { retention: form.retention };
        await onSave(payload);
        setMessage('设置已保存到服务器。');
      }
      setDirty(false);
      setGhToken('');
      setClearToken(false);
    } catch (cause) {
      setError((cause as Error).message || '保存失败');
    } finally {
      setBusy(false);
    }
  }

  async function createAgent() {
    if (!newAgentName.trim()) return;
    setBusy(true);
    setError('');
    try {
      const res = await api('/agents', 'POST', { name: newAgentName.trim(), kind: newAgentKind });
      setIssuedAgent(res);
      setNewAgentName('');
      await onRefresh();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteAgent(id: string) {
    if (!window.confirm('确定移除该采集节点吗？移除后原上报凭证将立即失效。')) return;
    setBusy(true);
    try {
      await api('/agents/' + encodeURIComponent(id), 'DELETE');
      await onRefresh();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="cs-page-head">
        <div>
          <h1>系统设置</h1>
          <p>外观主题、课表订阅、站点监测、数据源、设备采集节点与账户安全</p>
        </div>
      </div>

      <section className="cs-card">
        <div className="cs-tabs" style={{ marginBottom: 20 }} role="group" aria-label="设置分类">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={tab === id ? 'active' : ''}
              aria-pressed={tab === id}
              onClick={() => switchTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'appearance' ? (
          <AppearancePicker full value={appearance} onChange={onChangeAppearance} />
        ) : tab === 'agents' ? (
          <div style={{ display: 'grid', gap: 16 }}>
            <div className="cs-settings-row">
              <strong style={{ fontSize: 14 }}>新增采集节点（Windows / NAS / Linux）</strong>
              <div className="cs-settings-grid">
                <label className="cs-field">
                  <span>节点名称</span>
                  <input
                    className="cs-input"
                    placeholder="例如：书房电脑"
                    value={newAgentName}
                    onChange={(e) => setNewAgentName(e.target.value)}
                  />
                </label>
                <label className="cs-field">
                  <span>设备类型</span>
                  <select
                    className="cs-select"
                    value={newAgentKind}
                    onChange={(e) => setNewAgentKind(e.target.value as 'windows' | 'nas' | 'linux')}
                  >
                    <option value="windows">Windows 电脑</option>
                    <option value="nas">NAS 设备</option>
                    <option value="linux">Linux 主机</option>
                  </select>
                </label>
              </div>
              <div>
                <button type="button" className="cs-btn cs-btn-primary" disabled={busy || !newAgentName.trim()} onClick={createAgent}>
                  <Plus size={15} />
                  创建节点并签发 Token
                </button>
              </div>

              {issuedAgent && (
                <div className="cs-banner good" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                  <strong>已签发「{issuedAgent.name}」一次性上报 Token（关闭后不可再次查看）：</strong>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <code className="mono" style={{ wordBreak: 'break-all', flex: 1 }}>
                      {issuedAgent.token}
                    </code>
                    <button
                      type="button"
                      className="cs-btn cs-btn-sm"
                      onClick={() => {
                        navigator.clipboard?.writeText(issuedAgent.token);
                        setCopiedToken(true);
                        setTimeout(() => setCopiedToken(false), 1500);
                      }}
                    >
                      {copiedToken ? <Check size={14} /> : <Copy size={14} />}
                      {copiedToken ? '已复制' : '复制'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="cs-list-stack">
              {(config.agents || []).map((a: any) => (
                <div className="cs-list-row" key={a.id}>
                  <div>
                    <strong>{a.name}</strong>
                    <small className="mono">
                      ID: {a.id} · 类型: {a.kind}
                    </small>
                  </div>
                  <button type="button" className="cs-icon-btn" aria-label={`删除 ${a.name}`} onClick={() => deleteAgent(a.id)}>
                    <Trash2 size={15} style={{ color: 'var(--danger)' }} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <form className="cs-form" onSubmit={handleSubmit}>
            {(['calendar', 'websites', 'entries'] as TabKey[]).includes(tab) && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    {tab === 'calendar'
                      ? '订阅链接留空则保留服务器已有链接。'
                      : tab === 'websites'
                        ? '云服务器每 600 秒探测一次，登录跳转可配置多个预期状态码（如 200,302）。'
                        : '管理所有快捷入口的名称、网址、分组与图标。'}
                  </p>
                  <button type="button" className="cs-btn cs-btn-sm" onClick={addRow}>
                    <Plus size={14} />
                    添加{tab === 'calendar' ? '订阅' : tab === 'websites' ? '网站' : '入口'}
                  </button>
                </div>

                {tab === 'calendar' && (
                  <div className="cs-settings-grid">
                    <label className="cs-field">
                      <span>第 1 周开始日期</span>
                      <input
                        className="cs-input"
                        type="date"
                        required
                        value={form.semester_start || ''}
                        onChange={(e) => setField('semester_start', e.target.value)}
                      />
                    </label>
                    <label className="cs-field">
                      <span>总教学周数</span>
                      <input
                        className="cs-input"
                        type="number"
                        required
                        min={1}
                        max={52}
                        value={form.semester_weeks ?? 20}
                        onChange={(e) => setField('semester_weeks', e.target.valueAsNumber)}
                      />
                    </label>
                  </div>
                )}

                <div style={{ display: 'grid', gap: 12 }}>
                  {rows.map((row, idx) => (
                    <article className="cs-settings-row" key={row.id}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <strong style={{ fontSize: 13.5 }}>
                          {idx + 1}. {row.name}
                        </strong>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {tab === 'entries' && (
                            <>
                              <button type="button" className="cs-icon-btn" disabled={busy || idx === 0} onClick={() => moveRow(idx, -1)}>
                                <ArrowUp size={14} />
                              </button>
                              <button
                                type="button"
                                className="cs-icon-btn"
                                disabled={busy || idx === rows.length - 1}
                                onClick={() => moveRow(idx, 1)}
                              >
                                <ArrowDown size={14} />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            className="cs-icon-btn"
                            disabled={busy}
                            onClick={() => setField(listKey, rows.filter((r) => r.id !== row.id))}
                          >
                            <Trash2 size={14} style={{ color: 'var(--danger)' }} />
                          </button>
                        </div>
                      </div>

                      <div className="cs-settings-grid">
                        <label className="cs-field">
                          <span>名称</span>
                          <input
                            className="cs-input"
                            required
                            maxLength={80}
                            value={row.name}
                            onChange={(e) => updateRow(row.id, 'name', e.target.value)}
                          />
                        </label>
                        <label className="cs-field">
                          <span>{tab === 'calendar' ? 'ICS 订阅地址' : '网址'}</span>
                          <input
                            className="cs-input"
                            type="url"
                            required={tab !== 'calendar' || !row.configured}
                            placeholder={tab === 'calendar' && row.configured ? '已配置，留空保留原链接' : 'https://'}
                            value={row.url || ''}
                            onChange={(e) => updateRow(row.id, 'url', e.target.value)}
                          />
                        </label>
                        {tab === 'websites' && (
                          <label className="cs-field">
                            <span>预期 HTTP 状态码</span>
                            <input
                              className="cs-input"
                              required
                              placeholder="200,302"
                              value={row._codes ?? (row.expected || [200]).join(',')}
                              onChange={(e) => updateRow(row.id, '_codes', e.target.value)}
                            />
                          </label>
                        )}
                        {tab === 'entries' && (
                          <>
                            <label className="cs-field">
                              <span>分组</span>
                              <input
                                className="cs-input"
                                required
                                maxLength={100}
                                value={row.group || ''}
                                onChange={(e) => updateRow(row.id, 'group', e.target.value)}
                              />
                            </label>
                            <label className="cs-field">
                              <span>图标</span>
                              <select
                                className="cs-select"
                                value={row.icon_id || ''}
                                onChange={(e) => updateRow(row.id, 'icon_id', e.target.value || undefined)}
                              >
                                <option value="">按名称自动识别</option>
                                {Object.entries(iconNames).map(([id, name]) => (
                                  <option key={id} value={id}>
                                    {name}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <label className="cs-check">
                              <input
                                type="checkbox"
                                checked={!!row.pinned}
                                onChange={(e) => updateRow(row.id, 'pinned', e.target.checked)}
                              />
                              <span>置顶收藏</span>
                            </label>
                          </>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}

            {tab === 'sources' && (
              <>
                <div className="cs-settings-grid">
                  <label className="cs-field">
                    <span>GitHub 用户名</span>
                    <input
                      className="cs-input"
                      required
                      value={form.github_user || ''}
                      onChange={(e) => setField('github_user', e.target.value)}
                    />
                  </label>
                  <label className="cs-field">
                    <span>GitHub Token（可选，提高接口额度）</span>
                    <input
                      className="cs-input"
                      type="password"
                      autoComplete="new-password"
                      value={ghToken}
                      placeholder={form.github_token_set ? '已配置，留空保留' : '可选'}
                      onChange={(e) => {
                        setGhToken(e.target.value);
                        setDirty(true);
                      }}
                    />
                  </label>
                  <label className="cs-field">
                    <span>AI 资讯站地址</span>
                    <input
                      className="cs-input"
                      type="url"
                      required
                      value={form.news_url || ''}
                      onChange={(e) => setField('news_url', e.target.value)}
                    />
                  </label>
                </div>
                {form.github_token_set && (
                  <label className="cs-check">
                    <input
                      type="checkbox"
                      checked={clearToken}
                      onChange={(e) => {
                        setClearToken(e.target.checked);
                        setDirty(true);
                      }}
                    />
                    <span>保存时清除已有 GitHub Token</span>
                  </label>
                )}
              </>
            )}

            {tab === 'weather' && (
              <div style={{ display: 'grid', gap: 14 }}>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  <label className="cs-field" style={{ flex: '1 1 220px' }}>
                    <span>搜索中国城市或区县</span>
                    <input
                      className="cs-input"
                      placeholder="例如：南京、杭州"
                      value={cityQuery}
                      onChange={(e) => setCityQuery(e.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    className="cs-btn"
                    disabled={searchingCity || !cityQuery.trim()}
                    onClick={async () => {
                      setSearchingCity(true);
                      setError('');
                      try {
                        const res = await api('/weather/locations?q=' + encodeURIComponent(cityQuery.trim()));
                        setLocations(res.items || []);
                        if (!res.items?.length) setMessage('未找到匹配的城市，请换个名称重试。');
                      } catch (cause) {
                        setError((cause as Error).message);
                      } finally {
                        setSearchingCity(false);
                      }
                    }}
                  >
                    <Search size={14} />
                    {searchingCity ? '搜索中…' : '查找城市'}
                  </button>
                </div>
                <p style={{ fontSize: 13 }}>
                  当前已选城市：<strong>{form.weather_location?.name || '南京'}</strong>
                </p>
                {locations.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {locations.map((loc) => {
                      const active = loc.station_id === form.weather_location?.station_id;
                      return (
                        <button
                          key={loc.station_id}
                          type="button"
                          className={`cs-btn cs-btn-sm ${active ? 'cs-btn-primary' : ''}`}
                          onClick={() => setField('weather_location', { station_id: loc.station_id, name: loc.name })}
                        >
                          {loc.name}
                          {active && <Check size={13} />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {tab === 'retention' && (
              <div className="cs-settings-grid">
                {(
                  [
                    ['raw_days', '资源原始数据（天）', 1, 30],
                    ['history_days', '资源历史聚合（天）', 7, 365],
                    ['event_days', '探测与告警记录（天）', 7, 365],
                    ['news_days', '资讯归档保留（天）', 7, 365],
                  ] as const
                ).map(([k, label, min, max]) => (
                  <label className="cs-field" key={k}>
                    <span>{label}</span>
                    <input
                      className="cs-input"
                      type="number"
                      min={min}
                      max={max}
                      required
                      value={form.retention?.[k] ?? min}
                      onChange={(e) => setField('retention', { ...form.retention, [k]: e.target.valueAsNumber })}
                    />
                  </label>
                ))}
              </div>
            )}

            {tab === 'security' && (
              <div className="cs-settings-grid">
                <label className="cs-field">
                  <span>当前密码</span>
                  <input
                    className="cs-input"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={account.current_password}
                    onChange={(e) => {
                      setAccount({ ...account, current_password: e.target.value });
                      setDirty(true);
                    }}
                  />
                </label>
                <label className="cs-field">
                  <span>新账号（留空保留）</span>
                  <input
                    className="cs-input"
                    autoComplete="username"
                    maxLength={80}
                    placeholder={config.username || ''}
                    value={account.new_username}
                    onChange={(e) => {
                      setAccount({ ...account, new_username: e.target.value });
                      setDirty(true);
                    }}
                  />
                </label>
                <label className="cs-field">
                  <span>新密码（至少 10 位，留空保留）</span>
                  <input
                    className="cs-input"
                    type="password"
                    autoComplete="new-password"
                    minLength={10}
                    value={account.new_password}
                    onChange={(e) => {
                      setAccount({ ...account, new_password: e.target.value });
                      setDirty(true);
                    }}
                  />
                </label>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
                paddingTop: 14,
                borderTop: '1px solid var(--border)',
              }}
            >
              <span
                role="status"
                style={{
                  fontSize: 13,
                  color: error ? 'var(--danger)' : message ? 'var(--good)' : 'var(--text-muted)',
                }}
              >
                {error || message || (dirty ? '有未保存的修改' : '配置安全存储在服务器')}
              </span>
              <button type="submit" className="cs-btn cs-btn-primary" disabled={busy || !dirty}>
                {busy ? '保存中…' : '保存设置'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
