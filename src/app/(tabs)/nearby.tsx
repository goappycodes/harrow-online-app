/**
 * Nearby tab (as the prototype at harrowonline.org/hub/app/#/nearby): a map of Local Offers, events and readers' road
 * alerts, or the offers as a list nearest first ("Offers near me").
 *   Layers (the sliders button): offers and road alerts on, events off at first.
 *   "Report alert" posts a road alert (/road-alert). Tapping an alert: Still there / It's gone / Report this alert.
 *   The reader's location is asked for only when they tap "Use my location" (or the location button).
 * Params: ?alert=<id> opens on that alert (after reporting one); ?layer=alerts turns road alerts on (Today's strip).
 */
import { useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

import { EventRow, HouseAd, OfferCard, offerPath } from '@/components/cards';
import type { IconName } from '@/components/icons';
import { Sheet, useToast } from '@/components/overlays';
import { type Bounds, type MapMarker, PinMap } from '@/components/pin-map';
import { BellBtn, go, Scroll, SearchBtn, YouBtn } from '@/components/screen';
import { Badge, Bar, Btn, Cell, Cells, Chips, Empty, EndNote, ErrorBox, Icon, IconBtn, Kicker, Loading, Sans, Sec, SecH, Seg, Serif, SubNav, Toggle } from '@/components/ui';
import { data } from '@/data';
import { useAlerts, useNearby, useOffers } from '@/data/hooks';
import type { Placed } from '@/data/source';
import type { Offer, RoadAlert } from '@/data/types';
import { directions } from '@/lib/actions';
import { ago, deviceId, type LatLng, miles, milesLabel, useMyLocation } from '@/lib/nearby';
import { useTheme } from '@/theme/theme';
import { GUTTER, R } from '@/theme/tokens';

const OFFER_GREEN = '#1E7B3C';
const EVENT_BLUE = '#1F4E8C';
type Layers = { offers: boolean; alerts: boolean; events: boolean };

const around = (p: LatLng, d = 0.01): Bounds => ({ n: p.lat + d, s: p.lat - d, e: p.lng + d * 1.6, w: p.lng - d * 1.6 });

export default function Nearby() {
  const t = useTheme();
  const params = useLocalSearchParams<{ alert?: string; layer?: string }>();
  const [view, setView] = useState('map');
  const [layers, setLayers] = useState<Layers>({ offers: true, alerts: true, events: false });
  const [sel, setSel] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const near = useNearby();
  const al = useAlerts();
  const { loc, ask, busy } = useMyLocation();
  const toast = useToast();

  // Opened from Today's road alerts strip, or after reporting an alert (adjusting state when the params change)
  const paramKey = `${params.alert ?? ''}|${params.layer ?? ''}`;
  const [seen, setSeen] = useState('|');
  if (paramKey !== seen) {
    setSeen(paramKey);
    if (params.alert || params.layer === 'alerts') {
      setView('map');
      setLayers((l) => ({ ...l, alerts: true }));
      if (params.alert) setSel(`a:${params.alert}`);
    }
  }
  // Where the map shows: where the reader last moved it to (the location button), else the alert it was opened on,
  // else around the reader once their location is known, else all of Harrow
  const wanted = params.alert ? al.data?.items.find((a) => String(a.id) === params.alert) : undefined;
  const wLat = wanted?.lat, wLng = wanted?.lng, lLat = loc?.lat, lLng = loc?.lng;
  const autoFocus = useMemo(() => (wLat != null && wLng != null ? around({ lat: wLat, lng: wLng }, 0.006) : lLat != null && lLng != null ? around({ lat: lLat, lng: lLng }, 0.012) : null), [wLat, wLng, lLat, lLng]);
  const [userFocus, setFocus] = useState<Bounds | null>(null);
  const focus = userFocus ?? autoFocus;

  const useLoc = async () => {
    const p = loc ?? (await ask());
    if (p) { setFocus(around(p, 0.012)); setSel(null); }
    else toast('Location is off. You can turn it on in your phone’s settings.');
  };

  /** One pin per business with offers. */
  const offerBiz = useMemo(() => {
    const by = new Map<string, Placed<Offer>[]>();
    for (const o of near.data?.offers ?? []) by.set(o.biz.slug, [...(by.get(o.biz.slug) ?? []), o]);
    return by;
  }, [near.data]);

  const markers = useMemo(() => {
    const m: MapMarker[] = [];
    if (layers.offers) for (const [slug, os] of offerBiz) m.push({ id: `b:${slug}`, lat: os[0]!.lat, lng: os[0]!.lng, title: os[0]!.biz.name, color: OFFER_GREEN, glyph: 'tag' });
    if (layers.events) for (const e of near.data?.events ?? []) m.push({ id: `e:${e.id}`, lat: e.lat, lng: e.lng, title: e.title, color: EVENT_BLUE, glyph: 'calendar' });
    if (layers.alerts) for (const a of al.data?.items ?? []) m.push({ id: `a:${a.id}`, lat: a.lat, lng: a.lng, title: a.label, color: a.color, glyph: a.icon });
    return m;
  }, [layers, offerBiz, near.data, al.data]);

  const head = <Bar back={false} left clean title="Nearby" right={<View style={{ flexDirection: 'row' }}><SearchBtn /><BellBtn /><YouBtn /></View>} />;
  const seg = <SubNav><Seg items={[{ key: 'map', label: 'Map' }, { key: 'list', label: 'Offers near me' }]} value={view} onChange={setView} /></SubNav>;

  if (view === 'list') return <View style={{ flex: 1 }}>{head}{seg}<OffersNearMe loc={loc} placed={near.data?.offers ?? []} onLoc={useLoc} busy={busy} /></View>;

  const hidden = !layers.offers || !layers.alerts;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      {head}{seg}
      <View style={{ flex: 1 }}>
        <PinMap markers={markers} selected={sel} onSelect={setSel} focus={focus} me={loc} />
        <Pressable onPress={() => go('/road-alert')} accessibilityRole="button"
          style={{ position: 'absolute', top: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 13, height: 36, borderRadius: 18, backgroundColor: t.red, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 6, elevation: 4 }}>
          <Icon name="plus" size={15} color="#fff" stroke={2.4} />
          <Sans size={13} weight="b" color="#fff">Report alert</Sans>
        </Pressable>
        <View style={{ position: 'absolute', top: 12, right: 12, gap: 8 }}>
          <IconBtn name="nav" label="My location" color={loc ? '#1a73e8' : t.ink} bg={t.card} onPress={useLoc} style={{ shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 5, elevation: 3 }} />
          <View>
            <IconBtn name="sliders" label="Show on the map" color={t.ink} bg={t.card} onPress={() => setSheet(true)} style={{ shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 5, elevation: 3 }} />
            {hidden ? <View pointerEvents="none" style={{ position: 'absolute', top: 6, right: 6, width: 8, height: 8, borderRadius: 4, backgroundColor: t.red }} /> : null}
          </View>
        </View>
        {near.isLoading || al.isLoading ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 58, alignSelf: 'center', backgroundColor: t.card, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 }}>
            <Sans size={12} weight="s">Loading what’s nearby…</Sans>
          </View>
        ) : null}
        <View style={{ position: 'absolute', left: GUTTER, right: GUTTER, bottom: 14 }}>
          <MapCard sel={sel} onClose={() => setSel(null)} loc={loc} offerBiz={offerBiz} alerts={al.data?.items ?? []} near={near.data}
            onLoc={useLoc} busy={busy} onList={() => setView('list')} />
        </View>
      </View>
      <Sheet visible={sheet} onClose={() => setSheet(false)} title="Show on the map">
        <View style={{ marginHorizontal: -GUTTER, marginTop: 12 }}>
          <Cells>
            {([
              ['offers', 'tag', OFFER_GREEN, 'Local Offers', `${near.data?.offers.length ?? 0} at businesses on the map`],
              ['alerts', 'flag', t.red, 'Road alerts', `${al.data?.items.length ?? 0} reported by readers`],
              ['events', 'calendar', EVENT_BLUE, 'Events', `${near.data?.events.length ?? 0} in the next two weeks`],
            ] as [keyof Layers, IconName, string, string, string][]).map(([k, icon, color, title, sub]) => (
              <Cell key={k} icon={icon} color={color} title={title} sub={sub}
                right={<Toggle value={layers[k]} onChange={(v) => { setLayers((l) => ({ ...l, [k]: v })); setSel(null); }} />} />
            ))}
          </Cells>
        </View>
        <Btn label="Done" block style={{ marginTop: 14 }} onPress={() => setSheet(false)} />
      </Sheet>
    </View>
  );
}

