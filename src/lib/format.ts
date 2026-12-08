/** Dates and small text helpers. All dates are shown in UK time, as on harrowonline.org. */

export const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Today as YYYY-MM-DD in London. */
export function todayISO(now = new Date()) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? '';
  return `${g('year')}-${g('month')}-${g('day')}`;
}

/** A YYYY-MM-DD as a Date at midday (safe from time zone edges). */
export const dt = (s: string) => new Date(s + 'T12:00:00');
export const addDays = (s: string, n: number) => { const d = dt(s); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

export function dayLabel(s: string, today = todayISO()) {
  if (s === today) return 'Today';
  if (s === addDays(today, 1)) return 'Tomorrow';
  const d = dt(s);
  return `${DOWL[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
}

export function longDate(d = new Date()) {
  return `${DOWL[d.getDay()]} ${d.getDate()} ${MONL[d.getMonth()]}`;
}

/** "12 min ago", "3 hrs ago", "Yesterday", "2 days ago", "4 Dec". */
export function ago(iso: string, now = Date.now()) {
  const then = new Date(iso).getTime();
  if (!then) return '';
  const min = Math.max(0, Math.round((now - then) / 60000));
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} min ago`;
  const hrs = Math.round(min / 60);
  if (hrs < 24) return `${hrs} hr${hrs > 1 ? 's' : ''} ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  const d = new Date(then);
  return `${d.getDate()} ${MON[d.getMonth()]}${d.getFullYear() !== new Date(now).getFullYear() ? ' ' + d.getFullYear() : ''}`;
}

/** Text from the APIs can carry HTML entities (&rsquo; &amp; ...): show them as characters. */
export function decode(s: string | null | undefined) {
  if (!s) return '';
  const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…', pound: '£', eacute: 'é', middot: '·', times: '×' };
  return s
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => named[n.toLowerCase()] ?? m);
}

/** "4pm" from "4pm to 7pm" / "10:00", for the time column of event rows. */
export function startOf(time: string) {
  const first = (time || '').split(/\s+(?:to|–|-)\s+/)[0] ?? '';
  return first.trim();
}
