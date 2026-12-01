import { useCallback, useEffect, useRef, useState } from 'react';
import { api, setCsrf } from '../api';
import type { LiveOverview, NodeHistoryMap } from '../types';

export function useWorkspace() {
  const [auth, setAuth] = useState<boolean | null>(null);
  const [data, setData] = useState<LiveOverview | null>(null);
  const [config, setConfig] = useState<any>(null);
  const [history, setHistory] = useState<NodeHistoryMap>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const alive = useRef(true);
  const running = useRef(false);
  const pollingNodes = useRef(false);
  const epoch = useRef(0);

  const refresh = useCallback(async () => {
    if (running.current || document.hidden) return;
    running.current = true;
    const version = epoch.current;
    try {
      const [overviewRes, cfgRes] = await Promise.allSettled([
        api<LiveOverview>('/overview?node=server'),
        api('/config'),
      ]);
      if (!alive.current || epoch.current !== version) return;

      const messages: string[] = [];
      if (cfgRes.status === 'fulfilled') {
        setConfig(cfgRes.value);
      } else {
        setConfig((old: any) => old || {});
        messages.push('配置暂时无法同步');
      }

      if (overviewRes.status === 'rejected') {
        setError([...messages, '概况同步失败，保留上次内容'].join(' · '));
        return;
      }

      const next = overviewRes.value;
      setData(next);
      setError(messages.join(' · '));

      await Promise.allSettled(
        next.nodes.map(async (node) => {
          try {
            const res = await api('/history?range=24h&node=' + encodeURIComponent(node.id));
            if (alive.current && epoch.current === version) {
              setHistory((old) => ({ ...old, [node.id]: { points: res.points || [] } }));
            }
          } catch {
            if (alive.current && epoch.current === version) {
              setHistory((old) => ({
                ...old,
                [node.id]: { points: old[node.id]?.points || [], error: '历史同步失败' },
              }));
            }
          }
        }),
      );
    } catch (cause) {
      if (alive.current) setError((cause as Error).message);
    } finally {
      running.current = false;
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    const onExpired = () => {
      epoch.current += 1;
      setAuth(false);
      setData(null);
      setConfig(null);
      setHistory({});
    };
    window.addEventListener('session-expired', onExpired);
    api('/session')
      .then((s) => {
        if (alive.current) {
          setCsrf(s.csrf);
          setAuth(Boolean(s.authenticated));
        }
      })
      .catch(() => {
        if (alive.current) setError('暂时无法连接工作台，请稍后重试');
      });
    return () => {
      alive.current = false;
      window.removeEventListener('session-expired', onExpired);
    };
  }, []);

  useEffect(() => {
    if (!auth) return;
    void refresh();
    const overviewTimer = window.setInterval(() => void refresh(), 60_000);
    const nodeTimer = window.setInterval(async () => {
      if (document.hidden || pollingNodes.current) return;
      pollingNodes.current = true;
      const version = epoch.current;
      try {
        const res = await api('/nodes');
        if (alive.current && epoch.current === version) {
          setData((old) => (old ? { ...old, nodes: res.items } : old));
        }
      } catch {
        /* retain previous nodes */
      } finally {
        pollingNodes.current = false;
      }
    }, 10_000);

    const onVisible = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(overviewTimer);
      clearInterval(nodeTimer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [auth, refresh]);

  async function login(username: string, password: string) {
    const s = await api('/session');
    setCsrf(s.csrf);
    const result = await api('/login', 'POST', { username, password });
    epoch.current += 1;
    setCsrf(result.csrf);
    setAuth(true);
  }

  async function save(payload: unknown) {
    setBusy(true);
    try {
      await api('/config', 'PUT', payload);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function markAlertsSeen() {
    try {
      await api('/alerts/seen', 'POST');
      setData((old) =>
        old ? { ...old, alerts: old.alerts.map((a) => ({ ...a, seen: 1 })) } : old,
      );
    } catch {
      /* ignore */
    }
  }

  async function dismissAlert(id: number) {
    const res = await api('/alerts/' + encodeURIComponent(String(id)), 'DELETE');
    setData((old) => (old ? { ...old, alerts: res.items ?? old.alerts.filter((a) => a.id !== id) } : old));
  }

  async function clearAlerts() {
    const res = await api('/alerts/clear', 'POST');
    setData((old) => (old ? { ...old, alerts: res.items ?? [] } : old));
  }

  async function logout() {
    await api('/logout', 'POST');
    epoch.current += 1;
    setAuth(false);
    setData(null);
    setConfig(null);
    setHistory({});
    const s = await api('/session');
    setCsrf(s.csrf);
  }

  return {
    auth,
    data,
    config,
    history,
    error,
    busy,
    login,
    logout,
    save,
    refresh,
    markAlertsSeen,
    dismissAlert,
    clearAlerts,
  };
}
