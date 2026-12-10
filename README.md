# Resource Search — frontend

Search once and get the best **videos, articles, academic papers and blog posts** on a topic, ranked and shown side by side.
This is the React frontend; the API lives in [`Poc-backend`](https://github.com/VAISHALI-NILE/Poc-backend).

| Home | Results |
| --- | --- |
| ![Home](docs/screenshots/after-desktop-home.png) | ![Results](docs/screenshots/after-desktop-videos.png) |

## Features

- **One search, four sources.** Each source loads on its own, so a slow or failing source never blocks the rest.
- **Overview and focused views.** "All" shows the top results per source; each source tab shows the full list with **Load more** pagination.
- **Sort and filter.** Sort videos by best match, most viewed or newest, and papers by best match, most cited or newest. You can also filter loaded results by keyword.
- **Save for later.** Bookmark any result. Saved items stay in this browser (localStorage) and open in a side panel with type filters, remove, and clear all.
- **Recent searches and suggestions** on the home screen.
- **Shareable URLs.** `?q=…&type=papers` deep-links to a search, and back/forward work.
- **Honest states.** You see loading skeletons, empty states, and specific errors with **Try again** (missing API key, provider quota, network failure, timeout). There is also a notice when the free-tier server is waking up.
- **Responsive and accessible.** Layouts adapt to phone, tablet and desktop. Tabs support arrow keys, the saved panel uses a native `<dialog>` (focus trap, Esc), the page has a skip link, every input is labelled, live regions announce results, and the app respects `prefers-reduced-motion`. Press `/` to focus search.

## Tech stack

Create React App (React 18, JavaScript), plain CSS with design tokens, `react-icons`, and self-hosted Inter and Newsreader fonts (`@fontsource-variable`).
The app uses no UI framework and no HTTP library: requests go through `fetch` with timeouts and cancellation.

```
src/
  api/          client.js (fetch, timeouts, error codes) · sources.js (one definition per source)
  hooks/        useResourceSearch (per-source state machine) · useLibrary · useUrlState · useLocalStorage · useElapsed
  components/   Header, SearchBar, SourceTabs, Overview, SourcePanel, Landing, SavedDrawer, Toast, States, cards/
  styles/       tokens.css (design system) · base.css · components.css
  utils/        format.js · errors.js
  __tests__/    Jest + Testing Library
e2e/            Playwright specs, API fixtures, static server for the production build
```

## Getting started

```bash
npm install
```

```bash
npm start
```

The app talks to the deployed API by default. To use a local backend, create `.env.local`:

```bash
REACT_APP_API_BASE_URL=http://localhost:3000
```

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `REACT_APP_API_BASE_URL` | No | `https://poc-backend-waps.onrender.com` | Base URL of the Resource Search API |

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Development server |
| `npm run build` | Production build (Vercel runs this) |
| `npm run lint` | ESLint, zero warnings allowed (Vercel's `CI=true` build fails on warnings) |
| `npm run test:ci` | Unit and integration tests (Jest + Testing Library) |
| `npm run test:e2e` | Builds, then runs Playwright on desktop and mobile with a mocked API |

Run the full-stack check against a real backend:

```bash
REACT_APP_API_BASE_URL=http://localhost:4000 npx react-scripts build
```

```bash
E2E_BACKEND_URL=http://localhost:4000 npx playwright test integration --trace off
```

## Deployment

Vercel deploys this repository with its automatic Create React App detection: build `npm run build`, output `build/`. The repository has no `vercel.json` and needs none.
Set `REACT_APP_API_BASE_URL` in the Vercel project only to point at a different API.

See [`docs/ENHANCEMENT_REPORT.md`](docs/ENHANCEMENT_REPORT.md) for the audit, the before/after comparison and the changelog.
