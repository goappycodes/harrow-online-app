/**
 * A route shown as a bottom sheet (offer/[slug], reader).
 *
 * iOS: the native form sheet (presentation 'formSheet' in src/app/_layout.tsx), so this renders the content as is.
 * Android: the native form sheet of react-native-screens leaves the app's window padded by the status and navigation
 * bars after it closes (white bands above and below the app). There the route is a plain 'transparentModal' and this
 * draws the sheet: a dimmed backdrop that closes it, and a card at the bottom, `detent` x the screen height or, without
 * a detent, as tall as its content.
 */
import { router } from 'expo-router';
import React from 'react';
import { Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme';

export const nativeSheet = Platform.OS !== 'android';

export function SheetScreen({ detent, children }: { detent?: number; children: React.ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  if (nativeSheet) return <>{children}</>;
  // With a detent the card has that height (for scrolling content); without one it fits its content.
  const size = detent ? { height: Math.round(height * detent) + insets.bottom } : { maxHeight: height - insets.top - 24 };
  return (
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      <Pressable style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.35)' }} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close" />
      <View style={{ ...size, paddingBottom: insets.bottom, backgroundColor: t.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden' }}>
        <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: t.line2, alignSelf: 'center', marginTop: 8 }} />
        <View style={detent ? { flex: 1 } : undefined}>{children}</View>
      </View>
    </View>
  );
}
