/** News tab: the front page (Top) and one list per news section, as on harrowonline.org. */
import { useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';

import { BotwCard, BreakingBar, EventCard, HouseAd, NewsletterCard, OfferCard, StoryHero, StoryRow, SupportBox } from '@/components/cards';
import { SectionList } from '@/components/section-list';
import { BellBtn, go, Logo, Scroll, SearchBtn, YouBtn } from '@/components/screen';
import { Bar, Chips, EndNote, ErrorBox, HScroll, Icon, List, Loading, Sans, Sec, SecH, SubNav } from '@/components/ui';
import { prefetchAfterFront } from '@/data/cache';
import { useBotw, useConfig, useFront, useOffers, useWhatsOn, useClasses } from '@/data/hooks';
import type { Story } from '@/data/types';
import { ago, longDate } from '@/lib/format';
import { useSubscribe } from '@/lib/subscribe';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { GUTTER } from '@/theme/tokens';

export default function News() {
  const { data: config } = useConfig();
  const [section, setSection] = useState('top');
  const chips = [{ key: 'top', label: 'Top' }, ...(config?.sections ?? []).filter((s) => s.slug !== 'top').map((s) => ({ key: s.slug, label: s.name }))];
  return (
    <View style={{ flex: 1 }}>
      <Bar back={false} clean right={<View style={{ flexDirection: 'row' }}><SearchBtn /><BellBtn /><YouBtn /></View>}>
        <View style={{ flex: 1, paddingLeft: 6 }}><Logo /></View>
      </Bar>
      <SubNav><Chips items={chips} value={section} onChange={setSection} small /></SubNav>
      {section === 'top' ? <Front /> : <SectionList section={section} name={chips.find((c) => c.key === section)?.label ?? ''} />}
    </View>
  );
}

function Front() {
  const t = useTheme();
  const { email } = useStore();
  const front = useFront();
  const whatsOn = useWhatsOn();
  const classes = useClasses();
  const offers = useOffers();
  const botw = useBotw();
  const nl = useSubscribe('app-front');
  const qc = useQueryClient();
  const ids = front.data?.items.map((s) => s.id).join(',');
  useEffect(() => {
    if (ids) prefetchAfterFront(qc, ids.split(','));
  }, [ids, qc]);
  if (front.isLoading) return <Loading />;
  if (!front.data) return <ErrorBox onRetry={() => front.refetch()} />;
  const { items, breaking, updated } = front.data;
  const [hero, ...rest] = items;
  // an event on over several days is listed under each day: show it once
  const weekend = (whatsOn.data?.days ?? []).slice(0, 4).flatMap((d) => d.items).filter((e, i, a) => a.findIndex((x) => x.kind === e.kind && x.id === e.id) === i).slice(0, 8);
  return (
    <Scroll onRefresh={() => Promise.all([front.refetch(), whatsOn.refetch(), offers.refetch()])}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: GUTTER, paddingTop: 14 }}>
        <Sans size={13} weight="b" color={t.ink}>{longDate()}</Sans>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="refresh" size={12} color={t.muted} /><Sans size={12} color={t.muted}>{`Updated ${ago(updated)}`}</Sans></View>
      </View>
      {breaking ? <BreakingBar story={breaking} /> : null}
      <Sec style={{ paddingTop: 14 }}>
        {hero ? <StoryHero s={hero} /> : null}
        <List style={{ marginTop: 12 }}><Rows items={rest.slice(0, 4)} /></List>
      </Sec>
      <HouseAd v={1} />
      {rest.length > 4 ? (
        <Sec style={{ paddingTop: 6 }}>
          <SecH title="Latest" link="All news" onLink={() => go('/section/latest')} />
          <List><Rows items={rest.slice(4, 10)} /></List>
        </Sec>
      ) : null}
      {weekend.length ? (
        <Sec>
          <SecH title="What’s On" sub="From Harrow Online Hub" link="See all" onLink={() => go('/whatson')} />
          <HScroll>{weekend.map((e) => <EventCard key={e.kind + e.id} e={e} />)}</HScroll>
        </Sec>
      ) : null}
      {rest.length > 10 ? (
        <Sec>
          <SecH title="More news" />
          <List><Rows items={rest.slice(10, 16)} /></List>
        </Sec>
      ) : null}
      {offers.data?.items.length ? (
        <Sec>
          <SecH title="Local Offers" sub="From Harrow businesses, checked by our team" link="See all" onLink={() => go('/offers')} />
          <HScroll>{offers.data.items.slice(0, 6).map((o) => <OfferCard key={o.id} o={o} />)}</HScroll>
        </Sec>
      ) : null}
      {botw.data ? (
        <Sec>
          <SecH title="Business of the Week" />
          <BotwCard b={botw.data} />
        </Sec>
      ) : null}
      <Sec><NewsletterCard editions={nl.editions} onToggle={nl.toggle} onSubmit={nl.submit} busy={nl.busy} initialEmail={email} /></Sec>
      {classes.data?.length ? (
        <Sec>
          <SecH title="Classes" sub="Running every week" link="See all" onLink={() => go('/whatson?seg=classes')} />
          <HScroll>{classes.data.slice(0, 6).map((c) => <EventCard key={'c' + c.id} e={c} />)}</HScroll>
        </Sec>
      ) : null}
      {rest.length > 16 ? (
        <Sec>
          <List><Rows items={rest.slice(16)} /></List>
        </Sec>
      ) : null}
      <Sec><SupportBox /></Sec>
      <EndNote>
        <Icon name="check" size={18} color={t.faint} />
        <Sans size={12} color={t.faint} style={{ marginTop: 4 }}>You’re all caught up. Pull down to refresh.</Sans>
      </EndNote>
    </Scroll>
  );
}

const Rows = ({ items }: { items: Story[] }) => <>{items.map((s, i) => <StoryRow key={s.id} s={s} last={i === items.length - 1} />)}</>;
