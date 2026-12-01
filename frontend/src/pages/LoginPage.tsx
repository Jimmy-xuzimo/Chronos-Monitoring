import { useState } from 'react';
import { CalendarDays, Monitor, Moon, Server, ShieldCheck, Sun, TriangleAlert } from 'lucide-react';
import { BrandMark } from '../components/UI';
import type { ResolvedMode } from '../theme/themes';

export default function LoginPage({
  onLogin,
  resolvedTheme,
  onToggleTheme,
}: {
  onLogin: (username: string, password: string) => Promise<void>;
  resolvedTheme: ResolvedMode;
  onToggleTheme: (e: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onLogin(username.trim(), password);
    } catch (cause) {
      setError((cause as Error).message || '登录失败，请检查账号和密码');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cs-login-shell">
      <div className="cs-backdrop" aria-hidden="true" />
      <button
        type="button"
        className="cs-icon-btn cs-login-theme-btn"
        aria-label={resolvedTheme === 'dark' ? '切换浅色' : '切换深色'}
        onClick={onToggleTheme}
      >
        {resolvedTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <main className="cs-card cs-login-card">
        <aside className="cs-login-aside">
          <BrandMark subtitle="CHRONOS STUDIO" />
          <div>
            <h2>
              日程、基础设施
              <br />
              与远程控制，尽在一处。
            </h2>
            <p>
              统一追踪课表安排、云服务器与本地电脑脉搏、网站与 SSL 证书健康、GitHub 动态、每日 AI 资讯，以及自建 RustDesk 实时流量与设备审计。
            </p>
          </div>
          <div className="cs-login-chips">
            <span>
              <CalendarDays size={14} />
              ICS 课表
            </span>
            <span>
              <Server size={14} />
              双节点监控
            </span>
            <span>
              <Monitor size={14} />
              RustDesk 远控
            </span>
            <span>
              <ShieldCheck size={14} />
              站点与证书
            </span>
          </div>
        </aside>

        <section className="cs-login-form-pane">
          <h1>欢迎回来</h1>
          <p>登录现有工作台账号，读取实时监控与个人数据。</p>

          <form className="cs-form" onSubmit={handleSubmit}>
            <label className="cs-field">
              <span>账号</span>
              <input
                className="cs-input"
                name="username"
                autoComplete="username"
                autoFocus
                required
                placeholder="输入工作台账号"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </label>

            <label className="cs-field">
              <span>密码</span>
              <input
                className="cs-input"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                placeholder="输入登录密码"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            {error && (
              <div className="cs-banner danger" role="alert">
                <TriangleAlert size={16} />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" className="cs-btn cs-btn-primary" disabled={busy}>
              {busy ? '正在验证会话…' : '进入工作台'}
            </button>
          </form>

          <p className="cs-login-note">基于服务器 HttpOnly 会话与 CSRF 保护 · 密码不会写入浏览器本地存储</p>
        </section>
      </main>
    </div>
  );
}
