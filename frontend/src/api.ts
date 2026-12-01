let csrfToken = '';

export function setCsrf(token: string) {
  csrfToken = token;
}

export async function api<T = any>(
  path: string,
  method = 'GET',
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch('/api' + path, {
    method,
    credentials: 'same-origin',
    signal,
    headers: {
      'Content-Type': 'application/json',
      ...(method !== 'GET' ? { 'X-CSRF-Token': csrfToken } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  const text = await response.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }

  if (response.status === 401 && path !== '/login') {
    window.dispatchEvent(new Event('session-expired'));
  }
  if (!response.ok) {
    throw new Error(data.message || data.error || '请求失败，请稍后重试');
  }
  return data as T;
}
