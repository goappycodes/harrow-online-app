import type { IconName } from '@/components/icons';

/** The newsletter's three editions, as the Today tab and Past issues show them. */
export const EDITIONS: { key: 'daily' | 'weekend' | 'business'; name: string; when: string; icon: IconName; color: string }[] = [
  { key: 'daily', name: 'Daily News', when: 'Every morning', icon: 'news', color: '#DF2028' },
  { key: 'weekend', name: 'The Weekend', when: 'Thursdays', icon: 'calendar', color: '#1F4E8C' },
  { key: 'business', name: 'Harrow Business', when: 'Mondays', icon: 'briefcase', color: '#B8860B' },
];
export const editionOf = (key: string) => EDITIONS.find((e) => e.key === key) ?? EDITIONS[0]!;
