/** The notifications inbox: alerts this phone has received (kept on the device), newest first. */
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { go, Scroll } from '@/components/screen';
import { Bar, Btn, Cell, Cells, Empty, EndNote, GroupH, Icon, IconBtn, LinkText, Sans, Sec } from '@/components/ui';
import { ago } from '@/lib/format';
import { InboxItem, unreadCount, useStore } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { GUTTER } from '@/theme/tokens';

const ICON: Record<string, { icon: 'zap' | 'news' | 'calendar' | 'tag' | 'bell'; c: string }> = {
  breaking: { icon: 'zap', c: '#DF2028' }, news: { icon: 'news', c: '#141414' }, events: { icon: 'calendar', c: '#1F4E8C' }, offers: { icon: 'tag', c: '#1E7B3C' },
};

export default function Notifications() {
  const t = useTheme();
  const { inbox, readInbox, set } = useStore();
  const unread = unreadCount(inbox);
  const [dayAgo] = useState(() => Date.now() - 24 * 3600 * 1000);
  const today = inbox.filter((n) => n.when >= dayAgo);
  const earlier = inbox.filter((n) => n.when < dayAgo);
  useEffect(() => () => readInbox(), [readInbox]); // leaving the inbox marks everything read
  return (
    <View style={{ flex: 1 }}>
      <Bar title="Notifications" right={<IconBtn name="sliders" label="Alert settings" onPress={() => go('/alerts')} />} />
      <Scroll>
        {inbox.length ? (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: GUTTER, paddingTop: 12 }}>
              <Sans size={12.5} color={t.muted}>{`${unread} unread`}</Sans>
              {unread ? <LinkText small label="Mark all as read" onPress={() => readInbox()} /> : null}
            </View>
            {today.length ? <><GroupH>Today</GroupH><Rows items={today} /></> : null}
            {earlier.length ? <><GroupH>Earlier</GroupH><Rows items={earlier} /></> : null}
            <View style={{ alignItems: 'center', marginTop: 14 }}><LinkText small label="Clear all" onPress={() => set({ inbox: [] })} /></View>
          </>
        ) : (
          <Empty icon="bell" lines={['No notifications yet.', 'Breaking news and the alerts you choose will show here.']} action={<Btn small kind="line" label="Choose your alerts" onPress={() => go('/alerts')} />} />
        )}
        <Sec>
          <Cells><Cell icon="sliders" color={t.red} title="Too many? Too few?" sub="Choose exactly what we send you" onPress={() => go('/alerts')} /></Cells>
        </Sec>
        <EndNote />
      </Scroll>
    </View>
  );
}

function Rows({ items }: { items: InboxItem[] }) {
  const t = useTheme();
  const { readInbox } = useStore();
  return (
    <View style={{ marginHorizontal: GUTTER, borderRadius: 16, overflow: 'hidden', backgroundColor: t.card }}>
      {items.map((n, i) => {
        const k = ICON[n.type] ?? { icon: 'bell' as const, c: '#6B6B6B' };
        return (
          <Pressable key={n.id} onPress={() => { readInbox(n.id); if (n.go) go(n.go); }}
            style={({ pressed }) => ({ flexDirection: 'row', gap: 12, padding: 14, backgroundColor: pressed ? t.soft : n.unread ? t.redTint : t.card, borderTopWidth: i ? 0.5 : 0, borderTopColor: t.line })}>
            <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: k.c, alignItems: 'center', justifyContent: 'center' }}><Icon name={k.icon} size={18} color="#fff" /></View>
            <View style={{ flex: 1 }}>
              <Sans size={14.5} weight="b" color={t.ink}>{n.title}</Sans>
              {n.body ? <Sans size={13} color={t.text} lines={3} style={{ marginTop: 2 }}>{n.body}</Sans> : null}
              <Sans size={11.5} color={t.muted} style={{ marginTop: 4 }}>{ago(new Date(n.when).toISOString())}</Sans>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
