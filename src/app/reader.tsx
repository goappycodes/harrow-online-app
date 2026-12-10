/** Text settings sheet for the article reader: size, font, page colour. */
import { router } from 'expo-router';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { SheetScreen } from '@/components/sheet-screen';
import { Btn, Sans, Seg, Serif } from '@/components/ui';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { FONTS, GUTTER } from '@/theme/tokens';

const SIZES = [15, 16, 18, 20, 22, 24];

export default function Reader() {
  const t = useTheme();
  const { reader, set } = useStore();
  const patch = (p: Partial<typeof reader>) => set({ reader: { ...reader, ...p } });
  return (
    <SheetScreen>
    <View style={{ flexGrow: 1, backgroundColor: t.card, padding: GUTTER, paddingTop: 22, gap: 18 }}>
      <Serif size={20}>Text settings</Serif>
      <View>
        <Sans size={13} weight="b" color={t.ink} style={{ marginBottom: 8 }}>Text size</Sans>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {SIZES.map((s) => (
            <Pressable key={s} onPress={() => patch({ size: s })} style={{ flex: 1, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: reader.size === s ? t.ink : t.soft }}>
              <Text style={{ fontFamily: FONTS.serif, fontSize: s - 4, color: reader.size === s ? t.card : t.ink }}>A</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ marginHorizontal: -GUTTER, gap: 8 }}>
        <Sans size={13} weight="b" color={t.ink} style={{ paddingHorizontal: GUTTER }}>Font</Sans>
        <Seg items={[{ key: 'serif', label: 'Merriweather' }, { key: 'sans', label: 'Open Sans' }]} value={reader.font} onChange={(k) => patch({ font: k as 'serif' | 'sans' })} />
      </View>
      <View style={{ marginHorizontal: -GUTTER, gap: 8 }}>
        <Sans size={13} weight="b" color={t.ink} style={{ paddingHorizontal: GUTTER }}>Page</Sans>
        <Seg items={[{ key: 'auto', label: 'Default' }, { key: 'sepia', label: 'Sepia' }, { key: 'dark', label: 'Dark' }]} value={reader.page} onChange={(k) => patch({ page: k as 'auto' | 'sepia' | 'dark' })} />
      </View>
      <Btn kind="dark" block label="Done" onPress={() => router.back()} />
    </View>
    </SheetScreen>
  );
}
