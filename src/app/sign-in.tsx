/** Sign in to Harrow Online Hub (business accounts). Uses the Hub's app token: POST hub/v1/app/token. */
import { router } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';

import { useToast } from '@/components/overlays';
import { Lead, Scroll } from '@/components/screen';
import { Bar, Btn, EndNote, Field, LinkText, Sans } from '@/components/ui';
import { useConfig } from '@/data/hooks';
import { useAuth } from '@/lib/account';
import { openWeb } from '@/lib/actions';
import { validEmail } from '@/lib/subscribe';
import { useTheme } from '@/theme/theme';
import { GUTTER } from '@/theme/tokens';

export default function SignIn() {
  const t = useTheme();
  const toast = useToast();
  const auth = useAuth();
  const { data: config } = useConfig();
  const hub = config?.hubUrl ?? 'https://harrowonline.org/hub/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async () => {
    setError('');
    if (!validEmail(email) || !password) return setError('Enter your email and password.');
    setBusy(true);
    try {
      const r = await auth.signIn(email, password);
      if (r.ok) { toast('Signed in'); router.replace('/account'); }
      else setError(r.message || 'That email and password don’t match.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t sign in just now.');
    } finally { setBusy(false); }
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Bar title="Sign in" />
      <Scroll>
        <Lead title="Your Harrow Online Hub account" text="Manage your business listing, offers, events and classes. Same email and password as harrowonline.org/hub." />
        <View style={{ height: 14 }} />
        <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="username" />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" onSubmitEditing={submit} returnKeyType="go" />
        {error ? <Sans size={13} color={t.red} style={{ paddingHorizontal: GUTTER, marginBottom: 12 }}>{error}</Sans> : null}
        <View style={{ paddingHorizontal: GUTTER }}><Btn kind="red" block label="Sign in" loading={busy} onPress={submit} /></View>
        <View style={{ alignItems: 'center', gap: 14, marginTop: 18 }}>
          <LinkText small label="Forgot your password?" onPress={() => openWeb(hub + 'forgot-password/')} />
          <LinkText small label="New here? Create a free account" onPress={() => openWeb(hub + 'register/')} />
        </View>
        <EndNote>Readers don’t need an account: news, What’s On and offers are free to use.</EndNote>
      </Scroll>
    </KeyboardAvoidingView>
  );
}
