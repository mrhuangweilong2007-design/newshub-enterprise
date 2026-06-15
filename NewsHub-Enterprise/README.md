# NewsHub — Enterprise News Aggregator

A production-style, framework-free news platform built with **HTML5, Tailwind CSS,
and vanilla JavaScript (ES Modules)**. It demonstrates the engineering patterns
you'd expect in a real product: a caching data layer, resilient networking,
accessible UI, and persisted user state — all with **zero build step**.

> **Live news or instant demo?** Works immediately on bundled sample data.
> Drop in a free GNews key for real, current headlines.

---

## ✨ Features

**Core**
- Multi-source data layer (GNews API → bundled sample fallback)
- Category filter, sort (newest / oldest / most-viewed), debounced search (300 ms)
- **Infinite scroll ↔ pagination** toggle (user choice, persisted)
- Read Later — saved articles in IndexedDB, surviving across sessions
- Animated article modal with full focus trap & `Escape` to close
- Share to X / Facebook / WhatsApp
- Dark / Light / System theme, remembered between visits
- Responsive grid + list layouts with professional breakpoints
- Skeleton loaders (not spinners)
- Error boundary with retry (exponential backoff)
- IndexedDB cache layer (cache-first, then network) with 1-hour TTL invalidation
- Offline indicator + toast notifications
- Full keyboard accessibility (Tab / Enter / Esc, `/` to focus search, skip link, ARIA)

**Bonus**
- Simulated view analytics (per-article, LocalStorage)
- Bookmark sync across sessions (IndexedDB)
- Reading-time estimate per article
- Trending tags derived from saved + most-viewed articles
- Export saved articles to **JSON / CSV**

---

## 🚀 Getting started

ES Modules require an HTTP origin — **opening `index.html` directly via
`file://` will not work** (the browser blocks module imports). Run any static
server from the project root:

```bash
# Option A — Node
npx serve .
# Option B — Python 3
python -m http.server 8000
# Option C — VS Code: right-click index.html → "Open with Live Server"
```

Then open the printed URL (e.g. http://localhost:8000).

### Enable live news (optional)
1. Get a free key at https://gnews.io/ (100 requests/day).
2. Open `js/config.js` and replace `YOUR_GNEWS_API_KEY`.
3. Reload. The demo banner disappears and real headlines load.

---

## 🏗️ Architecture

```
newshub-enterprise/
├── index.html              # Semantic shell + Tailwind layout
├── css/style.css           # Custom animations, a11y focus, reduced-motion, print
├── js/
│   ├── config.js           # Constants, API key, feature flags
│   ├── utils.js            # debounce, throttle, format, reading time, escape, tags
│   ├── cache.js            # IndexedDB wrapper: TTL cache + saved-articles store
│   ├── storage.js          # LocalStorage: preferences, view counts, last state
│   ├── api.js              # GNews + fallback, AbortController, retry/backoff
│   ├── filters.js          # Sort, date-range, author, local search
│   ├── analytics.js        # Views, reading time, trending tags
│   ├── export.js           # JSON / CSV export
│   ├── ui.js               # Rendering: cards, skeletons, modal+trap, toasts
│   ├── pwa.js              # Service-worker registration + update prompt
│   └── main.js             # Controller: state, events, orchestration
├── sw.js                   # Service worker (precache + runtime caching)
├── manifest.webmanifest    # PWA manifest (installable app)
├── assets/icons/           # App icons (192, 512, maskable, favicon)
├── assets/data/sample-articles.js   # Bundled fallback dataset
├── tests/                  # Vitest unit tests
├── vitest.config.js
└── package.json
```

Data flows one way: **`main.js` (state) → `api.js` (fetch/cache) → `ui.js` (render)**.
Modules never reach across each other's concerns, which keeps the codebase easy
to reason about and extend.

---

## 📲 Progressive Web App (PWA)

NewsHub is installable and works offline.

- **`manifest.webmanifest`** — name, icons (incl. a maskable icon), theme colors
  and `display: standalone`, so it can be installed to a home screen / desktop.
- **`sw.js`** — a service worker that precaches the app shell on install,
  cleans up old versions on activate, and routes requests:
  navigation → network-first with an offline fallback to the cached shell;
  same-origin assets → stale-while-revalidate; cross-origin (CDN/fonts/images)
  → cache-first runtime cache.
- **`js/pwa.js`** — registers the worker and shows a toast when a new version
  is ready.

**Try it:** serve the project, open it, then turn off your network and reload —
the app still loads. In Chrome, the address bar shows an **Install** icon.

> Service workers require an HTTP(S) origin (localhost counts). They are
> intentionally a no-op over `file://`. To ship updates, bump `CACHE_VERSION`
> in `sw.js`.

---

## 🧪 Testing

Unit tests use [Vitest](https://vitest.dev) (jsdom environment).

```bash
npm install      # installs vitest + jsdom (devDependencies)
npm test         # run once
npm run test:watch
```

Coverage spans the pure logic and the demo data path: `utils` (debounce,
throttle, formatting, reading time, HTML escaping, tag derivation), `filters`
(sort, search, date-range, authors), `analytics` (views, trending), `export`
(JSON/CSV escaping) and `api` (normalization, search, pagination edge cases) —
**29 assertions** across 5 files.

---

## 🧠 Engineering concepts demonstrated

| Concept | Where | Notes |
|