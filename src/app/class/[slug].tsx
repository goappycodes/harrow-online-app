import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { HappeningScreen } from '@/components/happening';
import { useClass } from '@/data/hooks';

export default function ClassScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return <HappeningScreen q={useClass(String(slug))} />;
}
