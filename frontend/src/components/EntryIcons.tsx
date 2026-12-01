import type { ReactNode } from 'react';
import type { Entry } from '../types';

export const iconNames = {
  tower: '宝塔管理',
  github: '代码协作',
  nasLocal: 'NAS 内网',
  nasRemote: 'NAS 外网',
  remote: '远程桌面',
  home: '个人主页',
  news: '资讯日报',
  calendar: '个人课表',
  console: '工作台',
  portfolio: '作品集',
  drive: '网盘',
  ai: 'AI 助手',
  mail: '邮件',
  photos: '相册',
  flow: '自动化',
  docs: '文档',
  backup: '备份',
  network: '网络',
  tools: '工具',
  reader: '阅读',
  design: '设计资源',
} as const;

export type IconId = keyof typeof iconNames;

const drawings: Record<IconId, ReactNode> = {
  tower: (
    <>
      <path d="M11 6h10M9 11h14M7 16h18M10 21h12M12 26h8M14 6l-1 5m5-5 1 5M12 11l-1 5m9-5 1 5M11 16v5m10-5v5M13 21v5m6-5v5" />
      <path d="M15 3h2" />
    </>
  ),
  github: (
    <>
      <circle cx="9" cy="8" r="3" />
      <circle cx="23" cy="9" r="3" />
      <circle cx="10" cy="25" r="3" />
      <path d="M9 11v8c0 2 1 3 1 3m13-10v2c0 5-13 1-13 8M6 5l2-2m4 3 2-1" />
    </>
  ),
  nasLocal: (
    <>
      <rect x="4" y="5" width="24" height="15" rx="3" />
      <path d="M8 10h9M8 15h9m-1 5v5m-8 0h16M8 25v3m16-3v3" />
      <circle cx="23" cy="11" r="1" />
      <circle cx="23" cy="15" r="1" />
    </>
  ),
  nasRemote: (
    <>
      <rect x="3" y="7" width="18" height="21" rx="3" />
      <path d="M7 13h6m-6 6h6m-6 5h3M21 8a7 7 0 0 1 7 7m-7-3a3 3 0 0 1 3 3" />
      <circle cx="21" cy="16" r="1" />
    </>
  ),
  remote: (
    <>
      <rect x="3" y="5" width="26" height="17" rx="3" />
      <path d="M11 27h10M16 22v5M11 13.5l3.5-3.5M11 13.5l3.5 3.5M21 13.5l-3.5-3.5M21 13.5l-3.5 3.5" />
    </>
  ),
  home: (
    <>
      <path d="m5 14 11-9 11 9v13H5Z" />
      <path d="M12 27V17h8v10" />
      <circle cx="16" cy="11" r="1" />
    </>
  ),
  news: (
    <>
      <rect x="5" y="4" width="22" height="24" rx="3" />
      <rect x="9" y="9" width="6" height="6" rx="1" />
      <path d="M19 9h4m-4 5h4M9 20h14M9 24h10" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="6" width="24" height="23" rx="3" />
      <path d="M4 13h24M10 3v6m12-6v6M9 18h2m4 0h2m4 0h2M9 24h2m4 0h2" />
      <circle cx="23" cy="24" r="2" />
    </>
  ),
  console: (
    <>
      <rect x="3" y="5" width="26" height="19" rx="3" />
      <path d="m8 11 4 3-4 3m8 0h6m-6 7v5m-6 0h12" />
    </>
  ),
  portfolio: (
    <>
      <path d="M12 8V5h8v3" />
      <rect x="3" y="8" width="26" height="20" rx="3" />
      <path d="m7 23 6-6 4 4 4-7 4 9" />
      <circle cx="10" cy="13" r="1" />
    </>
  ),
  drive: (
    <>
      <path d="M4 12V7a2 2 0 0 1 2-2h8l3 4h9a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" />
      <path d="M10 21a4 4 0 0 1 3-7 5 5 0 0 1 9 2 3 3 0 0 1 0 6H11" />
    </>
  ),
  ai: (
    <>
      <path d="M16 3c0 8-5 13-13 13 8 0 13 5 13 13 0-8 5-13 13-13-8 0-13-5-13-13Z" />
      <path d="m25 3 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="7" width="26" height="20" rx="3" />
      <path d="m4 9 12 9L28 9M4 25l8-8m16 8-8-8M10 3h12" />
    </>
  ),
  photos: (
    <>
      <rect x="4" y="7" width="24" height="21" rx="3" />
      <path d="m6 24 7-8 6 6 4-4 5 7M9 3h14" />
      <circle cx="21" cy="13" r="2" />
    </>
  ),
  flow: (
    <>
      <rect x="4" y="3" width="9" height="8" rx="2" />
      <rect x="19" y="21" width="9" height="8" rx="2" />
      <path d="M8 11v12h11m-6-16h10v14m-3-3 3 3 3-3" />
    </>
  ),
  docs: (
    <>
      <path d="M7 3h12l7 7v19H7Z" />
      <path d="M19 3v7h7M11 15h10m-10 5h10m-10 5h6M3 9v20" />
    </>
  ),
  backup: (
    <>
      <path d="M7 9a11 11 0 1 1-2 11M3 5v8h8" />
      <path d="M16 9v8l5 3" />
    </>
  ),
  network: (
    <>
      <circle cx="16" cy="6" r="3" />
      <rect x="3" y="23" width="8" height="6" rx="1" />
      <rect x="21" y="23" width="8" height="6" rx="1" />
      <path d="M16 9v8M7 23v-6h18v6" />
    </>
  ),
  tools: (
    <path d="M19 4a8 8 0 0 0-8 11L3 24l5 5 9-9A8 8 0 0 0 28 9l-6 6-5-5Z" />
  ),
  reader: (
    <>
      <path d="M16 8C11 4 6 4 2 6v20c5-2 10-1 14 3 4-4 9-5 14-3V6c-4-2-9-2-14 2Zm0 0v21" />
      <path d="M6 12h5m-5 5h5m10-5h5m-5 5h5" />
    </>
  ),
  design: (
    <>
      <path d="M16 3 3 16l13 13 13-13Z" />
      <circle cx="16" cy="16" r="5" />
      <path d="M16 3v8m0 10v8M3 16h8m10 0h8" />
    </>
  ),
};

