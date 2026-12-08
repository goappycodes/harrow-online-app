/** Newsletters: choose editions and sign up (Beehiiv, through the Hub's newsletter/subscribe). */
import React, { useState } from 'react';
import { View } from 'react-native';

import { Scroll } from '@/components/screen';
import { Btn, Bar, Cell, Cells, EndNote, Field, GroupH, Sans, Toggle } from '@/components/ui';
import { useConfig } from '@/data/hooks';
import { openWeb } from '@/lib/actions';
import { useSubscribe } from '@/lib/subscribe';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { GUTTER } from '@/theme/tokens';

const EDS = [
  ['daily', 'news', '#DF2028', 'Daily News', 'Every morning: Harrow’s news'],
  ['weekend', 'calendar', '#1F4E8C', 'The Weekend', 'Thursdays: what’s on and offers'],
  ['business', 'briefcase', '#B8860B', 'Harrow Business', 'Mondays: local business news'],
] as const;

export default function Newsletters() {
  const t = useTheme();
  const { email: saved } = useStore();
  const { data: config } = useConfig();
  const nl = useSubscribe('app-newsletters');
  const [email, setEmail] = useState(saved);
  return (
    <View style={{ flex: 1 }}>
      <Bar title="Newsletters" />
      <Scroll>
        <Sans size={13} color={t.muted} style={{ paddingHorizontal: GUTTER, paddingTop: 16 }}>Free from the Harrow Online Newsletter. Choose your editions, then sign up with your email.</Sans>
        <GroupH>Choose your newsletters</GroupH>
        <Cells>
          {EDS.map(([k, icon, c, title, sub]) => <Cell key={k} icon={icon} color={c} title={title} sub={sub} right={<Toggle value={nl.editions[k]} onChange={() => nl.toggle(k)} />} />)}
        </Cells>
        <View style={{ height: 18 }} />
        <Field label="Email address" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        <View style={{ paddingHorizontal: GUTTER, gap: 10 }}>
          <Btn kind="red" block label="Sign up free" loading={nl.busy} onPress={() => nl.submit(email)} />
          {config?.newsletter.archive ? <Btn kind="line" block label="Read past issues" onPress={() => openWeb(config.newsletter.archive)} /> : null}
        </View>
        <EndNote>You can unsubscribe from any email. We never share your address.</EndNote>
      </Scroll>
    </View>
  );
}
