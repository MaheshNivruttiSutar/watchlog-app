# WatchLog — Personal Movie & Book Watchlist

React multi-page app (Vite + TypeScript) with an **Express auth API**, **MongoDB** users, and **HttpOnly session cookies**. Search Open Library / TMDB, save a watchlist, and track progress on a dashboard.

| Surface | URL |
|---------|-----|
| Live app | https://watchlog-app.vercel.app |
| API health | https://watchlog-app.onrender.com/health |
| Repo | https://github.com/MaheshNivruttiSutar/watchlog-app |

**Auth (production):** the browser calls same-origin `/api/*` on Vercel; `vercel.json` rewrites those requests to the Render API so session cookies stay first-party. Locally, Vite (and Webpack MF) proxy `/api` → Express on port **3002**.

Watchlist items still live in the browser (`localStorage`). Auth is server-side.

## Features

- **Dashboard** (`/`) — stats, completion rate, recently added items
- **Search** (`/add`) — popular titles + search; **login required**
- **Watchlist** (`/watchlist`) — filter by type and status
- **Item detail** (`/items/:id`) — status, rating, remove
- **Sign up** (`/signup`) / **Log in** (`/login`) — Express + MongoDB + session cookie
- **Theme toggle** — light / dark via sidebar
- **i18n** — English / Hindi
- **404 page** — unknown routes

## Architecture (short)

```
Local:     Browser → Vite proxy /api → Express :3002 → MongoDB Atlas
Production: Browser → Vercel /api rewrite → Render Express → MongoDB Atlas
```

Stage write-ups: [STAGE-10.md](STAGE-10.md) (auth API), [STAGE-11.md](STAGE-11.md) (Render + Vercel rewrite).

## Setup

```bash
# UI
npm install
cp .env.example .env          # TMDB key for movie search

# API
cd server
npm install
cp .env.example .env          # SESSION_SECRET + MONGODB_URI
cd ..
```

You need **two processes** for login/signup locally: the Vite app and the Express server.

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Start the React app (Vite); proxies `/api` → `:3002` |
| `npm run dev:server` | Start the Express auth API (`server/`) |
| `npm run dev:remote` | Module Federation remote on port 3001 |
| `npm run dev:host` | Host shell on port 3000 (requires the remote) |
| `npm run build` | Build the React app for production (`dist/`) |
| `npm run build:remote` | Build the Module Federation remote (`dist-remote/`) |
| `npm run build:host` | Build the host shell (`host-shell/dist/`) |
| `npm run analyze:mf` | Analyzer reports for host + remote, then singleton check |
| `npm run build:lib` | Compile the data layer for Node (`lib/`) |
| `npm run preview` | Preview the production app build |
| `npm run type-check` | Typecheck with TypeScript (`tsc --noEmit`) |
| `npm test` | Unit tests (mocked APIs, offline) |
| `npm run test:watch` | Vitest in watch mode |
| `npm run test:coverage` | Run the suite and enforce 80% coverage thresholds |
| `npm run test:live` | Live API smoke test (Open Library + TMDB) |

Server-only: `cd server && npm test`, `npm run test:smoke`, `npm run check:mongo`. See [server/README.md](server/README.md).

## Environment variables

### UI (repo root `.env`)

Book search works without setup. For movies:

