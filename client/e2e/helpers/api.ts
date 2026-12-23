/**
 * Direct API helpers for test setup / teardown.
 * Uses Node fetch (available in Playwright's Node context) to hit the
 * local API without going through the browser.
 */

const API = (process.env.API_BASE_URL ?? 'http://localhost:3001/api').replace(/\/$/, '');

export async function apiPost(path: string, body: unknown, token?: string) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  try {
    return { status: res.status, body: JSON.parse(text) };
  } catch {
    return { status: res.status, body: text };
  }
}

export async function apiGet(path: string, token?: string) {
  const res = await fetch(`${API}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const text = await res.text();
  try {
    return { status: res.status, body: JSON.parse(text) };
  } catch {
    return { status: res.status, body: text };
  }
}

/** Returns true if the local API server is reachable. */
export async function isApiAvailable(): Promise<boolean> {
  try {
    const res = await fetch(`${API}/status`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch {
    return false;
  }
}