const cardStyle = { borderRadius: 16, padding: 14, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 } as const;

function MapCard({ sel, onClose, loc, offerBiz, alerts, near, onLoc, busy, onList }: {
  sel: string | null; onClose: () => void; loc: LatLng | null; offerBiz: Map<string, Placed<Offer>[]>; alerts: RoadAlert[];
  near: { offers: Placed<Offer>[]; events: { id: number | string; lat: number; lng: number }[] } | undefined;
  onLoc: () => void; busy: boolean; onList: () => void;
}) {
  const t = useTheme();
  const [kind, id] = (sel ?? '').split(/:(.*)/);
  const dist = (p: LatLng) => (loc ? ` · ${milesLabel(miles(loc, p))}` : '');
  const close = <IconBtn name="close" label="Close" onPress={onClose} style={{ position: 'absolute', top: 4, right: 4, zIndex: 2 }} />;

  if (kind === 'b' && offerBiz.get(id ?? '')) {
    const os = offerBiz.get(id!)!;
    const b = os[0]!.biz;
    return (
      <View style={[cardStyle, { backgroundColor: t.card, gap: 10 }]}>
        {close}
        <View style={{ paddingRight: 34 }}>
          <Serif size={16} lines={1}>{b.name}</Serif>
          <Sans size={12.5} color={t.muted} lines={1}>{`${os[0]!.category || 'Local business'} · ${b.area}${dist(os[0]!)}`}</Sans>
        </View>
        {os.map((o) => (
          <Pressable key={o.id} onPress={() => go(offerPath(o))} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12, backgroundColor: t.soft }}>
            <Icon name={o.subs ? 'lock' : 'tag'} size={18} color={OFFER_GREEN} />
            <View style={{ flex: 1 }}>
              <Sans size={13.5} weight="b" lines={2}>{o.title}</Sans>
              <Sans size={11.5} color={t.muted}>{[o.subs ? 'Subscribers' : null, o.ends].filter(Boolean).join(' · ')}</Sans>
            </View>
            <Sans size={12.5} weight="b" color={t.red}>Get code</Sans>
          </Pressable>
        ))}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn kind="line" icon="nav" label="Directions" style={{ flex: 1 }} onPress={() => directions({ lat: os[0]!.lat, lng: os[0]!.lng, name: b.name })} />
          <Btn kind="line" label="View business" style={{ flex: 1 }} onPress={() => go(`/biz/${b.slug}`)} />
        </View>
      </View>
    );
  }
  if (kind === 'a') {
    const a = alerts.find((x) => String(x.id) === id);
    if (a) return <AlertCard a={a} close={close} dist={dist(a)} onGone={onClose} />;
  }
  if (kind === 'e') {
    const e = (near?.events ?? []).find((x) => String(x.id) === id) as Parameters<typeof EventRow>[0]['e'] | undefined;
    if (e) return <View style={[cardStyle, { backgroundColor: t.card, padding: 4 }]}>{close}<EventRow e={e} last /></View>;
  }
  if (!loc) {
    return (
      <Pressable onPress={onLoc} disabled={busy} style={[cardStyle, { backgroundColor: t.card, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13 }]}>
        <Icon name="nav" size={18} color="#1a73e8" />
        <Sans size={14} weight="s" style={{ flex: 1 }}>{busy ? 'Finding you…' : 'Use my location to see what’s nearest'}</Sans>
        <Icon name="chev" size={16} color={t.faint} />
      </Pressable>
    );
  }
  const offersNear = (near?.offers ?? []).filter((o) => miles(loc, o) <= 1).length;
  const alertsNear = alerts.filter((a) => miles(loc, a) <= 1).length;
  return (
    <Pressable onPress={onList} style={[cardStyle, { backgroundColor: t.card, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13 }]}>
      <Icon name="tag" size={18} color={OFFER_GREEN} />
      <Sans size={13.5} style={{ flex: 1 }}>
        <Sans size={13.5} weight="b">{`${offersNear} offer${offersNear === 1 ? '' : 's'}`}</Sans>{' and '}
        <Sans size={13.5} weight="b">{`${alertsNear} road alert${alertsNear === 1 ? '' : 's'}`}</Sans>{' within a mile'}
      </Sans>
      <Sans size={12.5} weight="b" color={t.red}>See offers</Sans>
    </Pressable>
  );
}

