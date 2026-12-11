/**
 * The two WordPress APIs the app talks to:
 *   NEWS  harrowonline.org          ho/v1/app/*  (news: front page, sections, articles, search, push devices)
 *   HUB   harrowonline.org/hub      hub/v1/*     (What's On, classes, offers, businesses, account, newsletter)
 * Override with EXPO_PUBLIC_NEWS_API / EXPO_PUBLIC_HUB_API (e.g. to point at a staging copy).
 */
export const NEWS_API = (process.env.EXPO_PUBLIC_NEWS_API || 'https://harrowonline.org/wp-json/ho/v1/app').replace(/\/$/, '');
/** WordPress's own REST API on the news site, only to turn a story's slug into its id (see live.ts article()). */
export const WP_API = NEWS_API.replace(/\/ho\/v1\/app$/, '/wp/v2');
export const HUB_API = (process.env.EXPO_PUBLIC_HUB_API || 'https://harrowonline.org/hub/wp-json/hub/v1').replace(/\/$/, '');

export class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, message: string, body: unknown) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

type Opts = { method?: 'GET' | 'POST'; body?: unknown; token?: string | null; reader?: string | null; query?: Record<string, string | number | undefined | null>; timeout?: number };

export async function request<T>(base: string, path: string, opts: Opts = {}): Promise<T> {
  const qs = Object.entries(opts.query ?? {}).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join('&');
  const url = `${base}${path}${qs ? (path.includes('?') ? '&' : '?') + qs : ''}`;
  // Plain GETs send no custom headers, so web builds don't trigger a CORS preflight (phones don't do CORS at all).
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    headers['X-Hub-Fetch'] = '1'; // the Hub answers form posts with JSON (not a redirect) when this is set
  }
  if (opts.token) {
    headers.Authorization = `Bearer ${opts.token}`;
    headers['X-Hub-Token'] = opts.token; // some hosts strip Authorization; the Hub reads either
  }
  if (opts.reader) headers['X-Hub-Reader'] = opts.reader;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeout ?? 20_000);
  try {
    const res = await fetch(url, { method: opts.method ?? (opts.body !== undefined ? 'POST' : 'GET'), headers, body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined, signal: ctrl.signal });
    const text = await res.text();
    let json: unknown = null;
    try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
    if (!res.ok) {
      const msg = (json && typeof json === 'object' && 'message' in json && typeof (json as { message: unknown }).message === 'string') ? (json as { message: string }).message : `Request failed (${res.status})`;
      throw new ApiError(res.status, msg.replace(/<[^>]+>/g, ''), json);
    }
    return json as T;
  } finally {
    clearTimeout(timer);
  }
}

export const news = <T>(path: string, opts?: Opts) => request<T>(NEWS_API, path, opts);
export const hub = <T>(path: string, opts?: Opts) => request<T>(HUB_API, path, opts);
export const wp = <T>(path: string, opts?: Opts) => request<T>(WP_API, path, opts);
