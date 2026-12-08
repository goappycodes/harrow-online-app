/** One news section on its own page (from an article's section chip or "All news"). */
import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { SectionList } from '@/components/section-list';
import { Bar } from '@/components/ui';
import { useConfig } from '@/data/hooks';

export default function SectionScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data: config } = useConfig();
  const name = config?.sections.find((s) => s.slug === slug)?.name ?? (slug === 'latest' ? 'Latest' : String(slug));
  return (
    <View style={{ flex: 1 }}>
      <Bar title={name} />
      <SectionList section={String(slug)} name={name} />
    </View>
  );
}
