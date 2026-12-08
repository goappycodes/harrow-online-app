/** Choose your alerts: push topics, saved on the phone and sent to the news site with the push token. */
import * as Notifications from 'expo-notifications';
import React from 'react';
import { Platform, View } from 'react-native';

import { useToast } from '@/components/overlays';
import { Scroll } from '@/components/screen';
import { Bar, Btn, Cell, Cells, EndNote, GroupH, Sans, Toggle } from '@/components/ui';
import type { IconName } from '@/components/icons';
import { registerPush } from '@/lib/push';
import { useStore, type Topic } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { GUTTER } from '@/theme/tokens';

const GROUPS: { h: string; items: [Topic, IconName, string, string, string][] }[] = [
  { h: 'News', items: [
    ['breaking', 'zap', '#DF2028', 'Breaking news', 'Big Harrow stories only'],
    ['daily', 'news', '#141414', 'Daily News', 'Every morning, when the newsletter goes out'],
    ['weekend', 'calendar', '#1F4E8C', 'The Weekend', 'Thursdays: what’s on and offers'],
    ['business', 'briefcase', '#B8860B', 'Harrow Business', 'Mondays: local business news'],
  ] },
  { h: 'Sections', items: [
    ['crime', 'alert', '#141414', 'Crime', 'Every new story in this section'],
    ['council', 'flag', '#6B6B6B', 'Harrow Council', 'Every new story in this section'],
    ['travel', 'train', '#9B0058', 'Travel', 'Every new story in this section'],
    ['education', 'school', '#8E5CAF', 'Education', 'Every new story in this section'],
    ['sports', 'users', '#1E7B3C', 'Sports', 'Every new story in this section'],
  ] },
  { h: 'Harrow Online Hub', items: [
    ['events', 'calendar', '#1F4E8C', 'What’s On', 'This weekend’s events, on Thursdays'],
    ['offers', 'tag', '#1E7B3C', 'New Local Offers', 'At most one a day'],
  ] },
  { h: 'Timing', items: [['quiet', 'moon', '#57406b', 'Quiet hours', '10pm to 7am. Breaking news still comes through.']] },
];

const REASON: Record<string, string> = {
  denied: 'Notifications are off for Harrow Online. Turn them on in your phone’s Settings.',
  simulator: 'Push alerts need a real phone.',
  'no-project': 'Saved. Push alerts switch on once the app is set up for push (EAS project id).',
  web: 'Saved. Push alerts work in the phone app.',
  error: 'Saved, but we couldn’t reach the alert service. We’ll try again later.',
};

export default function Alerts() {
  const t = useTheme();
  const toast = useToast();
  const { topics, setTopic } = useStore();
  const save = async () => {
    const r = await registerPush(topics, true);
    toast(r.ok ? 'Alerts saved' : REASON[r.reason ?? 'error']!);
  };
  const test = async () => {
    if (Platform.OS === 'web') return toast(REASON.web!);
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return toast(REASON.denied!);
    await Notifications.scheduleNotificationAsync({ content: { title: 'Harrow Online', body: 'This is how alerts will look. You’re all set.', data: { topic: 'test' } }, trigger: null });
  };
  return (
    <View style={{ flex: 1 }}>
      <Bar title="Your alerts" />
      <Scroll>
        <Sans size={13} color={t.muted} style={{ paddingHorizontal: GUTTER, paddingTop: 14 }}>Alerts come from the same stories, newsletters and listings as harrowonline.org. Most people get 1 to 3 a day.</Sans>
        {GROUPS.map((g) => (
          <React.Fragment key={g.h}>
            <GroupH>{g.h}</GroupH>
            <Cells>
              {g.items.map(([k, icon, c, title, sub]) => <Cell key={k} icon={icon} color={c} title={title} sub={sub} right={<Toggle value={topics[k]} onChange={(v) => setTopic(k, v)} />} />)}
            </Cells>
          </React.Fragment>
        ))}
        <View style={{ paddingHorizontal: GUTTER, paddingTop: 22, gap: 10 }}>
          <Btn kind="red" block icon="bell" label="Turn on alerts" onPress={save} />
          <Btn kind="line" block label="Send me a test notification" onPress={test} />
        </View>
        <EndNote />
      </Scroll>
    </View>
  );
}
