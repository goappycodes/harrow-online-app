/** Past issues: every newsletter issue sent, newest first, by edition (the Beehiiv archive). */
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';

import { go, Scroll } from '@/components/screen';
import { Bar, Cells, Chips, EndNote, ErrorBox, Icon, Loading, Sans, SubNav } from '@/components/ui';
import { useIssues } from '@/data/hooks';
import { openWeb } from '@/lib/actions';
import { EDITIONS, editionOf } from '@/lib/editions';
import { longDate } from '@/lib/format';
import { useTheme } from '@/theme/theme';

export default function Issues() {
  const t = useTheme();
  const [ed, setEd] = useState('');
  const q = useIssues(ed);
  const items = q.data?.items ?? [];
  return (
    <View style={{ flex: 1 }}>
      <Bar title="Past issues" />
      <SubNav><Chips small items={[{ key: '', label: 'All' }, ...EDITIONS.map((e) => ({ key: e.key, label: e.name }))]} value={ed} onChange={setEd} /></SubNav>
      {q.isLoading ? <Loading /> : q.error && !q.data ? <ErrorBox onRetry={() => q.refetch()} /> : (
        <Scroll onRefresh={() => q.refetch()}>
          <Cells style={{ marginTop: 16 }}>
            {items.map((i, n) => {
              const e = editionOf(i.edition);
              return (
                <Pressable key={i.id} onPress={() => go(`/issue/${i.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: t.card, borderTopWidth: n ? 1 : 0, borderTopColor: t.line }}>
                  <View style={{ width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: e.color }}><Icon name={e.icon} size={17} color="#fff" /></View>
                  <View style={{ flex: 1 }}>
                    <Sans size={11.5} color={t.muted}>{`${i.editionName || e.name} · ${longDate(new Date(i.date))}`}</Sans>
                    <Sans size={14.5} weight="b" lines={2}>{i.subtitle || i.title}</Sans>
                  </View>
                  <Icon name="chev" size={16} color={t.faint} />
                </Pressable>
              );
            })}
          </Cells>
          <EndNote>
            {q.data?.archive ? <Pressable onPress={() => openWeb(q.data!.archive)}><Sans size={12.5} color={t.red} weight="m">Older issues on the newsletter’s website</Sans></Pressable> : null}
          </EndNote>
        </Scroll>
      )}
    </View>
  );
}
