export type SourceStatus = 'pending' | 'ok' | 'stale' | 'error';

export type Source<T = any> = {
  data: T | null;
  status: SourceStatus;
  updated: number | null;
  attempted: number | null;
  error: string | null;
};

export type Course = {
  id: string;
  uid: string;
  calendar_id: string;
  calendar: string;
  color: string;
  title: string;
  start: string;
  end: string;
  date: string;
  all_day: boolean;
  untimed: boolean;
  location: string;
  description: string;
  teacher: string;
  periods: string;
  week: number | null;
  warning: string;
};

export type CalendarData = {
  events: Course[];
  sources: ({ id: string; name: string; color: string } & Omit<Source, 'data'>)[];
  timezone: string;
  semester_start: string;
  semester_weeks: number;
};

export type AlertItem = {
  id: number;
  key: string;
  title: string;
  detail: string;
  severity: string;
  created: number;
  resolved: number | null;
  seen: number;
};

export type Entry = {
  id: string;
  name: string;
  group: string;
  url: string;
  icon_id?: string;
  service?: string;
  pinned?: boolean;
};

export type NodeSummary = {
  id: string;
  name: string;
  kind: string;
  updated: number | null;
  status: string;
  cores?: number | null;
  memory?: number | null;
  cpu?: number | null;
  mem?: number | null;
  disk?: number | null;
  rx?: number | null;
  tx?: number | null;
  uptime?: number | null;
  source_state?: string;
};

export type ServiceItem = Source<{
  id: string;
  name: string;
  url: string;
  status: 'up' | 'down' | 'checking';
  code: number | null;
  ms: number | null;
  failed: number;
  recovered: number;
  error: string | null;
  cert_expires: number | null;
  cert_checked: number | null;
  cert_error: string | null;
}> & {
  id: string;
  name: string;
  url: string;
};

export type WeatherSource = Source<{
  temperature: number | null;
  city?: string;
  condition?: string;
  condition_period?: string;
  source?: string;
  observed_at?: string;
  humidity?: number | null;
  wind?: string | null;
}> & {
  location?: { station_id: string; name: string };
};

export type LiveOverview = {
  node_id: string;
  nodes: NodeSummary[];
  stats: Source;
  collector: Source;
  calendar: CalendarData;
  services: {
    items: ServiceItem[];
    probe_location: string;
  };
  github: Source;
  news: Source;
  weather?: WeatherSource;
  alerts: AlertItem[];
  entries: Entry[];
  timezone: string;
  server_time: number;
};

export type HistoryPoint = {
  ts: number;
  cpu: number;
  mem: number;
  tx?: number;
  rx?: number;
  disk?: number | null;
  read?: number | null;
  write?: number | null;
};

export type NodeHistoryMap = Record<string, { points: HistoryPoint[]; error?: string }>;

export type RustDeskRange = '1h' | '6h' | '24h' | '7d';

export type RustDeskPoint = {
  ts: number;
  rx: number;
  tx: number;
};

export type RustDeskDevice = {
  id: string;
  name: string | null;
  os: string | null;
  version: string | null;
  cpu: string | null;
  memory: string | null;
  online: boolean | null;
  managed: boolean;
  address_book: boolean;
  last_seen: number | null;
  registered_at: string | null;
};

export type RustDeskAudit = {
  id: number;
  peer_id: string;
  from_peer: string;
  from_name: string;
  created_at: string;
  close_time?: number;
  action?: string;
  type?: number;
  num?: number;
};

export type RustDeskRelayEvent = {
  at: number;
  kind: 'paired' | 'closed' | 'rejected';
  peer: string | null;
  partner: string | null;
};

export type RustDeskPort = {
  protocol: string;
  port: number;
  label: string;
  listening: boolean;
  established: number;
};

export type RustDeskSnapshot = {
  running: boolean;
  health: string;
  image: string;
  restart_count?: number;
  online_since: number | null;
  warnings: string[];
  endpoints?: {
    id_server: string;
    relay_server: string;
    api_server: string;
    admin_url: string;
    webclient_url: string;
  };
  storage?: {
    history_rows: number;
    retention_days: number;
    db_bytes: number;
  } | null;
  metrics: {
    rx: number | null;
    tx: number | null;
    rx_total: number;
    tx_total: number;
    cpu: number | null;
    memory: number;
    connections: Record<string, number>;
    packets?: {
      rx: number;
      tx: number;
      rx_errors: number;
      tx_errors: number;
      rx_dropped: number;
      tx_dropped: number;
    };
    ports?: RustDeskPort[];
  } | null;
  data: {
    registered: number;
    managed: number;
    paired: number;
    online: number | null;
    devices: RustDeskDevice[];
    devices_truncated: boolean;
    sessions: RustDeskAudit[];
    transfers: RustDeskAudit[];
    relay_events?: RustDeskRelayEvent[];
  } | null;
};

export type RustDeskResponse = {
  snapshot: Source<RustDeskSnapshot>;
  points: RustDeskPoint[];
  start: number;
  end: number;
};
