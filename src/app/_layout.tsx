import { Merriweather_400Regular, Merriweather_700Bold, Merriweather_700Bold_Italic, Merriweather_800ExtraBold, Merriweather_900Black } from '@expo-google-fonts/merriweather';
import { OpenSans_400Regular, OpenSans_500Medium, OpenSans_600SemiBold, OpenSans_700Bold, OpenSans_800ExtraBold } from '@expo-google-fonts/open-sans';
import { useIsRestoring } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastProvider } from '@/components/overlays';
import { nativeSheet } from '@/components/sheet-screen';
import { persistOptions, queryClient } from '@/data/cache';
import { usePushListeners } from '@/lib/push';
import { StoreProvider, useStore } from '@/state/store';
import { ThemeProvider, useTheme } from '@/theme/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Android draws its sheets itself (see SheetScreen): the native form sheet leaves the window padded once it closes. */
const ANDROID_SHEET = { presentation: 'transparentModal', animation: 'fade_from_bottom', contentStyle: { backgroundColor: 'transparent' } } as const;

function Shell() {
  const t = useTheme();
  const { ready } = useStore();
  const restoring = useIsRestoring(); // reading the saved cache from the phone (a few ms): keep the splash up meanwhile
  usePushListeners();
  const [fonts] = useFonts({
    Merriweather_400Regular, Merriweather_700Bold, Merriweather_700Bold_Italic, Merriweather_800ExtraBold, Merriweather_900Black,
    OpenSans_400Regular, OpenSans_500Medium, OpenSans_600SemiBold, OpenSans_700Bold, OpenSans_800ExtraBold,
  });
  const loaded = fonts && ready && !restoring;
  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);
  if (!loaded) return null;
  return (
    <>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg }, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="offer/[slug]" options={nativeSheet ? { presentation: 'formSheet', sheetAllowedDetents: [0.75, 1], sheetGrabberVisible: true, sheetCornerRadius: 22, contentStyle: { backgroundColor: t.card } } : ANDROID_SHEET} />
        <Stack.Screen name="reader" options={nativeSheet ? { presentation: 'formSheet', sheetAllowedDetents: [0.5], sheetGrabberVisible: true, sheetCornerRadius: 22, contentStyle: { backgroundColor: t.card } } : ANDROID_SHEET} />
        <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="search" options={{ animation: 'fade' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
          <StoreProvider>
            <ThemeProvider>
              <ToastProvider>
                <Shell />
              </ToastProvider>
            </ThemeProvider>
          </StoreProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
