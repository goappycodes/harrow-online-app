/** Screen-level helpers: the scroll view with pull-to-refresh, the logo bar, the bell, and the detail-page pieces. */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, ScrollViewProps, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { unreadCount, useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { GUTTER, R } from '@/theme/tokens';
import type { IconName } from './icons';
import { Icon, IconBtn, Sans, Serif } from './ui';

const LOGO = require('../../assets/images/brand/logo.png');
const LOGO_WHITE = require('../../assets/images/brand/logo-white.png');

export const go = (path: string) => router.push(path as never);

/** A scroll view that refetches on pull. */
export function Scroll({ onRefresh, children, contentContainerStyle, ...rest }: ScrollViewProps & { onRefresh?: () => Promise<unknown> | void }) {
  const t = useTheme();
  const [busy, setBusy] = useState(false);
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: t.bg }}
      contentContainerStyle={[{ paddingBottom: 30 }, contentContainerStyle]}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? (
        <RefreshControl tintColor={t.red} colors={[t.red]} refreshing={busy}
          onRefresh={async () => { setBusy(true); try { await onRefresh(); } finally { setBusy(false); } }} />
      ) : undefined}
      {...rest}>
      {children}
    </ScrollView>
  );
}

export function Logo({ white, height = 30 }: { white?: boolean; height?: number }) {
  const t = useTheme();
  return <Image source={white || t.dark ? LOGO_WHITE : LOGO} style={{ height, width: height * (720 / 347) }} contentFit="contain" accessibilityLabel="Harrow Online" />;
}

export function BellBtn() {
  const { inbox } = useStore();
  return <IconBtn name="bell" label="Notifications" badge={unreadCount(inbox)} onPress={() => go('/notifications')} />;
}

/** "You": the reader's settings, account, newsletters and the rest (what the More tab was). */
export function YouBtn() {
  return <IconBtn name="user" label="You and settings" onPress={() => go('/you')} />;
}

export function SearchBtn() {
  return <IconBtn name="search" label="Search" onPress={() => go('/search')} />;
}

/** The detail-page hero picture with a floating back and share button over it. */
export function DetailHero({ children, onShare, height = 300 }: { children: React.ReactNode; onShare?: () => void; height?: number }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ height: height + insets.top }}>
      <View style={StyleSheet.absoluteFill}>{children}</View>
      <View style={{ position: 'absolute', top: insets.top + 6, left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between' }}>
        <IconBtn name="back" label="Back" color="#fff" bg="rgba(0,0,0,0.38)" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        {onShare ? <IconBtn name="share" label="Share" color="#fff" bg="rgba(0,0,0,0.38)" onPress={onShare} /> : null}
      </View>
    </View>
  );
}

/** The white card that overlaps the hero on detail pages (.dcard). */
export function DetailCard({ children, flat }: { children: React.ReactNode; flat?: boolean }) {
  const t = useTheme();
  return <View style={{ backgroundColor: t.card, marginTop: flat ? 0 : -22, borderTopLeftRadius: flat ? 0 : R.xl, borderTopRightRadius: flat ? 0 : R.xl, paddingHorizontal: GUTTER, paddingTop: 20, paddingBottom: 10 }}>{children}</View>;
}

/** A tappable fact row (date, place, price, host) on detail pages (.fact). */
export function Fact({ icon, title, sub, onPress }: { icon: IconName; title: string; sub?: string; onPress?: () => void }) {
  const t = useTheme();
  const body = (
    <>
      <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: t.soft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={20} color={t.ink} /></View>
      <View style={{ flex: 1 }}>
        <Sans size={14.5} weight="b" color={t.ink}>{title}</Sans>
        {sub ? <Sans size={12.5} color={t.muted}>{sub}</Sans> : null}
      </View>
      {onPress ? <Icon name="chev" size={16} color={t.faint} /> : null}
    </>
  );
  const style = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, paddingVertical: 10 };
  return onPress ? <Pressable onPress={onPress} style={style}>{body}</Pressable> : <View style={style}>{body}</View>;
}

/** The row of round action buttons (Call, Directions, Website, Share). */
export function Actions({ items }: { items: { icon: IconName; label: string; onPress: () => void }[] }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
      {items.map((a) => (
        <Pressable key={a.label} onPress={a.onPress} style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: 12, backgroundColor: pressed ? t.line : t.soft })}>
          <Icon name={a.icon} size={20} color={t.ink} />
          <Sans size={12} weight="s" color={t.ink}>{a.label}</Sans>
        </Pressable>
      ))}
    </View>
  );
}

/** A titled block on a detail page (.dsec). */
export function DSec({ title, children }: { title: string; children?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line, marginTop: 18, paddingTop: 18 }}>
      <Serif size={17} style={{ marginBottom: 10 }}>{title}</Serif>
      {children}
    </View>
  );
}

/** The sticky bar at the bottom of a detail page (price on the left, main button on the right). */
export function CtaBar({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: GUTTER, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 12), backgroundColor: t.card, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line }}>
      {children}
    </View>
  );
}

/** A short lead paragraph under a bar, for the simple pages (tip, support, claim...). */
export function Lead({ title, text }: { title: string; text?: string }) {
  const t = useTheme();
  return (
    <View style={{ paddingHorizontal: GUTTER, paddingTop: 18, paddingBottom: 6 }}>
      <Serif size={22} style={{ marginBottom: 8 }}>{title}</Serif>
      {text ? <Sans size={14} color={t.muted} style={{ lineHeight: 20 }}>{text}</Sans> : null}
    </View>
  );
}
