/**
 * The UI kit: small building blocks every screen uses. Each matches a class in the prototype's app.css
 * (.chip, .btn, .cell, .bar, .sec-h, .badge, .ph ...).
 */
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleProp, StyleSheet, Switch, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';

import type { Img } from '@/data/types';
import { useTheme } from '@/theme/theme';
import { FONTS, GUTTER, Palette, R, shadow, Tone, TONES } from '@/theme/tokens';
import { ICONS, IconName } from './icons';

/* ------------------------------------------------------------------ Icon */

export function Icon({ name, size = 22, color, stroke = 1.9, fill }: { name: IconName | string; size?: number; color?: string; stroke?: number; fill?: boolean }) {
  const t = useTheme();
  const c = color ?? t.ink;
  const body = ICONS[(name in ICONS ? name : 'grid') as IconName];
  const xml = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="${fill ? c : 'none'}" stroke="${c}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${body.replace(/currentColor/g, c)}</svg>`;
  return <SvgXml xml={xml} width={size} height={size} />;
}

/* ------------------------------------------------------------------ Text */

type TP = { children: React.ReactNode; style?: StyleProp<TextStyle>; lines?: number; color?: string };

export function Serif({ children, style, lines, size = 19, weight = 'x', color }: TP & { size?: number; weight?: 'b' | 'x' | 'r' }) {
  const t = useTheme();
  const family = weight === 'b' ? FONTS.serif : weight === 'r' ? FONTS.serifRegular : FONTS.serifX;
  return <Text numberOfLines={lines} style={[{ fontFamily: family, fontSize: size, lineHeight: size * 1.25, color: color ?? t.ink, letterSpacing: -0.15 }, style]}>{children}</Text>;
}

export function Sans({ children, style, lines, size = 15, weight = 'r', color }: TP & { size?: number; weight?: 'r' | 'm' | 's' | 'b' | 'x' }) {
  const t = useTheme();
  const family = { r: FONTS.sans, m: FONTS.sansMedium, s: FONTS.sansSemi, b: FONTS.sansBold, x: FONTS.sansXBold }[weight];
  return <Text numberOfLines={lines} style={[{ fontFamily: family, fontSize: size, lineHeight: size * 1.42, color: color ?? t.text }, style]}>{children}</Text>;
}

export function Kicker({ children, color, live, style }: { children: React.ReactNode; color?: string; live?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 5 }, style]}>
      {live ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: t.red }} /> : null}
      <Text style={{ fontFamily: FONTS.sansBold, fontSize: 11, letterSpacing: 0.66, textTransform: 'uppercase', color: color ?? t.red }}>{children}</Text>
    </View>
  );
}

/** "Wealdstone · 2 hrs ago · 3 min read" */
export function Meta({ parts, color, style, size = 12 }: { parts: (string | null | undefined | false)[]; color?: string; style?: StyleProp<TextStyle>; size?: number }) {
  const t = useTheme();
  const text = parts.filter(Boolean).join('  ·  ');
  if (!text) return null;
  return <Text numberOfLines={2} style={[{ fontFamily: FONTS.sans, fontSize: size, color: color ?? t.muted }, style]}>{text}</Text>;
}

/* ------------------------------------------------------------------ Badges, chips, segments */

export type BadgeKind = 'plain' | 'spon' | 'ok' | 'info' | 'red' | 'gold';
export function Badge({ children, kind = 'plain', icon, style }: { children: React.ReactNode; kind?: BadgeKind; icon?: IconName; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const [bg, fg] = {
    plain: [t.soft, t.muted], spon: [t.warnTint, t.warn], ok: [t.okTint, t.ok], info: [t.infoTint, t.info], red: [t.redTint, t.red], gold: [t.goldTint, t.goldInk],
  }[kind];
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 5, backgroundColor: bg }, style]}>
      {icon ? <Icon name={icon} size={12} color={fg} stroke={2.2} /> : null}
      <Text style={{ fontFamily: FONTS.sansBold, fontSize: 10.5, color: fg }}>{children}</Text>
    </View>
  );
}

