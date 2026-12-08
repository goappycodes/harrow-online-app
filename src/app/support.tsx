/** Support Harrow Online: the same Stripe Payment Links as harrowonline.org/support/ (from ho/v1/app/config). */
import React from 'react';
import { Pressable, View } from 'react-native';

import { Lead, Scroll } from '@/components/screen';
import { Bar, EndNote, Icon, LinkText, Loading, Sans } from '@/components/ui';
import { useConfig } from '@/data/hooks';
import { openWeb } from '@/lib/actions';
import { useTheme } from '@/theme/theme';
import { GUTTER } from '@/theme/tokens';

export default function Support() {
  const t = useTheme();
  const { data: config, isLoading } = useConfig();
  const s = config?.support;
  return (
    <View style={{ flex: 1 }}>
      <Bar title="Support Harrow Online" />
      <Scroll>
        <Lead title="Local news for a stronger Harrow" text="Your support pays for reporting time: going to meetings, checking facts and following the stories that matter to Harrow." />
        {isLoading ? <Loading /> : (
          <View style={{ paddingHorizontal: GUTTER, gap: 10, marginTop: 10 }}>
            {(s?.amounts ?? []).map((a) => (
              <Pressable key={a.amount} onPress={() => openWeb(a.url)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 14, backgroundColor: a.amount === s?.default ? t.redTint : t.card, opacity: pressed ? 0.8 : 1 })}>
                <Icon name="heart" size={22} color={t.red} />
                <View style={{ flex: 1 }}>
                  <Sans size={16} weight="b" color={t.ink}>{a.label}</Sans>
                  <Sans size={12.5} color={t.muted}>Cancel any time</Sans>
                </View>
                <Sans size={14} weight="b" color={t.red}>Choose</Sans>
              </Pressable>
            ))}
          </View>
        )}
        <EndNote>
          <Sans size={12} color={t.faint} style={{ textAlign: 'center' }}>You pay on a secure Stripe page, the same one the website uses. No account needed.</Sans>
          {s?.portal ? <View style={{ marginTop: 10 }}><LinkText small label="Already a supporter? Manage your support" onPress={() => openWeb(s.portal)} /></View> : null}
        </EndNote>
      </Scroll>
    </View>
  );
}
