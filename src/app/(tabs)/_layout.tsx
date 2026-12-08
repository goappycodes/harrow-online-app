import { Redirect, Tabs } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconName } from '@/components/icons';
import { Icon } from '@/components/ui';
import { unreadCount, useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { FONTS } from '@/theme/tokens';

type BottomTabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];
type TabRoute = BottomTabBarProps['state']['routes'][number];

/** The five tabs, as in the prototype: News (front page), What's On, Offers, Businesses, More. */
const TABS: { name: string; label: string; icon: IconName }[] = [
  { name: 'index', label: 'News', icon: 'news' },
  { name: 'whatson', label: 'What’s On', icon: 'calendar' },
  { name: 'offers', label: 'Offers', icon: 'tag' },
  { name: 'local', label: 'Businesses', icon: 'shop' },
  { name: 'more', label: 'More', icon: 'grid' },
];

function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { inbox } = useStore();
  const unread = unreadCount(inbox);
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
            {tab.name === 'more' && unread ? <View style={{ position: 'absolute', top: 2, left: '58%', width: 8, height: 8, borderRadius: 4, backgroundColor: t.red, borderWidth: 1.5, borderColor: t.card }} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const { onboarded } = useStore();
  if (!onboarded) return <Redirect href="/onboarding" />;
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false }}>
      {TABS.map((t) => <Tabs.Screen key={t.name} name={t.name} options={{ title: t.label }} />)}
    </Tabs>
  );
}
