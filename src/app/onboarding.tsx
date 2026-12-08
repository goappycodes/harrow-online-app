/** First launch: what the app is, alerts permission, and the newsletter. */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/screen';
import type { IconName } from '@/components/icons';
import { Btn, Field, Icon, Kicker, LinkText, Sans, Serif } from '@/components/ui';
import { registerPush } from '@/lib/push';
import { useSubscribe } from '@/lib/subscribe';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { GUTTER } from '@/theme/tokens';

const IMG = 'https://harrowonline.org/hub/app/img/sample/';
const TILES = [
  { f: 'event-canons-park-tree-planting.jpg', s: { left: -20, top: 40, width: 150, height: 190, transform: [{ rotate: '-8deg' }] } },
  { f: 'event-live-jazz-supper-club.jpg', s: { right: -16, top: 30, width: 150, height: 180, transform: [{ rotate: '7deg' }] } },
  { f: 'hatch-end-bookshop-2.jpg', s: { left: 40, bottom: -30, width: 140, height: 130, transform: [{ rotate: '5deg' }] } },
  { f: 'hill-street-kitchen-2.jpg', s: { right: 36, bottom: -24, width: 130, height: 120, transform: [{ rotate: '-6deg' }] } },
];
const PERMS: [IconName, string, string][] = [
  ['zap', 'Breaking news', 'Big Harrow stories, never national noise'],
  ['news', 'Daily News', 'The morning’s stories, when the newsletter goes out'],
  ['calendar', 'What’s On', 'This weekend’s events, on Thursdays'],
  ['tag', 'Local Offers', 'New deals from Harrow businesses'],
];

export default function Onboarding() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { set, topics } = useStore();
  const nl = useSubscribe('app-onboarding');
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const finish = () => { set({ onboarded: true }); router.replace('/'); };
  const dots = (
    <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center', marginBottom: 16 }}>
      {[0, 1, 2].map((i) => <View key={i} style={{ width: i === step ? 22 : 7, height: 7, borderRadius: 4, backgroundColor: i === step ? t.red : t.line2 }} />)}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: t.card, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        {step === 0 ? (
          <>
            <View style={{ alignItems: 'flex-end', paddingHorizontal: GUTTER }}><LinkText label="Skip" onPress={finish} /></View>
            <View style={{ height: 300, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
              {TILES.map((x) => <Image key={x.f} source={{ uri: IMG + x.f }} style={[{ position: 'absolute', borderRadius: 16, backgroundColor: t.soft }, x.s]} contentFit="cover" />)}
              <View style={{ padding: 14, borderRadius: 18, backgroundColor: '#fff' }}><Logo height={44} /></View>
            </View>
            <View style={{ padding: GUTTER, paddingTop: 30 }}>
              <Serif size={28}>Harrow’s news, first</Serif>
              <Sans size={15} color={t.muted} style={{ marginTop: 10, lineHeight: 22 }}>Local news as it happens from the Harrow Online newsroom, plus what’s on, Local Offers and 2,600 local businesses from the Hub.</Sans>
            </View>
          </>
        ) : step === 1 ? (
          <View style={{ padding: GUTTER, paddingTop: 50 }}>
            <Kicker>Step 1 of 2</Kicker>
            <Serif size={26} style={{ marginTop: 8, marginBottom: 18 }}>Only the alerts that matter</Serif>
            {PERMS.map(([icon, title, sub]) => (
              <View key={title} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 10 }}>
                <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: t.redTint, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={20} color={t.red} /></View>
                <View style={{ flex: 1 }}><Sans size={15} weight="b" color={t.ink}>{title}</Sans><Sans size={13} color={t.muted}>{sub}</Sans></View>
              </View>
            ))}
          </View>
        ) : (
          <View style={{ padding: GUTTER, paddingTop: 70, alignItems: 'center' }}>
            <View style={{ width: 72, height: 72, borderRadius: 22, backgroundColor: t.red, alignItems: 'center', justifyContent: 'center', marginBottom: 22 }}><Icon name="check" size={34} color="#fff" stroke={2.4} /></View>
            <Kicker>Step 2 of 2</Kicker>
            <Serif size={26} style={{ marginTop: 8, textAlign: 'center' }}>Want the news by email too?</Serif>
            <Sans size={15} color={t.muted} style={{ marginTop: 10, textAlign: 'center', lineHeight: 22 }}>The Harrow Online Newsletter is free. Daily News every morning, The Weekend on Thursdays.</Sans>
            <View style={{ alignSelf: 'stretch', marginTop: 20 }}>
              <Field style={{ marginHorizontal: 0 }} value={email} onChangeText={setEmail} placeholder="Email address" keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
              <Btn kind="dark" block label="Sign me up" loading={nl.busy} onPress={async () => { if (await nl.submit(email)) finish(); }} />
            </View>
          </View>
        )}
      </ScrollView>
      <View style={{ paddingHorizontal: GUTTER }}>
        {dots}
        {step === 0 ? <Btn kind="red" block label="Get started" onPress={() => setStep(1)} /> : null}
        {step === 1 ? (
          <>
            <Btn kind="red" block label="Turn on notifications" onPress={async () => { await registerPush(topics, true); setStep(2); }} />
            <View style={{ alignItems: 'center', marginTop: 8 }}><LinkText label="Not now" onPress={() => setStep(2)} /></View>
          </>
        ) : null}
        {step === 2 ? <Btn kind="red" block label="Start reading" onPress={finish} /> : null}
      </View>
    </View>
  );
}
