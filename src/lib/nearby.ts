/**
 * The Nearby map's helpers: where the reader is (only while the app is open, never sent anywhere but the alert they
 * post), this phone's own random ID (so each reader's "Still there" counts once), and how far things are.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';

export type LatLng = { lat: number; lng: number };

let device: Promise<string> | null = null;
/** A random ID for this phone, made once. Not linked to the reader. */
export function deviceId() {
  device ??= AsyncStorage.getItem('ho.device').then(async (v) => {
    if (v) return v;
    const id = Array.from({ length: 24 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
    await AsyncStorage.setItem('ho.device', id);
    return id;
  });
  return device;
}

let last: LatLng | null = null;
const listeners = new Set<(l: LatLng | null) => void>();

/**
 * The reader's location: null until they allow it. Once allowed, it's found again each time a screen asks (no
 * second question). ask() shows the phone's own permission question.
 */
export function useMyLocation() {
  const [loc, setLoc] = useState<LatLng | null>(last);
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);
  useEffect(() => {
    listeners.add(setLoc);
    return () => { listeners.delete(setLoc); };
  }, []);
  const locate = useCallback(async () => {
    setBusy(true);
    try {
      const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      last = { lat: p.coords.latitude, lng: p.coords.longitude };
      listeners.forEach((f) => f(last));
      return last;
    } catch {
      return null;
    } finally {
      setBusy(false);
    }
  }, []);
  useEffect(() => {
    let live = true;
    Location.getForegroundPermissionsAsync().then((p) => { if (live && p.granted) void locate(); }).catch(() => {});
    return () => { live = false; };
  }, [locate]);
  const ask = useCallback(async () => {
    const p = await Location.requestForegroundPermissionsAsync().catch(() => null);
    if (!p?.granted) { setDenied(true); return null; }
    setDenied(false);
    return locate();
  }, [locate]);
  return { loc, busy, denied, ask, locate };
}

/** Miles between two places. */
export function miles(a: LatLng, b: LatLng) {
  const r = 3958.8, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(h)));
}
export const milesLabel = (d: number) => (d < 0.1 ? 'Nearby' : `${d < 10 ? d.toFixed(1) : Math.round(d)} mi`);

/** "6 min ago", "1 hr ago" */
export function ago(iso: string) {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (m < 1) return 'Just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return `${h} hr${h === 1 ? '' : 's'} ago`;
}
