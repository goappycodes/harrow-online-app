/**
 * Today tab = the newsletter: the latest issue of each edition (Daily News, The Weekend, Harrow Business) exactly as
 * it went out by email (its Beehiiv web page), with Past issues one tap away.
 */
import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { IssueView } from '@/components/issue-view';
import { BellBtn, go, Logo, SearchBtn, YouBtn } from '@/components/screen';
import { Bar, Chip, Empty, ErrorBox, Icon, Loading, Sans, SubNav } from '@/components/ui';
import { useAlerts, useIssue, useIssues } from '@/data/hooks';
import { EDITIONS, editionOf } from '@/lib/editions';
import { longDate } from '@/lib/format';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { GUTTER } from '@/theme/tokens';

export default function Today() {
  const t = useTheme();
  const [ed, setEd] = useState<'daily' | 'weekend' | 'business'>('daily');
  const { editions } = useStore();
  const list = useIssues(ed);
  const latest = list.data?.items[0];
  const issue = useIssue(latest?.id ?? '');
  const alerts = useAlerts();
  const nAlerts = alerts.data?.items.length ?? 0;
  const e = editionOf(ed);
  return (
    <View style={{ flex: 1 }}>
      <Bar back={false} clean right={<View style={{ flexDirection: 'row' }}><SearchBtn /><BellBtn /><YouBtn /></View>}>
        <View style={{ flex: 1, paddingLeft: 6 }}><Logo /></View>
      </Bar>
      <SubNav>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: GUTTER, paddingVertical: 2 }}>
          {EDITIONS.map((x) => <Chip key={x.key} small label={x.name} on={x.key === ed} onPress={() => setEd(x.key)} />)}
          <Chip small icon="list" label="Past issues" onPress={() => go('/issues')} />
        </ScrollView>
      </SubNav>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: GUTTER, paddingVertical: 9, backgroundColor: t.card, borderBottomWidth: 1, borderBottomColor: t.line }}>
        <Icon name={e.icon} size={16} color={e.color} />
        <Sans size={12.5} weight="m" color={t.muted} style={{ flex: 1 }} lines={1}>{latest ? `${e.name} · ${longDate(new Date(latest.date))}` : e.name}</Sans>
        {!editions[ed] ? (
          <Pressable onPress={() => go('/newsletters')} hitSlop={8}><Sans size={12.5} weight="b" color={t.red}>Get it by email</Sans></Pressable>
        ) : null}
      </View>
      {nAlerts ? (
        <Pressable onPress={() => go('/nearby?layer=alerts')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: GUTTER, paddingVertical: 9, backgroundColor: t.soft }}>
          <Icon name="flag" size={16} color={t.red} />
          <Sans size={12.5} weight="m" style={{ flex: 1 }}>{`${nAlerts} live road alert${nAlerts === 1 ? '' : 's'} in Harrow`}</Sans>
          <Icon name="chev" size={15} color={t.faint} />
        </Pressable>
      ) : null}
      {list.isLoading || (latest && issue.isLoading) ? <Loading /> :
        list.error && !list.data ? <ErrorBox onRetry={() => list.refetch()} /> :
        !latest ? <Empty icon="mail" lines={[`No ${e.name} issues yet.`, `${e.name} goes out ${e.when.toLowerCase()}.`]} /> :
        issue.error && !issue.data ? <ErrorBox onRetry={() => issue.refetch()} /> :
        issue.data ? <IssueView html={issue.data.html} url={issue.data.url} /> : null}
    </View>
  );
}
