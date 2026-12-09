/**
 * The shapes screens and components draw. src/api/ turns the WordPress APIs' JSON into these, and
 * src/data/sample.ts has sample content in the same shapes (for working on screens offline).
 */
import type { IconName } from '@/components/icons';
import type { Tone } from '@/theme/tokens';

export type Img = { url: string; w?: number; h?: number; alt?: string; fit?: 'cover' | 'logo' } | null;

/** A news story card (lists, rows, carousels). */
export type Story = {
  id: number | string;
  title: string;
  dek: string;
  section: string;       // display name, e.g. "Crime"
  sectionSlug: string;   // e.g. "crime"
  area: string | null;   // e.g. "Wealdstone"
  date: string;          // ISO
  mins: number;
  image: Img;
  thumb?: Img;           // small (300px) copy for list rows
  tone?: Tone; icon?: IconName; // placeholder art when there is no photo
  author: string;
  breaking: boolean;
  url: string;
};

export type Run = { text: string; b?: boolean; i?: boolean; href?: string };
export type Block =
  | { t: 'p'; c: Run[] }
  | { t: 'h'; l: number; text: string }
  | { t: 'quote'; c: Run[] }
  | { t: 'list'; ordered: boolean; items: Run[][] }
  | { t: 'img'; url: string; w: number; h: number; alt: string; caption: string }
  | { t: 'embed'; url: string; provider: string };

export type Article = Story & {
  imageLarge: Img;
  caption: string;
  authorRole: string;
  authorAvatar: string | null;
  blocks: Block[];
  tags: { slug: string; name: string }[];
  related: Story[];
  more: Story[];
  next: number | string | null;
};

export type Biz = {
  id: number | string;
  slug: string;
  name: string;
  sub: string;           // "British restaurant" / subcategory / category name
  category: string;
  categorySlug: string;
  area: string;
  tier: 'featured' | 'partner' | 'basic';
  verified: boolean;
  botw: boolean;
  images: string[];
  logo: string | null;
  icon: IconName;
  tone?: Tone;
  openLabel: string;     // "Open · until 10.30pm" / "Open today 12pm to 11pm"
  isOpen: boolean | null;
  phone: string | null;  // display
  tel: string | null;    // dialable
  address: string;
  website: string | null;
  lat: number | null; lng: number | null;
  tagline: string;
  url: string;
};

export type BizDetail = Biz & {
  about: string[];       // paragraphs (plain text)
  hours: [string, string][];
  todayIndex: number;    // 0 = Monday
  hoursNote: string;
  social: { network: string; label: string; url: string }[];
  offers: Offer[];
  events: Happening[];
  classes: Happening[];
};

export type Offer = {
  id: number | string;
  slug: string;
  title: string;
  description: string;
  value: string;
  subs: boolean;          // subscriber-only
  code: string | null;    // null when subscriber-only (unlock to see) or no code
  hasCode: boolean;
  ends: string;           // "Ends 28 Feb"
  endingSoon: boolean;
  category: string;
  categorySlug: string;
  terms: string[];
  redeem: string;
  biz: Pick<Biz, 'id' | 'slug' | 'name' | 'area' | 'icon' | 'tone'> & { image: string | null };
  url: string;
};

/** An event (one-off) or a weekly class. */
export type Happening = {
  kind: 'event' | 'class';
  id: number | string;
  slug: string;
  title: string;
  description: string;
  date: string | null;      // events: YYYY-MM-DD (the day shown)
  dateRange: string | null; // "7 Dec – 11 Dec"
  when: string;             // events: "4pm to 7pm"; classes: "Saturday · 10am to 2pm"
  startTime: string;        // "4pm" for the time column
  venue: string;
  area: string;
  category: string;
  price: string;
  free: boolean;
  age: string;
  image: Img;
  tone?: Tone; icon?: IconName;
  featured: boolean;
  organiser: string;
  link: string | null;
  bizSlug: string | null;
  phone: string | null;
  url: string;
};

export type Category = { slug: string; name: string; icon: IconName; count: number; parent: string };
export type Area = { slug: string; name: string };

export type Account = {
  signed_in: boolean;
  id: number;
  name: string;
  first_name: string;
  email: string;
  type: string;
  plan: string;
  plan_label: string;
  paid: boolean;
  email_confirmed: boolean;
  business: { id: number; slug: string; name: string; url: string; plan?: string; logo?: string | null; area?: { name: string } | string | null } | null;
};

/** A row of /submissions/recent: one of the account's offers, events or classes and where it is in review. */
export type Submission = {
  id: number; kind: 'offer' | 'event' | 'class'; title: string;
  state: 'draft' | 'pending' | 'live' | 'declined' | 'ended' | string; state_label: string; state_class: string;
  line: string; note: string; needs_changes: boolean; mine: boolean;
  action: { label: string; url: string; icon: string } | null;
};

/** A readers' road alert on the Nearby map (Hub /alerts). */
export type RoadAlert = {
  id: number;
  type: string;
  label: string;          // "Heavy traffic"
  icon: IconName;
  color: string;
  where: string;
  note: string;
  lat: number; lng: number;
  at: string;             // ISO, reported
  ends: string;           // ISO
  confirms: number;
  checked: boolean;       // read by the AI check
};
export type AlertType = { key: string; label: string; icon: IconName; color: string };

/** A newsletter issue as it went out (Beehiiv), for Today and Past issues. */
export type Issue = { id: string; title: string; subtitle: string; edition: 'daily' | 'weekend' | 'business' | string; editionName: string; date: string; thumb: string | null; url: string };
export type IssuePage = Issue & { html: string };
