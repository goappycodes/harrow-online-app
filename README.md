# Harrow Online app

The Harrow Online phone app (iOS and Android), built with Expo and React Native. It brings together the news from
harrowonline.org and Harrow Online Hub: What's On, classes, Local Offers and local businesses.

- **UI design:** the app prototype in `goappycodes/harrowonline`, `site/app/`. This app follows it screen by screen.
- **News data:** harrowonline.org (WordPress, Newspaper-child theme): `https://harrowonline.org/wp-json/ho/v1/app/`
- **Hub data:** Harrow Online Hub (WordPress, harrow-hub theme): `https://harrowonline.org/hub/wp-json/hub/v1/`

## Run it

```bash
npm install
npx expo start            # then press i (iOS simulator), a (Android) or w (web), or scan the QR code with Expo Go
```

- `EXPO_PUBLIC_DATA=sample npx expo start` runs with the prototype's sample content and no network.
- `npx tsc --noEmit` and `npx expo lint` must both pass before you push.
- Add packages with `npx expo install <name>` (never plain `npm install <name>`). See `AGENTS.md`.
- Builds: `eas.json` has `development`, `preview`, `sample` and `production` profiles (see "Before the first build").

## How the code is laid out

```
src/
  app/                 screens (Expo Router: every file is a route)
    (tabs)/            News (index), What's On, Offers, Businesses (local), More
    article/[id]       article reader: native text blocks, text size / font / sepia, Next story
    event/ class/ biz/ offer/[slug] (sheet), section/ category/
    map                businesses on a map (area / category filters, tap a pin), from Businesses and category pages
    report             report a problem with a listing (from a business page, or More)
    search, notifications, alerts, newsletters, support, tip, sign-in, account, add, claim, advertise, reader, onboarding
  api/
    http.ts            fetch wrapper, the two API base URLs, auth headers
    live.ts            the live DataSource: maps the WordPress JSON into src/data/types.ts
    account.ts         Hub sign-in token, account, submissions, subscriber-offer unlock
  data/
    source.ts          the DataSource interface every screen reads through
    types.ts           Story, Article, Happening (event or class), Offer, Biz, ...
    hooks.ts           React Query hooks (one cache; pull to refresh refetches)
    cache.ts           the query client, saved on the phone (open instantly, works offline), prefetching
    sample.ts          the prototype's sample content as a DataSource (EXPO_PUBLIC_DATA=sample)
  components/          ui.tsx (kit), cards.tsx (story/event/offer/business cards), screen.tsx, happening.tsx,
                       pin-map.tsx (react-native-maps) / pin-map.web.tsx (Leaflet + OpenStreetMap for the web build), ...
  lib/                 push.ts, account.ts, subscribe.ts, actions.ts (call, maps, calendar, share), format.ts
  state/store.tsx      settings kept on the phone (AsyncStorage) and the two credentials (SecureStore)
  theme/               brand tokens (same as the prototype's app.css), light / dark / sepia
```

Screens never call the APIs directly: they read `data` (`src/data/index.ts`) through the hooks, so sample and live
data work the same way. To change what a screen shows from the API, change the mapping in `src/api/live.ts`.

## The APIs

### News: `ho/v1/app` (harrowonline.org)

Code: `goappycodes/harrow-online-website`, `Newspaper-child/inc/ho-app-api.php` (loaded from `functions.php`).

| Method | Route | What it returns |
|---|---|---|
| GET | `/app/config` | Sections (with their push topic), support amounts and Stripe links, newsletter editions, contact, social, About pages, topics |
| GET | `/app/front` | `{ updated, breaking, items[30] }`: the front page in order. Each story card has `image` (768px) and `thumb` (300px) |
| GET | `/app/posts?section=&page=&per_page=&q=&exclude=` | `{ items, page, pages, total }`: a section, Latest, or a search |
| GET | `/app/posts/{id}` | An article: `blocks` (p, h, quote, list, img, embed; text runs with bold, italic, links), author, related, more, next |
| POST | `/app/devices` | `{ token, platform, topics[] }`: registers an Expo push token and its alert topics |
| POST | `/app/devices/remove` | `{ token }`: forgets a token |

