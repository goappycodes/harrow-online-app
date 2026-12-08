/**
 * Content cards: one component per prototype card (.hero, .nrow, .ecard, .erow, .ocard, .bcard, .brow, .botw, .nl,
 * .breaking, .ad-mpu, .support). Each takes one item shape from src/data/types.ts and links to its screen.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Biz, Happening, Offer, Story } from '@/data/types';
import { ago, DOW, dt } from '@/lib/format';
import { useTheme } from '@/theme/theme';
import { FONTS, GUTTER, R, shadow } from '@/theme/tokens';
import { Badge, Btn, Icon, Kicker, Media, Meta, Sans, Serif } from './ui';

const go = (path: string) => router.push(path as never);
export const storyPath = (s: Pick<Story, 'id'>) => `/article/${s.id}`;
export const happeningPath = (h: Pick<Happening, 'kind' | 'slug'>) => `/${h.kind === 'class' ? 'class' : 'event'}/${h.slug}`;
export const bizPath = (b: Pick<Biz, 'slug'>) => `/biz/${b.slug}`;
export const offerPath = (o: Pick<Offer, 'slug'>) => `/offer/${o.slug}`;

/* ------------------------------------------------------------------ News */

export function BreakingBar({ story }: { story: Story }) {
  const t = useTheme();
  return (
    <Pressable onPress={() => go(storyPath(story))} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, marginHorizontal: GUTTER, paddingVertical: 11, paddingHorizontal: 12, borderRadius: 12, backgroundColor: t.red }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#fff', paddingHorizontal: 6, paddingVertical: 4, borderRadius: 4 }}>
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.red }} />
        <Text style={{ fontFamily: FONTS.sansXBold, fontSize: 10, letterSpacing: 1, color: t.red }}>BREAKING</Text>
      </View>
      <Sans size={13.5} weight="s" color="#fff" lines={2} style={{ flex: 1, lineHeight: 18 }}>{story.title}</Sans>
      <Icon name="chev" size={16} color="rgba(255,255,255,0.9)" />
    </Pressable>
  );
}

export function StoryHero({ s }: { s: Story }) {
  return (
    <Pressable onPress={() => go(storyPath(s))} style={{ marginHorizontal: GUTTER, borderRadius: R.lg, overflow: 'hidden', aspectRatio: 4 / 3.6, ...shadow }}>
      <Media img={s.image} tone={s.tone} icon={s.icon} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.85)']} locations={[0.3, 1]} style={StyleSheet.absoluteFill} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16 }}>
        <View style={{ alignSelf: 'flex-start', backgroundColor: '#DF2028', paddingHorizontal: 7, paddingVertical: 4, borderRadius: 4 }}><Kicker color="#fff">{s.section}</Kicker></View>
        <Serif size={22} color="#fff" style={{ marginTop: 10, marginBottom: 8, lineHeight: 27 }}>{s.title}</Serif>
        <Meta parts={[s.area, ago(s.date), `${s.mins} min read`]} color="rgba(255,255,255,0.8)" />
      </View>
    </Pressable>
  );
}

/** A story row: text left, square picture right; `big` puts a wide picture on top with the summary. */
export function StoryRow({ s, big, last }: { s: Story; big?: boolean; last?: boolean }) {
  const t = useTheme();
  const thumb = <Media img={big ? s.image : s.thumb ?? s.image} tone={s.tone} icon={s.icon} style={big ? { width: '100%', aspectRatio: 16 / 9, borderRadius: 10 } : { width: 92, height: 92, borderRadius: 10 }} />;
  return (
    <Pressable onPress={() => go(storyPath(s))} style={({ pressed }) => [{ flexDirection: big ? 'column' : 'row', gap: 12, padding: 14, backgroundColor: pressed ? t.soft : t.card, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: t.line }]}>
      {big ? thumb : null}
      <View style={{ flex: big ? undefined : 1, minWidth: 0 }}>
        <Kicker live={s.breaking}>{(s.breaking ? 'Live · ' : '') + s.section}</Kicker>
        <Serif weight="b" size={big ? 19 : 15.5} lines={big ? 4 : 3} style={{ marginTop: 4, marginBottom: 6, lineHeight: (big ? 19 : 15.5) * 1.3 }}>{s.title}</Serif>
        {big && s.dek ? <Sans size={13.5} color={t.muted} style={{ marginBottom: 8 }} lines={3}>{s.dek}</Sans> : null}
        <Meta parts={[s.area, ago(s.date)]} />
      </View>
      {big ? null : thumb}
    </Pressable>
  );
}

