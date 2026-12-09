/** One newsletter issue, as it went out by email. */
import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Share, View } from 'react-native';

import { IssueView } from '@/components/issue-view';
import { Bar, ErrorBox, IconBtn, Loading } from '@/components/ui';
import { useIssue } from '@/data/hooks';
import { editionOf } from '@/lib/editions';

export default function IssueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useIssue(String(id ?? ''));
  const i = q.data;
  return (
    <View style={{ flex: 1 }}>
      <Bar title={i ? i.editionName || editionOf(i.edition).name : 'Newsletter'}
        right={i?.url ? <IconBtn name="share" label="Share" onPress={() => Share.share({ message: `${i.title} ${i.url}`, url: i.url })} /> : undefined} />
      {q.isLoading ? <Loading /> : q.error && !q.data ? <ErrorBox onRetry={() => q.refetch()} /> : i ? <IssueView html={i.html} url={i.url} /> : null}
    </View>
  );
}
