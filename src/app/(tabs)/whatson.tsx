/** What's On tab (= Hub /whats-on/ and /classes/): events by day with filters, and weekly classes. */
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { EventCard, EventRows, HouseAd } from '@/components/cards';
import { BellBtn, go, Scroll, SearchBtn } from '@/components/screen';
import { Bar, Cell, Cells, Chips, EndNote, Empty, ErrorBox, GroupH, HScroll, Loading, Sec, SecH, Seg, SubNav } from '@/components/ui';
import { useClasses, useWhatsOn } from '@/data/hooks';
import type { Happening } from '@/data/types';
import { addDays, dayLabel, DOW, DOWL, dt, todayISO } from '@/lib/format';
import { openWeb } from '@/lib/actions';
import { useTheme } from '@/theme/theme';
import { FONTS, GUTTER } from '@/theme/tokens';

const FILTERS = ['All', 'Free', 'Family', 'Music', 'Arts', 'Food and drink', 'Community', 'Sport'];

export default function WhatsOn() {
  const params = useLocalSearchParams<{ seg?: string }>();
  const seg = params.seg === 'classes' ? 'classes' : 'events';
  const setSeg = (k: 'events' | 'classes') => router.setParams({ seg: k });
  const [day, setDay] = useState(todayISO());
  const [filter, setFilter] = useState('All');
  const today = todayISO();
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(today, i)), [today]);
  const q = useWhatsOn();
  const has = new Set((q.data?.days ?? []).filter((d) => d.items.length).map((d) => d.date));
  return (
    <View style={{ flex: 1 }}>
      <Bar back={false} left clean title="What’s On" right={<View style={{ flexDirection: 'row' }}><SearchBtn /><BellBtn /></View>} />
      <SubNav>
        <Seg items={[{ key: 'events', label: 'Events' }, { key: 'classes', label: 'Classes' }]} value={seg} onChange={(k) => setSeg(k as 'events' | 'classes')} />
        {seg === 'events' ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: GUTTER, paddingTop: 12 }}>
              {days.map((d) => <DayBtn key={d} d={d} on={d === day} today={d === today} dot={has.has(d)} onPress={() => setDay(d)} />)}
            </ScrollView>
            <Chips style={{ marginTop: 10 }} small items={FILTERS.map((f) => ({ key: f, label: f }))} value={filter} onChange={setFilter} />
          </>
        ) : null}
      </SubNav>
      {seg === 'events' ? <Events day={day} filter={filter} q={q} /> : <Classes />}
    </View>
  );
}

function DayBtn({ d, on, today, dot, onPress }: { d: string; on: boolean; today: boolean; dot: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={{ width: 48, alignItems: 'center', paddingVertical: 7, borderRadius: 12, backgroundColor: on ? t.ink : t.soft }}>
      <Text style={{ fontFamily: FONTS.sansSemi, fontSize: 10.5, color: on ? t.card : t.muted }}>{today ? 'Today' : DOW[dt(d).getDay()]}</Text>
      <Text style={{ fontFamily: FONTS.sansXBold, fontSize: 17, color: on ? t.card : t.ink }}>{dt(d).getDate()}</Text>
      <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 2, backgroundColor: dot ? (on ? t.card : t.red) : 'transparent' }} />
    </Pressable>
  );
}

const match = (e: Happening, f: string) =>
  f === 'All' ? true : f === 'Free' ? e.free || /free/i.test(e.price) : f === 'Family' ? /family|kids|children/i.test(e.category + e.age + e.title) : e.category.toLowerCase().includes(f.toLowerCase().split(' ')[0]!);

function Events({ day, filter, q }: { day: string; filter: string; q: ReturnType<typeof useWhatsOn> }) {
  const today = todayISO();
  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) return <ErrorBox onRetry={() => q.refetch()} />;
  const groups = q.data.days.filter((d) => d.date >= day).map((d) => ({ date: d.date, items: d.items.filter((e) => match(e, filter)) })).filter((g) => g.items.length);
  const feat = q.data.featured[0];
  return (
    <Scroll onRefresh={() => q.refetch()}>
      {day === today && filter === 'All' && q.data.featured.length ? (
        <Sec style={{ paddingTop: 14 }}>
          <SecH title="Don’t miss" sub="Featured on Harrow Online Hub" />
          {q.data.featured.length > 1 ? <HScroll>{q.data.featured.map((e) => <EventCard key={e.id} e={e} />)}</HScroll> : feat ? <View style={{ paddingHorizontal: GUTTER }}><EventCard e={feat} /></View> : null}
        </Sec>
      ) : null}
      {groups.length ? groups.map((g, i) => (
        <React.Fragment key={g.date}>
          <GroupH>{dayLabel(g.date)}</GroupH>
          <EventRows items={g.items} />
          {i === 1 ? <HouseAd v={2} /> : null}
        </React.Fragment>
      )) : <Empty icon="calendar" lines={['Nothing matches yet.', 'Try another day or filter.']} />}
      <Sec>
        <Cells>
          <Cell icon="plus" color="#DF2028" title="Add your event" sub="£15 per event, or included with a Featured plan" onPress={() => go('/add?kind=event')} />
        </Cells>
      </Sec>
      <EndNote />
    </Scroll>
  );
}

function Classes() {
  const q = useClasses();
  const [age, setAge] = useState('All');
  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) return <ErrorBox onRetry={() => q.refetch()} />;
  const ages = ['All', ...Array.from(new Set(q.data.map((c) => c.age).filter(Boolean)))].slice(0, 8);
  const list = age === 'All' ? q.data : q.data.filter((c) => c.age === age);
  const byDay: Record<string, Happening[]> = {};
  list.forEach((c) => { const d = DOWL.find((w) => c.when.startsWith(w)) ?? 'Every week'; (byDay[d] = byDay[d] || []).push(c); });
  const order = [...DOWL.slice(1), DOWL[0]!, 'Every week'];
  return (
    <Scroll onRefresh={() => q.refetch()}>
      <Sec style={{ paddingTop: 14 }}>
        <SecH title="Every week" sub="Regular classes across Harrow" />
        <Chips small items={ages.map((a) => ({ key: a, label: a }))} value={age} onChange={setAge} />
      </Sec>
      {order.filter((d) => byDay[d]).map((d) => (
        <React.Fragment key={d}>
          <GroupH>{d}</GroupH>
          <EventRows items={byDay[d]!} />
        </React.Fragment>
      ))}
      {!list.length ? <Empty icon="calendar" lines={['No classes match.']} /> : null}
      <HouseAd v={1} />
      <Sec style={{ paddingTop: 0 }}>
        <Cells>
          <Cell icon="plus" color="#8E5CAF" title="Add your class" sub="Runs every week, on Classes" onPress={() => go('/add?kind=class')} />
          <Cell icon="globe" color="#6B6B6B" title="All classes on the Hub" onPress={() => openWeb('https://harrowonline.org/hub/classes/')} external />
        </Cells>
      </Sec>
      <EndNote />
    </Scroll>
  );
}

