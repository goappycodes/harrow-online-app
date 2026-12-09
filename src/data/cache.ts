/**
 * The app's cache: one React Query client, saved on the phone so the app opens straight onto the last news, events,
 * offers and businesses it loaded (and still shows them offline), then quietly refreshes what's out of date.
 *
 *   - In memory: every query (src/data/hooks.ts). `staleTime` says how long an answer counts as fresh; after that a
 *     screen shows it at once and fetches a new copy in the background.
 *   - On the phone (AsyncStorage, key `ho-cache`): only public content (PUBLIC below), never anything about the
 *     signed-in person (account, submissions, offer codes). Kept for MAX_AGE; detail pages are capped at
 *     MAX_DETAILS (newest kept) and long lists at their first MAX_PAGES pages, so the saved copy stays small.
 *   - The saved copy is thrown away when CACHE_VERSION, the app version or the data source (live / sample) changes.
 *   - Offline (NetInfo): fetches wait instead of failing, and run as soon as the phone is back online.
 *   - Coming back to the app (AppState): anything stale on screen refreshes.
 *
 * The servers cache too: SiteGround's proxy answers repeat API calls in ~10 ms, behind it WordPress transients
 * (news: ho_app_cached in Newspaper-child/inc/ho-app-api.php; Hub: the search index). See README "Speed and caching".
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { focusManager, onlineManager, QueryClient, type QueryClient as QC } from '@tanstack/react-query';
import type { PersistQueryClientOptions } from '@tanstack/react-query-persist-client';
import Constants from 'expo-constants';
import { AppState, Platform } from 'react-native';

import { data } from './index';

const DAY = 24 * 60 * 60_000;
const MAX_AGE = 7 * DAY;
const MAX_DETAILS = 40;
const MAX_PAGES = 2;
/** Raise when what's saved changes shape (or a saved copy must be thrown away): phones start afresh. */
const CACHE_VERSION = 2;

/** Query keys (first part) saved on the phone. Searches and anything per person are left out. */
const PUBLIC = new Set(['config', 'front', 'stories', 'article', 'whatson', 'classes', 'event', 'class', 'offers', 'offer', 'businesses', 'featured', 'botw', 'biz', 'categories', 'areas', 'map', 'nearby', 'issues', 'issue']);
const DETAIL = new Set(['article', 'event', 'class', 'offer', 'biz']);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: MAX_AGE, // must be at least MAX_AGE, or restored answers are dropped before they're used
      retry: 1,
      refetchOnWindowFocus: true, // with focusManager below: app back in the foreground → refresh stale screens
    },
  },
});

/* Dev only, web: the cache from the browser console (`__hoQC.getQueryCache().getAll()`), for checking what's kept. */
if (__DEV__ && Platform.OS === 'web') (globalThis as { __hoQC?: QC }).__hoQC = queryClient;

/* Online / foreground state for React Query on phones (the web build uses the browser's own events). */
if (Platform.OS !== 'web') {
  onlineManager.setEventListener((setOnline) => NetInfo.addEventListener((s) => setOnline(s.isConnected !== false)));
  AppState.addEventListener('change', (s) => focusManager.setFocused(s === 'active'));
}

type Dehydrated = { clientState: { queries: { queryKey: readonly unknown[]; state: { dataUpdatedAt: number; data?: unknown } }[] } };

/** Keep the saved copy small: the newest MAX_DETAILS detail pages, and the first MAX_PAGES pages of long lists. */
function trim(client: Dehydrated) {
  const qs = client.clientState.queries;
  const details = qs.filter((q) => DETAIL.has(String(q.queryKey[0]))).sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt);
  const issues = qs.filter((q) => q.queryKey[0] === 'issue').sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt);
  const drop = new Set([...details.slice(MAX_DETAILS), ...issues.slice(3)]);   // newsletter issues are whole web pages (~50KB): the newest 3
  client.clientState.queries = qs
    .filter((q) => !drop.has(q))
    .map((q) => {
      // only paged lists (useInfiniteQuery: { pages, pageParams }); other answers may have a `pages` field of their own
      const d = q.state.data as { pages?: unknown; pageParams?: unknown } | undefined;
      if (!Array.isArray(d?.pages) || !Array.isArray(d?.pageParams) || d.pages.length <= MAX_PAGES) return q;
      return { ...q, state: { ...q.state, data: { pages: d.pages.slice(0, MAX_PAGES), pageParams: d.pageParams.slice(0, MAX_PAGES) } } };
    });
  return client;
}

const persister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'ho-cache',
  throttleTime: 2000,
  serialize: (client) => JSON.stringify(trim(client as unknown as Dehydrated)),
});

export const persistOptions: Omit<PersistQueryClientOptions, 'queryClient'> = {
  persister,
  maxAge: MAX_AGE,
  buster: `${CACHE_VERSION}|${Constants.expoConfig?.version ?? '0'}|${process.env.EXPO_PUBLIC_DATA ?? 'live'}`,
  dehydrateOptions: {
    shouldDehydrateQuery: (q) => q.state.status === 'success' && PUBLIC.has(String(q.queryKey[0])),
  },
};

/**
 * After the front page loads: fetch the top stories and the Businesses tab in the background, so opening a story or a
 * tab shows it straight away. Anything already fresh in the cache isn't fetched again.
 */
export function prefetchAfterFront(qc: QC, storyIds: (number | string)[]) {
  for (const id of storyIds.slice(0, 8)) {
    void qc.prefetchQuery({ queryKey: ['article', String(id)], queryFn: () => data.article(String(id)), staleTime: 5 * 60_000 });
  }
  // What's On, classes and offers are already loaded by the front page itself; add the Businesses tab's first rows
  void qc.prefetchQuery({ queryKey: ['featured'], queryFn: () => data.featured(), staleTime: 60 * 60_000 });
  void qc.prefetchQuery({ queryKey: ['businesses', '', '', 12], queryFn: () => data.businesses({ limit: 12 }) }); // same key as local.tsx's first list
}