1. Get a free API key from [TMDB](https://www.themoviedb.org/settings/api)
2. Copy `.env.example` to `.env`:

```env
TMDB_API_KEY=your_key_here
VITE_TMDB_API_KEY=your_key_here
```

Optional: `VITE_API_BASE_URL` — leave **unset** for same-origin `/api` (local proxy + Vercel rewrite).

> `VITE_*` vars are bundled for the browser. Never put `SESSION_SECRET` or `MONGODB_URI` in `VITE_*`.

### API (`server/.env`)

| Variable | Required | Notes |
|----------|----------|--------|
| `SESSION_SECRET` | yes | Session signing secret |
| `MONGODB_URI` | yes | Atlas connection string |
| `MONGODB_DB_NAME` | no | Default `watchlog` |
| `PORT` | no | Default `3002` (Render injects `PORT` in production) |
| `CLIENT_ORIGIN` | no | Default `http://localhost:5173`; production: `https://watchlog-app.vercel.app` |
| `NODE_ENV` | no | `production` enables secure cookies |

## Demo login

With the API running, demo users are upserted into MongoDB on startup (password **`123`**):

| Email | Password |
|-------|----------|
| `arjunsharma@demo.com` | `123` |
| `snehapatel@demo.com` | `123` |
| `ravikumar@demo.com` | `123` |
| `priyasingh@demo.com` | `123` |
| `karanmehta@demo.com` | `123` |

Or create an account on `/signup`. Passwords are **bcrypt-hashed on the server**; the browser only keeps a public profile. Session id lives in the HttpOnly cookie `watchlog.sid`.

After login/signup you are sent to `/add` (Search). Visiting Search while logged out redirects to `/login`.

## Run locally

```bash
# Terminal 1 — API
npm run dev:server

# Terminal 2 — UI
npm run dev
```

Open the URL shown by Vite (usually `http://localhost:5173`).

Health check: `curl http://localhost:3002/health` → `{"ok":true}`.

## Production deploy (Stage 11)

| Piece | Host | Role |
|-------|------|------|
| SPA | **Vercel** | Static UI + rewrite `/api/*` and `/health` → Render |
| API | **Render** | Express (`server/`), Root Directory `server`, Start `npm start` |
| Data | **MongoDB Atlas** | `users` collection |

Set secrets on **Render only** (`SESSION_SECRET`, `MONGODB_URI`, `CLIENT_ORIGIN`, `NODE_ENV=production`). Leave `VITE_API_BASE_URL` unset on Vercel. Details: [STAGE-11.md](STAGE-11.md), [server/README.md](server/README.md).

## Run as a Module Federation remote

```bash
npm run dev:remote
```

Open `http://localhost:3001`. Federation container: `http://localhost:3001/remoteEntry.js` (`watchlog` → `./WatchLogApp`). Keep the API on **3002** so the webpack `/api` proxy works.

```bash
npm run dev:host   # after npm install in host-shell/
```

Open `http://localhost:3000`. Singletons: `webpack/sharedSingletons.cjs`. Bundle notes: [docs/STAGE-8-BUNDLE-ANALYSIS.md](docs/STAGE-8-BUNDLE-ANALYSIS.md).

### Routes

| Path | Page | Auth |
|------|------|------|
| `/` | Dashboard | Public |
| `/watchlist` | Watchlist list + filters | Public |
| `/items/:id` | Item detail | Public |
| `/add` | Search / add | Protected |
| `/login` | Log in | Public |
| `/signup` | Sign up | Public |
| `*` | Not found | Public |

## Live API test (local)

Hits real book + movie APIs (not mocked):

```bash
npm run test:live
```

Script: `scripts/test-search.mjs`.

## Automated testing

```bash
npm test
npm run test:coverage
```

Auth HTTP is mocked with MSW in UI tests. Server unit tests: `cd server && npm test`.

## Project structure

| Area | Purpose |
|------|---------|
| `src/pages/` | Route screens (including Signup / Login) |
| `src/components/` | Reusable UI, `ProtectedRoute` |
| `src/context/` | Auth (session via API), watchlist, theme |
| `src/api/auth.ts` | `fetch` wrappers for `/api/auth/*` |
| `src/api/` + `src/hooks/` | External search / popular APIs |
| `server/` | Express auth API, MongoDB users, sessions |
| `vercel.json` | Production rewrites to Render |
| `render.yaml` | Render Blueprint for the API |
| `src/types/` + `src/utils/` | Data shapes and pure helpers |

Full folder tree and data flow: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** (may still describe older auth in places — prefer STAGE-10/11 for auth).
