/** The event and class detail page (shared: a class is a weekly event). */
import React from 'react';
import { ScrollView, View } from 'react-native';

import type { HappeningDetail } from '@/data/source';
import { addToCalendar, call, directions, openWeb, share } from '@/lib/actions';
import { dayLabel } from '@/lib/format';
import { useTheme } from '@/theme/theme';
import { bizPath, EventRows, HouseAd } from './cards';
import { useToast } from './overlays';
import { Actions, CtaBar, DetailCard, DetailHero, DSec, Fact, go } from './screen';
import { Btn, EndNote, ErrorBox, Kicker, Loading, Media, Meta, Sans, Serif } from './ui';

export function HappeningScreen({ q }: { q: { data?: HappeningDetail; isLoading: boolean; error: unknown; refetch: () => void } }) {
  const t = useTheme();
  const toast = useToast();
  if (q.isLoading) return <Loading style={{ flex: 1, backgroundColor: t.bg }} />;
  if (q.error || !q.data) return <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: 80 }}><ErrorBox onRetry={q.refetch} /></View>;
  const { item: e, more, biz } = q.data;
  const isClass = e.kind === 'class';
  const free = e.free || /free/i.test(e.price);
  const cal = async () => toast(await addToCalendar(e));
  const place = () => directions({ address: [e.venue, e.area].filter(Boolean).join(', '), name: e.venue, lat: biz?.lat, lng: biz?.lng });
  const book = e.link || biz?.website || e.url;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView style={{ flex: 1 }}>
        <DetailHero onShare={() => share(e.title, e.url)}>
          <Media img={e.image} tone={e.tone} icon={e.icon ?? 'calendar'} style={{ flex: 1 }} iconSize={64} />
        </DetailHero>
        <DetailCard>
          <Kicker>{[isClass ? 'Class' : e.category, isClass ? e.age : e.featured ? 'Featured' : null].filter(Boolean).join(' · ')}</Kicker>
          <Serif size={24} style={{ marginTop: 8, lineHeight: 30 }}>{e.title}</Serif>
          <Meta parts={[e.venue, e.area]} style={{ marginTop: 6 }} />
          <View style={{ marginTop: 12 }}>
            {isClass
              ? <Fact icon="clock" title={e.when} sub="Runs every week" />
              : <Fact icon="calendar" title={e.dateRange || (e.date ? dayLabel(e.date) : e.when)} sub={`${e.when} · Add to calendar`} onPress={cal} />}
            <Fact icon="pin" title={e.venue || e.area} sub={`${e.area ? e.area + ', ' : ''}Harrow · Directions`} onPress={place} />
            <Fact icon={isClass ? 'pound' : 'ticket'} title={e.price || 'See details'} sub={isClass ? ['Per session', e.age].filter(Boolean).join(' · ') : free ? 'No booking needed' : 'Tickets from the organiser'} />
            {biz ? <Fact icon="shop" title={`${isClass ? '' : 'Run by '}${biz.name}`} sub={`${biz.sub} · View business`} onPress={() => go(bizPath(biz))} />
              : e.organiser ? <Fact icon="users" title={`Organised by ${e.organiser}`} /> : null}
          </View>
          <Actions items={[
            ...(isClass ? [] : [{ icon: 'calendar' as const, label: 'Calendar', onPress: cal }]),
            { icon: 'nav', label: 'Directions', onPress: place },
            ...(e.phone ? [{ icon: 'phone' as const, label: 'Call', onPress: () => call(e.phone) }] : []),
            { icon: 'share', label: 'Share', onPress: () => share(e.title, e.url) },
          ]} />
          {e.description ? (
            <DSec title={isClass ? 'About this class' : 'About this event'}>
              {e.description.split(/\n{2,}/).map((p, i) => <Sans key={i} size={15} color={t.text} style={{ lineHeight: 23, marginBottom: 10 }}>{p}</Sans>)}
            </DSec>
          ) : null}
          {more.length ? <DSec title={isClass ? 'More classes' : 'More nearby'} /> : null}
        </DetailCard>
        {more.length ? <View style={{ backgroundColor: t.card, paddingBottom: 12 }}><EventRows items={more} /></View> : null}
        <HouseAd v={2} />
        <EndNote />
      </ScrollView>
      <CtaBar>
        <View style={{ flex: 1 }}>
          <Sans size={16} weight="x" color={t.ink}>{free ? 'Free' : e.price || 'See details'}</Sans>
          <Sans size={12} color={t.muted} lines={1}>{e.when}</Sans>
        </View>
        {isClass
          ? <Btn kind="red" icon="globe" label={biz ? `Book with ${biz.name.split(' ').slice(0, 2).join(' ')}` : 'Find out more'} onPress={() => openWeb(book)} />
          : free || !e.link
            ? <Btn kind="red" icon="calendar" label="Add to calendar" onPress={cal} />
            : <Btn kind="red" icon="ticket" label="Get tickets" onPress={() => openWeb(e.link)} />}
      </CtaBar>
    </View>
  );
}
