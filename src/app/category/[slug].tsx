/** Businesses in one category (or all, filtered by area), from the Businesses tab. */
import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { BizRow } from '@/components/cards';
import { go, Scroll } from '@/components/screen';
import { Bar, Empty, EndNote, ErrorBox, IconBtn, List, Loading, Sec, SecH } from '@/components/ui';
import { useAreas, useBusinesses, useCategories } from '@/data/hooks';

export default function CategoryScreen() {
  const { slug, area } = useLocalSearchParams<{ slug: string; area?: string }>();
  const cat = slug === 'all' ? undefined : String(slug);
  const cats = useCategories();
  const areas = useAreas();
  const q = useBusinesses({ cat, area: area || undefined, limit: 60 });
  const name = cat ? cats.data?.find((c) => c.slug === cat)?.name ?? 'Businesses' : areas.data?.find((a) => a.slug === area)?.name ?? 'Businesses';
  return (
    <View style={{ flex: 1 }}>
      <Bar title={name} right={<IconBtn name="map" label="Map" onPress={() => go(`/map?${cat ? `cat=${cat}` : ''}${area ? `&area=${area}` : ''}`)} />} />
      {q.isLoading ? <Loading /> : q.error && !q.data ? <ErrorBox onRetry={() => q.refetch()} /> : (
        <Scroll onRefresh={() => q.refetch()}>
          <Sec style={{ paddingTop: 14 }}>
            <SecH title={`${q.data?.total ?? 0} places`} sub="From Harrow Online Hub" />
            {q.data?.items.length ? <List>{q.data.items.map((b, i, a) => <BizRow key={b.id} b={b} last={i === a.length - 1} />)}</List> : <Empty icon="shop" lines={['Nothing listed here yet.']} />}
          </Sec>
          <EndNote />
        </Scroll>
      )}
    </View>
  );
}
