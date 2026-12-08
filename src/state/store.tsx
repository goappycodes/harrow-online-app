/**
 * App state: the reader's settings and choices, kept on the device.
 *   AsyncStorage: theme, text settings, alert topics, newsletter editions, notifications inbox, onboarding.
 *   SecureStore: the Hub sign-in token and the subscriber-offer reader value (both are credentials).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';

export type ThemeMode = 'light' | 'dark' | 'auto';
export type ReaderPrefs = { size: number; font: 'serif' | 'sans'; page: 'auto' | 'sepia' | 'dark' };
/** Push topics: the same keys the news API accepts (ho/v1/app/config -> topics). */
export type Topic = 'breaking' | 'daily' | 'weekend' | 'business' | 'crime' | 'council' | 'travel' | 'education' | 'sports' | 'events' | 'offers' | 'quiet';
export type Edition = 'daily' | 'weekend' | 'business';

export type InboxItem = {
  id: string; type: string; title: string; body: string; when: number; unread: boolean;
  /** Where tapping it goes: an app path such as /article/123 */
  go?: string;
};

export type Persisted = {
  theme: ThemeMode;
  reader: ReaderPrefs;
  topics: Record<Topic, boolean>;
  editions: Record<Edition, boolean>;
  inbox: InboxItem[];
  onboarded: boolean;
  email: string; // last email the reader typed (newsletter / offers), to save typing it again
};

const DEFAULTS: Persisted = {
  theme: 'auto',
  reader: { size: 18, font: 'serif', page: 'auto' },
  topics: { breaking: true, daily: true, weekend: true, business: false, crime: false, council: true, travel: true, education: false, sports: false, events: true, offers: true, quiet: true },
  editions: { daily: true, weekend: true, business: false },
  inbox: [],
  onboarded: false,
  email: '',
};

const KEY = 'ho.app.v1';
const SECURE_TOKEN = 'ho.hub.token';
const SECURE_READER = 'ho.hub.reader';

/* SecureStore isn't available on web: fall back to AsyncStorage there (web is for development only). */
const secure = {
  get: (k: string) => (Platform.OS === 'web' ? AsyncStorage.getItem(k) : SecureStore.getItemAsync(k)),
  set: (k: string, v: string | null) =>
    Platform.OS === 'web'
      ? v === null ? AsyncStorage.removeItem(k) : AsyncStorage.setItem(k, v)
      : v === null ? SecureStore.deleteItemAsync(k) : SecureStore.setItemAsync(k, v),
};

type Ctx = Persisted & {
  ready: boolean;
  /** Hub sign-in token (hubapp_...), or null when signed out. */
  token: string | null;
  /** Signed reader value for subscriber-only offer codes, or null. */
  reader_token: string | null;
  set: (patch: Partial<Persisted>) => void;
  setTopic: (t: Topic, on: boolean) => void;
  setToken: (t: string | null) => void;
  setReaderToken: (t: string | null) => void;
  addInbox: (item: Omit<InboxItem, 'unread' | 'when'> & { when?: number }) => void;
  readInbox: (id?: string) => void;
};

const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Persisted>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [token, setTokenState] = useState<string | null>(null);
  const [readerToken, setReaderState] = useState<string | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        const [raw, t, r] = await Promise.all([AsyncStorage.getItem(KEY), secure.get(SECURE_TOKEN), secure.get(SECURE_READER)]);
        if (raw) {
          const saved = JSON.parse(raw) as Partial<Persisted>;
          setState((s) => ({
            ...s, ...saved,
            reader: { ...s.reader, ...(saved.reader || {}) },
            topics: { ...s.topics, ...(saved.topics || {}) },
            editions: { ...s.editions, ...(saved.editions || {}) },
          }));
        }
        setTokenState(t);
        setReaderState(r);
      } finally {
        loaded.current = true;
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (loaded.current) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state]);

  const set = useCallback((patch: Partial<Persisted>) => setState((s) => ({ ...s, ...patch })), []);
  const setTopic = useCallback((t: Topic, on: boolean) => setState((s) => ({ ...s, topics: { ...s.topics, [t]: on } })), []);
  const setToken = useCallback((t: string | null) => { setTokenState(t); secure.set(SECURE_TOKEN, t); }, []);
  const setReaderToken = useCallback((t: string | null) => { setReaderState(t); secure.set(SECURE_READER, t); }, []);
  const addInbox = useCallback((item: Omit<InboxItem, 'unread' | 'when'> & { when?: number }) =>
    setState((s) => s.inbox.some((x) => x.id === item.id) ? s
      : { ...s, inbox: [{ ...item, when: item.when ?? Date.now(), unread: true }, ...s.inbox].slice(0, 60) }), []);
  const readInbox = useCallback((id?: string) =>
    setState((s) => ({ ...s, inbox: s.inbox.map((x) => (!id || x.id === id ? { ...x, unread: false } : x)) })), []);

  const value = useMemo<Ctx>(() => ({
    ...state, ready, token, reader_token: readerToken, set, setTopic, setToken, setReaderToken, addInbox, readInbox,
  }), [state, ready, token, readerToken, set, setTopic, setToken, setReaderToken, addInbox, readInbox]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const c = useContext(StoreContext);
  if (!c) throw new Error('useStore outside StoreProvider');
  return c;
}

export const unreadCount = (inbox: InboxItem[]) => inbox.filter((n) => n.unread).length;
