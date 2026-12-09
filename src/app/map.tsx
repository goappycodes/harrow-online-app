/**
 * Map of Harrow businesses (Hub GET /app/map). Filter by area and category; tap a pin for the business.
 * Opened from the Businesses tab and from a category page (?cat=), optionally ?area=.
 *
 * About 2,600 businesses have a place on the map: only the best MAX_PINS inside the visible area are drawn (the API
 * sends them best first: featured, then claimed), so it stays quick on any phone. Zoom in to see the rest.
 */
import { useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';

import { go } from '@/components/screen';
import { type Bounds, PinMap } from '@/components/pin-map';
import { Bar, Btn, Chips, ErrorBox, Icon, Loading, Sans, Serif, SubNav } from '@/components/ui';
import { useMapPins } from '@/data/hooks';
import type { MapPin } from '@/data/source';
import { directions } from '@/lib/actions';
import { useTheme } from '@/theme/theme';
import { GUTTER } from '@/theme/tokens';

const MAX_PINS = 150;

const inside = (p: MapPin, b: Bounds) => p.lat <= b.n && p.lat >= b.s && p.lng <= b.e && p.lng >= b.w;

/** The area that holds these pins, or null for none. */
function boxOf(pins: MapPin[]): Bounds | null {
  if (!pins.length) return null;
  const b = { n: -90, s: 90, e: -180, w: 180 };
  for (const p of pins) { b.n = Math.max(b.n, p.lat); b.s = Math.min(b.s, p.lat); b.e = Math.max(b.e, p.lng); b.w = Math.min(b.w, p.lng); }
  const pad = 0.003; // a single pin still gets a street-sized view
  return { n: b.n + pad, s: b.s - pad, e: b.e + pad, w: b.w - pad };
}

export default function MapScreen() {
  const t = useTheme();
  const params = useLocalSearchParams<{ cat?: string; area?: string }>();
  const q = useMapPins();
  const [area, setArea] = useState(params.area ?? '');
  const [cat, setCat] = useState(params.cat ?? '');
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [focus, setFocus] = useState<Bounds | null>(null);

  const d = q.data;
  const filtered = useMemo(
    () => (d?.pins ?? []).filter((p) => (!area || p.area === area) && (!cat || p.cat === cat || d?.cats[p.cat]?.parent === cat)),
    [d, area, cat],
  );
  const inView = useMemo(() => (bounds ? filtered.filter((p) => inside(p, bounds)) : filtered), [filtered, bounds]);
  const shown = inView.slice(0, MAX_PINS);
  const sel = selected ? d?.pins.find((p) => p.slug === selected) : undefined;
  const markers = useMemo(() => {
    const m = shown.map((p) => ({ id: p.slug, lat: p.lat, lng: p.lng, title: p.name, hot: p.rank === 2 }));
    if (sel && !shown.includes(sel)) m.push({ id: sel.slug, lat: sel.lat, lng: sel.lng, title: sel.name, hot: sel.rank === 2 });
    return m;
  }, [shown, sel]);

  // Chips: the areas and top categories that have pins, busiest first
  const { areaChips, catChips } = useMemo(() => {
    const busiest = (key: (p: MapPin) => string, name: (k: string) => string | undefined) => {
      const n: Record<string, number> = {};
      for (const p of d?.pins ?? []) n[key(p)] = (n[key(p)] ?? 0) + 1;
      return Object.entries(n).sort((a, b) => b[1] - a[1]).flatMap(([k]) => { const label = name(k); return label ? [{ key: k, label }] : []; });
    };
    return {
      areaChips: busiest((p) => p.area, (k) => d?.areas[k]),
      catChips: busiest((p) => d?.cats[p.cat]?.parent || p.cat, (k) => d?.cats[k]?.name),
    };
  }, [d]);

  const pick = (next: { area?: string; cat?: string }) => {
    const a = next.area ?? area, c = next.cat ?? cat;
    setArea(a); setCat(c); setSelected(null);
    const pins = (d?.pins ?? []).filter((p) => (!a || p.area === a) && (!c || p.cat === c || d?.cats[p.cat]?.parent === c));
    if (a || c) setFocus(boxOf(pins));
  };

  if (q.isLoading) return <View style={{ flex: 1 }}><Bar title="Map" /><Loading /></View>;
  if (!d) return <View style={{ flex: 1 }}><Bar title="Map" /><ErrorBox onRetry={() => q.refetch()} /></View>;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Bar title="Map" />
      <SubNav>
        <Chips small items={[{ key: '', label: 'All Harrow' }, ...areaChips]} value={area} onChange={(k) => pick({ area: k })} />
        <Chips small style={{ marginTop: 8 }} items={[{ key: '', label: 'Everything' }, ...catChips]} value={cat} onChange={(k) => pick({ cat: k })} />
      </SubNav>
      <View style={{ flex: 1 }}>
        <PinMap markers={markers} selected={selected} onSelect={setSelected} onBounds={setBounds} focus={focus} />
        {inView.length > MAX_PINS ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 10, alignSelf: 'center', backgroundColor: t.card, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 }}>
            <Sans size={12} weight="s" color={t.ink}>{`Showing ${MAX_PINS} of ${inView.length} here · zoom in for more`}</Sans>
          </View>
        ) : !filtered.length ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 10, alignSelf: 'center', backgroundColor: t.card, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 }}>
            <Sans size={12} weight="s" color={t.ink}>Nothing on the map for that yet</Sans>
          </View>
        ) : null}
        {sel ? (
          <View style={{ position: 'absolute', left: GUTTER, right: GUTTER, bottom: 16, backgroundColor: t.card, borderRadius: 16, padding: 14, gap: 10, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: t.soft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={d.cats[sel.cat]?.icon ?? 'shop'} size={20} color={t.red} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Serif size={16} lines={1}>{sel.name}</Serif>
                <Sans size={12.5} color={t.muted} lines={1}>{[d.cats[sel.cat]?.name, d.areas[sel.area]].filter(Boolean).join(' · ')}</Sans>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Btn kind="red" label="View business" style={{ flex: 1 }} onPress={() => go(`/biz/${sel.slug}`)} />
              <Btn kind="line" icon="nav" label="Directions" onPress={() => directions({ lat: sel.lat, lng: sel.lng, name: sel.name })} />
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
}
