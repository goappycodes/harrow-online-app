/**
 * Sample data source: the UI prototype's made-up content in the app's shapes. Used to work on screens offline
 * (EXPO_PUBLIC_DATA=sample). Nothing here is real.
 */
import type { IconName } from '@/components/icons';
import { addDays, todayISO } from '@/lib/format';
import type { Tone } from '@/theme/tokens';
import * as RAW from './sample-raw';
import type { Config, DataSource } from './source';
import type { AlertType, Article, Biz, BizDetail, Happening, Issue, Offer, RoadAlert, Story } from './types';

const IMG = 'https://harrowonline.org/hub/app/img/sample/';
const img = (f?: string) => (f ? { url: IMG + f } : null);
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const wait = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 150));

// The prototype's dates are around 21 Nov 2026: move them to today so What's On always has something.
const SHIFT = Math.round((new Date(todayISO() + 'T12:00:00').getTime() - new Date('2026-11-21T12:00:00').getTime()) / 864e5);
const shift = (d: string) => addDays(d, SHIFT);
const AGO: Record<string, number> = { '12 min ago': 12, '1 hr ago': 60, '2 hrs ago': 120, '3 hrs ago': 180, '4 hrs ago': 240, '5 hrs ago': 300, Yesterday: 1440, '2 days ago': 2880, '3 days ago': 4320 };

type RawNews = (typeof RAW.NEWS)[number] & { img?: string; tone?: string; icon?: string; body?: string[]; live?: boolean; top?: boolean };
type RawBiz = (typeof RAW.BIZ)[number] & { imgs?: string[]; tone?: string; hours?: string[][]; botw?: boolean };

function story(n: RawNews): Story {
  return {
    id: n.id, title: n.title, dek: n.dek, section: n.cat, sectionSlug: slug(n.cat), area: n.area,
    date: new Date(Date.now() - (AGO[n.time] ?? 600) * 60000).toISOString(), mins: n.mins, image: img(n.img),
    tone: n.tone as Tone, icon: n.icon as IconName, author: (RAW.AUTHORS as Record<string, { name: string }>)[n.by]?.name ?? 'Harrow Online',
    breaking: !!n.live, url: 'https://harrowonline.org/',
  };
}

/** The prototype places sample businesses on a 100×100 sketch of Harrow: spread them over the borough's real box. */
const gridToLatLng = (m?: number[]) => (m ? { lat: 51.64 - m[1]! * 0.0009, lng: -0.42 + m[0]! * 0.0015 } : { lat: null, lng: null });

function biz(b: RawBiz): Biz {
  return {
    id: b.id, slug: b.id, name: b.name, sub: b.sub, category: b.cat, categorySlug: slug(b.cat), area: b.area,
    tier: b.tier as Biz['tier'], verified: true, botw: !!b.botw, images: (b.imgs ?? []).map((f) => IMG + f), logo: null,
    icon: b.icon as IconName, tone: b.tone as Tone, openLabel: b.open, isOpen: b.isOpen, phone: b.phone, tel: b.phone,
    address: b.addr, website: 'https://harrowonline.org/hub/', ...gridToLatLng(b.map), tagline: b.about, url: 'https://harrowonline.org/hub/',
  };
}
const BIZ = (RAW.BIZ as RawBiz[]).map(biz);
const bizById = (id: string) => BIZ.find((b) => b.id === id)!;

function offer(o: (typeof RAW.OFFERS)[number] & { subs?: boolean }): Offer {
  const b = bizById(o.biz);
  return {
    id: o.id, slug: o.id, title: o.title, description: o.terms, value: 'Local Offer', subs: !!o.subs, code: o.subs ? null : o.code,
    hasCode: true, ends: `Ends ${o.ends}`, endingSoon: false, category: o.cat, categorySlug: slug(o.cat), terms: [o.terms],
    redeem: 'Give your code when you order or pay.', biz: { id: b.id, slug: b.slug, name: b.name, area: b.area, icon: b.icon, tone: b.tone, image: b.images[0] ?? null },
    url: 'https://harrowonline.org/hub/offers/',
  };
}
const OFFERS = (RAW.OFFERS as (typeof RAW.OFFERS[number] & { subs?: boolean })[]).map(offer);

