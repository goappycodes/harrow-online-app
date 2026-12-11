/**
 * The live DataSource: harrowonline.org's news API (ho/v1/app, in the Newspaper-child theme: inc/ho-app-api.php)
 * and the Hub API (hub/v1, in the harrow-hub theme: app/modules/*). Each function maps the API's JSON into the shapes
 * in src/data/types.ts, so screens never see the raw responses.
 */
import { ICONS, type IconName } from '@/components/icons';
import type { AlertSent, AlertVote, Config, DataSource, Front, HappeningDetail, HubSearch, MapData, Page, WhatsOn } from '@/data/source';
import type { Area, Article, Biz, BizDetail, Block, Category, Happening, Img, Issue, Offer, RoadAlert, Story } from '@/data/types';
import { decode } from '@/lib/format';
import { ApiError, hub, news, wp } from './http';

/** Raw API JSON, mapped field by field below. */
type J = any;

const HUB_WEB = 'https://harrowonline.org/hub';
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/* ------------------------------------------------------------------ helpers */

/** Hub icon names (its own sprite) -> the app's icons. */
const ICON_MAP: Record<string, IconName> = {
  store: 'shop', cart: 'shop', food: 'food', beer: 'cup', medical: 'cross', people: 'users', party: 'spark', paw: 'heart',
  washer: 'house', key: 'house', bed: 'house', plane: 'globe', car: 'nav', shirt: 'shop', home: 'house', edit: 'school',
};
export function icon(name: unknown, fallback: IconName = 'shop'): IconName {
  const n = typeof name === 'string' ? name : '';
  if (ICON_MAP[n]) return ICON_MAP[n]!;
  return n in ICONS ? (n as IconName) : fallback;
}

const text = (s: unknown) => decode(typeof s === 'string' ? s.replace(/<[^>]+>/g, '').trim() : '');
const img = (x: J): Img => (!x ? null : typeof x === 'string' ? { url: x } : x.url ? { url: x.url, w: x.w, h: x.h, alt: x.alt ?? '', fit: x.fit === 'logo' ? 'logo' : 'cover' } : null);
const lastSeg = (href: string) => href.replace(/\/+$/, '').split('/').pop() ?? '';

/* ------------------------------------------------------------------ news (ho/v1/app) */

function story(x: J): Story {
  return {
    id: x.id,
    title: decode(x.title),
    dek: decode(x.dek ?? ''),
    section: x.section?.name ?? 'News',
    sectionSlug: x.section?.slug ?? 'latest',
    area: typeof x.area === 'string' ? x.area : x.area?.name ?? null,
    date: x.date,
    mins: x.mins ?? 2,
    image: img(x.image),
    thumb: img(x.thumb),
    icon: 'news',
    tone: 'ink',
    author: x.author?.name ?? 'Harrow Online',
    breaking: !!x.breaking,
    url: x.url,
  };
}

function article(x: J): Article {
  return {
    ...story(x),
    imageLarge: img(x.image_large) ?? img(x.image),
    caption: decode(x.caption ?? ''),
    authorRole: x.author?.role ?? '',
    authorAvatar: x.author?.avatar ?? null,
    blocks: Array.isArray(x.blocks) ? embeds(x.blocks) : [],
    tags: x.tags ?? [],
    related: (x.related ?? []).map(story),
    more: (x.more ?? []).map(story),
    next: x.next ?? null,
  };
}

/**
 * Embeds as a phone can open them (the article shows each as an "Open on ..." card):
 * - a Harrow Online story embed (WordPress's preview card, .../slug/embed/#?secret=...) becomes a link to the story,
 *   which the article opens in the app; it is left out when the block before it already links to that story (the
 *   "NOW READ:" link above each one);
 * - YouTube and Vimeo player addresses become their watch pages: the player alone, outside a web page, shows
 *   "Video player configuration error" (YouTube Error 153);
 * - the provider gets its proper name (YouTube, not youtube; the site's host instead of "web").
 */
