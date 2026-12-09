/** Businesses tab (= Hub /businesses/): search, categories, Featured carousel, Business of the Week, area list. */
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';

import { BizCard, BizRow, BotwCard, HouseAd } from '@/components/cards';
import { BellBtn, go, Scroll, YouBtn } from '@/components/screen';
import { Bar, Cell, Cells, Chips, EndNote, Empty, ErrorBox, HScroll, Icon, IconBtn, List, Loading, Sans, Sec, SecH, SubNav } from '@/components/ui';
import { useAreas, useBotw, useBusinesses, useCategories, useFeatured } from '@/data/hooks';
import { useTheme } from '@/theme/theme';
import { GUTTER } from '@/theme/tokens';

export default function Local() {
  const t = useTheme();
  const [area, setArea] = useState('');
  const areas = useAreas();
  const cats = useCategories();
  const featured = useFeatured();
  const botw = useBotw();
  const list = useBusinesses({ area: area || undefined, limit: 12 });
  const areaName = areas.data?.find((a) => a.slug === area)?.name;
  return (
    <View style={{ flex: 1 }}>
      <Bar back={false} left clean title="Businesses" right={<View style={{ flexDirection: 'row' }}><IconBtn name="map" label="Map" onPress={() => go(area ? `/map?area=${area}` : '/map')} /><BellBtn /><YouBtn /></View>} />
      <SubNav>
        <Pressable onPress={() => go('/search?scope=hub')} style={{ marginHorizontal: GUTTER, flexDirection: 'row', alignItems: 'center', gap: 8, height: 42, borderRadius: 12, paddingHorizontal: 12, backgroundColor: t.soft }}>
          <Icon name="search" size={18} color={t.muted} />
          <Sans size={14.5} color={t.muted}>Search Harrow businesses</Sans>
        </Pressable>
        <Chips style={{ marginTop: 12 }} small items={[{ key: '', label: 'All Harrow' }, ...(areas.data ?? []).slice(0, 14).map((a) => ({ key: a.slug, label: a.name }))]} value={area} onChange={setArea} />
      </SubNav>
      <Scroll onRefresh={() => Promise.all([list.refetch(), featured.refetch(), botw.refetch()])}>
        <Sec style={{ paddingTop: 16 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: GUTTER - 4 }}>
            {(cats.data ?? []).filter((c) => !c.parent).slice(0, 12).map((c) => (
              <Pressable key={c.slug} onPress={() => go(`/category/${c.slug}`)} style={{ width: '25%', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 4 }}>
                <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center' }}><Icon name={c.icon} size={24} color={t.red} /></View>
                <Sans size={11.5} weight="s" color={t.ink} lines={2} style={{ textAlign: 'center' }}>{c.name}</Sans>
              </Pressable>
            ))}
          </View>
        </Sec>
        {featured.data?.length ? (
          <Sec>
            <SecH title="Featured in Harrow" sub="Verified by the business" />
            <HScroll>{featured.data.map((b) => <BizCard key={b.id} b={b} />)}</HScroll>
          </Sec>
        ) : null}
        {botw.data && !area ? (
          <Sec>
            <SecH title="Business of the Week" />
            <BotwCard b={botw.data} />
          </Sec>
        ) : null}
        <Sec>
          <SecH title={areaName ? `In ${areaName}` : 'Around Harrow'} sub={list.data ? `${list.data.total} places` : undefined} link={area ? 'See all' : undefined} onLink={() => go(`/category/all?area=${area}`)} />
          {list.isLoading ? <Loading /> : list.error && !list.data ? <ErrorBox onRetry={() => list.refetch()} /> : list.data?.items.length ? (
            <List>{list.data.items.map((b, i, a) => <BizRow key={b.id} b={b} last={i === a.length - 1} />)}</List>
          ) : <Empty icon="shop" lines={['No businesses listed here yet.']} />}
        </Sec>
        <HouseAd v={1} />
        <Sec style={{ paddingTop: 8 }}>
          <Cells>
            <Cell icon="briefcase" color={t.red} title="Own a local business?" sub="Claim your listing free. Featured plans from £29 a month add offers and events." onPress={() => go('/claim')} />
          </Cells>
        </Sec>
        <EndNote />
      </Scroll>
    </View>
  );
}