export function Chip({ label, on, onPress, small, icon }: { label: string; on?: boolean; onPress?: () => void; small?: boolean; icon?: IconName }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }}
      style={({ pressed }) => [{
        flexDirection: 'row', alignItems: 'center', gap: 6, height: small ? 28 : 34, paddingHorizontal: small ? 11 : 14, borderRadius: 17,
        backgroundColor: on ? t.ink : t.card, borderWidth: 1, borderColor: on ? t.ink : t.line, opacity: pressed ? 0.8 : 1,
      }]}>
      {icon ? <Icon name={icon} size={15} color={on ? t.card : t.text} /> : null}
      <Text style={{ fontFamily: FONTS.sansSemi, fontSize: small ? 12 : 13, color: on ? t.card : t.text }}>{label}</Text>
    </Pressable>
  );
}

export function Chips({ items, value, onChange, small, style }: { items: { key: string; label: string }[]; value: string; onChange: (k: string) => void; small?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={style} contentContainerStyle={{ gap: 8, paddingHorizontal: GUTTER, paddingVertical: 2 }}>
      {items.map((c) => <Chip key={c.key} label={c.label} on={c.key === value} small={small} onPress={() => onChange(c.key)} />)}
    </ScrollView>
  );
}

export function Seg({ items, value, onChange }: { items: { key: string; label: string }[]; value: string; onChange: (k: string) => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 2, padding: 3, marginHorizontal: GUTTER, borderRadius: 11, backgroundColor: t.soft }}>
      {items.map((it) => {
        const on = it.key === value;
        return (
          <Pressable key={it.key} onPress={() => onChange(it.key)} style={[{ flex: 1, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' }, on && { backgroundColor: t.card, ...shadow, shadowOpacity: 0.1, shadowRadius: 3 }]}>
            <Text style={{ fontFamily: FONTS.sansSemi, fontSize: 13, color: on ? t.ink : t.muted }}>{it.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ------------------------------------------------------------------ Buttons */

export type BtnKind = 'red' | 'dark' | 'line' | 'soft';
export function Btn({ label, onPress, kind = 'soft', icon, small, block, disabled, loading, style }: {
  label: string; onPress?: () => void; kind?: BtnKind; icon?: IconName; small?: boolean; block?: boolean; disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const bg = { red: t.red, dark: t.ink, line: 'transparent', soft: t.soft }[kind];
  const fg = { red: '#fff', dark: t.card, line: t.ink, soft: t.ink }[kind];
  return (
    <Pressable onPress={disabled || loading ? undefined : onPress} accessibilityRole="button"
      style={({ pressed }) => [{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: small ? 34 : 46, paddingHorizontal: small ? 12 : 18,
        borderRadius: small ? 10 : 12, backgroundColor: bg, borderWidth: kind === 'line' ? 1.5 : 0, borderColor: t.line2,
        opacity: disabled ? 0.5 : 1, transform: [{ scale: pressed ? 0.98 : 1 }],
      }, block && { alignSelf: 'stretch' }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Icon name={icon} size={small ? 15 : 17} color={fg} /> : null}
      <Text style={{ fontFamily: FONTS.sansBold, fontSize: small ? 13 : 15, color: fg }}>{label}</Text>
    </Pressable>
  );
}

export function LinkText({ label, onPress, small, icon }: { label: string; onPress?: () => void; small?: boolean; icon?: IconName }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {icon ? <Icon name={icon} size={13} color={t.red} stroke={2.2} /> : null}
      <Text style={{ fontFamily: FONTS.sansSemi, fontSize: small ? 12 : 14, color: t.red }}>{label}</Text>
    </Pressable>
  );
}

export function IconBtn({ name, onPress, label, badge, color, bg, style }: { name: IconName; onPress?: () => void; label: string; badge?: number; color?: string; bg?: string; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} accessibilityRole="button" hitSlop={4}
      style={({ pressed }) => [{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: bg ?? (pressed ? t.soft : 'transparent') }, style]}>
      <Icon name={name} color={color ?? t.ink} />
      {badge ? (
        <View style={{ position: 'absolute', top: 4, right: 3, minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 9, backgroundColor: t.red, borderWidth: 2, borderColor: t.card, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: FONTS.sansBold, fontSize: 9, color: '#fff' }}>{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ Header bars */

/** The top bar: back button, centred title or a big left title, and right-hand buttons. Pads for the status bar. */
export function Bar({ title, back = true, left, right, children, clean, onBack }: {
  title?: string; back?: boolean; left?: boolean; right?: React.ReactNode; children?: React.ReactNode; clean?: boolean; onBack?: () => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: t.bar, borderBottomWidth: clean ? 0 : StyleSheet.hairlineWidth, borderBottomColor: t.line, zIndex: 20 }}>
      <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10 }}>
        {back ? <IconBtn name="back" label="Back" onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))} /> : null}
        {children ?? (
          <Text numberOfLines={1} style={left
            ? { flex: 1, paddingLeft: 6, fontFamily: FONTS.serifX, fontSize: 26, color: t.ink, letterSpacing: -0.5 }
            : { flex: 1, textAlign: 'center', fontFamily: FONTS.sansBold, fontSize: 17, color: t.ink }}>{title}</Text>
        )}
        {right ?? (back && !left ? <View style={{ width: 40 }} /> : null)}
      </View>
    </View>
  );
}

/** The strip under a bar that holds chips / segments. */
export function SubNav({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return <View style={{ backgroundColor: t.bar, paddingTop: 8, paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: t.line }}>{children}</View>;
}

/* ------------------------------------------------------------------ Sections and lists */

export function SecH({ title, sub, link, onLink }: { title: string; sub?: string; link?: string; onLink?: () => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, paddingHorizontal: GUTTER, paddingBottom: 12 }}>
      <View style={{ flex: 1 }}>
        <Serif size={19}>{title}</Serif>
        {sub ? <Sans size={12.5} color={t.muted} style={{ marginTop: 3 }}>{sub}</Sans> : null}
      </View>
      {link ? <LinkText label={link} onPress={onLink} small /> : null}
    </View>
  );
}

export function Sec({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ paddingTop: 22, paddingBottom: 4 }, style]}>{children}</View>;
}

/** A white rounded list (.list); flush = edge to edge. */
export function List({ children, flush, style }: { children: React.ReactNode; flush?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[{ backgroundColor: t.card, marginHorizontal: flush ? 0 : GUTTER, borderRadius: flush ? 0 : R.lg, overflow: 'hidden' }, style]}>{children}</View>;
}

export function Divider() {
  const t = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.line }} />;
}

/** Horizontal carousel (.hs). */
export function HScroll({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: GUTTER, paddingBottom: 8, paddingTop: 2 }} decelerationRate="fast">
      {children}
    </ScrollView>
  );
}