Responses are cached and cleared when a post is saved. **Push alerts**: when a post is first published, phones that
follow its section (crime, council, travel, education, sports) get an alert. Ticking **Breaking news** in the post's
"App alert" box sends it to everyone with Breaking news on, and puts the story in the red bar for 12 hours. Phones
with Quiet hours on get no other alerts from 10pm to 7am London time (they are skipped, not delayed). Alerts go
through the Expo push service after the editor's page has finished saving. Tokens the service reports as gone are
deleted.

### Hub: `hub/v1` (harrowonline.org/hub)

The app uses the Hub's existing public API (the same endpoints the Hub's own pages use): `events/whats-on`,
`events/{slug}`, `classes`, `classes/{slug}`, `offers`, `offers/{slug}`, `businesses`, `businesses/{slug}`,
`businesses/featured`, `botw/current`, `categories`, `areas`, `search`, `newsletter/subscribe`, `account/me`,
`submissions/recent`, `reports` (POST: report a problem with a listing, the same as the web form).

Added for the app, in `goappycodes/harrowonline`, `wp-local/hub/wp-content/themes/harrow-hub/app/modules/app/` and
`app/setup/app.php`:

| Method | Route | What it does |
|---|---|---|
| POST | `/app/token` | `{ email, password, device }` → `{ ok, message, token, account }`. One long-lived token per device (up to 10 per account) |
| POST | `/app/token/revoke` | Signs this device out |
| GET | `/app/devices` | The account's signed-in devices |
| POST | `/app/unlock` | `{ email }`: emails a newsletter subscriber a 6-digit code (30 minutes, 5 tries) |
| POST | `/app/unlock/verify` | `{ email, code }` → `{ ok, reader, until }`: the signed reader value for subscriber-only offers |
| GET | `/app/codes?offers=1,2` | Subscriber-only offer codes for the reader (`X-Hub-Reader`) or the signed-in account |
| GET | `/app/map` | Every business with a place on the map (about 2,600, 70 KB compressed): rows `[slug, name, cat, area, lat×1e5, lng×1e5, rank]`, plus category and area names. Rebuilt when a listing changes |

The token is sent as `Authorization: Bearer hubapp_…` and also as `X-Hub-Token` (some hosts drop `Authorization`).
It only works on REST requests and never changes the website's cookie sign-in. Tokens are stored hashed in user meta.

## Speed and caching

The app should open straight onto content and never wait on the network for something it has already seen.

**On the phone** (`src/data/cache.ts`):

- Every public answer (news, articles, What's On, offers, businesses, sections) is saved in AsyncStorage (`ho-cache`)
  for 7 days. On launch the app shows the saved copy at once (the splash waits the few ms it takes to read), then
  refreshes anything stale in the background. Nothing about the signed-in person is saved there.
- Each hook's `staleTime` (`src/data/hooks.ts`) says how long an answer counts as fresh: front page 2 min, articles
  5 min, sections and categories 6 h. Coming back to the app refreshes stale screens; pull to refresh forces it.
- Offline: requests wait for the connection (NetInfo) and run when it's back; a failed refresh keeps the saved copy on
  screen (screens show the error box only when they have nothing at all).
- After the front page loads, the top 8 stories, the featured businesses and the Businesses list are fetched in the
  background, so opening them is instant.
- Pictures: expo-image with `cachePolicy="memory-disk"`; story rows use the 300px `thumb` (about 20 KB instead of 90 KB).
- The saved copy is dropped when `CACHE_VERSION` (cache.ts) or `version` in app.json changes, or between live and
  sample data. Raise `CACHE_VERSION` when the shape of the cached data changes.
- Debugging on web (dev builds): `__hoQC.getQueryCache().getAll()` in the browser console shows the cache.

**On the servers** (measured 8 Dec 2026, from the server itself):

- SiteGround's proxy cache serves repeat GETs in about 10 ms: the news routes send `Cache-Control: public` (front and
  lists 60 s, article 120 s, config 300 s); Hub lists and detail pages are cached the same way.