export function StoryRows({ items, firstBig }: { items: Story[]; firstBig?: boolean }) {
  return <>{items.map((s, i) => <StoryRow key={s.id} s={s} big={firstBig && i === 0} last={i === items.length - 1} />)}</>;
}

/* ------------------------------------------------------------------ What's On */

export function EventCard({ e }: { e: Happening }) {
  const t = useTheme();
  const d = e.date ? dt(e.date) : null;
  return (
    <Pressable onPress={() => go(happeningPath(e))} style={{ width: 232, backgroundColor: t.card, borderRadius: R.lg, overflow: 'hidden', ...shadow }}>
      <View style={{ height: 128 }}>
        <Media img={e.image} tone={e.tone} icon={e.icon} style={{ width: '100%', height: '100%' }} />
        {d ? (
          <View style={{ position: 'absolute', top: 10, left: 10, width: 46, paddingTop: 6, paddingBottom: 5, borderRadius: 10, backgroundColor: t.card, alignItems: 'center', ...shadow }}>
            <Text style={{ fontFamily: FONTS.sansXBold, fontSize: 18, color: t.ink }}>{d.getDate()}</Text>
            <Text style={{ fontFamily: FONTS.sansBold, fontSize: 9.5, letterSpacing: 0.6, color: t.red, textTransform: 'uppercase' }}>{DOW[d.getDay()]}</Text>
          </View>
        ) : null}
      </View>
      <View style={{ padding: 12, paddingBottom: 14, gap: 6 }}>
        <Sans size={15} weight="b" color={t.ink} lines={1}>{e.title}</Sans>
        <Meta parts={[e.kind === 'class' ? e.when : e.startTime || e.when, e.area]} />
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 2 }}>
          {e.kind === 'class' && e.age ? <Badge>{e.age}</Badge> : null}
          <Badge kind={e.free ? 'ok' : 'plain'}>{e.price || 'See details'}</Badge>
        </View>
      </View>
    </Pressable>
  );
}

/** An event row (time column, thumbnail, title) or, for a class, no time column. */
export function EventRow({ e, last }: { e: Happening; last?: boolean }) {
  const t = useTheme();
  const m = /^([\d.:]+)\s*(am|pm)?/i.exec(e.startTime || '');
  return (
    <Pressable onPress={() => go(happeningPath(e))} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: pressed ? t.soft : t.card, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: t.line }]}>
      {e.kind === 'event' ? (
        <View style={{ width: 52, alignItems: 'center' }}>
          <Text style={{ fontFamily: FONTS.sansXBold, fontSize: 14, color: t.ink }}>{m ? m[1] : e.startTime || '–'}</Text>
          {m?.[2] ? <Text style={{ fontFamily: FONTS.sansSemi, fontSize: 10.5, color: t.muted }}>{m[2]}</Text> : null}
        </View>
      ) : null}
      <Media img={e.image} tone={e.tone} icon={e.icon} style={{ width: 64, height: 64, borderRadius: 12 }} iconSize={24} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Kicker color={t.muted}>{e.kind === 'class' ? e.age || 'Class' : e.category}</Kicker>
        <Sans size={14.5} weight="b" color={t.ink} lines={2} style={{ marginTop: 2, marginBottom: 4, lineHeight: 19 }}>{e.title}</Sans>
        <Meta parts={e.kind === 'class' ? [e.when, e.price] : [e.venue, e.price]} />
        {e.kind === 'class' ? <Meta parts={[e.venue, e.area]} style={{ marginTop: 4 }} /> : null}
      </View>
    </Pressable>
  );
}