function embeds(blocks: Block[]): Block[] {
  const out: Block[] = [];
  for (const b of blocks) {
    if (b.t !== 'embed') { out.push(b); continue; }
    const story = /^(https?:\/\/(?:www\.)?harrowonline\.org\/(?!hub\/).+?)\/embed\/?(?:[?#].*)?$/i.exec(b.url)?.[1];
    if (story) {
      const prev = out[out.length - 1];
      if (!prev || !linksOf(prev).some((h) => sameUrl(h, story))) out.push({ t: 'embed', url: `${story}/`, provider: 'Harrow Online' });
      continue;
    }
    out.push({ t: 'embed', url: watchUrl(b.url), provider: providerName(b.provider, b.url) });
  }
  return out;
}

const linksOf = (b: Block): string[] =>
  (b.t === 'p' || b.t === 'quote' ? b.c : b.t === 'list' ? b.items.flat() : []).flatMap((r) => (r.href ? [r.href] : []));
const bare = (u: string) => u.toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
const sameUrl = (a: string, b: string) => bare(a) === bare(b);

function watchUrl(url: string): string {
  const yt = /^https?:\/\/(?:www\.)?youtube(?:-nocookie)?\.com\/embed\/([\w-]{6,})/i.exec(url);
  if (yt) return `https://www.youtube.com/watch?v=${yt[1]}`;
  const vimeo = /^https?:\/\/player\.vimeo\.com\/video\/(\d+)/i.exec(url);
  if (vimeo) return `https://vimeo.com/${vimeo[1]}`;
  // Facebook's player (plugins/video.php?href=<the video or reel>) opens as a bare player: open the post itself.
  const fb = /^https?:\/\/(?:www\.)?facebook\.com\/plugins\/(?:video|post)\.php\?(.*)$/i.exec(url);
  if (fb) {
    const href = new URLSearchParams(fb[1]).get('href');
    if (href && /^https?:\/\/(?:www\.|m\.)?facebook\.com\//i.test(href)) return href;
  }
  return url;
}

const PROVIDERS: Record<string, string> = {
  youtube: 'YouTube', facebook: 'Facebook', vimeo: 'Vimeo', twitter: 'X', x: 'X', instagram: 'Instagram', tiktok: 'TikTok',
  spotify: 'Spotify', soundcloud: 'SoundCloud', flickr: 'Flickr', 'google maps': 'Google Maps',
};
function providerName(provider: string, url: string): string {
  const p = (provider || '').trim().toLowerCase();
  if (PROVIDERS[p]) return PROVIDERS[p];
  if (p && p !== 'web') return provider.charAt(0).toUpperCase() + provider.slice(1);
  return /^https?:\/\/(?:www\.)?([^/?#]+)/i.exec(url)?.[1] ?? '';
}

/** A story's id from its slug (links and embeds to Harrow Online stories carry the slug, the app API wants the id). */
async function postId(slug: string): Promise<number> {
  const r = await wp<{ id: number }[]>('/posts', { query: { slug, _fields: 'id' } });
  if (!r?.[0]?.id) throw new ApiError(404, 'Story not found', r);
  return r[0].id;
}

const page = (x: J): Page<Story> => ({ items: (x.items ?? []).map(story), page: x.page ?? 1, pages: x.pages ?? 1, total: x.total ?? 0 });

/* ------------------------------------------------------------------ Hub (hub/v1) */

function tierOf(b: J): Biz['tier'] {
  if (b.plan === 'partner') return 'partner';
  if (b.featured || ['premium', 'enhanced'].includes(b.plan)) return 'featured';
  return 'basic';
}

function biz(b: J): Biz {
  const cat = b.category ?? {};
  const top = cat.top ?? cat;
  const addr = typeof b.address === 'string' ? b.address : [b.address?.street, b.address?.postcode].filter(Boolean).join(', ');
  const images: string[] = (b.images ?? []).map((i: J) => (typeof i === 'string' ? i : i?.url)).filter(Boolean);
  if (!images.length && b.cover?.url) images.push(b.cover.url);
  if (!images.length && b.image?.url) images.push(b.image.url);
  const state = b.open_today?.state;
  return {
    id: b.id,
    slug: b.slug,
    name: decode(b.name),
    sub: decode(b.subcategory || cat.name || ''),
    category: decode(top.name ?? ''),
    categorySlug: top.slug ?? '',
    area: b.area?.name ?? (typeof b.area === 'string' ? b.area : ''),
    tier: tierOf(b),
    verified: ['verified', 'partner'].includes(b.status) || !!b.claimed,
    botw: !!b.business_of_the_week,
    images,
    logo: typeof b.logo === 'string' ? b.logo : b.logo?.url ?? null,
    icon: icon(b.icon ?? cat.icon),
    openLabel: b.open_today?.label ?? '',
    isOpen: state === 'open' ? true : state === 'closed' ? false : null,
    phone: b.phones?.[0]?.display ?? null,
    tel: b.phones?.[0]?.tel ?? null,
    address: addr,
    website: b.website_link || b.website || null,
    lat: b.location?.lat ?? null,
    lng: b.location?.lng ?? null,
    tagline: decode(b.tagline ?? ''),
    url: b.url ?? `${HUB_WEB}/business/${b.slug}/`,
  };
}

function offer(o: J): Offer {
  const b = o.business ?? {};
  const top = b.category?.top ?? b.category ?? {};
  return {
    id: o.id,
    slug: o.slug,
    title: decode(o.title),
    description: decode(o.description ?? ''),
    value: o.value ?? '',
    subs: !!o.subscriber_only,
    code: o.code || null,
    hasCode: !!o.has_code,
    ends: o.ends?.label ?? '',
    endingSoon: !!o.ends?.ending_soon,
    category: decode(top.name ?? ''),
    categorySlug: top.slug ?? '',
    terms: (o.terms ?? []).map(decode),
    redeem: decode(o.redeem ?? ''),
    biz: { id: b.id, slug: b.slug, name: decode(b.name ?? ''), area: b.area?.name ?? '', icon: icon(b.icon ?? b.category?.icon), image: b.image?.url ?? (typeof b.logo === 'string' ? b.logo : null) },
    url: o.url,
  };
}

function happening(e: J): Happening {
  const isClass = e.kind === 'class';
  const time = e.time ?? '';
  return {
    kind: isClass ? 'class' : 'event',
    id: e.id,
    slug: e.slug,
    title: decode(e.title),
    description: text(e.description),
    date: isClass ? null : e.date ?? null,
    dateRange: !isClass && e.until && e.until !== e.date ? e.date_range ?? null : null,
    when: isClass ? [e.day_name, time].filter(Boolean).join(' · ') : time,
    startTime: isClass ? (time.split(' to ')[0] ?? '') : time.split(' to ')[0] ?? time,
    venue: decode(e.venue ?? ''),
    area: e.area?.name ?? '',
    category: decode(isClass ? e.type?.name ?? e.category?.name ?? 'Class' : e.category?.name ?? ''),
    price: decode(e.price ?? ''),
    free: !!e.free,
    age: decode(e.age ?? ''),
    image: img(e.image),
    icon: icon(e.icon, 'calendar'),
    tone: isClass ? 'plum' : 'blue',
    featured: !!e.featured,
    organiser: decode(typeof e.organiser === 'string' ? e.organiser : e.organiser?.name ?? e.provider ?? ''),
    link: e.link || e.provider_url || null,
    bizSlug: null,
    phone: null,
    url: e.url,
  };
}

/* Hub search returns compact rows ({t, h, ...}); these turn them into cards. */
function searchBiz(x: J, cats: Record<string, string>, areas: Record<string, string>): Biz {
  return {
    id: x.k, slug: x.k, name: decode(x.n), sub: decode(x.s ?? ''), category: decode(cats[x.c] ?? ''), categorySlug: x.c ?? '', area: areas[x.a] ?? '',
    tier: x.f ? 'featured' : 'basic', verified: false, botw: false, images: x.im ? [x.im] : [], logo: null, icon: 'shop', openLabel: '', isOpen: null,
    phone: x.p ?? null, tel: x.p ?? null, address: [x.ad, x.pc].filter(Boolean).join(', '), website: null, lat: null, lng: null, tagline: '', url: `${HUB_WEB}/business/${x.k}/`,
  };
}
function searchHappening(x: J, kind: 'event' | 'class'): Happening {
  return {
    kind, id: lastSeg(x.h), slug: lastSeg(x.h), title: decode(x.t), description: '', date: kind === 'event' ? x.d ?? null : null, dateRange: null,
    when: kind === 'class' ? [x.dn ?? x.d, x.tm].filter(Boolean).join(' · ') : x.tm ?? '', startTime: x.tm ?? '', venue: decode(x.v ?? ''), area: x.an ?? '',
    category: decode(x.c ?? ''), price: decode(x.p ?? ''), free: /free/i.test(x.p ?? ''), age: decode(x.ag ?? ''), image: x.im ? { url: x.im } : null, icon: icon(x.i, 'calendar'),
    tone: 'blue', featured: false, organiser: '', link: null, bizSlug: null, phone: null, url: HUB_WEB + x.h,
  };
}
function searchOffer(x: J, cats: Record<string, string>, areas: Record<string, string>): Offer {
  return {
    id: lastSeg(x.h), slug: lastSeg(x.h), title: decode(x.t), description: '', value: x.vl ?? '', subs: !!x.sub, code: null, hasCode: false, ends: x.e ?? '', endingSoon: false,
    category: decode(cats[x.c] ?? ''), categorySlug: x.c ?? '', terms: [], redeem: '',
    biz: { id: x.k, slug: x.k, name: decode(x.b ?? ''), area: areas[x.a] ?? '', icon: 'shop', image: null }, url: HUB_WEB + x.h,
  };
}

/* ------------------------------------------------------------------ the DataSource */

function roadAlert(a: J): RoadAlert {
  return {
    id: Number(a.id), type: a.type, label: decode(a.label ?? ''), icon: icon(a.icon, 'alert'), color: a.color ?? '#DF2028',
    where: decode(a.where ?? ''), note: decode(a.note ?? ''), lat: Number(a.lat), lng: Number(a.lng),
    at: a.at, ends: a.ends, confirms: Number(a.confirms ?? 1), checked: !!a.checked,
  };
}

const issue = (i: J): Issue => ({
  id: i.id, title: decode(i.title ?? ''), subtitle: decode(i.subtitle ?? ''), edition: i.edition ?? 'other', editionName: decode(i.edition_name ?? ''),
  date: i.date, thumb: i.thumb ?? null, url: i.url ?? '',
});

export const live: DataSource = {
  kind: 'live',

  async config() {
    const c = await news<J>('/config');
    const out: Config = {
      sections: c.sections ?? [],
      support: c.support,
      newsletter: c.newsletter,
      contact: c.contact,
      social: c.social ?? [],
      pages: c.pages ?? [],
      hubUrl: c.hub?.url ?? `${HUB_WEB}/`,
    };
    return out;
  },

  async front() {
    const f = await news<J>('/front');
    const out: Front = { updated: f.updated, breaking: f.breaking ? story(f.breaking) : null, items: (f.items ?? []).map(story) };
    return out;
  },
  async stories(section, p = 1) { return page(await news<J>('/posts', { query: { section, page: p, per_page: 20 } })); },
  async article(id) {
    // An id, or a story's slug when it was opened from a link (/article/some-story-slug).
    const key = String(id);
    return article(await news<J>(`/posts/${/^\d+$/.test(key) ? key : await postId(key)}`));
  },
  async searchNews(q) { return page(await news<J>('/posts', { query: { q, per_page: 20 } })); },

  async whatsOn(from) {
    const w = await hub<J>('/events/whats-on', { query: { from } });
    const out: WhatsOn = {
      today: w.today,
      weekend: w.weekend,
      featured: (w.featured ?? []).map(happening),
      days: (w.days ?? []).map((d: J) => ({ date: d.date, items: (d.items ?? []).map(happening) })),
    };
    return out;
  },
  async classes() { return ((await hub<J>('/classes')).items ?? []).map(happening); },
  async event(slug) {
    const r = await hub<J>(`/events/${slug}`);
    const organiser = r.organiser?.slug ? biz(r.organiser) : null;
    const out: HappeningDetail = { item: { ...happening(r.event), bizSlug: organiser?.slug ?? null, phone: organiser?.tel ?? null }, more: (r.more ?? []).map(happening), biz: organiser };
    return out;
  },
  async klass(slug) {
    const r = await hub<J>(`/classes/${slug}`);
    const provider = r.provider?.slug ? biz(r.provider) : null;
    const out: HappeningDetail = { item: { ...happening(r.class), bizSlug: provider?.slug ?? null, phone: provider?.tel ?? null }, more: (r.more ?? []).map(happening), biz: provider };
    return out;
  },

  async offers(cat) {
    const r = await hub<J>('/offers', { query: { cat } });
    const cats = [{ key: '', label: 'All' }, ...((r.facets?.categories ?? []) as J[]).map((c) => ({ key: c.slug, label: decode(c.name) }))];
    return { items: (r.items ?? []).map(offer), cats };
  },
  async offer(slug) {
    const r = await hub<J>(`/offers/${slug}`);
    return { offer: offer(r.offer), more: (r.more ?? []).map(offer) };
  },

  async businesses({ area, cat, limit = 20 }) {
    const r = await hub<J>('/businesses', { query: { area, cat, limit } });
    return { items: (r.items ?? []).map(biz), total: r.total ?? 0 };
  },
  async featured() { return ((await hub<J>('/businesses/featured')).items ?? []).map(biz); },
  async botw() { const r = await hub<J>('/botw/current'); return r.item ? biz(r.item) : null; },
  async biz(slug) {
    const r = await hub<J>(`/businesses/${slug}`);
    const b = r.business;
    const events = (r.events ?? []).map(happening);
    const d: BizDetail = {
      ...biz(b),
      about: (Array.isArray(b.description) ? b.description : [b.description]).map(text).filter(Boolean),
      hours: (b.hours ?? []).map((h: string, i: number) => [DAYS[i] ?? '', decode(h)] as [string, string]),
      todayIndex: b.today_index ?? (new Date().getDay() + 6) % 7,
      hoursNote: decode(b.hours_note ?? ''),
      social: b.social ?? [],
      offers: (r.offers ?? []).map(offer),
      events: events.filter((e: Happening) => e.kind === 'event'),
      classes: events.filter((e: Happening) => e.kind === 'class'),
    };
    return d;
  },
  async categories() {
    const r = await hub<J>('/categories');
    return ((r.items ?? []) as J[]).map((c): Category => ({ slug: c.slug, name: decode(c.name), icon: icon(c.icon), count: c.business_count ?? 0, parent: c.parent ?? '' }));
  },
  async areas() {
    const r = await hub<J>('/areas');
    return ((r.items ?? []) as J[]).map((a): Area => ({ slug: a.slug, name: decode(a.name) }));
  },
  async searchHub(q) {
    // "All" gives a few of each kind; the businesses tab gives the full first page of businesses.
    const [r, rb] = await Promise.all([hub<J>('/search', { query: { q } }), hub<J>('/search', { query: { q, type: 'businesses' } }).catch(() => null)]);
    const cats: Record<string, string> = r.cats ?? {};
    const areas: Record<string, string> = r.areas ?? {};
    const out: HubSearch = { businesses: [], events: [], offers: [], total: r.count?.n ?? 0 };
    const take = (key: string, items: J[]) => {
      if (key === 'businesses') out.businesses.push(...items.map((x) => searchBiz(x, cats, areas)));
      else if (key === 'events') out.events.push(...items.map((x) => searchHappening(x, 'event')));
      else if (key === 'classes') out.events.push(...items.map((x) => searchHappening(x, 'class')));
      else if (key === 'offers') out.offers.push(...items.map((x) => searchOffer(x, cats, areas)));
    };
    for (const g of (r.groups ?? []) as J[]) if (!(rb && g.key === 'businesses')) take(g.key, g.items ?? []);
    if (r.results?.kind && Array.isArray(r.results.items)) take(r.results.kind, r.results.items);
    if (rb?.results?.kind === 'businesses') take('businesses', rb.results.items ?? []);
    out.businesses = out.businesses.filter((b, i, a) => a.findIndex((x) => x.slug === b.slug) === i).slice(0, 12);
    return out;
  },

  async mapPins() {
    const r = await hub<J>('/app/map');
    const cats: MapData['cats'] = {};
    for (const [k, v] of Object.entries((r.cats ?? {}) as Record<string, [string, string, string]>)) cats[k] = { name: decode(v[0] ?? ''), icon: icon(v[1]), parent: v[2] ?? '' };
    const areas: MapData['areas'] = {};
    for (const [k, v] of Object.entries((r.areas ?? {}) as Record<string, string>)) areas[k] = decode(v);
    // rows: [slug, name, cat, area, lat×1e5, lng×1e5, rank]
    const pins = ((r.items ?? []) as [string, string, string, string, number, number, number][]).map(([slug, name, cat, area, la, ln, rank]) => ({ slug, name: decode(name), cat, area, lat: la / 1e5, lng: ln / 1e5, rank }));
    return { pins, cats, areas };
  },

  async report(input) {
    try {
      const r = await hub<{ ok: boolean; message: string }>('/reports', { body: input });
      return { ok: !!r.ok, message: text(r.message), errors: {} };
    } catch (e) {
      const body = (e as { body?: { message?: string; errors?: Record<string, string> } }).body;
      return { ok: false, message: text(body?.message) || 'Couldn’t send that just now. Try again.', errors: body?.errors ?? {} };
    }
  },

  async nearby() {
    const r = await hub<J>('/app/nearby');
    return {
      offers: ((r.offers ?? []) as J[]).map((o) => ({ ...offer(o), lat: o.location.lat, lng: o.location.lng })),
      events: ((r.events ?? []) as J[]).map((e) => ({ ...happening(e), lat: e.location.lat, lng: e.location.lng })),
    };
  },

  async alerts() {
    const r = await hub<J>('/alerts');
    return {
      types: Object.entries((r.types ?? {}) as Record<string, J>).map(([key, t]) => ({ key, label: decode(t.label), icon: icon(t.icon, 'alert'), color: t.color })),
      items: ((r.items ?? []) as J[]).map(roadAlert),
    };
  },

  async sendAlert(input) {
    try {
      const r = await hub<J>('/alerts', { body: input, timeout: 45_000 });
      return { ok: !!r.ok, status: r.status, message: text(r.message), errors: {}, checks: r.checks ?? [], alert: r.alert ? roadAlert(r.alert) : null } as AlertSent;
    } catch (e) {
      const body = (e as { body?: J }).body;
      return { ok: false, status: 'error', message: text(body?.message) || 'Couldn’t send that just now. Try again.', errors: body?.errors ?? {}, checks: [], alert: null };
    }
  },

  async voteAlert(id, answer, device) {
    try {
      const r = await hub<J>(`/alerts/${id}/vote`, { body: { answer, device } });
      return { ok: !!r.ok, message: text(r.message), alert: r.alert ? roadAlert(r.alert) : null } as AlertVote;
    } catch (e) {
      const body = (e as { body?: J }).body;
      return { ok: false, message: text(body?.message) || 'Couldn’t send that just now. Try again.', alert: null };
    }
  },

  async issues(edition) {
    const r = await hub<J>('/app/issues', { query: { edition } });
    return { items: ((r.items ?? []) as J[]).map(issue), archive: r.archive ?? '' };
  },

  async issue(id) {
    const r = await hub<J>(`/app/issues/${encodeURIComponent(id)}`);
    return { ...issue(r), html: r.html ?? '' };
  },

  async subscribe(email, editions, source) {
    try {
      const r = await hub<{ ok: boolean; message: string }>('/newsletter/subscribe', { body: { email, editions, signup_source: source } });
      return { ok: !!r.ok, message: text(r.message) };
    } catch (e) {
      const body = (e as { body?: { message?: string } }).body;
      return { ok: false, message: text(body?.message) || 'Couldn’t sign you up just now. Try again.' };
    }
  },
};
