/** You (the profile button on every tab): account, alerts, reading settings, contact, business pages and About pages from harrowonline.org. */
import Constants from 'expo-constants';
import React from 'react';
import { Pressable, View } from 'react-native';

import { BellBtn, go, Scroll } from '@/components/screen';
import { Avatar, Bar, Cell, Cells, Count, EndNote, GroupH, Icon, initialsOf, Sans, Seg } from '@/components/ui';
import { data } from '@/data';
import { useConfig } from '@/data/hooks';
import { useAccount } from '@/lib/account';
import { openWeb } from '@/lib/actions';
import { unreadCount, useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { GUTTER, R } from '@/theme/tokens';

export default function You() {
  const t = useTheme();
  const { inbox, theme, set } = useStore();
  const { data: config } = useConfig();
  const account = useAccount();
  const unread = unreadCount(inbox);
  const me = account.data;
  return (
    <View style={{ flex: 1 }}>
      <Bar title="You" right={<BellBtn />} />
      <Scroll>
        <Pressable onPress={() => go('/support')} style={{ marginHorizontal: GUTTER, marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: R.lg, backgroundColor: t.red }}>
          <Icon name="heart" size={28} color="#fff" />
          <View style={{ flex: 1 }}>
            <Sans size={15.5} weight="b" color="#fff">Support Harrow Online</Sans>
            <Sans size={12.5} color="rgba(255,255,255,0.85)">Independent local journalism, from £5 a month</Sans>
          </View>
          <Icon name="chev" size={18} color="#fff" />
        </Pressable>

        <GroupH>Your account</GroupH>
        <Cells>
          {me?.signed_in ? (
            <Pressable onPress={() => go('/account')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: t.card }}>
              <Avatar initials={initialsOf(me.business?.name || me.name || me.email)} color={t.ink} uri={me.business?.logo} />
              <View style={{ flex: 1 }}>
                <Sans size={15} weight="b" color={t.ink}>{me.business?.name || me.name}</Sans>
                <Sans size={12.5} color={t.muted}>{`${me.plan_label || 'Hub account'} · ${me.email}`}</Sans>
              </View>
              <Icon name="chev" size={18} color={t.faint} />
            </Pressable>
          ) : (
            <Cell icon="user" color={t.ink} title="Sign in" sub="Your Harrow Online Hub account: listing, offers, events" onPress={() => go('/sign-in')} />
          )}
        </Cells>

        <GroupH>Newsletter</GroupH>
        <Cells>
          <Cell icon="mail" color={t.red} title="Today’s issue" sub="The latest Daily News, as it went out" onPress={() => go('/today')} chevron />
          <Cell icon="list" color={t.ink} title="Past issues" sub="Every Daily News, Weekend and Business issue" onPress={() => go('/issues')} chevron />
        </Cells>

        <GroupH>Notifications</GroupH>
        <Cells>
          <Cell icon="bell" color={t.red} title="Notifications" right={unread ? <Count n={unread} /> : undefined} onPress={() => go('/notifications')} />
          <Cell icon="sliders" color="#6B6B6B" title="Choose your alerts" sub="Breaking news, sections, newsletters, offers" onPress={() => go('/alerts')} />
        </Cells>

        <GroupH>Reading</GroupH>
        <Cells>
          <Cell icon="mail" color="#141414" title="Newsletters" sub="Daily News, The Weekend, Harrow Business" onPress={() => go('/newsletters')} />
          <Cell icon="type" color="#6B6B6B" title="Text size and page" onPress={() => go('/reader')} />
          <View style={{ padding: 14, backgroundColor: t.card, gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1F4E8C' }}><Icon name="moon" size={18} color="#fff" /></View>
              <Sans size={14.5} weight="s" color={t.ink}>Appearance</Sans>
            </View>
            <View style={{ marginHorizontal: -GUTTER }}>
              <Seg items={[{ key: 'auto', label: 'Phone setting' }, { key: 'light', label: 'Light' }, { key: 'dark', label: 'Dark' }]} value={theme} onChange={(k) => set({ theme: k as typeof theme })} />
            </View>
          </View>
        </Cells>

        <GroupH>Get in touch</GroupH>
        <Cells>
          <Cell icon="camera" color={t.red} title="Send us a story" sub={config?.contact?.newsroom ?? 'news@harrowonline.org'} onPress={() => go('/tip')} />
          <Cell icon="info" color="#B8860B" title="Report a problem with a listing" sub="Wrong details, closed, moved or a duplicate" onPress={() => go('/report')} />
          <Cell icon="mail" color="#6B6B6B" title="Contact us" onPress={() => openWeb(config?.contact?.form)} external />
          {(config?.social ?? []).map((s) => <Cell key={s.key} icon={s.key === 'whatsapp' ? 'phone' : 'globe'} color={s.key === 'whatsapp' ? '#1E7B3C' : '#1F4E8C'} title={s.name} onPress={() => openWeb(s.url)} external />)}
        </Cells>

        <GroupH>For businesses</GroupH>
        <Cells>
          <Cell icon="chart" color="#141414" title="Business account" sub={me?.signed_in ? 'Your listing, offers and events' : 'Sign in to manage your listing'} onPress={() => go(me?.signed_in ? '/account' : '/sign-in')} />
          <Cell icon="briefcase" color={t.red} title="List your business" sub="Free, or Featured from £29 a month" onPress={() => go('/claim')} />
          <Cell icon="plus" color="#1F4E8C" title="Add an event, offer or class" onPress={() => go('/add')} />
          <Cell icon="megaphone" color="#B8860B" title="Advertise" onPress={() => go('/advertise')} />
        </Cells>

        <GroupH>About</GroupH>
        <Cells>
          {(config?.pages ?? []).map((p) => <Cell key={p.key} icon="info" color="#6B6B6B" title={p.name} onPress={() => openWeb(p.url)} external />)}
        </Cells>

        <EndNote>{`Harrow Online app · version ${Constants.expoConfig?.version ?? '1.0.0'}${data.kind === 'sample' ? ' · sample content' : ''}`}</EndNote>
      </Scroll>
    </View>
  );
}
