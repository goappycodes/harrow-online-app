/**
 * What every screen can ask for. Two implementations:
 *   src/data/sample.ts  the UI prototype's sample content (offline; EXPO_PUBLIC_DATA=sample)
 *   src/api/live.ts     harrowonline.org's news API (ho/v1/app) and the Hub API (hub/v1)
 * Screens only ever call `data` (src/data/index.ts), so they work the same with either.
 */
import type { AlertType, Area, Article, Biz, BizDetail, Category, Happening, Issue, IssuePage, Offer, RoadAlert, Story } from './types';

export type Section = { slug: string; name: string; topic: string };
export type Config = {
  sections: Section[];
  support: { page: string; amounts: { amount: number; label: string; url: string }[]; default: number; portal: string };
  newsletter: { page: string; archive: string; editions: { key: string; name: string; text: string }[] };
  contact: { newsroom: string; form: string };
  social: { key: string; name: string; url: string }[];
  pages: { key: string; name: string; url: string }[];
  hubUrl: string;
};

export type Front = { updated: string; breaking: Story | null; items: Story[] };
export type Page<T> = { items: T[]; page: number; pages: number; total: number };
export type WhatsOn = { today: string; weekend: { from: string; to: string }; featured: Happening[]; days: { date: string; items: Happening[] }[] };
export type HappeningDetail = { item: Happening; more: Happening[]; biz: Biz | null };
export type OfferDetail = { offer: Offer; more: Offer[] };
export type HubSearch = { businesses: Biz[]; events: Happening[]; offers: Offer[]; total: number };
export type SubscribeResult = { ok: boolean; message: string };

/** A business as a map pin (Hub GET /app/map), best first. rank: 2 featured, 1 claimed, 0 not claimed. */
export type MapPin = { slug: string; name: string; cat: string; area: string; lat: number; lng: number; rank: number };
export type MapData = { pins: MapPin[]; cats: Record<string, { name: string; icon: string; parent: string }>; areas: Record<string, string> };

/** "Report a problem with a listing" (Hub POST /reports): the web form's fields. */
export const REPORT_PROBLEMS = [
  { key: 'wrong-details', label: 'Wrong details' },
  { key: 'closed', label: 'Closed permanently' },
  { key: 'moved', label: 'Moved' },
  { key: 'duplicate', label: 'Duplicate listing' },
  { key: 'remove', label: 'Removal request' },
] as const;
export const REPORT_RELATIONS = [
  { key: 'owner', label: 'I own or manage it' },
  { key: 'staff', label: 'I work there' },
  { key: 'customer', label: 'Customer or neighbour' },
  { key: 'named', label: 'It shows my personal details' },
  { key: 'other', label: 'Other' },
] as const;
export type ReportInput = {
  listing?: string; about?: string; problem: string; details: string; new_address?: string; new_postcode?: string;
  duplicate_of?: string; reporter_name: string; email: string; relationship: string;
};
export type ReportResult = { ok: boolean; message: string; errors: Record<string, string> };

/** The Nearby map's offers and events, each at its business's place (Hub GET /app/nearby). */
export type Placed<T> = T & { lat: number; lng: number };
export type Nearby = { offers: Placed<Offer>[]; events: Placed<Happening>[] };
export type Alerts = { types: AlertType[]; items: RoadAlert[] };
export type AlertInput = { type: string; lat: number; lng: number; where: string; note: string; device: string };
/** posted: on the map; review: held for the team; duplicate: counted as a confirmation of one nearby; rejected; error. */
export type AlertSent = { ok: boolean; status: 'posted' | 'review' | 'duplicate' | 'rejected' | 'error'; message: string; errors: Record<string, string>; checks: { label: string; ok: boolean | null }[]; alert: RoadAlert | null };
export type AlertVote = { ok: boolean; message: string; alert: RoadAlert | null };

export interface DataSource {
  kind: 'sample' | 'live';
  config(): Promise<Config>;
  front(): Promise<Front>;
  stories(section: string, page?: number): Promise<Page<Story>>;
  article(id: string | number): Promise<Article>;
  searchNews(q: string): Promise<Page<Story>>;

  whatsOn(from?: string): Promise<WhatsOn>;
  classes(): Promise<Happening[]>;
  event(slug: string): Promise<HappeningDetail>;
  klass(slug: string): Promise<HappeningDetail>;

  offers(cat?: string): Promise<{ items: Offer[]; cats: { key: string; label: string }[] }>;
  offer(slug: string): Promise<OfferDetail>;

  businesses(opts: { area?: string; cat?: string; limit?: number }): Promise<{ items: Biz[]; total: number }>;
  featured(): Promise<Biz[]>;
  botw(): Promise<Biz | null>;
  biz(slug: string): Promise<BizDetail>;
  categories(): Promise<Category[]>;
  areas(): Promise<Area[]>;
  searchHub(q: string): Promise<HubSearch>;

  /** Every business with a place on the map. */
  mapPins(): Promise<MapData>;
  /** Report a problem with a listing (or, without `listing`, with whatever `about` names). */
  report(r: ReportInput): Promise<ReportResult>;

  /** The Nearby map: offers and events with places, and readers' road alerts. */
  nearby(): Promise<Nearby>;
  alerts(): Promise<Alerts>;
  sendAlert(a: AlertInput): Promise<AlertSent>;
  voteAlert(id: number, answer: 'yes' | 'no' | 'flag', device: string): Promise<AlertVote>;

  /** Newsletter issues as they went out (Today, Past issues). */
  issues(edition?: string): Promise<{ items: Issue[]; archive: string }>;
  issue(id: string): Promise<IssuePage>;

  /** Sign up to the newsletter (Beehiiv) with the chosen editions. */
  subscribe(email: string, editions: string[], source: string): Promise<SubscribeResult>;
}