function AlertCard({ a, close, dist, onGone }: { a: RoadAlert; close: React.ReactNode; dist: string; onGone: () => void }) {
  const t = useTheme();
  const qc = useQueryClient();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const vote = async (answer: 'yes' | 'no' | 'flag') => {
    setBusy(answer);
    try {
      const r = await data.voteAlert(a.id, answer, await deviceId());
      toast(r.message);
      if (!r.alert) onGone();
      await qc.invalidateQueries({ queryKey: ['alerts'] });
    } finally {
      setBusy(null);
    }
  };
  return (
    <View style={[cardStyle, { backgroundColor: t.card, gap: 10 }]}>
      {close}
      <View style={{ flexDirection: 'row', gap: 12, paddingRight: 30 }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: a.color }}><Icon name={a.icon} size={20} color="#fff" /></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Sans size={11.5} color={t.muted}>{`${a.label} · ${ago(a.at)}${dist}`}</Sans>
          <Sans size={15} weight="b" lines={2}>{a.where || 'Reported on the map'}</Sans>
          {a.note ? <Sans size={13} color={t.text} style={{ marginTop: 2 }}>{a.note}</Sans> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
            {a.checked ? <Badge kind="ok" icon="check">Checked by AI</Badge> : null}
            <Sans size={11.5} color={t.muted}>{`Reported by a reader · ${a.confirms} confirmed`}</Sans>
          </View>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Btn kind="line" icon="check" label="Still there" style={{ flex: 1 }} loading={busy === 'yes'} disabled={!!busy} onPress={() => vote('yes')} />
        <Btn kind="line" icon="close" label="It’s gone" style={{ flex: 1 }} loading={busy === 'no'} disabled={!!busy} onPress={() => vote('no')} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 6 }}>
        <Sans size={11.5} color={t.muted}>Alerts disappear after 2 hours unless people confirm them.</Sans>
        <Pressable onPress={() => vote('flag')} disabled={!!busy} hitSlop={6}><Sans size={11.5} weight="b" color={t.red}>Report this alert</Sans></Pressable>
      </View>
    </View>
  );
}

