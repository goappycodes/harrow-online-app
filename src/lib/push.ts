/**
 * Push alerts. The phone gets an Expo push token, and the app registers it with the news site
 * (POST ho/v1/app/devices { token, platform, topics }). The news site sends alerts when a story is published in a
 * section the reader follows, and to everyone on "breaking" when the editor ticks Breaking news on the post.
 *
 * Needs an EAS project id (run `eas init`, which writes extra.eas.projectId to app.json). Until then registration
 * is skipped and the alert settings are only saved on the phone.
 */
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { news } from '@/api/http';
import { data } from '@/data';
import { useStore, type Topic } from '@/state/store';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

const projectId = (): string | undefined =>
  (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ?? Constants.easConfig?.projectId;

export type PushResult = { ok: boolean; reason?: 'denied' | 'simulator' | 'no-project' | 'web' | 'error'; token?: string };

/** Ask for permission (if needed), get this phone's push token and register it with the chosen topics. */
export async function registerPush(topics: Record<Topic, boolean>, ask = true): Promise<PushResult> {
  if (Platform.OS === 'web') return { ok: false, reason: 'web' };
  if (!Device.isDevice) return { ok: false, reason: 'simulator' };
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('breaking', { name: 'Breaking news', importance: Notifications.AndroidImportance.HIGH, lightColor: '#DF2028' });
    await Notifications.setNotificationChannelAsync('news', { name: 'News alerts', importance: Notifications.AndroidImportance.DEFAULT });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted' && ask) status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return { ok: false, reason: 'denied' };
  const id = projectId();
  if (!id) return { ok: false, reason: 'no-project' };
  try {
    const token = (await Notifications.getExpoPushTokenAsync({ projectId: id })).data;
    if (data.kind === 'live') {
      await news('/devices', { body: { token, platform: Platform.OS, topics: (Object.keys(topics) as Topic[]).filter((k) => topics[k]) } });
    }
    return { ok: true, token };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

/** Mounted once at the root: alerts that arrive go in the inbox, and tapping one opens its story. */
export function usePushListeners() {
  const { addInbox, topics, ready } = useStore();
  useEffect(() => {
    const toItem = (n: Notifications.Notification) => {
      const c = n.request.content;
      const d = (c.data ?? {}) as { type?: string; id?: number; topic?: string };
      return {
        id: n.request.identifier,
        type: d.topic === 'breaking' ? 'breaking' : d.topic === 'events' ? 'events' : d.topic === 'offers' ? 'offers' : 'news',
        title: c.title ?? 'Harrow Online',
        body: c.body ?? '',
        when: n.date || Date.now(),
        go: d.type === 'article' && d.id ? `/article/${d.id}` : undefined,
      };
    };
    const recv = Notifications.addNotificationReceivedListener((n) => addInbox(toItem(n)));
    const tap = Notifications.addNotificationResponseReceivedListener((r) => {
      const item = toItem(r.notification);
      addInbox(item);
      if (item.go) router.push(item.go as never);
    });
    return () => { recv.remove(); tap.remove(); };
  }, [addInbox]);
  // Keep the server's topics in step (silently, only if the reader already allowed notifications).
  useEffect(() => {
    if (ready) registerPush(topics, false).catch(() => {});
  }, [ready, topics]);
}
