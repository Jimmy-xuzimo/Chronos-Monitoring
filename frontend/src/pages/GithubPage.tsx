import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Code2, GitBranch, GitPullRequest, Search, Star, Tag, TriangleAlert } from 'lucide-react';
import type { Source } from '../types';
import { EmptyState, SourceHint, StatusPill } from '../components/UI';
import { safeLink } from '../utils/format';

const STATE_TEXT: Record<string, string> = { open: '进行中', merged: '已合并', closed: '已关闭' };
const CI_TEXT: Record<string, string> = {
  success: 'CI 通过',
  failure: 'CI 失败',
  pending: 'CI 运行中',
  unknown: 'CI 未知',
  unavailable: 'CI 受限',
  none: '无 CI',
};
const REVIEW_TEXT: Record<string, string> = {
  approved: '审阅通过',
  changes_requested: '需修改',
  requested: '待审阅',
  pending: '待审阅',
  none: '无审阅',
  unknown: '审阅未知',
};

export default function GithubPage({ source }: { source: Source }) {
  const [tab, setTab] = useState<'prs' | 'repos' | 'releases'>('prs');
  const [query, setQuery] = useState('');
  const [attentionOnly, setAttentionOnly] = useState(false);
  const [page, setPage] = useState(1);

  const prs: any[] = source.data?.prs || [];
  const repos: any[] = source.data?.repos || [];
  const releases = Object.entries(source.data?.releases || {})
    .filter(([, rel]) => rel)
    .map(([name, rel]: any) => ({ name, ...rel }));

  const q = query.trim().toLowerCase();
  const rows =
    tab === 'prs'
      ? prs.filter(
          (p) =>
            `${p.title} ${p.repo}`.toLowerCase().includes(q) &&
            (!attentionOnly ||
              (p.state === 'open' && (p.ci === 'failure' || ['changes_requested', 'requested'].includes(p.review)))),
        )
      : tab === 'repos'
        ? repos.filter((r) => `${r.name} ${r.full_name} ${r.description || ''}`.toLowerCase().includes(q))
        : releases.filter((r) => `${r.name} ${r.tag_name}`.toLowerCase().includes(q));

  useEffect(() => setPage(1), [tab, query, attentionOnly]);

  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, totalPages);
  const slice = rows.slice((current - 1) * pageSize, current * pageSize);

  return (
    <div>
      <div className="cs-page-head">
        <div>
          <h1>GitHub 开源与协作</h1>
          <p>追踪公开仓库、参与的 Pull Request CI/审阅状态与近期版本发布</p>
        </div>
        <div className="cs-page-actions">
          <StatusPill tone="accent">{repos.length} 公开仓库</StatusPill>
          <StatusPill tone="good">{prs.filter((p) => p.state === 'open').length} 进行中 PR</StatusPill>
          <StatusPill tone="neutral">{releases.length} 最近版本</StatusPill>
        </div>
      </div>

      <section className="cs-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div className="cs-tabs" role="group" aria-label="GitHub 分类">
            {(
              [
                ['prs', '参与的 PR', prs.length],
                ['repos', '公开仓库', repos.length],
                ['releases', '版本发布', releases.length],
              ] as const
            ).map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                className={tab === key ? 'active' : ''}
                aria-pressed={tab === key}
                onClick={() => setTab(key)}
              >
                {label}
                <small>{count}</small>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            {tab === 'prs' && (
              <label className="cs-check">
                <input
                  type="checkbox"
                  checked={attentionOnly}
                  onChange={(e) => setAttentionOnly(e.target.checked)}
                />
                <span>只看待关注</span>
              </label>
            )}
            <label className="cs-search">
              <Search size={15} />
              <span className="sr-only">搜索 GitHub</span>
              <input value={query} placeholder="搜索项目或 PR 标题" onChange={(e) => setQuery(e.target.value)} />
            </label>
          </div>
        </div>

        {slice.length > 0 ? (
          <div className="cs-cards-grid">
            {slice.map((item: any, idx: number) => (
              <a
                key={item.id || item.full_name || item.name || idx}
                className="cs-article-card"
                href={safeLink(item.url || item.html_url)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)', minWidth: 0 }}>
                    {tab === 'prs' ? (
                      <GitPullRequest size={15} style={{ color: 'var(--accent)' }} />
                    ) : tab === 'repos' ? (
                      <Code2 size={15} style={{ color: 'var(--accent)' }} />
                    ) : (
                      <Tag size={15} style={{ color: 'var(--accent)' }} />
                    )}
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.repo || item.full_name || item.name}
                      {tab === 'prs' && item.number ? ` #${item.number}` : ''}
                    </span>
                  </span>
                  {tab === 'prs' ? (
                    <StatusPill tone={item.state === 'merged' ? 'good' : item.state === 'open' ? 'accent' : 'neutral'}>
                      {STATE_TEXT[item.state] || item.state}
                    </StatusPill>
                  ) : (
                    <ArrowUpRight size={15} style={{ color: 'var(--text-muted)' }} />
                  )}
                </div>

                <h3>{item.title || item.name}</h3>
                {tab === 'repos' && <p>{item.description || '暂未填写项目简介'}</p>}
                {tab === 'releases' && (
                  <p>
                    {item.tag_name} · {item.published_at?.slice(0, 10) || '日期未知'}
                  </p>
                )}

                <div className="cs-article-foot">
                  {tab === 'prs' ? (
                    <>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          color: item.ci === 'failure' ? 'var(--danger)' : item.ci === 'success' ? 'var(--good)' : undefined,
                        }}
                      >
                        {item.ci === 'failure' ? (
                          <TriangleAlert size={13} />
                        ) : item.ci === 'success' ? (
                          <Check size={13} />
                        ) : (
                          <GitBranch size={13} />
                        )}
                        {CI_TEXT[item.ci] || 'CI 未知'}
                      </span>
                      <span>{REVIEW_TEXT[item.review] || '审阅未知'}</span>
                    </>
                  ) : tab === 'repos' ? (
                    <>
                      <span>{item.language || '未标注语言'}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Star size={13} />
                        {item.stargazers_count ?? 0}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="mono">{item.tag_name}</span>
                      <span>查看发布</span>
                    </>
                  )}
                </div>
              </a>
            ))}
          </div>
        ) : (
          <EmptyState>{source.status === 'ok' ? '没有匹配的 GitHub 记录' : 'GitHub 数据等待同步'}</EmptyState>
        )}

        {rows.length > pageSize && (
          <div className="cs-pagination">
            <span>共 {rows.length} 项</span>
            <button type="button" className="cs-btn cs-btn-sm" disabled={current <= 1} onClick={() => setPage((p) => p - 1)}>
              上一页
            </button>
            <span className="tabular">
              {current} / {totalPages}
            </span>
            <button
              type="button"
              className="cs-btn cs-btn-sm"
              disabled={current >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              下一页
            </button>
          </div>
        )}

        <div style={{ marginTop: 14 }}>
          <SourceHint source={source} />
        </div>
      </section>
    </div>
  );
}
