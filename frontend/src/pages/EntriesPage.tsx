import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Search, Settings2, Star, X } from 'lucide-react';
import type { Entry } from '../types';
import { EntryIcon, iconNames } from '../components/EntryIcons';
import { EmptyState, Modal } from '../components/UI';
import { safeLink } from '../utils/format';

export default function EntriesPage({
  items,
  onSave,
}: {
  items: Entry[];
  onSave: (next: Entry[]) => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('全部');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Entry[]>(items);
  const [editItem, setEditItem] = useState<Entry | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!editing) setDraft(items);
  }, [items, editing]);

  const source = editing ? draft : items;
  const groups = [...new Set(source.map((e) => e.group || '其他'))];
  const visible = source.filter(
    (e) =>
      (group === '全部' || (group === '收藏' ? e.pinned : (e.group || '其他') === group)) &&
      (e.name + ' ' + e.group + ' ' + e.url).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const ordered = [...visible].sort((a, b) => (editing ? 0 : Number(!!b.pinned) - Number(!!a.pinned)));

  function moveItem(id: string, targetId: string) {
    if (busy || id === targetId) return;
    setDraft((old) => {
      const next = [...old];
      const i = next.findIndex((e) => e.id === id);
      const j = next.findIndex((e) => e.id === targetId);
      if (i < 0 || j < 0) return old;
      next.splice(j, 0, next.splice(i, 1)[0]);
      return next;
    });
  }

  async function saveOrder() {
    setBusy(true);
    setError('');
    try {
      await onSave(draft);
      setEditing(false);
    } catch (cause) {
      setError((cause as Error).message || '保存失败');
    } finally {
      setBusy(false);
    }
  }

  const renderTile = (entry: Entry) => (
    <article
      key={entry.id}
      className={`cs-entry-tile ${overId === entry.id ? 'drop-target' : ''}`}
      draggable={editing && !busy}
      onDragStart={(e) => {
        setDragId(entry.id);
        e.dataTransfer.setData('text/plain', entry.id);
      }}
      onDragOver={(e) => {
        if (editing) {
          e.preventDefault();
          setOverId(entry.id);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        if (dragId) moveItem(dragId, entry.id);
        setDragId(null);
        setOverId(null);
      }}
      onDragEnd={() => {
        setDragId(null);
        setOverId(null);
      }}
    >
      <a
        href={safeLink(entry.url)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => {
          if (editing) {
            e.preventDefault();
            setEditItem({ ...entry });
          }
        }}
      >
        <span className="cs-entry-icon">
          <EntryIcon entry={entry} size={24} />
        </span>
        <strong title={entry.name}>{entry.name}</strong>
        <small>{entry.group || '其他'}</small>
        {entry.pinned && <Star className="cs-entry-pin" size={12} fill="currentColor" />}
      </a>
      {editing && (
        <div className="cs-entry-editbar">
          <button
            type="button"
            disabled={busy || draft[0]?.id === entry.id}
            aria-label={`${entry.name} 前移`}
            onClick={() => {
              const i = draft.findIndex((x) => x.id === entry.id);
              if (i > 0) moveItem(entry.id, draft[i - 1].id);
            }}
          >
            <ArrowUp size={13} />
          </button>
          <button
            type="button"
            disabled={busy || draft[draft.length - 1]?.id === entry.id}
            aria-label={`${entry.name} 后移`}
            onClick={() => {
              const i = draft.findIndex((x) => x.id === entry.id);
              if (i < draft.length - 1) moveItem(entry.id, draft[i + 1].id);
            }}
          >
            <ArrowDown size={13} />
          </button>
          <button type="button" disabled={busy} aria-label={`编辑 ${entry.name}`} onClick={() => setEditItem({ ...entry })}>
            <Settings2 size={13} />
          </button>
        </div>
      )}
    </article>
  );

  return (
    <div>
      <div className="cs-page-head">
        <div>
          <h1>常用入口</h1>
          <p>聚合个人服务、飞牛 NAS 外网/内网、管理后台与常用网站，支持拖拽整理顺序</p>
        </div>
        <div className="cs-page-actions">
          {editing ? (
            <>
              <button
                type="button"
                className="cs-btn"
                disabled={busy}
                onClick={() => {
                  setEditing(false);
                  setDraft(items);
                  setError('');
                }}
              >
                取消
              </button>
              <button type="button" className="cs-btn cs-btn-primary" disabled={busy} onClick={saveOrder}>
                <Check size={15} />
                {busy ? '保存中…' : '保存整理'}
              </button>
            </>
          ) : (
            <button type="button" className="cs-btn" onClick={() => setEditing(true)}>
              <Settings2 size={15} />
              整理顺序
            </button>
          )}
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
          <div className="cs-tabs" role="group" aria-label="入口分类">
            {['全部', '收藏', ...groups].map((g) => (
              <button
                key={g}
                type="button"
                className={group === g ? 'active' : ''}
                aria-pressed={group === g}
                onClick={() => setGroup(g)}
              >
                {g}
                <small>
                  {g === '全部'
                    ? source.length
                    : source.filter((e) => (g === '收藏' ? e.pinned : (e.group || '其他') === g)).length}
                </small>
              </button>
            ))}
          </div>

          <label className="cs-search" style={{ minWidth: 220 }}>
            <Search size={15} />
            <span className="sr-only">搜索入口</span>
            <input
              value={query}
              placeholder="搜索入口名称或网址"
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="清除搜索">
                <X size={14} />
              </button>
            )}
          </label>
        </div>

        {error && (
          <div className="cs-banner danger" style={{ marginBottom: 14 }}>
            <span>{error}</span>
          </div>
        )}
        {editing && (
          <div className="cs-banner good" style={{ marginBottom: 14 }}>
            <span>拖拽卡片或点击下方箭头调整顺序，点击卡片可编辑名称与图标，完成后点击右上角「保存整理」。</span>
          </div>
        )}

        {ordered.length > 0 ? (
          <div className="cs-entry-grid">{ordered.map(renderTile)}</div>
        ) : (
          <EmptyState>{query ? '没有匹配的入口' : '尚未配置常用入口'}</EmptyState>
        )}
      </section>

      {editItem && (
        <Modal title="编辑入口" onClose={() => setEditItem(null)}>
          <form
            className="cs-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!editItem.name.trim()) return;
              setDraft((old) =>
                old.map((row) => (row.id === editItem.id ? { ...editItem, name: editItem.name.trim() } : row)),
              );
              setEditItem(null);
            }}
          >
            <label className="cs-field">
              <span>名称</span>
              <input
                className="cs-input"
                autoFocus
                required
                maxLength={80}
                value={editItem.name}
                onChange={(e) => setEditItem({ ...editItem, name: e.target.value })}
              />
            </label>
            <label className="cs-field">
              <span>分类</span>
              <input
                className="cs-input"
                required
                maxLength={40}
                list="cs-entry-group-list"
                value={editItem.group}
                onChange={(e) => setEditItem({ ...editItem, group: e.target.value })}
              />
              <datalist id="cs-entry-group-list">
                {groups.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </label>
            <label className="cs-field">
              <span>图标样式</span>
              <select
                className="cs-select"
                value={editItem.icon_id || ''}
                onChange={(e) => setEditItem({ ...editItem, icon_id: e.target.value || undefined })}
              >
                <option value="">按名称与域名自动识别</option>
                {Object.entries(iconNames).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="cs-check">
              <input
                type="checkbox"
                checked={!!editItem.pinned}
                onChange={(e) => setEditItem({ ...editItem, pinned: e.target.checked })}
              />
              <span>置顶收藏到首页</span>
            </label>
            <button type="submit" className="cs-btn cs-btn-primary">
              应用到草稿
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