export function EventRows({ items }: { items: Happening[] }) {
  return <>{items.map((e, i) => <EventRow key={`${e.kind}-${e.id}-${e.date ?? ''}`} e={e} last={i === items.length - 1} />)}</>;
}

/* ------------------------------------------------------------------ Offers */

export function OfferCard({ o, full }: { o: Offer; full?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={() => go(offerPath(o))} style={[{ flexDirection: 'row', gap: 12, padding: 12, backgroundColor: t.card, borderRadius: R.lg, ...shadow }, full ? { marginHorizontal: GUTTER } : { width: 260 }]}>
      <Media img={o.biz.image} tone={o.biz.tone} icon={o.biz.icon} style={{ width: 56, height: 56, borderRadius: 12 }} iconSize={22} />
      <View style={{ flex: 1, minWidth: 0 }}>
        {o.subs ? <Badge kind="gold" icon="lock">Subscribers</Badge> : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon name="tag" size={13} color={t.ok} stroke={2.2} />
            <Text style={{ fontFamily: FONTS.sansXBold, fontSize: 10.5, letterSpacing: 0.5, color: t.ok, textTransform: 'uppercase' }}>{o.value || 'Local Offer'}</Text>
          </View>
        )}
        <Sans size={14} weight="b" color={t.ink} lines={2} style={{ marginTop: 4, marginBottom: 4, lineHeight: 18 }}>{o.title}</Sans>
        <Sans size={12} color={t.muted} lines={1}>{o.biz.name} · {o.biz.area}</Sans>
        <Meta parts={[o.ends]} style={{ marginTop: 6 }} color={o.endingSoon ? t.red : undefined} />
      </View>
    </Pressable>
  );
}

/** The green offer strip on a business page (.offer). */
export function OfferStrip({ o }: { o: Offer }) {
  const t = useTheme();
  return (
    <Pressable onPress={() => go(offerPath(o))} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, backgroundColor: t.okTint, marginBottom: 8 }}>
      <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: t.card }}><Icon name={o.subs ? 'lock' : 'tag'} color={t.ok} /></View>
      <View style={{ flex: 1 }}>
        <Sans size={14} weight="b" color={t.ink} style={{ lineHeight: 18 }}>{o.title}</Sans>
        <Sans size={12} color={t.muted}>{(o.subs ? 'Subscribers · ' : '') + o.ends}</Sans>
      </View>
      <Text style={{ fontFamily: FONTS.sansBold, fontSize: 12.5, color: t.ok }}>View offer</Text>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ Businesses */

const tierBadge = (b: Biz) => (b.tier === 'partner' ? <Badge kind="info">Local Partner</Badge> : b.tier === 'featured' ? <Badge kind="gold">Featured</Badge> : null);

export function OpenLine({ b }: { b: Pick<Biz, 'isOpen' | 'openLabel'> }) {
  const t = useTheme();
  if (!b.openLabel) return null;
  const [head, ...rest] = b.openLabel.split(' · ');
  return (
    <Text numberOfLines={1} style={{ fontFamily: FONTS.sans, fontSize: 12, color: t.muted }}>
      <Text style={{ fontFamily: FONTS.sansBold, color: b.isOpen === null ? t.muted : b.isOpen ? t.ok : t.red }}>{head}</Text>
      {rest.length ? '  ' + rest.join(' · ') : ''}
    </Text>
  );
}