export function GroupH({ children }: { children: string }) {
  const t = useTheme();
  return <Text style={{ paddingTop: 20, paddingHorizontal: GUTTER, paddingBottom: 8, fontFamily: FONTS.sansBold, fontSize: 12, letterSpacing: 0.7, textTransform: 'uppercase', color: t.muted }}>{children}</Text>;
}

export function Cells({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const kids = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[{ marginHorizontal: GUTTER, borderRadius: 14, overflow: 'hidden', backgroundColor: t.card }, style]}>
      {kids.map((k, i) => <View key={i}>{i > 0 ? <Divider /> : null}{k}</View>)}
    </View>
  );
}

/** A settings-style row: coloured icon square, title, small text, and a chevron / switch / value on the right. */
export function Cell({ icon, color, title, sub, right, onPress, chevron, external }: {
  icon?: IconName; color?: string; title: string; sub?: string; right?: React.ReactNode; onPress?: () => void; chevron?: boolean; external?: boolean;
}) {
  const t = useTheme();
  const body = (
    <>
      {icon ? <View style={{ width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: color ?? t.ink }}><Icon name={icon} size={18} color="#fff" /></View> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Sans size={14.5} weight="s" color={t.ink}>{title}</Sans>
        {sub ? <Sans size={12} color={t.muted} style={{ lineHeight: 16 }}>{sub}</Sans> : null}
      </View>
      {right}
      {onPress && !right && (chevron !== false) ? <Icon name={external ? 'external' : 'chev'} size={18} color={t.faint} /> : null}
    </>
  );
  const style: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 10, paddingHorizontal: 14, backgroundColor: t.card };
  return onPress
    ? <Pressable onPress={onPress} style={({ pressed }) => [style, pressed && { backgroundColor: t.soft }]}>{body}</Pressable>
    : <View style={style}>{body}</View>;
}

export function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const t = useTheme();
  return <Switch value={value} onValueChange={onChange} trackColor={{ false: t.line2, true: t.ok }} thumbColor="#fff" ios_backgroundColor={t.line2} />;
}

