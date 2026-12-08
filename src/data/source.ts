/**
 * What every screen can ask for. Two implementations:
 *   src/data/sample.ts  the UI prototype's sample content (offline; EXPO_PUBLIC_DATA=sample)
 *   src/api/live.ts     harrowonline.org's news API (ho/v1/app) and the Hub API (hub/v1)
 * Screens only ever call `data` (src/data/index.ts), so they work the same with either.
 */
import type { Area, Article, Biz, BizDetail, Category, Happening, Offer, Story } from './types';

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

  /** Sign up to the newsletter (Beehiiv) with the chosen editions. */
  subscribe(email: string, editions: string[], source: string): Promise<SubscribeResult>;
}
