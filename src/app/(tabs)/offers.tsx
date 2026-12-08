/** Offers tab (= Hub /offers/): category chips; subscriber-only offers unlock with the reader's newsletter email. */
import React, { useState } from 'react';
import { View } from 'react-native';

import { HouseAd, OfferCard } from '@/components/cards';
import { BellBtn, go, Scroll, SearchBtn } from '@/components/screen';
import { Bar, Btn, Cell, Cells, Chips, EndNote, Empty, ErrorBox, Icon, Kicker, Loading, Sans, Sec, SecH, Serif, SubNav } from '@/components/ui';
import { useOffers } from '@/data/hooks';
import { useTheme } from '@/theme/theme';
import { GUTTER, R } from '@/theme/tokens';

export default function Offers() {
  const t = useTheme();
  const [cat, setCat] = useState('');
  const all = useOffers();
  const q = useOffers(cat);
  const cats = all.data?.cats ?? [{ key: '', label: 'All' }];
  const list = q.data?.items ?? [];
  const subs = (all.data?.items ?? []).filter((o) => o.subs).length;
  return (
    <View style={{ flex: 1 }}>
      <Bar back={false} left clean title="Offers" right={<View style={{ flexDirection: 'row' }}><SearchBtn /><BellBtn /></View>} />
      <SubNav><Chips small items={cats} value={cat} onChange={setCat} /></SubNav>
      {q.isLoading ? <Loading /> : q.error && !q.data ? <ErrorBox onRetry={() => q.refetch()} /> : (
        <Scroll onRefresh={() => Promise.all([q.refetch(), all.refetch()])}>
          <Sec style={{ paddingTop: 14 }}>
            <SecH title={`${list.length} Local Offer${list.length === 1 ? '' : 's'}`} sub="From Harrow businesses, checked by our team and removed when they end" />
            <View style={{ paddingHorizontal: GUTTER, gap: 10 }}>
              {list.slice(0, 4).map((o) => <OfferCard key={o.id} o={o} full />)}
            </View>
            {list.length > 5 ? <HouseAd v={2} /> : null}
            <View style={{ paddingHorizontal: GUTTER, gap: 10, marginTop: list.length > 5 ? 0 : 10 }}>
              {list.slice(4).map((o) => <OfferCard key={o.id} o={o} full />)}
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