type RawEvent = (typeof RAW.EVENTS)[number] & { img?: string; tone?: string; icon?: string; biz?: string; featured?: boolean };
function event(e: RawEvent): Happening {
  return {
    kind: 'event', id: e.id, slug: e.id, title: e.title, description: `${e.title} at ${e.venue}. A friendly local event for all ages.`,
    date: shift(e.date), dateRange: null, when: e.time, startTime: e.time.split(' ')[0] ?? e.time, venue: e.venue, area: e.area,
    category: e.cat, price: e.price, free: /free/i.test(e.price), age: 'All ages', image: img(e.img), tone: e.tone as Tone, icon: e.icon as IconName,
    featured: !!e.featured, organiser: e.biz ? bizById(e.biz).name : 'Harrow Online Hub', link: null, bizSlug: e.biz ?? null, phone: null,
    url: 'https://harrowonline.org/hub/events/',
  };
}
const EVENTS = (RAW.EVENTS as RawEvent[]).map(event);

/* Nearby map: road alerts and newsletter issues, as in the prototype */
const ALERT_TYPES: AlertType[] = [
  ['accident', 'Accident', 'alert', '#DF2028'], ['police', 'Police check', 'flag', '#1F4E8C'], ['traffic', 'Heavy traffic', 'bus', '#E0A53A'],
  ['closure', 'Road closed', 'close', '#141414'], ['works', 'Roadworks', 'wrench', '#B8860B'], ['hazard', 'Hazard on the road', 'alert', '#8A5A00'],
  ['flood', 'Flooding', 'rain', '#2F9EA0'], ['transport', 'Bus or train problem', 'train', '#9B0058'],
].map(([key, label, icon, color]) => ({ key: key!, label: label!, icon: icon as IconName, color: color! }));
const SAMPLE_ALERTS: RoadAlert[] = ([
  [1, 'traffic', 'Station Road, by College Road', [50, 53], 6, 12, 'Queues back to the Civic Centre because of the gas works.'],
  [2, 'police', 'Kenton Road, near the pharmacy', [69, 55], 18, 4, 'Officers stopping cars heading east.'],
  [3, 'accident', 'Uxbridge Road, Hatch End', [28, 19], 25, 7, 'Two cars, one lane blocked.'],
  [4, 'flood', 'Rayners Lane underpass', [25, 74], 60, 3, 'Deep water on the left side after the rain.'],
] as [number, string, string, number[], number, number, string][]).map(([id, type, where, map, mins, confirms, note]) => {
  const t = ALERT_TYPES.find((x) => x.key === type)!;
  const p = gridToLatLng(map);
  return { id, type, label: t.label, icon: t.icon, color: t.color, where, note, lat: p.lat!, lng: p.lng!, at: new Date(Date.now() - mins * 60_000).toISOString(), ends: new Date(Date.now() + (120 - mins) * 60_000).toISOString(), confirms, checked: true };
});
const SAMPLE_ISSUES: Issue[] = [
  ['d312', 'daily', 'Daily News', 'Harrow Daily News: 400 new trees, Station Road works and the lights plan', 0],
  ['w46', 'weekend', 'The Weekend', '12 free things to do in Harrow this weekend', 2],
  ['b45', 'business', 'Harrow Business', 'The bookshop that sold 9,000 books in a year', 5],
  ['d311', 'daily', 'Daily News', 'Flu jabs, a robotics final and the Metropolitan line closure', 1],
].map(([id, edition, editionName, title, ago]) => ({ id: id as string, edition: edition as string, editionName: editionName as string, title: title as string, subtitle: '', date: new Date(Date.now() - (ago as number) * 86400_000).toISOString(), thumb: null, url: 'https://harrowonlinenewsletter.beehiiv.com/' }));

type RawClass = (typeof RAW.CLASSES)[number] & { img?: string; tone?: string; icon?: string };
function klass(c: RawClass): Happening {
  return {
    kind: 'class', id: c.id, slug: c.id, title: c.title, description: 'A relaxed, friendly session run by qualified instructors. First-timers welcome.',
    date: null, dateRange: null, when: c.when, startTime: c.when.split(' · ')[1] ?? '', venue: c.venue, area: c.area, category: 'Classes',
    price: c.price, free: /free/i.test(c.price), age: c.age, image: img(c.img), tone: c.tone as Tone, icon: c.icon as IconName, featured: false,
    organiser: bizById(c.biz).name, link: null, bizSlug: c.biz, phone: bizById(c.biz).tel, url: 'https://harrowonline.org/hub/classes/',
  };
}
const CLASSES = (RAW.CLASSES as RawClass[]).map(klass);
const NEWS = (RAW.NEWS as RawNews[]).map(story);

