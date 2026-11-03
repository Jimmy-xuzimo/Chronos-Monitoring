import { useCallback, useEffect, useRef, useState } from 'react';
import { api, setCsrf } from '../api';
import type { Overview, Source } from '../types';

export type LiveOverview = Overview & { weather?: Source & { location?: { name: string } } };
export type History = Record<string, { points: { ts: number; cpu: number; mem: number }[]; error?: string }>;
export function useWorkspace() {
  const [auth, setAuth] = useState<boolean | null>(null);
  const [data, setData] = useState<LiveOverview | null>(null);
  const [config, setConfig] = useState<any>(null);
  const [history, setHistory] = useState<History>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const alive = useRef(true), running = useRef(false), statsRunning = useRef(false);
  const ids = useRef<string[]>([]);
  const epoch = useRef(0);
  const refresh = useCallback(async () => {
    if (running.current || document.hidden) return;
    running.current = true;
    const version = epoch.current;
    try {
      const [result, cfg] = await Promise.allSettled([api<LiveOverview>('/overview?node=server'), api('/config')]);
      if (!alive.current || epoch.current !== version) return;
      const messages: string[] = [];
      if (cfg.status === 'fulfilled') setConfig(cfg.value);
      else { setConfig((old: any) => old || {}); messages.push('设置暂时无法同步'); }
      if (result.status === 'rejected') { setError([...messages, '概况同步失败，保留上次内容'].join('；')); return; }
      const next = result.value;
      ids.current = next.nodes.map(n => n.id);
      setData(next); setError(messages.join('；'));
      await Promise.allSettled(next.nodes.map(async n => {
        try { const result = await api('/history?range=24h&node=' + encodeURIComponent(n.id)); if (alive.current && epoch.current === version) setHistory(old => ({ ...old, [n.id]: { points: result.points || [] } })); }
        catch { if (alive.current && epoch.current === version) setHistory(old => ({ ...old, [n.id]: { points: old[n.id]?.points || [], error: '历史同步失败' } })); }
      }));
    } catch (e) { if (alive.current) setError((e as Error).message); }
    finally { running.current = false; }
  }, []);
  useEffect(() => {
    alive.current = true;
    const expired = () => { epoch.current++; ids.current = []; setAuth(false); setData(null); setConfig(null); setHistory({}); };
    addEventListener('session-expired', expired);
    api('/session').then(s => { if (alive.current) { setCsrf(s.csrf); setAuth(s.authenticated); } }).catch(() => { if (alive.current) setError('暂时无法连接工作台，请重试'); });
    return () => { alive.current = false; removeEventListener('session-expired', expired); };
  }, []);
  useEffect(() => {
    if (!auth) return;
    refresh();
    const timer = setInterval(refresh, 60000);
    const stats = setInterval(async () => {
      if (document.hidden || statsRunning.current) return;
      statsRunning.current = true;
      const version = epoch.current;
      try { const result = await api('/nodes'); if (alive.current && epoch.current === version) setData(old => old ? { ...old, nodes: result.items } : old); } catch {}
      finally { statsRunning.current = false; }
    }, 10000);
    document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(timer); clearInterval(stats); document.removeEventListener('visibilitychange', refresh); };
  }, [auth, refresh]);
  async function login(username: string, password: string) {
    const s = await api('/session'); setCsrf(s.csrf);
    const result = await api('/login', 'POST', { username, password }); epoch.current++; setCsrf(result.csrf); setAuth(true);
  }
  async function save(value: unknown) { setBusy(true); try { await api('/config', 'PUT', value); await refresh(); } finally { setBusy(false); } }
  async function logout() { await api('/logout', 'POST'); epoch.current++; ids.current = []; setAuth(false); setData(null); setConfig(null); setHistory({}); const s = await api('/session'); setCsrf(s.csrf); }
  return { auth, data, config, history, error, busy, login, logout, save, refresh };
}
