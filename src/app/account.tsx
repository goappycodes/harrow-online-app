/**
 * Business account (= Hub /account/): who's signed in, their listing and plan, and the review state of their offers,
 * events and classes (GET hub/v1/submissions/recent). Editing still happens on the Hub website for now.
 */
import { Redirect } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { useToast } from '@/components/overlays';
import { go, Scroll } from '@/components/screen';
import { Avatar, Badge, Bar, Btn, Cell, Cells, EndNote, ErrorBox, GroupH, IconBtn, initialsOf, Loading, Sans, Serif } from '@/components/ui';
import { useAccount, useAuth, useSubmissions } from '@/lib/account';
import { openWeb } from '@/lib/actions';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { GUTTER } from '@/theme/tokens';

const HUB = 'https://harrowonline.org/hub/';
const KIND = { offer: { icon: 'tag', c: '#1E7B3C', label: 'Offer' }, event: { icon: 'calendar', c: '#1F4E8C', label: 'Event' }, class: { icon: 'clock', c: '#8E5CAF', label: 'Class' } } as const;
const BADGE: Record<string, 'ok' | 'plain' | 'red' | 'info' | 'gold'> = { live: 'ok', pending: 'info', draft: 'plain', declined: 'red', ended: 'plain' };

export default function Account() {
  const t = useTheme();
  const toast = useToast();
  const { token } = useStore();
  const auth = useAuth();
  const me = useAccount();
  const subs = useSubmissions();
  if (!token) return <Redirect href="/sign-in" />;
  const a = me.data;
  const biz = a?.business;
  return (
    <View style={{ flex: 1 }}>
      <Bar title="Business account" right={biz ? <IconBtn name="eye" label="View my listing" onPress={() => go(`/biz/${biz.slug}`)} /> : undefined} />
      {me.isLoading ? <Loading /> : me.error || !a ? <ErrorBox onRetry={() => me.refetch()} /> : !a.signed_in ? (
        <View style={{ padding: GUTTER, paddingTop: 40, gap: 12 }}>
          <Sans color={t.muted} style={{ textAlign: 'center' }}>Your sign-in has expired. Sign in again to continue.</Sans>
          <Btn kind="red" block label="Sign in" onPress={async () => { await auth.signOut(); go('/sign-in'); }} />
        </View>
      ) : (
        <Scroll onRefresh={() => Promise.all([me.refetch(), subs.refetch()])}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: GUTTER, paddingTop: 20 }}>
            <Avatar size={56} initials={initialsOf(biz?.name || a.name || a.email)} color={t.ink} uri={biz?.logo} />
            <View style={{ flex: 1 }}>
              <Serif size={19}>{biz?.name || a.name}</Serif>
              <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 4 }}>
                {a.plan_label ? <Badge kind={a.paid ? 'gold' : 'plain'}>{`${a.plan_label} plan`}</Badge> : null}
                <Sans size={12.5} color={t.muted} lines={1} style={{ flex: 1 }}>{a.email}</Sans>
              </View>
            </View>
          </View>
          {!a.email_confirmed ? (
            <View style={{ marginHorizontal: GUTTER, padding: 12, borderRadius: 12, backgroundColor: t.warnTint }}>
              <Sans size={13} color={t.warn}>Confirm your email address to publish offers and events. Check your inbox for our email.</Sans>
            </View>
          ) : null}

          {!biz ? (
            <>
              <GroupH>Your business</GroupH>
              <Cells><Cell icon="briefcase" color={t.red} title="Claim or add your business" sub="Find your listing on the Hub and claim it free" onPress={() => go('/claim')} /></Cells>
            </>
          ) : null}

          <GroupH>Add to the Hub</GroupH>
          <Cells>
            <Cell icon="tag" color="#1E7B3C" title="Add an offer" sub="A deal for Harrow Online readers" onPress={() => openWeb(HUB + 'account/offers/')} external />
            <Cell icon="calendar" color="#1F4E8C" title="Add an event" sub="A one-off date, on What’s On" onPress={() => openWeb(HUB + 'account/events/')} external />
            <Cell icon="clock" color="#8E5CAF" title="Add a class" sub="Runs every week, on Classes" onPress={() => openWeb(HUB + 'account/classes/')} external />
            {biz ? <Cell icon="edit" color="#6B6B6B" title="Edit my listing" sub="Description, photos, opening hours, contact" onPress={() => openWeb(HUB + 'account/listing/')} external /> : null}
          </Cells>

          <GroupH>{subs.data?.needs_changes ? `Latest updates · ${subs.data.needs_changes} need changes` : 'Latest updates'}</GroupH>
          {subs.isLoading ? <Loading /> : subs.data?.items.length ? (
            <Cells>
              {subs.data.items.map((s) => {
                const k = KIND[s.kind] ?? KIND.offer;
                return <Cell key={s.kind + s.id} icon={k.icon} color={k.c} title={s.title} sub={[k.label, s.line].filter(Boolean).join(' · ')}
                  right={<Badge kind={BADGE[s.state] ?? 'plain'}>{s.state_label}</Badge>}
                  onPress={s.action ? () => openWeb(s.action!.url) : undefined} />;
              })}
            </Cells>
          ) : <Sans size={13} color={t.muted} style={{ paddingHorizontal: GUTTER }}>Nothing yet. Offers, events and classes you add show here with their status.</Sans>}

          <GroupH>Newsletter and promotions</GroupH>
          <Cells>
            <Cell icon="mail" color="#141414" title="Book a newsletter sponsor slot" sub="“Presented by” in the Daily News" onPress={() => go('/advertise')} />
            <Cell icon="wallet" color="#6B6B6B" title="Plan and billing" sub={a.plan_label ? `${a.plan_label} plan` : 'See plans'} onPress={() => openWeb(HUB + (a.paid ? 'account/billing/' : 'pricing/'))} external />
          </Cells>

          <View style={{ paddingHorizontal: GUTTER, paddingTop: 24 }}>
            <Btn kind="line" block icon="logout" label="Sign out" onPress={async () => { await auth.signOut(); toast('Signed out'); go('/more'); }} />
          </View>
          <EndNote>We usually check new offers and events within 2 working days.</EndNote>
        </Scroll>
      )}
    </View>
  );
}
