/** Search across the news (ho/v1/app/posts?q=) and the Hub (businesses, events, offers). */
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BizRow, EventRows, OfferCard, StoryRow } from '@/components/cards';
import { go, Scroll } from '@/components/screen';
import { Chip, Empty, EndNote, GroupH, Icon, LinkText, List, Loading, Sans, Seg } from '@/components/ui';
import { useCategories, useConfig, useSearchHub, useSearchNews } from '@/data/hooks';
import { useTheme } from '@/theme/theme';
import { FONTS, GUTTER } from '@/theme/tokens';

function useDebounced(v: string, ms = 350) {
  const [d, setD] = useState(v);
  useEffect(() => { const id = setTimeout(() => setD(v), ms); return () => clearTimeout(id); }, [v, ms]);
  return d;
}

export default function Search() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ scope?: string }>();
  const [scope, setScope] = useState(params.scope === 'hub' ? 'hub' : 'all');
  const [text, setText] = useState('');
  const q = useDebounced(text.trim());
  const news = useSearchNews(scope === 'hub' ? '' : q);
  const hub = useSearchHub(q);
  const { data: config } = useConfig();
  const cats = useCategories();
  const loading = (news.isFetching || hub.isFetching) && q.length > 1;
  const n = news.data?.items ?? [];
  const h = hub.data;
  const none = q.length > 1 && !loading && !n.length && !h?.total;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ paddingTop: insets.top + 6, paddingBottom: 10, paddingHorizontal: GUTTER, backgroundColor: t.bar, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 42, borderRadius: 12, paddingHorizontal: 12, backgroundColor: t.soft }}>
            <Icon name="search" size={18} color={t.muted} />
            <TextInput autoFocus value={text} onChangeText={setText} placeholder={scope === 'hub' ? 'Businesses, events, offers' : 'Search news, businesses, events'} placeholderTextColor={t.faint} returnKeyType="search"
              style={{ flex: 1, fontFamily: FONTS.sans, fontSize: 15, color: t.ink }} />
            {text ? <Pressable onPress={() => setText('')} hitSlop={8}><Icon name="close" size={16} color={t.muted} /></Pressable> : null}
          </View>
          <LinkText label="Cancel" onPress={() => router.back()} />
        </View>
        <View style={{ marginHorizontal: -GUTTER }}><Seg items={[{ key: 'all', label: 'Everything' }, { key: 'hub', label: 'Hub only' }]} value={scope} onChange={setScope} /></View>
      </View>
      <Scroll>
        {q.length < 2 ? (
          <>
            <GroupH>News sections</GroupH>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: GUTTER }}>
              {(config?.sections ?? []).filter((s) => s.slug !== 'top').map((s) => <Chip key={s.slug} small label={s.name} onPress={() => go(`/section/${s.slug}`)} />)}
            </View>
            <GroupH>Businesses</GroupH>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: GUTTER }}>
              {(cats.data ?? []).filter((c) => !c.parent).slice(0, 16).map((c) => <Chip key={c.slug} small icon={c.icon} label={c.name} onPress={() => go(`/category/${c.slug}`)} />)}
            </View>
          </>
        ) : loading && !n.length && !h ? <Loading /> : none ? (
          <Empty icon="search" lines={[`No results for “${q}”.`, 'Try a street, business or event name.']} />
        ) : (
          <>
            {n.length ? <><GroupH>{`News · ${news.data?.total ?? n.length}`}</GroupH><List>{n.slice(0, 8).map((s, i, a) => <StoryRow key={s.id} s={s} last={i === a.length - 1} />)}</List></> : null}
            {h?.businesses.length ? <><GroupH>{`Businesses · ${h.businesses.length}`}</GroupH><List>{h.businesses.map((b, i, a) => <BizRow key={b.id} b={b} last={i === a.length - 1} />)}</List></> : null}
            {h?.events.length ? <><GroupH>{`Events and classes · ${h.events.length}`}</GroupH><EventRows items={h.events} /></> : null}
            {h?.offers.length ? <><GroupH>{`Local Offers · ${h.offers.length}`}</GroupH><View style={{ paddingHorizontal: GUTTER, gap: 10 }}>{h.offers.map((o) => <OfferCard key={o.id} o={o} full />)}</View></> : null}
            {loading ? <Loading /> : <EndNote><Sans size={12} color={t.faint}>Searching harrowonline.org and Harrow Online Hub</Sans></EndNote>}
          </>
        )}
      </Scroll>
    </View>
  );
}
