/**
 * Hub account calls (the app module on the Hub: modules/app in the harrow-hub theme).
 *   POST /app/token          email + password -> a long-lived token for this device (hubapp_...)
 *   POST /app/token/revoke   sign this device out
 *   GET  /account/me         who the token belongs to
 *   GET  /submissions/recent the account's offers, events and classes with their review state
 *   POST /app/unlock         email a 6-digit code to a newsletter subscriber
 *   POST /app/unlock/verify  code -> signed reader value, sent as X-Hub-Reader
 *   GET  /app/codes          subscriber-only offer codes for that reader
 */
import type { Account, Submission } from '@/data/types';
import { hub } from './http';

export type SignIn = { ok: boolean; message: string; token?: string; account?: Account };

export const signIn = (email: string, password: string, device: string) =>
  hub<SignIn>('/app/token', { body: { email, password, device } });

export const signOut = (token: string) => hub<{ ok: boolean }>('/app/token/revoke', { body: {}, token }).catch(() => ({ ok: false }));

export const me = (token: string | null) => hub<Account>('/account/me', { token });

export const recentSubmissions = (token: string) =>
  hub<{ items: Submission[]; needs_changes: number }>('/submissions/recent', { token, query: { limit: 8 } });

export const requestUnlock = (email: string) => hub<{ ok: boolean; message: string }>('/app/unlock', { body: { email } });

export const verifyUnlock = (email: string, code: string) =>
  hub<{ ok: boolean; message?: string; email?: string; reader?: string; until?: number }>('/app/unlock/verify', { body: { email, code } });

export const offerCodes = (reader: string | null, token: string | null, offers: (string | number)[]) =>
  hub<{ subscriber: boolean; email: string; codes: Record<string, string> }>('/app/codes', { reader, token, query: { offers: offers.join(',') } });