export function iconForEntry(entry: Entry): IconId | undefined {
  if (entry.icon_id && Object.hasOwn(drawings, entry.icon_id)) {
    return entry.icon_id as IconId;
  }
  const text = (entry.name + ' ' + entry.url).toLowerCase().replace(/\s/g, '');
  if (/rustdesk|desk\.|远控|远程/.test(text)) return 'remote';
  if (/宝塔/.test(text)) return 'tower';
  if (/github/.test(text)) return 'github';
  if (/飞牛|nas|fn\./.test(text)) return /内网|局域|192\.168\./.test(text) ? 'nasLocal' : 'nasRemote';
  if (/作品|work\./.test(text)) return 'portfolio';
  if (/课表|日历|ics\./.test(text)) return 'calendar';
  if (/网盘|pan\./.test(text)) return 'drive';
  if (/新闻|资讯|news\./.test(text)) return 'news';
  if (/邮件|邮箱|mail\./.test(text)) return 'mail';
  if (/ai服务|ai助手|ai\./.test(text)) return 'ai';
  if (/控制台|面板|panel\./.test(text)) return 'console';
  if (/主页|www\./.test(text)) return 'home';
  if (/相册|照片/.test(text)) return 'photos';
  if (/自动化/.test(text)) return 'flow';
  if (/文档/.test(text)) return 'docs';
  if (/备份/.test(text)) return 'backup';
  if (/网络/.test(text)) return 'network';
  if (/阅读/.test(text)) return 'reader';
  return undefined;
}

export function EntryIcon({ entry, size = 24 }: { entry: Entry; size?: number }) {
  const id = iconForEntry(entry);
  return (
    <svg
      data-icon-id={id || 'monogram-' + entry.id}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {id ? (
        drawings[id]
      ) : (
        <>
          <rect x="4" y="4" width="24" height="24" rx="6" />
          <text x="16" y="21" textAnchor="middle" fill="currentColor" stroke="none" fontSize="13" fontWeight="600">
            {entry.name.slice(0, 1).toUpperCase()}
          </text>
        </>
      )}
    </svg>
  );
}