- On a miss, WordPress answers from transients: the news API's `ho_app_cached()` (cleared whenever a post is saved)
  and the Hub's prebuilt search index. A miss costs about 100 to 200 ms.
- Hub `events/whats-on` and `classes` are never cached (about 150 ms): the Hub sends no-cache for them on purpose
  (owners' changes show straight away, featured classes change daily). The phone cache hides this.
- Most of what is left is network distance to the London server, which the phone cache hides.

## Deploying the server side

- **Hub:** push to `main` of `goappycodes/harrowonline`. A GitHub Action deploys the theme code to harrowonline.org/hub
  (code only; the live Hub database is the master copy). Fetch first: other work lands on `main` too.
- **News site:** the live Newspaper-child theme on SiteGround is **ahead of git** (it has files and edits that were never
  committed). Do not run `deploy-live.sh`, which would overwrite them. Copy single files over SSH and take a backup
  first. `inc/ho-app-api.php` went live on 8 Dec 2026 that way.

## Before the first build

1. `npm install -g eas-cli`, `eas login` with the Harrow Online Expo account, then `eas init`. This writes
   `extra.eas.projectId` into `app.json`. **Push alerts stay off until it's there:** the Alerts screen saves the
   choices on the phone and says so.
2. Apple Developer and Google Play accounts for Harrow Online. Bundle id and package are `org.harrowonline.app`.
3. iOS push: `eas credentials` (APNs key). Android push: FCM credentials uploaded to EAS.
4. Check the icon (`assets/images/icon.png`, made from the Harrow Online symbol) and the splash screen on real phones.
5. **Google Maps API key for Android** (Maps SDK for Android, restricted to `org.harrowonline.app`): add it to
   `app.json` as `android.config.googleMaps.apiKey`. Without it the Android build shows a blank map. iOS uses Apple
   Maps and needs no key; Expo Go needs none either.

## Status (9 Dec 2026)

Done and working against the live sites: every screen in the prototype; news front page, sections, articles, search;
What's On, classes, offers, businesses, Business of the Week, categories, areas, Hub search; newsletter sign-up;
subscriber-only offer codes unlocked by email; the businesses map and the business page map; reporting a problem
with a listing; Hub sign-in and the business account (listing, plan, review state of
offers, events and classes); alert settings and push registration; notifications inbox; text settings; dark mode;
onboarding.

Not done yet, roughly in priority order:

1. **EAS project and store accounts** (above). Nothing has been built for or tested on a real phone yet.
2. **Alerts with no sender yet:** Daily News, The Weekend, Harrow Business, What's On and New Local Offers can be
   switched on in the app, but nothing sends them. The news site sends section alerts and breaking news only.
   These need hooks where those things happen (the Beehiiv send, new Hub offers, the Thursday What's On).
3. **Adding offers, events and classes** opens the Hub's web forms, where people sign in again (the web uses its own
   cookie sign-in). In-app forms can post to `hub/v1/submissions/{offer|event|class}` with the app token.
4. **Links between stories:** news URLs have no post id (`/2026/12/08/slug/`), so links inside an article open in the
   in-app browser. A small `GET ho/v1/app/resolve?url=` (WordPress `url_to_postid`) would let them open in the app.
5. **Ads:** the slots show Harrow Online's own promotions only. App ad networks are a separate decision (the website's
   Snack ads are not used or changed).
6. **Business dashboard figures** (views, calls, clicks) aren't shown: the Hub doesn't record them per business yet.
7. **Which design to ship:** this build follows `site/app/` as asked. A newer prototype is live at
   harrowonline.org/hub/app/ (`wp-local/hub/app/`: a Today tab, a Nearby map, road alerts, More moved into a profile
   button). Decide before more screen work.
8. No automated tests yet.
