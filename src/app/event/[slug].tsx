import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { HappeningScreen } from '@/components/happening';
import { useEvent } from '@/data/hooks';

export default function EventScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return <HappeningScreen q={useEvent(String(slug))} />;
}