/** "Offers near me": every Local Offer, nearest first once the reader's location is known. */
function OffersNearMe({ loc, placed, onLoc, busy }: { loc: LatLng | null; placed: Placed<Offer>[]; onLoc: () => void; busy: boolean }) {
  const t = useTheme();
  const [cat, setCat] = useState('');
  const all = useOffers();
  const q = useOffers(cat);
  const at = useMemo(() => new Map(placed.map((o) => [o.biz.slug, o as LatLng])), [placed]);
  const list = useMemo(() => {
    const items = [...(q.data?.items ?? [])];
    if (!loc) return items;
    const d = (o: Offer) => { const p = at.get(o.biz.slug); return p ? miles(loc, p) : 999; };
    return items.sort((x, y) => d(x) - d(y));
  }, [q.data, loc, at]);
  const subs = (all.data?.items ?? []).filter((o) => o.subs).length;
  return (
    <View style={{ flex: 1 }}>
      <SubNav><Chips small items={all.data?.cats ?? [{ key: '', label: 'All' }]} value={cat} onChange={setCat} /></SubNav>
      {q.isLoading ? <Loading /> : q.error && !q.data ? <ErrorBox onRetry={() => q.refetch()} /> : (
        <Scroll onRefresh={() => Promise.all([q.refetch(), all.refetch()])}>
          {!loc ? (
            <Pressable onPress={onLoc} disabled={busy} style={{ marginHorizontal: GUTTER, marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, borderRadius: 14, backgroundColor: t.card }}>
              <Icon name="nav" size={18} color="#1a73e8" />
              <Sans size={14} weight="s" style={{ flex: 1 }}>{busy ? 'Finding you…' : 'Sort by distance from you'}</Sans>
              <Icon name="chev" size={16} color={t.faint} />
            </Pressable>
          ) : null}
          <Sec style={{ paddingTop: 14 }}>
            <SecH title={`${list.length} Local Offer${list.length === 1 ? '' : 's'}${loc ? ' near you' : ''}`} sub={loc ? 'Nearest first' : 'From Harrow businesses, checked by our team and removed when they end'} />
            <View style={{ paddingHorizontal: GUTTER, gap: 10 }}>
              {list.slice(0, 4).map((o) => <Distanced key={o.id} o={o} d={loc && at.get(o.biz.slug) ? milesLabel(miles(loc, at.get(o.biz.slug)!)) : null} />)}
            </View>
            {list.length > 5 ? <HouseAd v={2} /> : null}
            <View style={{ paddingHorizontal: GUTTER, gap: 10, marginTop: list.length > 5 ? 0 : 10 }}>
              {list.slice(4).map((o) => <Distanced key={o.id} o={o} d={loc && at.get(o.biz.slug) ? milesLabel(miles(loc, at.get(o.biz.slug)!)) : null} />)}
            </View>
            {!list.length ? <Empty icon="tag" lines={['No offers in this category right now.']} /> : null}
          </Sec>
          {subs ? (
            <Sec>
              <View style={{ marginHorizontal: GUTTER, padding: 18, borderRadius: R.lg, backgroundColor: '#141414' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="lock" size={13} color="#fff" /><Kicker color="#fff">{`${subs} for subscribers`}</Kicker></View>
                <Serif size={18} color="#fff" style={{ marginTop: 8, marginBottom: 6 }}>Some offers are just for newsletter subscribers</Serif>
                <Sans size={13} color="rgba(255,255,255,0.75)" style={{ marginBottom: 14 }}>Sign up free to the Harrow Online Newsletter, then unlock them with your email.</Sans>
                <Btn label="Get the newsletter" kind="red" style={{ alignSelf: 'flex-start' }} onPress={() => go('/newsletters')} />
              </View>
            </Sec>
          ) : null}
          <Sec style={{ paddingTop: 8 }}>
            <Cells>
              <Cell icon="tag" color={t.ok} title="Run a Harrow business?" sub="Post Local Offers with a Featured plan, from £29 a month" onPress={() => go('/claim')} />
            </Cells>
          </Sec>
          <EndNote />
        </Scroll>
      )}
    </View>
  );
}

function Distanced({ o, d }: { o: Offer; d: string | null }) {
  const t = useTheme();
  return (
    <View>
      <OfferCard o={o} full />
      {d ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: 10, right: 10, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: t.card }}>
          <Icon name="nav" size={11} color={t.muted} /><Sans size={11} weight="b" color={t.muted}>{d}</Sans>
        </View>
      ) : null}
    </View>
  );
}