const CONFIG: Config = {
  sections: RAW.NEWS_CATS.map((name) => ({ slug: name === 'Top stories' ? 'top' : slug(name), name, topic: '' })),
  support: { page: 'https://harrowonline.org/support/', amounts: [5, 10, 20, 50].map((a) => ({ amount: a, label: `£${a} a month`, url: 'https://harrowonline.org/support/' })), default: 10, portal: '' },
  newsletter: { page: 'https://harrowonline.org/newsletter/', archive: 'https://harrowonline.org/newsletter/', editions: [] },
  contact: { newsroom: 'news@harrowonline.org', form: 'https://harrowonline.org/contact-us/' },
  social: [{ key: 'whatsapp', name: 'WhatsApp Channel', url: 'https://harrowonline.org/' }],
  pages: [['about', 'About us'], ['team', 'Editorial team'], ['privacy', 'Privacy policy'], ['complaints', 'Complaints procedure']].map(([key, name]) => ({ key: key!, name: name!, url: 'https://harrowonline.org/' })),
  hubUrl: 'https://harrowonline.org/hub/',
};

export const sample: DataSource = {
  kind: 'sample',
  config: () => wait(CONFIG),
  front: () => wait({ updated: new Date().toISOString(), breaking: NEWS.find((n) => n.breaking) ?? null, items: [NEWS[1]!, ...NEWS.filter((_, i) => i !== 1)] }),
  stories: (section) => {
    const items = section === 'latest' || section === 'top' ? NEWS : NEWS.filter((n) => n.sectionSlug === section);
    return wait({ items, page: 1, pages: 1, total: items.length });
  },
  article: (id) => {
    const raw = (RAW.NEWS as RawNews[]).find((n) => n.id === id) ?? (RAW.NEWS[0] as RawNews);
    const s = story(raw);
    const body = raw.body ?? [raw.dek, `Here is what we know so far, and what it means if you live, work or shop in ${raw.area}.`, 'Harrow Online has spoken to the people involved and will keep this story updated as we hear more.'];
    const a = (RAW.AUTHORS as Record<string, { name: string; role: string }>)[raw.by]!;
    const others = NEWS.filter((x) => x.id !== s.id);
    const art: Article = {
      ...s, imageLarge: s.image, caption: s.image ? 'Photo: Harrow Online (sample image)' : '', authorRole: a.role, authorAvatar: null,
      blocks: body.map((p) => ({ t: 'p' as const, c: [{ text: p }] })), tags: [], related: others.filter((x) => x.area === s.area || x.section === s.section).slice(0, 2),
      more: others.slice(0, 3), next: others[0]?.id ?? null,
    };
    return wait(art);
  },
  searchNews: (q) => {
    const w = q.toLowerCase();
    const items = NEWS.filter((n) => (n.title + n.dek + n.area + n.section).toLowerCase().includes(w));
    return wait({ items, page: 1, pages: 1, total: items.length });
  },
  whatsOn: (from) => {
    const today = todayISO();
    const start = from ?? today;
    const days: Record<string, Happening[]> = {};
    EVENTS.filter((e) => e.date! >= start).forEach((e) => (days[e.date!] = days[e.date!] || []).push(e));
    return wait({ today, weekend: { from: today, to: addDays(today, 2) }, featured: EVENTS.filter((e) => e.featured), days: Object.entries(days).sort().map(([date, items]) => ({ date, items })) });
  },
  classes: () => wait(CLASSES),
  event: (s) => {
    const item = EVENTS.find((e) => e.slug === s) ?? EVENTS[0]!;
    return wait({ item, more: EVENTS.filter((e) => e.area === item.area && e.id !== item.id).slice(0, 3), biz: item.bizSlug ? bizById(item.bizSlug) : null });
  },
  klass: (s) => {
    const item = CLASSES.find((c) => c.slug === s) ?? CLASSES[0]!;
    return wait({ item, more: CLASSES.filter((c) => c.id !== item.id).slice(0, 3), biz: item.bizSlug ? bizById(item.bizSlug) : null });
  },
  offers: (cat) => {
    const cats = ['All', ...Array.from(new Set(OFFERS.map((o) => o.category)))].map((c) => ({ key: c === 'All' ? '' : slug(c), label: c }));
    return wait({ items: cat ? OFFERS.filter((o) => o.categorySlug === cat) : OFFERS, cats });
  },
  offer: (s) => {
    const o = OFFERS.find((x) => x.slug === s) ?? OFFERS[0]!;
    return wait({ offer: o, more: OFFERS.filter((x) => x.id !== o.id).slice(0, 3) });
  },
  businesses: ({ area, cat, limit = 20 }) => {
    const items = BIZ.filter((b) => (!area || slug(b.area) === area) && (!cat || b.categorySlug === cat)).slice(0, limit);
    return wait({ items, total: items.length });
  },
  featured: () => wait(BIZ.filter((b) => b.tier !== 'basic')),
  botw: () => wait(BIZ.find((b) => b.botw) ?? null),
  biz: (s) => {
    const raw = (RAW.BIZ as RawBiz[]).find((b) => b.id === s) ?? (RAW.BIZ[0] as RawBiz);
    const b = biz(raw);
    const d: BizDetail = {
      ...b, about: [raw.about], hours: (raw.hours ?? []) as [string, string][], todayIndex: (new Date().getDay() + 6) % 7, hoursNote: '', social: [],
      offers: OFFERS.filter((o) => o.biz.id === b.id), events: EVENTS.filter((e) => e.bizSlug === b.id), classes: CLASSES.filter((c) => c.bizSlug === b.id),
    };
    return wait(d);
  },
  categories: () => wait((RAW.CATS as [string, string][]).map(([name, icon]) => ({ slug: slug(name), name, icon: icon as IconName, count: 0, parent: '' }))),
  areas: () => wait(RAW.AREAS.slice(1).map((name) => ({ slug: slug(name), name }))),
  searchHub: (q) => {
    const w = q.toLowerCase();
    const hit = (s: string) => s.toLowerCase().includes(w);
    const businesses = BIZ.filter((b) => hit(b.name + b.sub + b.area + b.category)).slice(0, 6);
    const events = [...EVENTS, ...CLASSES].filter((e) => hit(e.title + e.venue + e.area + e.category)).slice(0, 6);
    const offers = OFFERS.filter((o) => hit(o.title + o.biz.name)).slice(0, 4);
    return wait({ businesses, events, offers, total: businesses.length + events.length + offers.length });
  },
  mapPins: () => wait({
    pins: BIZ.filter((b) => b.lat !== null).map((b) => ({ slug: b.slug, name: b.name, cat: b.categorySlug, area: slug(b.area), lat: b.lat!, lng: b.lng!, rank: b.tier === 'basic' ? 1 : 2 })),
    cats: Object.fromEntries(BIZ.map((b) => [b.categorySlug, { name: b.category, icon: b.icon, parent: '' }])),
    areas: Object.fromEntries(BIZ.map((b) => [slug(b.area), b.area])),
  }),
  report: () => wait({ ok: true, message: 'Sample mode: nothing was sent', errors: {} }),
  nearby: () => {
    const at = (slugOf: string | null | undefined) => BIZ.find((b) => b.slug === slugOf && b.lat !== null);
    return wait({
      offers: OFFERS.flatMap((o) => { const b = at(o.biz.slug); return b ? [{ ...o, lat: b.lat!, lng: b.lng! }] : []; }),
      events: EVENTS.flatMap((e) => { const b = at(e.bizSlug); return b ? [{ ...e, lat: b.lat!, lng: b.lng! }] : []; }),
    });
  },
  alerts: () => wait({ types: ALERT_TYPES, items: SAMPLE_ALERTS }),
  sendAlert: (a) => {
    const t = ALERT_TYPES.find((x) => x.key === a.type) ?? ALERT_TYPES[0]!;
    const alert: RoadAlert = { id: Date.now(), type: t.key, label: t.label, icon: t.icon, color: t.color, where: a.where, note: a.note, lat: a.lat, lng: a.lng, at: new Date().toISOString(), ends: new Date(Date.now() + 2 * 3600_000).toISOString(), confirms: 1, checked: true };
    return new Promise((r) => setTimeout(() => r({ ok: true, status: 'posted', message: 'Sample mode: nothing was sent', errors: {}, checks: ['No bad language', 'No personal details or number plates', 'Looks like a real road alert', 'Not already on the map nearby'].map((label) => ({ label, ok: true })), alert }), 900));
  },
  voteAlert: (id) => wait({ ok: true, message: 'Sample mode: nothing was sent', alert: SAMPLE_ALERTS.find((a) => a.id === id) ?? null }),
  issues: (edition) => wait({ items: SAMPLE_ISSUES.filter((i) => !edition || i.edition === edition), archive: 'https://harrowonlinenewsletter.beehiiv.com/archive' }),
  issue: (id) => {
    const i = SAMPLE_ISSUES.find((x) => x.id === id) ?? SAMPLE_ISSUES[0]!;
    return wait({ ...i, html: `<!doctype html><html><body style="font-family:sans-serif;padding:20px"><h1>${i.title}</h1><p>${i.subtitle}</p><p>Sample mode: the real issue shows here as it went out by email.</p></body></html>` });
  },
  subscribe: () => wait({ ok: true, message: 'Check your inbox to confirm (sample mode: nothing was sent)' }),
};