export function BizCard({ b }: { b: Biz }) {
  const t = useTheme();
  return (
    <Pressable onPress={() => go(bizPath(b))} style={{ width: 250, backgroundColor: t.card, borderRadius: R.lg, overflow: 'hidden', ...shadow }}>
      <View style={{ height: 120 }}>
        <Media img={b.images[0] ?? b.logo} tone={b.tone} icon={b.icon} contain={!b.images[0] && !!b.logo} style={{ width: '100%', height: '100%' }} />
        <View style={{ position: 'absolute', top: 10, left: 10 }}>{tierBadge(b)}</View>
      </View>
      <View style={{ padding: 12, paddingHorizontal: 14, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Sans size={15.5} weight="b" color={t.ink} lines={1} style={{ flexShrink: 1 }}>{b.name}</Sans>
          {b.verified ? <Icon name="verified" size={16} color={t.info} /> : null}
        </View>
        <Meta parts={[b.sub, b.area]} />
        <OpenLine b={b} />
      </View>
    </Pressable>
  );
}

export function BizRow({ b, offers = 0, last }: { b: Biz; offers?: number; last?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={() => go(bizPath(b))} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: pressed ? t.soft : t.card, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: t.line }]}>
      <Media img={b.logo ?? b.images[0]} contain={!!b.logo} tone={b.tone} icon={b.icon} style={{ width: 52, height: 52, borderRadius: 12 }} iconSize={22} />
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Sans size={14.5} weight="b" color={t.ink} lines={1} style={{ flexShrink: 1 }}>{b.name}</Sans>
          {b.verified ? <Icon name="verified" size={15} color={t.info} /> : null}
        </View>
        <Meta parts={[b.sub, b.area]} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <OpenLine b={b} />
          {offers ? <Badge kind="ok" icon="tag">{`${offers} offer${offers > 1 ? 's' : ''}`}</Badge> : null}
        </View>
      </View>
      <Icon name="chev" size={16} color={t.faint} />
    </Pressable>
  );
}

