/** List your business: the Hub plans, and find-and-claim (opens the Hub claim form for that listing). */
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Lead, Scroll } from '@/components/screen';
import { Bar, Cell, Cells, EndNote, Field, GroupH, Loading, Sans } from '@/components/ui';
import { useSearchHub } from '@/data/hooks';
import { openWeb } from '@/lib/actions';
import { useTheme } from '@/theme/theme';
import { GUTTER } from '@/theme/tokens';

const HUB = 'https://harrowonline.org/hub/';
const PLANS = [
  ['Basic', 'Free · Verified listing, hours, keep it updated yourself', '#1F4E8C'],
  ['Featured', '£29 a month · Priority placement, Local Offers, events and classes', '#B8860B'],
  ['Local Partner', '£79 a month · Featured, plus a Daily News sponsor slot each month', '#B8860B'],
] as const;

export default function Claim() {
  const t = useTheme();
  const { biz } = useLocalSearchParams<{ biz?: string }>();
  useEffect(() => { if (biz) openWeb(`${HUB}claim/?listing=${encodeURIComponent(biz)}`); }, [biz]);
  const [q, setQ] = useState('');
  const [debounced, setD] = useState('');
  useEffect(() => { const id = setTimeout(() => setD(q.trim()), 350); return () => clearTimeout(id); }, [q]);
  const found = useSearchHub(debounced);
  return (
    <View style={{ flex: 1 }}>
      <Bar title="List your business" />
      <Scroll>
        <Lead title="Your business on Harrow Online Hub" text="Claim your listing free, or choose a plan for offers, events and featured spots." />
        <GroupH>Plans</GroupH>
        <Cells>
          {PLANS.map(([title, sub, c]) => <Cell key={title} icon="verified" color={c} title={title} sub={sub} onPress={() => openWeb(HUB + 'pricing/')} external />)}
        </Cells>
        <View style={{ height: 18 }} />
        <Field label="Search for your business" value={q} onChangeText={setQ} placeholder="e.g. Station Road Barbers" autoCorrect={false} />
        {found.isFetching ? <Loading /> : debounced.length > 1 ? (
          found.data?.businesses.length ? (
            <Cells>
              {found.data.businesses.map((b) => <Cell key={b.id} icon={b.icon} color={t.ink} title={b.name} sub={[b.sub, b.area].filter(Boolean).join(' · ')} onPress={() => openWeb(`${HUB}claim/?listing=${encodeURIComponent(b.slug)}`)} external />)}
            </Cells>
          ) : (
            <View style={{ paddingHorizontal: GUTTER, gap: 8 }}>
              <Sans size={13} color={t.muted}>{`We couldn’t find “${debounced}”.`}</Sans>
              <Cells style={{ marginHorizontal: 0 }}><Cell icon="plus" color={t.red} title="Add your business" sub="Not listed yet? Add it free" onPress={() => openWeb(HUB + 'add-business/')} external /></Cells>
            </View>
          )
        ) : null}
        <EndNote>Prices from the Hub pricing page</EndNote>
      </Scroll>
    </View>
  );
}
