/** One news section, newest first, loading more as you scroll (News tab chips and /section/[slug]). */
import React from 'react';
import { FlatList, View } from 'react-native';

import { useStories } from '@/data/hooks';
import { useTheme } from '@/theme/theme';
import { GUTTER } from '@/theme/tokens';
import { StoryRow } from './cards';
import { go } from './screen';
import { EndNote, ErrorBox, LinkText, Loading, Sans } from './ui';

export function SectionList({ section, name }: { section: string; name: string }) {
  const t = useTheme();
  const q = useStories(section);
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  if (q.isLoading) return <Loading />;
  if (q.error && !q.data) return <ErrorBox onRetry={() => q.refetch()} />;
  return (
    <FlatList
      style={{ flex: 1, backgroundColor: t.bg }}
      data={items}
      keyExtractor={(s) => String(s.id)}
      onRefresh={() => q.refetch()}
      refreshing={q.isRefetching && !q.isFetchingNextPage}
      onEndReachedThreshold={0.6}
      onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && q.fetchNextPage()}
      ListHeaderComponent={
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: GUTTER, paddingTop: 14, paddingBottom: 10 }}>
          <Sans size={13} weight="b" color={t.ink}>{name}</Sans>
          {section !== 'latest' ? <LinkText small icon="bell" label={`Get ${name} alerts`} onPress={() => go('/alerts')} /> : null}
        </View>
      }
      renderItem={({ item, index }) => (
        <View style={{ marginHorizontal: GUTTER, backgroundColor: t.card, borderTopLeftRadius: index === 0 ? 16 : 0, borderTopRightRadius: index === 0 ? 16 : 0, borderBottomLeftRadius: index === items.length - 1 ? 16 : 0, borderBottomRightRadius: index === items.length - 1 ? 16 : 0, overflow: 'hidden' }}>
          <StoryRow s={item} big={index === 0} last={index === items.length - 1} />
        </View>
      )}
      ListEmptyComponent={<ErrorBox message={`No ${name} stories just now.`} />}
      ListFooterComponent={q.isFetchingNextPage ? <Loading /> : <EndNote>{q.hasNextPage ? '' : 'That’s everything in this section.'}</EndNote>}
    />
  );
}

