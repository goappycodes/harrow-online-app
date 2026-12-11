/** Opening screens from taps. */
import { router } from 'expo-router';

/** How long after opening a screen further taps are ignored: about one screen transition. */
const DEBOUNCE_MS = 800;
let last = 0;

/**
 * Open a screen. Debounced on the leading edge: the first tap opens it straight away and taps in the next
 * DEBOUNCE_MS are ignored, so tapping a card several times (before the new screen covers it) opens it once.
 */
export function go(path: string) {
  const now = Date.now();
  if (now - last < DEBOUNCE_MS) return;
  last = now;
  router.push(path as never);
}
