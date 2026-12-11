/** Things the app hands to the phone: calls, maps, calendar, share sheet, web pages. */
import * as Calendar from 'expo-calendar';
import * as WebBrowser from 'expo-web-browser';
import { Alert, Linking, Platform, Share } from 'react-native';

import type { Happening } from '@/data/types';

/** Open a web page in the in-app browser (keeps people in the app; Stripe and sign-up pages work there too). */
export async function openWeb(url: string | null | undefined) {
  if (!url) return;
  try {
    // createTask: false keeps the browser in the app's own Android task, so closing it returns to the screen it was
    // opened from. In its own task (the default) closing it can land on another task: in Expo Go, Expo's home screen.
    await WebBrowser.openBrowserAsync(url, { toolbarColor: '#FFFFFF', controlsColor: '#DF2028', presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET, createTask: false });
  } catch {
    Linking.openURL(url).catch(() => {});
  }
}

/**
 * Open a link outside the app: the phone hands it to the provider's own app when it has one (YouTube, Facebook, X)
 * or to the full browser. For embeds: some phones' in-app browsers can't load these sites (Vivo's shows "Network
 * error" for Facebook), and videos play better in their own app.
 */
export async function openOutside(url: string | null | undefined) {
  if (!url) return;
  try {
    await Linking.openURL(url);
  } catch {
    await openWeb(url);
  }
}

export function call(tel: string | null | undefined) {
  if (!tel) return;
  Linking.openURL('tel:' + tel.replace(/[^\d+]/g, '')).catch(() => Alert.alert('Can’t make calls on this device'));
}

export function email(to: string, subject = '') {
  Linking.openURL(`mailto:${to}${subject ? '?subject=' + encodeURIComponent(subject) : ''}`).catch(() => {});
}

/** Directions in the phone's maps app: by coordinates when we have them, else by address. */
export function directions(place: { lat?: number | null; lng?: number | null; address?: string; name?: string }) {
  const q = place.lat && place.lng ? `${place.lat},${place.lng}` : `${place.name ? place.name + ', ' : ''}${place.address ?? ''}, Harrow`;
  const enc = encodeURIComponent(q);
  const url = Platform.select({
    ios: `http://maps.apple.com/?daddr=${enc}`,
    android: `geo:0,0?q=${enc}`,
    default: `https://www.google.com/maps/dir/?api=1&destination=${enc}`,
  });
  Linking.openURL(url!).catch(() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${enc}`));
}

export async function share(title: string, url: string) {
  try {
    await Share.share(Platform.OS === 'ios' ? { url, message: title } : { message: `${title}\n${url}`, title });
  } catch {}
}

/** Add an event to the phone's calendar. Returns a message for the toast. */
export async function addToCalendar(e: Happening): Promise<string> {
  if (Platform.OS === 'web') {
    openWeb(e.url);
    return 'Opening the event page';
  }
  const { status } = await Calendar.requestCalendarPermissionsAsync();
  if (status !== 'granted') return 'Allow calendar access in Settings to add events';
  const start = parseStart(e);
  const end = new Date(start.getTime() + 2 * 3600 * 1000);
  try {
    const def = Platform.OS === 'ios'
      ? await Calendar.getDefaultCalendarAsync()
      : (await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT)).find((c) => c.allowsModifications && c.isPrimary)
        ?? (await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT)).find((c) => c.allowsModifications);
    if (!def) return 'No calendar to add to';
    await Calendar.createEventAsync(def.id, {
      title: e.title, startDate: start, endDate: end, location: [e.venue, e.area].filter(Boolean).join(', '), notes: `${e.description}\n\n${e.url}`, timeZone: 'Europe/London',
    });
    return 'Added to your calendar';
  } catch {
    return 'Couldn’t add it to your calendar';
  }
}

function parseStart(e: Happening) {
  const day = e.date ?? new Date().toISOString().slice(0, 10);
  const m = /(\d{1,2})(?:[.:](\d{2}))?\s*(am|pm)?/i.exec(e.startTime || e.when || '');
  let h = 10, min = 0;
  if (m) {
    h = +m[1]!; min = m[2] ? +m[2] : 0;
    if (m[3]?.toLowerCase() === 'pm' && h < 12) h += 12;
    if (m[3]?.toLowerCase() === 'am' && h === 12) h = 0;
  }
  const d = new Date(`${day}T00:00:00`);
  d.setHours(h, min, 0, 0);
  return d;
}
