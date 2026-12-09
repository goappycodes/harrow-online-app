/** React Query hooks over `data`, so every screen shares one cache (and pull-to-refresh refetches it). */
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { data } from './index';

const H = 60 * 60_000;

export const useConfig = () => useQuery({ queryKey: ['config'], queryFn: () => data.config(), staleTime: 6 * H });
export const useFront = () => useQuery({ queryKey: ['front'], queryFn: () => data.front(), staleTime: 2 * 60_000 });
export const useStories = (section: string) =>
  useInfiniteQuery({
    queryKey: ['stories', section],
    queryFn: ({ pageParam }) => data.stories(section, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.pages ? last.page + 1 : undefined),
    enabled: !!section,
  });
export const useArticle = (id: string) => useQuery({ queryKey: ['article', id], queryFn: () => data.article(id), enabled: !!id, staleTime: 5 * 60_000 });
export const useSearchNews = (q: string) => useQuery({ queryKey: ['searchNews', q], queryFn: () => data.searchNews(q), enabled: q.length > 1 });

export const useWhatsOn = () => useQuery({ queryKey: ['whatson'], queryFn: () => data.whatsOn() });
export const useClasses = () => useQuery({ queryKey: ['classes'], queryFn: () => data.classes(), staleTime: H });
export const useEvent = (slug: string) => useQuery({ queryKey: ['event', slug], queryFn: () => data.event(slug), enabled: !!slug });
export const useClass = (slug: string) => useQuery({ queryKey: ['class', slug], queryFn: () => data.klass(slug), enabled: !!slug });

export const useOffers = (cat = '') => useQuery({ queryKey: ['offers', cat], queryFn: () => data.offers(cat || undefined) });
export const useOffer = (slug: string) => useQuery({ queryKey: ['offer', slug], queryFn: () => data.offer(slug), enabled: !!slug });

export const useBusinesses = (opts: { area?: string; cat?: string; limit?: number }) =>
  useQuery({ queryKey: ['businesses', opts.area ?? '', opts.cat ?? '', opts.limit ?? 20], queryFn: () => data.businesses(opts) });
export const useFeatured = () => useQuery({ queryKey: ['featured'], queryFn: () => data.featured(), staleTime: H });
export const useBotw = () => useQuery({ queryKey: ['botw'], queryFn: () => data.botw(), staleTime: H });
export const useBiz = (slug: string) => useQuery({ queryKey: ['biz', slug], queryFn: () => data.biz(slug), enabled: !!slug });
export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: () => data.categories(), staleTime: 6 * H });
export const useAreas = () => useQuery({ queryKey: ['areas'], queryFn: () => data.areas(), staleTime: 6 * H });
export const useNearby = () => useQuery({ queryKey: ['nearby'], queryFn: () => data.nearby(), staleTime: 10 * 60_000 });
/** Road alerts change by the minute: fetched again every minute while a screen shows them, and never kept on the phone. */
export const useAlerts = () => useQuery({ queryKey: ['alerts'], queryFn: () => data.alerts(), staleTime: 30_000, refetchInterval: 60_000 });
export const useIssues = (edition = '') => useQuery({ queryKey: ['issues', edition], queryFn: () => data.issues(edition || undefined), staleTime: 10 * 60_000 });
export const useIssue = (id: string) => useQuery({ queryKey: ['issue', id], queryFn: () => data.issue(id), enabled: !!id, staleTime: H });
export const useMapPins = () => useQuery({ queryKey: ['map'], queryFn: () => data.mapPins(), staleTime: 6 * H });
export const useSearchHub = (q: string) => useQuery({ queryKey: ['searchHub', q], queryFn: () => data.searchHub(q), enabled: q.length > 1 });
