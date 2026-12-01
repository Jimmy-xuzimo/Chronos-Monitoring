import { useEffect, useState } from 'react';
import { api } from '../api';
import type { RustDeskRange, RustDeskResponse } from '../types';

export function useRustDesk(range: RustDeskRange, refreshSignal: number, enabled = true) {
  const [response, setResponse] = useState<RustDeskResponse | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let pending = false;

    async function sample() {
      if (document.hidden || pending) return;
      pending = true;
      setLoading(true);
      try {
        const next = await api<RustDeskResponse>(`/rustdesk?range=${range}`);
        if (active) {
          setResponse(next);
          setError('');
        }
      } catch (cause) {
        if (active) {
          setError((cause as Error).message || '暂时无法读取 RustDesk 监测数据');
        }
      } finally {
        pending = false;
        if (active) setLoading(false);
      }
    }

    void sample();
    const timer = window.setInterval(sample, 15_000);
    const onVisible = () => {
      if (!document.hidden) void sample();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [range, refreshSignal, enabled]);

  return { response, error, loading };
}
