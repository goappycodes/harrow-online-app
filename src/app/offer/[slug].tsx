/**
 * An offer, as a sheet (= the Hub offer popup). A public code shows straight away. A subscriber-only offer asks for the
 * reader's newsletter email, emails them a 6-digit code (POST /app/unlock) and, once verified, keeps a signed reader
 * value on the device to fetch the code (GET /app/codes).
 */
import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import * as api from '@/api/account';
import { bizPath } from '@/components/cards';
import { useToast } from '@/components/overlays';
import { go } from '@/components/screen';
import { SheetScreen } from '@/components/sheet-screen';
import { Badge, Btn, ErrorBox, Field, Icon, LinkText, Loading, Media, Sans, Serif } from '@/components/ui';
import { data } from '@/data';
import { useOffer } from '@/data/hooks';
import { useOfferCodes } from '@/lib/account';
import { share } from '@/lib/actions';
import { validEmail } from '@/lib/subscribe';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { FONTS, GUTTER } from '@/theme/tokens';

export default function OfferSheet() {
  return <SheetScreen detent={0.75}><Offer /></SheetScreen>;
}

function Offer() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const t = useTheme();
  const q = useOffer(String(slug));
  const o = q.data?.offer;
  const codes = useOfferCodes(o?.subs ? [o.id] : []);
  const code = o ? o.code ?? codes.data?.codes?.[String(o.id)] ?? null : null;
  if (q.isLoading) return <Loading style={{ flex: 1, backgroundColor: t.card }} />;
  if (!o) return <View style={{ flex: 1, backgroundColor: t.card }}><ErrorBox onRetry={() => q.refetch()} /></View>;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.card }} contentContainerStyle={{ padding: GUTTER, paddingTop: 22, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Pressable onPress={() => { router.back(); go(bizPath(o.biz)); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Media img={o.biz.image} tone={o.biz.tone} icon={o.biz.icon} style={{ width: 44, height: 44, borderRadius: 10 }} iconSize={20} />
        <View style={{ flex: 1 }}>
          <Sans size={14} weight="b" color={t.ink}>{o.biz.name}</Sans>
          <Sans size={12} color={t.muted}>{[o.biz.area, 'View business'].filter(Boolean).join(' · ')}</Sans>
        </View>
        <Icon name="chev" size={16} color={t.faint} />
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 16 }}>
        {o.subs ? <Badge kind="gold" icon="lock">Subscribers</Badge> : null}
        <Badge kind={o.endingSoon ? 'red' : 'plain'}>{o.ends}</Badge>
      </View>
      <Serif size={22} style={{ marginTop: 10 }}>{o.title}</Serif>
      {o.description ? <Sans size={14.5} color={t.text} style={{ marginTop: 8, lineHeight: 21 }}>{o.description}</Sans> : null}

      <View style={{ marginTop: 18 }}>
        {code ? <CodeBox code={code} /> : o.subs ? <Unlock onDone={() => codes.refetch()} /> : (
          <View style={{ padding: 14, borderRadius: 12, backgroundColor: t.okTint }}>
            <Sans size={14} weight="b" color={t.ok}>No code needed</Sans>
            <Sans size={13} color={t.text} style={{ marginTop: 2 }}>{o.redeem || 'Mention Harrow Online when you visit.'}</Sans>
          </View>
        )}
      </View>

      {o.redeem && code ? <Sans size={13} color={t.muted} style={{ marginTop: 12 }}>{o.redeem}</Sans> : null}
      {o.terms.length ? (
        <View style={{ marginTop: 18 }}>
          <Sans size={13} weight="b" color={t.ink} style={{ marginBottom: 6 }}>Terms</Sans>
          {o.terms.map((x, i) => <Sans key={i} size={12.5} color={t.muted} style={{ marginBottom: 4 }}>{`• ${x}`}</Sans>)}
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 22 }}>
        <Btn kind="line" icon="share" label="Share" style={{ flex: 1 }} onPress={() => share(`${o.title} at ${o.biz.name}`, o.url)} />
        <Btn kind="dark" label="Done" style={{ flex: 1 }} onPress={() => router.back()} />
      </View>
      {data.kind === 'sample' ? <Sans size={11} color={t.faint} style={{ marginTop: 14, textAlign: 'center' }}>Sample content</Sans> : null}
    </ScrollView>
  );
}

function CodeBox({ code }: { code: string }) {
  const t = useTheme();
  const toast = useToast();
  return (
    <Pressable onPress={async () => { await Clipboard.setStringAsync(code); toast('Code copied'); }}
      style={{ alignItems: 'center', paddingVertical: 18, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: t.ok, backgroundColor: t.okTint }}>
      <Sans size={11} weight="b" color={t.ok} style={{ letterSpacing: 1 }}>YOUR CODE</Sans>
      <Text selectable style={{ fontFamily: FONTS.sansXBold, fontSize: 28, letterSpacing: 2, color: t.ink, marginTop: 4 }}>{code}</Text>
      <Sans size={12} color={t.muted} style={{ marginTop: 4 }}>Tap to copy · show it when you pay</Sans>
    </Pressable>
  );
}

function Unlock({ onDone }: { onDone: () => void }) {
  const t = useTheme();
  const toast = useToast();
  const { email: saved, set, setReaderToken } = useStore();
  const [email, setEmail] = useState(saved);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!validEmail(email)) return toast('Enter the email you get the newsletter at');
    setBusy(true);
    try {
      const r = await api.requestUnlock(email.trim());
      set({ email: email.trim() });
      setSent(true);
      toast(r.message?.replace(/<[^>]+>/g, '') || 'Check your email for a 6-digit code');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That didn’t work. Try again.');
    } finally { setBusy(false); }
  };
  const verify = async () => {
    setBusy(true);
    try {
      const r = await api.verifyUnlock(email.trim(), code.trim());
      if (r.ok && r.reader) { setReaderToken(r.reader); toast('Unlocked'); setTimeout(onDone, 50); }
      else toast(r.message || 'That code didn’t work');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That code didn’t work');
    } finally { setBusy(false); }
  };
  return (
    <View style={{ padding: 16, borderRadius: 14, backgroundColor: t.goldTint, marginHorizontal: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="lock" size={16} color={t.goldInk} /><Sans size={14} weight="b" color={t.goldInk}>For newsletter subscribers</Sans></View>
      <Sans size={13} color={t.text} style={{ marginTop: 6, marginBottom: 12 }}>
        {sent ? `We’ve emailed a 6-digit code to ${email}. Enter it here.` : 'Enter the email you get the Harrow Online Newsletter at and we’ll send you a code.'}
      </Sans>
      {sent ? (
        <>
          <Field style={{ marginHorizontal: 0 }} value={code} onChangeText={setCode} placeholder="6-digit code" keyboardType="number-pad" maxLength={6} autoComplete="one-time-code" />
          <Btn kind="red" block label="Unlock code" loading={busy} onPress={verify} />
          <View style={{ alignItems: 'center', marginTop: 10 }}><LinkText small label="Send a new code" onPress={send} /></View>
        </>
      ) : (
        <>
          <Field style={{ marginHorizontal: 0 }} value={email} onChangeText={setEmail} placeholder="Email address" keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
          <Btn kind="red" block label="Email me a code" loading={busy} onPress={send} />
          <View style={{ alignItems: 'center', marginTop: 10 }}><LinkText small label="Not a subscriber? Sign up free" onPress={() => { router.back(); go('/newsletters'); }} /></View>
        </>
      )}
    </View>
  );
}