export function Count({ n }: { n: number }) {
  const t = useTheme();
  return (
    <View style={{ minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 11, backgroundColor: t.red, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: FONTS.sansBold, fontSize: 12, color: '#fff' }}>{n}</Text>
    </View>
  );
}

/* ------------------------------------------------------------------ Forms */

export function Field({ label, style, multiline, ...rest }: TextInputProps & { label?: string }) {
  const t = useTheme();
  const [focus, setFocus] = React.useState(false);
  return (
    <View style={[{ marginHorizontal: GUTTER, marginBottom: 14 }, style as ViewStyle]}>
      {label ? <Sans size={13} weight="s" color={t.ink} style={{ marginBottom: 7 }}>{label}</Sans> : null}
      <TextInput placeholderTextColor={t.faint} multiline={multiline} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        style={{ borderWidth: 1, borderColor: focus ? t.red : t.line2, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: t.card, color: t.ink, fontFamily: FONTS.sans, fontSize: 15, minHeight: multiline ? 120 : undefined, textAlignVertical: multiline ? 'top' : 'center' }}
        {...rest} />
    </View>
  );
}

/* ------------------------------------------------------------------ Media */

/** A photo, or the tone gradient with an icon when there isn't one (.ph). */
export function Media({ img, tone = 'ink', icon = 'news', style, iconSize = 34, contain }: { img?: Img | string | null; tone?: Tone; icon?: IconName | string; style?: StyleProp<ViewStyle>; iconSize?: number; contain?: boolean }) {
  const t = useTheme();
  const url = typeof img === 'string' ? img : img?.url;
  const logo = contain || (typeof img === 'object' && img?.fit === 'logo');
  if (url) {
    return (
      <View style={[{ overflow: 'hidden', backgroundColor: logo ? '#fff' : t.soft }, style]}>
        <Image source={{ uri: url }} recyclingKey={url} cachePolicy="memory-disk" style={{ width: '100%', height: '100%' }} contentFit={logo ? 'contain' : 'cover'} transition={150} accessibilityLabel={typeof img === 'object' ? img?.alt : undefined} />
      </View>
    );
  }
  const [a, b] = TONES[tone] ?? TONES.ink;
  return (
    <LinearGradient colors={[a, b]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, style]}>
      <Icon name={icon} size={iconSize} color="rgba(255,255,255,0.9)" stroke={1.4} />
    </LinearGradient>
  );
}

/* ------------------------------------------------------------------ States */

export function Loading({ style }: { style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[{ padding: 40, alignItems: 'center' }, style]}><ActivityIndicator color={t.red} /></View>;
}

export function Empty({ icon = 'news', lines, action }: { icon?: IconName; lines: string[]; action?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ paddingVertical: 50, paddingHorizontal: 30, alignItems: 'center', gap: 4 }}>
      <Icon name={icon} size={44} color={t.line2} />
      {lines.map((l, i) => <Sans key={i} color={t.muted} style={{ textAlign: 'center' }}>{l}</Sans>)}
      {action ? <View style={{ marginTop: 12 }}>{action}</View> : null}
    </View>
  );
}

export function ErrorBox({ onRetry, message }: { onRetry?: () => void; message?: string }) {
  return <Empty icon="alert" lines={[message ?? 'We couldn’t load this just now.', 'Check your connection and try again.']} action={onRetry ? <Btn label="Try again" small kind="line" icon="refresh" onPress={onRetry} /> : null} />;
}

export function EndNote({ children }: { children?: React.ReactNode }) {
  const t = useTheme();
  return <View style={{ paddingTop: 26, paddingBottom: 40, paddingHorizontal: GUTTER, alignItems: 'center' }}>{typeof children === 'string' ? <Sans size={12} color={t.faint} style={{ textAlign: 'center' }}>{children}</Sans> : children}</View>;
}

export function Avatar({ initials, color, uri, size = 38 }: { initials: string; color?: string; uri?: string | null; size?: number }) {
  if (uri) return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color ?? '#555', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: FONTS.sansXBold, fontSize: size * 0.37, color: '#fff' }}>{initials}</Text>
    </View>
  );
}

export const initialsOf = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');

export const screenBg = (t: Palette): ViewStyle => ({ flex: 1, backgroundColor: t.bg });
