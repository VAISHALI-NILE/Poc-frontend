# Enhancement report

## 1. What the POC is

**Purpose:** a learning and research aggregator. You type a topic once, and the app collects **YouTube videos, web articles, academic papers and blog posts**. The backend ranks each source with its own heuristic (popularity for videos, snippet length plus a trusted-domain bonus for articles, citations minus age for papers).

**Target users:** students, self-learners and practitioners researching a topic who want the right format (watch, read, cite) without searching four sites.

**Architecture:** a React SPA (CRA) on Vercel, an Express API on Render (`poc-backend-waps.onrender.com`), YouTube Data API v3, Google Custom Search JSON API (articles and blogs), and Google Scholar scraping (papers). There is no database or auth. The product is a public, anonymous search tool.

## 2. Audit findings (before)

### Broken functionality
| # | Issue | Where |
| --- | --- | --- |
| 1 | **Load more called `http://localhost:3000`**, so it never worked in production | `SearchComponent.jsx` |
| 2 | Video pagination never advanced: the API buried `nextPageToken` inside every item and the frontend reused the old token | both |
| 3 | YouTube statistics were joined by array index; when results included channels or playlists (no `videoId`), views and likes went to the wrong videos | `app.js` |
| 4 | Google returns no `items` when nothing matches, so `items.map` crashed and the API answered 500 instead of an empty list | `app.js` (articles, blogs) |
| 5 | Papers ignored the `page` parameter (always page 1); Scholar blocks cloud IPs, so papers usually failed | `app.js` |
| 6 | Citation parsing took the first number in the footer, not the "Cited by N" count | `app.js` |
| 7 | Search terms were not URL-encoded (`c++`, `&`, `#` broke queries) | frontend |
| 8 | Empty searches were sent to the API | frontend |
| 9 | Filters only hid sections; all four APIs were called regardless (wasted quota) | frontend |
| 10 | Error messages overwrote each other; one error showed as the only message | frontend |
| 11 | Placeholder images came from `via.placeholder.com` (offline service) | frontend |
| 12 | The only test asserted "learn react" and the suite could not even run (axios ESM in Jest) | `App.test.js` |
| 13 | The "reputable domain" bonus matched the literal placeholder `reputable-site.com` | `app.js` |

### Technical limitations
- One 450-line component held fetching, state, pagination and markup.
- No input validation, rate limiting or caching (each search spent 100+ YouTube quota units), and CORS was open with no option to restrict it.
- `puppeteer` was installed but unused (≈170 MB download on every Render deploy).
- Default CRA metadata ("React App"), no responsive layout for phones, no keyboard or ARIA support for the filters, and icon-only buttons with no accessible names.

## 3. What changed

### Backend (`Poc-backend`)
- Split into `src/config.js`, `src/app.js` (testable factory), `src/services/{youtube,googleSearch,papers}.js`, `src/lib/*`, `src/scoring.js`. `node app.js` still starts it, so the Render config is unchanged.
- Fixed issues 2–6 and 13. Existing response shapes are kept (`youtube`, `articles`, `papers`, `blogs`) and new fields are added: `nextPageToken`, `nextStartIndex: null` at the end, `nextPage`, `channel`, `duration`, `publishedAt`, `authors`, `venue`, `provider`.
- **Papers:** Scholar first, with an automatic fallback to **OpenAlex** (free, keyless) when Scholar blocks or returns nothing. Set `PAPERS_PROVIDER` to force one provider.
- Validation of `q`, `start`, `page` and `pageToken`, with JSON errors carrying stable `code`s: `INVALID_QUERY`, `SOURCE_NOT_CONFIGURED`, `UPSTREAM_QUOTA`, `UPSTREAM_TIMEOUT`, `RATE_LIMITED`, and others.
- A `GET /health` endpoint reports which sources are configured (never the keys).
- 10-minute in-memory cache, per-IP rate limit, upstream timeouts, configurable CORS allow-list, basic security headers, and removal of non-http(s) links.
- Removed `puppeteer`. Added a `node:test` suite (15 tests) with stubbed upstreams, so the tests use no real API quota.

### Frontend (`Poc-frontend`)
- **Design system:** a warm "reading room" palette that keeps the original navy and gold, Newsreader (display) with Inter (UI), a 4 px spacing scale, radii, shadows, motion tokens, and one quiet hue per source.
- **Architecture:** an API layer, a per-source state machine hook with request cancellation, URL state, a localStorage library, small presentational components, and `fetch` instead of axios (bundle 64 KB → 57 KB gzipped JS).
- **Workflows:** overview and per-source tabs, working pagination, sort, in-results filter, saved resources, recent searches, shareable URLs, retry per source, and a cold-start notice. Queries are fetched lazily per tab, which saves API quota.
- **Quality:** loading skeletons, empty and error states, a toast with Undo, accessible tabs and dialog, labelled controls, focus rings, reduced motion, and a phone layout (compact video rows, full-width drawer, scrollable tabs, no horizontal overflow).
- **Tests:** Jest (15 tests) and Playwright (10 scenarios × desktop + Pixel 7), plus an opt-in full-stack spec.

## 4. Before / after

| Before | After |
| --- | --- |
| ![Before desktop](screenshots/before-desktop-results.png) | ![After desktop](screenshots/after-desktop-results.png) |
| ![Before mobile](screenshots/before-mobile.png) | ![After mobile](screenshots/after-mobile-results.png) |

More screens: [home](screenshots/after-desktop-home.png) · [videos tab](screenshots/after-desktop-videos.png) · [papers sorted by citations](screenshots/after-desktop-papers-sorted.png) · [error states](screenshots/after-desktop-error-states.png) · [saved panel](screenshots/after-desktop-saved-panel.png) · [mobile home](screenshots/after-mobile-home.png) · [mobile papers](screenshots/after-mobile-papers.png)

> Screenshots use **deterministic test fixtures** (`e2e/fixtures.js`) served through Playwright request mocking, so that before and after show identical data. The sandbox they were taken in cannot reach YouTube, Google or OpenAlex. The shipped app has no fixture or demo data: everything it shows comes from the API.

## 5. Verification

| Check | Result |
| --- | --- |
| Backend `npm test` | 15/15 pass |
| Frontend `npm run lint` | 0 warnings |
| Frontend `npm run test:ci` | 15/15 pass |
| Frontend `CI=true npm run build` | Compiles, no warnings |
| Playwright (desktop + mobile, mocked API) | 20/20 pass |
| Full stack (real local backend, no keys) | Pass: unconfigured sources show "isn't connected", other sources unaffected |

## 6. Remaining blockers and credentials

| Item | Needed for | Where to set |
| --- | --- | --- |
| `YOUTUBE_API_KEY` | Videos | Render env vars (backend) |
| `GOOGLE_CUSTOM_SEARCH_API_KEY` + `GOOGLE_CUSTOM_SEARCH_CX` | Articles, Blogs | Render env vars (backend) |
| Backend redeploy | New pagination fields, OpenAlex fallback, `/health` | Merge the backend PR; Render auto-deploys from `master` |
| (Optional) `CORS_ORIGINS=https://poc-frontend-gilt.vercel.app` | Restrict browser origins | Render env vars |

The new frontend also works against the **current** production API: it reads the old per-item `nextPageToken` and treats the old 404 "No papers found" as empty.
