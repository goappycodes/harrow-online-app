/**
 * Report a problem with a listing (Hub POST /reports, the same report the website's /hub/report/ form sends):
 * wrong details, closed, moved, a duplicate, or a removal request. Staff get an email and deal with it in wp-admin.
 * Opened from a business page (?listing=slug&name=) or from More (then the reader says what it's about).
 */
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';

import { Lead, Scroll } from '@/components/screen';
import { Bar, Btn, Chip, EndNote, Field, Sans } from '@/components/ui';
import { data } from '@/data';
import { REPORT_PROBLEMS, REPORT_RELATIONS, type ReportInput } from '@/data/source';
import { validEmail } from '@/lib/subscribe';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { GUTTER } from '@/theme/tokens';

/** Chips that wrap onto more lines (a short list to pick one from). */
function Pick({ label, items, value, onChange, error }: { label: string; items: readonly { key: string; label: string }[]; value: string; onChange: (k: string) => void; error?: string }) {
  const t = useTheme();
  return (
    <View style={{ marginHorizontal: GUTTER, marginBottom: 16 }}>
      <Sans size={13} weight="s" color={t.ink} style={{ marginBottom: 8 }}>{label}</Sans>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {items.map((i) => <Chip key={i.key} small label={i.label} on={i.key === value} onPress={() => onChange(i.key)} />)}
      </View>
      {error ? <Sans size={12.5} color={t.red} style={{ marginTop: 6 }}>{error}</Sans> : null}
    </View>
  );
}

function Err({ text }: { text?: string }) {
  const t = useTheme();
  return text ? <Sans size={12.5} color={t.red} style={{ marginHorizontal: GUTTER, marginTop: -8, marginBottom: 12 }}>{text}</Sans> : null;
}

export default function Report() {
  const t = useTheme();
  const { listing, name } = useLocalSearchParams<{ listing?: string; name?: string }>();
  const store = useStore();
  const [f, setF] = useState<ReportInput>({ listing: listing || undefined, about: '', problem: '', details: '', new_address: '', new_postcode: '', duplicate_of: '', reporter_name: '', email: store.email, relationship: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (k: keyof ReportInput) => (v: string) => {
    setF((x) => ({ ...x, [k]: v }));
    setErrors((e) => { if (!e[k]) return e; const { [k]: _gone, ...rest } = e; return rest; }); // fixed: drop its message
  };

  const submit = async () => {
    // the same checks the Hub makes (reports/rules.php), so most mistakes show without a round trip
    const e: Record<string, string> = {};
    if (!f.problem) e.problem = 'Choose what the problem is.';
    if (!listing && !f.about?.trim()) e.about = 'Tell us which business or page this is about.';
    if (!f.details.trim()) e.details = 'Tell us what’s wrong.';
    if (!f.reporter_name.trim()) e.reporter_name = 'Enter your name.';
    if (!validEmail(f.email)) e.email = 'Enter a valid email address.';
    if (!f.relationship) e.relationship = 'Choose your connection to the business.';
    setErrors(e);
    setMessage(Object.keys(e).length ? 'Please check the highlighted fields.' : '');
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const r = await data.report(f);
      if (r.ok) {
        store.set({ email: f.email.trim() });
        setSent(true);
      } else {
        setErrors(r.errors);
        setMessage(r.message);
      }
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <View style={{ flex: 1 }}>
        <Bar title="Report a problem" />
        <Scroll>
          <Lead title="Thanks, we’ve got it" text={`We’ll check ${name ? `the listing for ${name}` : 'it'} and put it right. If we need more details we’ll email ${f.email.trim()}.`} />
          <View style={{ paddingHorizontal: GUTTER, marginTop: 18 }}><Btn kind="red" block label="Done" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /></View>
        </Scroll>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Bar title="Report a problem" />
      <Scroll keyboardShouldPersistTaps="handled">
        <Lead title={name ? `Something wrong with ${name}?` : 'Something wrong with a listing?'} text="Tell us what needs changing on Harrow Online Hub. Our team checks every report." />
        <View style={{ height: 14 }} />
        {listing ? null : <><Field label="Which business or page?" value={f.about} onChangeText={set('about')} placeholder="Name of the business, or a link" maxLength={200} /><Err text={errors.about} /></>}
        <Pick label="What’s the problem?" items={REPORT_PROBLEMS} value={f.problem} onChange={set('problem')} error={errors.problem} />
        {f.problem === 'moved' ? (
          <>
            <Field label="New address" value={f.new_address} onChangeText={set('new_address')} maxLength={200} />
            <Field label="New postcode" value={f.new_postcode} onChangeText={set('new_postcode')} autoCapitalize="characters" maxLength={10} />
          </>
        ) : null}
        {f.problem === 'duplicate' ? <Field label="Link to the other listing (optional)" value={f.duplicate_of} onChangeText={set('duplicate_of')} autoCapitalize="none" keyboardType="url" maxLength={300} /> : null}
        <Field label="What’s wrong?" value={f.details} onChangeText={set('details')} multiline maxLength={1000} placeholder="For example: the phone number has changed to …" />
        <Err text={errors.details} />
        <Field label="Your name" value={f.reporter_name} onChangeText={set('reporter_name')} autoComplete="name" maxLength={100} />
        <Err text={errors.reporter_name} />
        <Field label="Your email" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" maxLength={190} />
        <Err text={errors.email} />
        <Pick label="Your connection to the business" items={REPORT_RELATIONS} value={f.relationship} onChange={set('relationship')} error={errors.relationship} />
        {message ? <Sans size={13} color={t.red} style={{ paddingHorizontal: GUTTER, marginBottom: 12 }}>{message}</Sans> : null}
        <View style={{ paddingHorizontal: GUTTER }}><Btn kind="red" block label="Send report" loading={busy} onPress={submit} /></View>
        <EndNote>We use your email only about this report.</EndNote>
      </Scroll>
    </KeyboardAvoidingView>
  );
}