export function BotwCard({ b }: { b: Biz }) {
  const t = useTheme();
  return (
    <Pressable onPress={() => go(bizPath(b))} style={{ marginHorizontal: GUTTER, borderRadius: R.lg, overflow: 'hidden', backgroundColor: t.card, ...shadow }}>
      <View style={{ height: 150 }}>
        <Media img={b.images[0] ?? b.logo} contain={!b.images[0]} tone={b.tone} icon={b.icon} style={{ width: '100%', height: '100%' }} />
        <View style={{ position: 'absolute', top: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: '#141414' }}>
          <Icon name="star" size={12} color="#FFD66B" stroke={2.2} />
          <Text style={{ fontFamily: FONTS.sansXBold, fontSize: 10.5, letterSpacing: 0.8, color: '#FFD66B' }}>BUSINESS OF THE WEEK</Text>
        </View>
      </View>
      <View style={{ paddingVertical: 14, paddingHorizontal: 16, paddingBottom: 16 }}>
        <Serif size={19}>{b.name}</Serif>
        <Meta parts={[b.sub, b.area]} style={{ marginTop: 4 }} />
        {b.tagline ? <Sans size={13.5} color={t.muted} style={{ marginTop: 6, marginBottom: 12 }} lines={3}>{b.tagline}</Sans> : <View style={{ height: 12 }} />}
        <Btn label="View business" kind="red" small style={{ alignSelf: 'flex-start' }} onPress={() => go(bizPath(b))} />
      </View>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ Newsletter, support, house ads */

export type EditionKey = 'daily' | 'weekend' | 'business';

/** The dark newsletter card with edition picks and an email box. */
export function NewsletterCard({ editions, onToggle, onSubmit, busy, initialEmail = '' }: {
  editions: Record<EditionKey, boolean>; onToggle: (k: EditionKey) => void; onSubmit: (email: string) => void; busy?: boolean; initialEmail?: string;
}) {
  const t = useTheme();
  const [email, setEmail] = useState(initialEmail);
  const eds: [EditionKey, string][] = [['daily', 'Daily News'], ['weekend', 'The Weekend'], ['business', 'Harrow Business']];
  return (
    <View style={{ marginHorizontal: GUTTER, padding: 18, borderRadius: R.lg, backgroundColor: t.dark ? '#222' : '#141414', overflow: 'hidden' }}>
      <View style={{ position: 'absolute', right: -40, top: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: '#DF2028', opacity: 0.9 }} />
      <Kicker color="#fff">Harrow Online Newsletter</Kicker>
      <Serif size={19} color="#fff" style={{ marginTop: 8, marginBottom: 6, maxWidth: '78%' }}>Harrow in your inbox, every morning</Serif>
      <Sans size={13} color="rgba(255,255,255,0.75)" style={{ marginBottom: 14, maxWidth: '82%' }}>The day’s local news, what’s on and the best Local Offers. Free.</Sans>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
        {eds.map(([k, label]) => (
          <Pressable key={k} onPress={() => onToggle(k)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: editions[k] ? '#fff' : 'rgba(255,255,255,0.3)', backgroundColor: editions[k] ? '#fff' : 'transparent' }}>
            {editions[k] ? <Icon name="check" size={12} color="#141414" stroke={2.4} /> : null}
            <Text style={{ fontFamily: FONTS.sansSemi, fontSize: 12, color: editions[k] ? '#141414' : '#fff' }}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput value={email} onChangeText={setEmail} placeholder="Email address" placeholderTextColor="#8a8a8a" keyboardType="email-address" autoCapitalize="none" autoComplete="email"
          style={{ flex: 1, minWidth: 0, height: 44, borderRadius: 10, paddingHorizontal: 12, backgroundColor: '#fff', color: '#141414', fontFamily: FONTS.sans, fontSize: 15 }} />
        <Btn label="Sign up free" kind="red" loading={busy} onPress={() => onSubmit(email.trim())} />
      </View>
    </View>
  );
}

export function SupportBox() {
  const t = useTheme();
  return (
    <View style={{ marginHorizontal: GUTTER, marginTop: 8, marginBottom: 20, padding: 18, borderRadius: R.lg, borderWidth: 1.5, borderColor: t.line2, alignItems: 'center' }}>
      <Icon name="heart" size={26} color={t.red} />
      <Serif size={17} style={{ marginTop: 8, marginBottom: 6, textAlign: 'center' }}>Enjoy reading Harrow Online?</Serif>
      <Sans size={13.5} color={t.muted} style={{ textAlign: 'center', marginBottom: 14 }}>Support independent local journalism from £5 a month. Cancel anytime.</Sans>
      <Btn label="Support us" kind="red" block onPress={() => go('/support')} />
    </View>
  );
}

/**
 * A house advert in an MPU-sized slot (Harrow Online's own promotions, no ad network). Ad networks for the app are
 * a separate decision; this keeps the slot in the layout.
 */
export function HouseAd({ v = 1 }: { v?: 1 | 2 }) {
  const t = useTheme();
  const a = v === 1
    ? { colors: ['#1F4E8C', '#0D2547'] as const, brand: 'Harrow Online Business', h: 'Put your business in front of Harrow', p: 'Featured listings, Local Offers and newsletter sponsorship on Harrow Online Hub.', cta: 'See plans', ctaBg: '#FFD66B', ctaFg: '#0D2547', go: '/claim' }
    : { colors: ['#DF2028', '#7A0C10'] as const, brand: 'Advertise with us', h: 'Reach Harrow where it reads', p: 'Website, newsletter and app, booked together.', cta: 'Find out more', ctaBg: '#fff', ctaFg: '#B8161D', go: '/advertise' };
  return (
    <View style={{ marginVertical: 8, paddingTop: 10, paddingBottom: 14, backgroundColor: t.bg, alignItems: 'center', gap: 6 }}>
      <Text style={{ fontFamily: FONTS.sansSemi, fontSize: 9.5, letterSpacing: 1, color: t.faint, textTransform: 'uppercase' }}>From Harrow Online</Text>
      <Pressable onPress={() => go(a.go)}>
        <LinearGradient colors={a.colors} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }} style={{ width: 300, height: 250, borderRadius: 6, padding: 22 }}>
          <Text style={{ fontFamily: FONTS.sansXBold, fontSize: 12, letterSpacing: 1.2, color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase' }}>{a.brand}</Text>
          <Serif size={24} color="#fff" style={{ marginTop: 14, marginBottom: 8, lineHeight: 28 }}>{a.h}</Serif>
          <Sans size={13} color="rgba(255,255,255,0.85)">{a.p}</Sans>
          <View style={{ marginTop: 'auto', alignSelf: 'flex-start', backgroundColor: a.ctaBg, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 }}>
            <Text style={{ fontFamily: FONTS.sansXBold, fontSize: 13, color: a.ctaFg }}>{a.cta}</Text>
          </View>
        </LinearGradient>
      </Pressable>
    </View>
  );
}
