import { useEffect, useState } from 'react';
import {
  Activity,
  Cpu,
  Globe2,
  HardDrive,
  Monitor,
  Network,
  Server,
  ShieldCheck,
  Terminal,
  TriangleAlert,
} from 'lucide-react';
import { api } from '../api';
import type { HistoryPoint, LiveOverview } from '../types';
import { CardHeader, DualAreaChart, EmptyState, MeterBar, StatusPill } from '../components/UI';
import { ago, formatBytes, formatShortDate, formatUptime, kindLabel } from '../utils/format';

type HistRange = '1h' | '24h' | '7d' | '30d';
type MetricMode = 'compute' | 'network';

export default function InfrastructurePage({
  data,
  selectedNode,
  onSelectNode,
}: {
  data: LiveOverview;
  selectedNode: string;
  onSelectNode: (id: string) => void;
}) {
  const [range, setRange] = useState<HistRange>('24h');
  const [metricMode, setMetricMode] = useState<MetricMode>('compute');
  const [stats, setStats] = useState<any>(null);
  const [statsErr, setStatsErr] = useState('');
  const [historyPoints, setHistoryPoints] = useState<HistoryPoint[]>([]);
  const [expandedSite, setExpandedSite] = useState<string | null>(null);
  const [siteHistory, setSiteHistory] = useState<Record<string, { availability: number | null; checks: any[] }>>({});

  useEffect(() => {
    let active = true;
    let pending = false;
    setStats(null);
    setStatsErr('');

    async function loadStats() {
      if (document.hidden || pending) return;
      pending = true;
      try {
        const res = await api('/stats?node=' + encodeURIComponent(selectedNode));
        if (active) {
          setStats(res);
          setStatsErr('');
        }
      } catch (cause) {
        if (active) setStatsErr((cause as Error).message || '无法读取节点实时详情');
      } finally {
        pending = false;
      }
    }

    void loadStats();
    const timer = window.setInterval(loadStats, 10_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [selectedNode]);

  useEffect(() => {
    let active = true;
    api(`/history?range=${range}&node=${encodeURIComponent(selectedNode)}`)
      .then((res) => {
        if (active) setHistoryPoints(res.points || []);
      })
      .catch(() => {
        if (active) setHistoryPoints([]);
      });
    return () => {
      active = false;
    };
  }, [selectedNode, range]);

  async function toggleSiteHistory(id: string) {
    if (expandedSite === id) {
      setExpandedSite(null);
      return;
    }
    setExpandedSite(id);
    if (!siteHistory[id]) {
      try {
        const res = await api(`/services/${encodeURIComponent(id)}/history`);
        setSiteHistory((old) => ({ ...old, [id]: res }));
      } catch {
        setSiteHistory((old) => ({ ...old, [id]: { availability: null, checks: [] } }));
      }
    }
  }

  const activeNodeObj = data.nodes.find((n) => n.id === selectedNode) || data.nodes[0];
  const nowSec = Math.floor(Date.now() / 1000);
  const spanSec = range === '1h' ? 3600 : range === '24h' ? 86400 : range === '7d' ? 604800 : 2592000;

  const chartPoints = historyPoints.map((p) =>
    metricMode === 'compute'
      ? { ts: p.ts, a: p.cpu ?? 0, b: p.mem ?? 0 }
      : { ts: p.ts, a: p.rx ?? 0, b: p.tx ?? 0 },
  );

  const perCpu: number[] = stats?.cpu?.percpu || [];
  const disks: any[] = stats?.disks || [];
  const ifaces: any[] = stats?.net?.ifaces || [];
  const processes: any[] = stats?.processes || [];

  return (
    <div>
      <div className="cs-page-head">
        <div>
          <h1>设备与服务全景</h1>
          <p>云服务器与本地设备实时硬件指标、多时段历史趋势，以及网站可用性与 SSL 证书监控</p>
        </div>
      </div>

      {/* Node Switcher */}
      <div className="cs-node-switcher" role="tablist" aria-label="选择监控节点">
        {data.nodes.map((node) => {
          const Icon = node.kind === 'server' ? Server : node.kind === 'nas' ? HardDrive : Monitor;
          const online = node.status === 'online';
          const selected = node.id === selectedNode;
          return (
            <button
              key={node.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={`cs-node-tab ${selected ? 'active' : ''}`}
              onClick={() => onSelectNode(node.id)}
            >
              <span className="cs-card-icon">
                <Icon size={18} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <strong style={{ fontSize: 14 }}>{kindLabel(node.kind, node.name)}</strong>
                  <StatusPill tone={online ? 'good' : 'warn'}>{online ? '在线' : '离线'}</StatusPill>
                </div>
                <small style={{ display: 'block', marginTop: 4, fontSize: 12, color: 'var(--text-muted)' }}>
                  {node.name} · CPU {online && node.cpu != null ? `${Math.round(node.cpu)}%` : '—'} · 内存{' '}
                  {online && node.mem != null ? `${Math.round(node.mem)}%` : '—'}
                </small>
              </div>
            </button>
          );
        })}
      </div>

      {statsErr && (
        <div className="cs-banner" style={{ marginBottom: 'var(--gap)' }}>
          <TriangleAlert size={16} />
          <span>{statsErr}</span>
        </div>
      )}

      {/* KPI Row for Selected Node */}
      <div className="cs-kpi-grid">
        <section className="cs-card cs-kpi-card">
          <div className="cs-kpi-top">
            <span>CPU 使用率</span>
            <Cpu size={16} style={{ color: 'var(--accent)' }} />
          </div>
          <strong className="cs-kpi-val">
            {stats?.cpu?.total != null ? `${stats.cpu.total.toFixed(1)}%` : '—'}
          </strong>
          <MeterBar value={stats?.cpu?.total} />
          <span className="cs-kpi-sub">
            {stats?.system?.cpu_cores ? `${stats.system.cpu_cores} 核心` : '—'}
            {stats?.system?.load?.length ? ` · 负载 ${stats.system.load.map((v: number) => v.toFixed(2)).join(' / ')}` : ''}
          </span>
        </section>

        <section className="cs-card cs-kpi-card">
          <div className="cs-kpi-top">
            <span>内存占用</span>
            <Activity size={16} style={{ color: 'var(--chart-mem)' }} />
          </div>
          <strong className="cs-kpi-val">
            {stats?.mem?.percent != null ? `${stats.mem.percent.toFixed(1)}%` : '—'}
          </strong>
          <MeterBar value={stats?.mem?.percent} />
          <span className="cs-kpi-sub">
            {stats?.mem ? `${formatBytes(stats.mem.used)} / ${formatBytes(stats.mem.total)}` : '—'}
            {stats?.swap?.total > 0 ? ` · Swap ${stats.swap.percent.toFixed(0)}%` : ''}
          </span>
        </section>

        <section className="cs-card cs-kpi-card">
          <div className="cs-kpi-top">
            <span>网络实时速率</span>
            <Network size={16} style={{ color: 'var(--chart-tx)' }} />
          </div>
          <strong className="cs-kpi-val" style={{ fontSize: 'clamp(17px, 2vw, 22px)' }}>
            ↓ {formatBytes(stats?.net?.rx, true)}
          </strong>
          <span className="cs-kpi-sub">
            ↑ {formatBytes(stats?.net?.tx, true)}
            {stats?.net?.conns?.est != null ? ` · TCP 活跃 ${stats.net.conns.est}` : ''}
          </span>
        </section>

        <section className="cs-card cs-kpi-card">
          <div className="cs-kpi-top">
            <span>运行时间</span>
            <Server size={16} style={{ color: 'var(--good)' }} />
          </div>
          <strong className="cs-kpi-val" style={{ fontSize: 'clamp(17px, 2vw, 22px)' }}>
            {formatUptime(stats?.system?.uptime)}
          </strong>
          <span className="cs-kpi-sub">
            {stats?.system?.os || activeNodeObj?.name || '—'}
          </span>
        </section>
      </div>

      {/* History Chart */}
      <section className="cs-card" style={{ marginBottom: 'var(--gap)' }}>
        <CardHeader
          icon={<Activity size={17} />}
          title={`${activeNodeObj ? kindLabel(activeNodeObj.kind, activeNodeObj.name) : '节点'} 历史趋势`}
          subtitle="后台独立采集器持续记录，关闭浏览器不中断"
          extra={
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <div className="cs-tabs">
                <button
                  type="button"
                  className={metricMode === 'compute' ? 'active' : ''}
                  onClick={() => setMetricMode('compute')}
                >
                  CPU / 内存
                </button>
                <button
                  type="button"
                  className={metricMode === 'network' ? 'active' : ''}
                  onClick={() => setMetricMode('network')}
                >
                  网络速率
                </button>
              </div>
              <select
                className="cs-select"
                aria-label="资源历史范围"
                value={range}
                onChange={(e) => setRange(e.target.value as HistRange)}
              >
                <option value="1h">最近 1 小时</option>
                <option value="24h">最近 24 小时</option>
                <option value="7d">最近 7 天</option>
                <option value="30d">最近 30 天</option>
              </select>
            </div>
          }
        />

        <DualAreaChart
          points={chartPoints}
          start={nowSec - spanSec}
          end={nowSec}
          seriesA={
            metricMode === 'compute'
              ? { label: 'CPU', color: 'var(--chart-cpu)' }
              : { label: '下载 RX', color: 'var(--chart-rx)' }
          }
          seriesB={
            metricMode === 'compute'
              ? { label: '内存', color: 'var(--chart-mem)' }
              : { label: '上传 TX', color: 'var(--chart-tx)' }
          }
          fixedMax={metricMode === 'compute' ? 100 : undefined}
          formatY={metricMode === 'compute' ? (v) => `${Math.round(v)}%` : (v) => formatBytes(v, true)}
          ariaLabel="节点资源历史趋势"
        />
      </section>

      {/* Hardware Detail & Disks + Top Processes */}
      <div className="cs-bento" style={{ marginBottom: 'var(--gap)' }}>
        <section className="cs-card cs-span-6">
          <CardHeader icon={<HardDrive size={17} />} title="存储与硬件概览" subtitle={stats?.system?.cpu_model || ''} />
          {stats ? (
            <>
              <dl className="cs-kv-grid" style={{ marginBottom: 16 }}>
                <div className="cs-kv-box">
                  <dt>操作系统</dt>
                  <dd>{stats.system?.os || '—'}</dd>
                </div>
                <div className="cs-kv-box">
                  <dt>主机名 / 内核</dt>
                  <dd>{[stats.system?.hostname, stats.system?.kernel].filter(Boolean).join(' · ') || '—'}</dd>
                </div>
              </dl>

              <div className="cs-list-stack">
                {disks.map((d) => (
                  <div key={d.mount} className="cs-kv-box" style={{ display: 'grid', gap: 7 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                      <strong className="mono">{d.mount}</strong>
                      <span className="tabular" style={{ fontWeight: 700 }}>
                        {d.percent?.toFixed(1)}%
                      </span>
                    </div>
                    <MeterBar value={d.percent} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-muted)' }}>
                      <span>
                        {formatBytes(d.used)} / {formatBytes(d.total)}
                      </span>
                      {d.io && (d.io.r != null || d.io.w != null) && (
                        <span>
                          读 {formatBytes(d.io.r, true)} · 写 {formatBytes(d.io.w, true)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {perCpu.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 650, color: 'var(--text-muted)' }}>
                    每核 CPU 负载（{perCpu.length} 核）
                  </div>
                  <div className="cs-cores-grid">
                    {perCpu.slice(0, 32).map((pct, idx) => (
                      <div className="cs-core-cell" key={idx}>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>C{idx}</span>
                          <strong className="tabular">{Math.round(pct)}%</strong>
                        </div>
                        <MeterBar value={pct} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <EmptyState>正在读取节点硬件详情…</EmptyState>
          )}
        </section>

        <section className="cs-card cs-span-6">
          <CardHeader icon={<Terminal size={17} />} title="网络接口与热点进程" subtitle="按 CPU 与内存占用排序" />
          {ifaces.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 650, color: 'var(--text-muted)', marginBottom: 8 }}>活跃网卡</div>
              <div className="cs-list-stack">
                {ifaces.slice(0, 4).map((i) => (
                  <div className="cs-port-row" key={i.name}>
                    <strong className="mono">{i.name}</strong>
                    <span className="tabular" style={{ color: 'var(--text-secondary)' }}>
                      ↓ {formatBytes(i.rx, true)} · ↑ {formatBytes(i.tx, true)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {processes.length > 0 ? (
            <div className="cs-table-wrap">
              <table className="cs-table" style={{ minWidth: 360 }}>
                <thead>
                  <tr>
                    <th>进程</th>
                    <th>PID</th>
                    <th>CPU</th>
                    <th>内存</th>
                  </tr>
                </thead>
                <tbody>
                  {processes.slice(0, 8).map((p) => (
                    <tr key={`${p.pid}-${p.name}`}>
                      <td>
                        <strong>{p.name}</strong>
                      </td>
                      <td className="mono">{p.pid}</td>
                      <td className="tabular">{typeof p.cpu === 'number' ? `${p.cpu.toFixed(1)}%` : '—'}</td>
                      <td className="tabular">{formatBytes(p.memory)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState>当前节点未上报进程列表</EmptyState>
          )}
        </section>
      </div>

      {/* Websites & SSL Monitoring Board */}
      <section className="cs-card">
        <CardHeader
          icon={<ShieldCheck size={17} />}
          title="网站可用性与 SSL 证书"
          subtitle="由云服务器每 600 秒自动探测 · 点击站点可查看 24 小时可用率"
          badge={data.services.items.length}
        />

        {data.services.items.length > 0 ? (
          <div className="cs-list-stack">
            {data.services.items.map((site) => {
              const up = site.status === 'ok' && site.data?.status === 'up';
              const days =
                typeof site.data?.cert_expires === 'number'
                  ? Math.floor((site.data.cert_expires - Date.now() / 1000) / 86400)
                  : null;
              const isOpen = expandedSite === site.id;
              const hist = siteHistory[site.id];

              return (
                <div key={site.id} style={{ borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--border)' }}>
                  <button
                    type="button"
                    className="cs-list-row"
                    style={{ borderRadius: 0 }}
                    onClick={() => void toggleSiteHistory(site.id)}
                  >
                    <Globe2 size={17} style={{ color: up ? 'var(--good)' : 'var(--danger)' }} />
                    <div>
                      <strong>{site.name}</strong>
                      <small>{site.url}</small>
                    </div>
                    <span className="tabular" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {site.data?.code ? `HTTP ${site.data.code}` : '—'} · {site.data?.ms != null ? `${site.data.ms} ms` : '—'}
                    </span>
                    <StatusPill tone={days !== null && days <= 15 ? 'danger' : days !== null && days <= 30 ? 'warn' : 'neutral'}>
                      {days === null ? '无证书' : days < 0 ? '证书过期' : `证书 ${days} 天`}
                    </StatusPill>
                    <StatusPill tone={up ? 'good' : site.data?.status === 'down' ? 'danger' : 'warn'}>
                      {up ? '正常' : site.data?.status === 'down' ? '异常' : '待复核'}
                    </StatusPill>
                  </button>

                  {isOpen && (
                    <div style={{ padding: '12px 16px', background: 'var(--bg-elevated)', borderTop: '1px solid var(--border)', fontSize: 12.5 }}>
                      {hist ? (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                          <span>
                            最近 24 小时可用率：
                            <strong style={{ color: 'var(--good)', marginLeft: 4 }}>
                              {hist.availability != null ? `${hist.availability}%` : '暂无记录'}
                            </strong>
                            （共 {hist.checks.length} 次探测）
                          </span>
                          <span style={{ color: 'var(--text-muted)' }}>
                            上次更新：{ago(site.updated)}
                            {site.data?.cert_expires ? ` · 证书到期：${formatShortDate(site.data.cert_expires)}` : ''}
                          </span>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>正在加载 24h 探测记录…</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState>尚未配置监测网站，可在系统设置中添加。</EmptyState>
        )}
      </section>
    </div>
  );
}
