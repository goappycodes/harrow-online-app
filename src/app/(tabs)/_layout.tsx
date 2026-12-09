import { Redirect, Tabs } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconName } from '@/components/icons';
import { Icon } from '@/components/ui';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { FONTS } from '@/theme/tokens';

type BottomTabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];
type TabRoute = BottomTabBarProps['state']['routes'][number];

/**
 * The five tabs, as in the prototype (harrowonline.org/hub/app): Today (the newsletter), News (front page), What's On,
 * Nearby (map of offers, events and road alerts), Businesses. The rest is behind the profile button (/you).
 * The app opens on News (index).
 */
const TABS: { name: string; label: string; icon: IconName }[] = [
  { name: 'today', label: 'Today', icon: 'mail' },
  { name: 'index', label: 'News', icon: 'news' },
  { name: 'whatson', label: 'What’s On', icon: 'calendar' },
  { name: 'nearby', label: 'Nearby', icon: 'pin' },
  { name: 'local', label: 'Businesses', icon: 'shop' },
];

function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flexDirection: 'row', paddingTop: 6, paddingHorizontal: 4, paddingBottom: Math.max(insets.bottom, 10), backgroundColor: t.bar, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line }}>
      {state.routes.map((route: TabRoute, i: number) => {
        const tab = TABS.find((x) => x.name === route.name);
        if (!tab) return null;
        const on = state.index === i;
        const color = on ? t.red : t.faint;
        return (
          <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={tab.label}
            onPress={() => {
              const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!on && !e.defaultPrevented) navigateToTab(route.key);
            }}
            style={{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: 4 }}>
            <Icon name={tab.icon} size={24} color={color} stroke={on ? 2.3 : 1.9} />
            <Text style={{ fontFamily: FONTS.sansSemi, fontSize: 10.5, color }}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** The app opens on News, not on the first tab (Today). */
export const unstable_settings = { initialRouteName: 'index' };

export default function TabsLayout() {
  const { onboarded } = useStore();
  if (!onboarded) return <Redirect href="/onboarding" />;
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false }}>
      {TABS.map((t) => <Tabs.Screen key={t.name} name={t.name} options={{ title: t.label }} />)}
    </Tabs>
  );
}
