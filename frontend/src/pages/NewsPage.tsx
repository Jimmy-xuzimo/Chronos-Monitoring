import { useEffect, useState } from 'react';
import { ArrowUpRight, BookOpen, RefreshCw, Search } from 'lucide-react';
import { api } from '../api';
import type { Source } from '../types';
import { EmptyState, SourceHint, StatusPill } from '../components/UI';
import { safeLink } from '../utils/format';

export default function NewsPage({ source }: { source: Source }) {
  const [selectedDate, setSelectedDate] = useState('');
  const [edition, setEdition] = useState<any>(source.data);
  const [category, setCategory] = useState('全部');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    if (!selectedDate || selectedDate === source.data?.date) {
      setEdition(source.data);
      setError('');
      setBusy(false);
      return;
    }
    setBusy(true);
    setError('');
    api('/news?date=' + encodeURIComponent(selectedDate))
      .then((res) => {
        if (live) setEdition(res.data);
      })
      .catch((cause) => {
        if (live) setError((cause as Error).message);
      })
      .finally(() => {
        if (live) setBusy(false);
      });
    return () => {
      live = false;
    };
  }, [selectedDate, source.updated, source.data]);

  useEffect(() => setPage(1), [selectedDate, category, query]);

  async function triggerSync() {
    setSyncing(true);
    setNotice('');
    try {
      await api('/news/sync', 'POST');
      setNotice('已请求后台立即同步最新一期 AI 资讯。');
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setSyncing(false);
    }
  }

  const items: any[] = edition?.items || [];
  const categories = ['全部', ...new Set(items.map((n) => n.category || '其他'))];
  const dates: string[] = source.data?.dates || [source.data?.date].filter(Boolean);
  const q = query.trim().toLowerCase();
  const rows = items.filter(
    (n) => (category === '全部' || (n.category || '其他') === category) && `${n.title} ${n.source}`.toLowerCase().includes(q),
  );

  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, totalPages);
  const slice = rows.slice((current - 1) * pageSize, current * pageSize);

  return (
    <div>
      <div className="cs-page-head">
        <div>
          <h1>每日 AI 资讯</h1>
          <p>读取已配置资讯源的归档，支持按日期与分类浏览</p>
        </div>
        <div className="cs-page-actions">
          <StatusPill tone="accent">
            <BookOpen size={13} />
            {edition?.date || '等待同步'} · {items.length} 篇
          </StatusPill>
          <button type="button" className="cs-btn" disabled={syncing} onClick={triggerSync}>
            <RefreshCw size={14} className={syncing ? 'cs-spin' : ''} />
            同步资讯
          </button>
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
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 600 }}>阅读日期</span>
            <select
              className="cs-select"
              aria-label="资讯日期"
              value={selectedDate || source.data?.date || ''}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setCategory('全部');
              }}
            >
              {dates.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <label className="cs-search">
            <Search size={15} />
            <span className="sr-only">搜索资讯</span>
            <input value={query} placeholder="搜索标题或来源" onChange={(e) => setQuery(e.target.value)} />
          </label>
        </div>

        <div className="cs-tabs" style={{ marginBottom: 16 }} role="group" aria-label="资讯分类">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={cat === category ? 'active' : ''}
              aria-pressed={cat === category}
              onClick={() => setCategory(cat)}
            >
              {cat}
              <small>{cat === '全部' ? items.length : items.filter((n) => (n.category || '其他') === cat).length}</small>
            </button>
          ))}
        </div>

        {notice && (
          <div className="cs-banner good" style={{ marginBottom: 14 }}>
            <span>{notice}</span>
          </div>
        )}
        {error && (
          <div className="cs-banner danger" style={{ marginBottom: 14 }}>
            <span>{error}</span>
          </div>
        )}

        {slice.length > 0 ? (
          <div className="cs-cards-grid">
            {slice.map((item: any, idx: number) => (
              <a
                key={item.url || idx}
                className="cs-article-card"
                href={safeLink(item.url)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <StatusPill tone="accent">{item.category || '其他'}</StatusPill>
                  <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {String((current - 1) * pageSize + idx + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3>{item.title}</h3>
                <div className="cs-article-foot">
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.source || '来源未标注'}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: 'var(--accent)', fontWeight: 600 }}>
                    原文
                    <ArrowUpRight size={13} />
                  </span>
                </div>
              </a>
            ))}
          </div>
        ) : (
          <EmptyState>{busy ? '正在读取所选日期资讯…' : '没有匹配的资讯'}</EmptyState>
        )}

        {rows.length > pageSize && (
          <div className="cs-pagination">
            <span>共 {rows.length} 篇</span>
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
