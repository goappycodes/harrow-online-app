/** Newsletter sign-up shared by the front page card, the Newsletters page, articles and onboarding. */
import { useState } from 'react';

import { useToast } from '@/components/overlays';
import { data } from '@/data';
import { useStore, type Edition } from '@/state/store';

export const validEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());

export function useSubscribe(source: string) {
  const toast = useToast();
  const { editions, set } = useStore();
  const [busy, setBusy] = useState(false);
  const toggle = (k: Edition) => set({ editions: { ...editions, [k]: !editions[k] } });
  const submit = async (email: string) => {
    email = email.trim();
    if (!validEmail(email)) return toast('Enter your email address');
    const picked = (Object.keys(editions) as Edition[]).filter((k) => editions[k]);
    if (!picked.length) return toast('Choose at least one newsletter');
    setBusy(true);
    try {
      const r = await data.subscribe(email, picked, source);
      if (r.ok) set({ email });
      toast(r.message || (r.ok ? 'Check your inbox to confirm' : 'That didn’t work. Try again.'));
      return r.ok;
    } catch {
      toast('Couldn’t sign you up just now. Try again.');
    } finally {
      setBusy(false);
    }
  };
  return { editions, toggle, submit, busy };
}
