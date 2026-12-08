/** Toast (the short message at the bottom) and the bottom sheet, as in the prototype (.toast, .sheet). */
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme';
import { FONTS, GUTTER } from '@/theme/tokens';
import { Icon, Sans, Serif } from './ui';

const ToastContext = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [op] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const show = useCallback((m: string) => {
    setMsg(m);
    Animated.timing(op, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => Animated.timing(op, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setMsg(null)), 2400);
  }, [op]);
  return (
    <ToastContext.Provider value={show}>
      {children}
      {msg ? (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 96, alignItems: 'center', opacity: op, transform: [{ translateY: op.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 22, backgroundColor: 'rgba(20,20,20,0.92)', maxWidth: '90%' }}>
            <Icon name="check" size={16} color="#7BE0A2" />
            <Text style={{ color: '#fff', fontFamily: FONTS.sansSemi, fontSize: 13.5 }}>{msg}</Text>
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

/** A bottom sheet over the screen. Tap outside or the grab handle area to close. */
export function Sheet({ visible, onClose, title, sub, children }: { visible: boolean; onClose: () => void; title?: string; sub?: string; children: React.ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [y] = useState(() => new Animated.Value(400));
  useEffect(() => {
    if (visible) Animated.spring(y, { toValue: 0, useNativeDriver: true, bounciness: 0, speed: 16 }).start();
    else y.setValue(400);
  }, [visible, y]);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} onPress={onClose} accessibilityLabel="Close" />
        <Animated.View style={{ transform: [{ translateY: y }], backgroundColor: t.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingTop: 8, paddingHorizontal: GUTTER, paddingBottom: insets.bottom + 20, maxHeight: '88%' }}>
          <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: t.line2, alignSelf: 'center', marginBottom: 12 }} />
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {title ? <Serif size={20}>{title}</Serif> : null}
            {sub ? <Sans size={13.5} color={t.muted} style={{ marginTop: 4, marginBottom: 16 }}>{sub}</Sans> : null}
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
