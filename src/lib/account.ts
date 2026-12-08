/** The signed-in Hub account and subscriber-offer state, as React Query hooks over src/api/account.ts. */
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import * as api from '@/api/account';
import { useStore } from '@/state/store';

export function useAccount() {
  const { token } = useStore();
  return useQuery({
    queryKey: ['account', token],
    queryFn: () => api.me(token),
    enabled: !!token,
    staleTime: 5 * 60_000,
  });
}

export function useSubmissions() {
  const { token } = useStore();
  return useQuery({ queryKey: ['submissions', token], queryFn: () => api.recentSubmissions(token!), enabled: !!token });
}

export function useAuth() {
  const { token, setToken } = useStore();
  const qc = useQueryClient();
  return {
    signedIn: !!token,
    async signIn(email: string, password: string) {
      const device = [Device.modelName || Platform.OS, 'Harrow Online app'].join(' · ');
      const r = await api.signIn(email.trim(), password, device);
      if (r.ok && r.token) {
        setToken(r.token);
        if (r.account) qc.setQueryData(['account', r.token], r.account);
      }
      return r;
    },
    async signOut() {
      if (token) await api.signOut(token);
      setToken(null);
      qc.removeQueries({ queryKey: ['account'] });
      qc.removeQueries({ queryKey: ['submissions'] });
    },
  };
}

/** Subscriber-only offer codes for the reader on this device (after they've unlocked with their email). */
export function useOfferCodes(ids: (string | number)[]) {
  const { reader_token, token } = useStore();
  return useQuery({
    queryKey: ['codes', reader_token, token, ids.join(',')],
    queryFn: () => api.offerCodes(reader_token, token, ids),
    enabled: !!(reader_token || token) && ids.length > 0,
  });
}
