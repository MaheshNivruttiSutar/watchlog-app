# WatchLog — Stage 10

Stage 10 replaces **fake client-side login** with a small **Express API**, **MongoDB-backed users**, and **session cookies**. The React app (Vite standalone, Module Federation remote, and host shell) still looks like Stage 9 for watchlist, search, and dashboard — only **authentication** moved to the server.

Watchlist data is **unchanged**: still stored in the browser via `localStorage` (`src/query/watchlistApi.ts`). Stage 10 is about **who you are**, not **what you saved**.

---

## Before vs after

| Topic | Stage 9 | Stage 10 |
|-------|---------|----------|
| Users | Seeded into `localStorage` on startup | Stored in MongoDB `users` collection |
| Passwords | Plain text in client storage (demo only) | `bcrypt` hashes on the server only |
| Session | In-memory React state after local lookup | `express-session` + **HttpOnly** cookie `watchlog.sid` |
| Login | Synchronous check against `localStorage` | `POST /api/auth/login` |
| “Am I logged in?” | Read from React context only | `GET /api/auth/me` on app load + context |
| Logout | Clear React state | `POST /api/auth/logout` + destroy session |
| Tests (auth) | No HTTP auth layer | MSW handlers for `/api/auth/*` |

**Removed:** `src/data/localStorage.tsx` and user seeding from `main.tsx`.

**Added:** `server/` package, `src/api/auth.ts`, dev proxies for `/api`.

---

## Architecture (auth path)

```
Browser (5173 Vite, or 3001 MF remote)
  fetch('/api/auth/...', { credentials: 'include' })
       │
       ▼
Dev proxy (same origin as the UI)
  Vite: vite.config.ts → localhost:3002
  Webpack remote/host: webpack/devApiProxy.cjs → localhost:3002
       │
       ▼
Express (server/)  port 3002 by default
  CORS + credentials for CLIENT_ORIGIN
  express-session (cookie: watchlog.sid, httpOnly, sameSite=lax)
  /api/auth/login | /me | /logout
       │
       ▼
MongoDB Atlas (or local)
  database: watchlog (MONGODB_DB_NAME)
  collection: users — unique indexes on email and id
```

The browser never sees the session ID in JavaScript (HttpOnly). React only keeps the **public user profile** (`id`, names, `email`, optional `mobileNumber`).

---

## New package: `server/`

| Path | Role |
|------|------|
| `src/index.ts` | Express app, session middleware, `/health`, mount auth router, connect Mongo, seed demo users |
| `src/config.ts` | Central env loading — required `SESSION_SECRET`, `MONGODB_URI`; defaults for port, DB name, client origin |
| `src/loadEnv.ts` | Loads `server/.env` then repo root `.env` |
| `src/db.ts` | Mongo client, `users` collection, indexes, optional dev TLS bypass |
| `src/mongoUri.ts` | DNS readiness check before connect (clearer Atlas/network errors) |
| `src/users.ts` | Find by email/id, bcrypt verify, `toPublicUser` (no hash in API) |
| `src/demoUsers.ts` | Same five demo emails as before |
| `src/seedDemoUsers.ts` | Upsert demo users with password `123` hashed at startup |
| `src/routes/auth.ts` | Login, me, logout handlers + input validation |
| `scripts/smoke-auth.sh` | Curl-based auth smoke test |
| `scripts/check-mongo.ts` | Diagnose URI / TLS / DNS issues |
| `README.md` | Setup, ports, curl examples |

### API endpoints

| Method | Path | Behavior |
|--------|------|----------|
| GET | `/health` | `{ ok: true }` |
| POST | `/api/auth/login` | Body `{ email, password }` → `{ user }` or 401 |
| GET | `/api/auth/me` | `{ user }` or 401 |
| POST | `/api/auth/logout` | 204, clears cookie |

### Environment (server)

Copy `server/.env.example` → `server/.env`.

| Variable | Required | Notes |
|----------|----------|--------|
| `SESSION_SECRET` | yes | Session signing secret |
| `MONGODB_URI` | yes | Atlas connection string |
| `MONGODB_DB_NAME` | no | Default `watchlog` |
| `PORT` | no | Default **3002** (remote dev server uses **3001**) |
| `CLIENT_ORIGIN` | no | Default `http://localhost:5173` — must match the UI origin for CORS + cookies |
| `MONGODB_TLS_INSECURE` | no | Dev-only if corporate VPN breaks Atlas TLS |
| `NODE_ENV` | no | `production` enables `secure` cookies |

Root `.env.example` also documents `SESSION_SECRET` for convenience; Mongo URI belongs in `server/.env`.

### Demo users

Same emails as earlier stages; password **`123`** for all:

- `arjunsharma@demo.com`
- `snehapatel@demo.com`
- `ravikumar@demo.com`
- `priyasingh@demo.com`
- `karanmehta@demo.com`

On startup, `seedDemoUsers` **upserts** these records so Compass imports without a hash still get a valid `passwordHash`.

### Optional profile field: `mobileNumber`

User documents and API types support an optional `mobileNumber`. It is **not** set by the demo seed; you can add it in MongoDB Compass for experiments. `toPublicUser` includes it in JSON when present; passwords never leave the server.

---

## Frontend changes

### `src/api/auth.ts`

Thin fetch wrapper:

- `getMe()`, `login(email, password)`, `logout()`
- Always uses `credentials: 'include'` so the session cookie is sent
- Returns `PublicUser | null`; throws on unexpected HTTP errors

### `src/context/AuthContext.tsx`

- On mount: calls `getMe()` → sets `currentUser`, then `isLoading: false`
- `login` / `logout` call the API and sync React state
- No password or hash in context — only public fields

### `src/components/ProtectedRoute.tsx`

Waits for the initial `/me` check (`isLoading`) before redirecting to `/login`, so Search does not flash a false redirect.

### `src/pages/LoginPage.tsx`

- Email + password form (async submit)
- Invalid credentials → inline error
- API unreachable → `login.networkError` (EN/HI)
- Submit button shows `login.submitting` while the request runs

### `src/components/Sidebar.tsx`

- **Log out** calls `logout()` (server + clear state) when logged in
- **Log in** link when anonymous

### i18n

New/updated strings in `src/i18n/en.ts` and `hi.ts`: auth labels, login network error, signing-in state.

### Dev proxies (same-origin `/api`)

| UI dev server | Config |
|---------------|--------|
| Vite (`npm run dev`, port 5173) | `vite.config.ts` proxies `/api` → `http://localhost:3002` |
| MF remote (`npm run dev:remote`, port 3001) | `webpack/devApiProxy.cjs` in `webpack/remote.config.cjs` |
| Host shell | `host-shell/webpack.config.cjs` uses the same helper |

`devApiProxy.cjs` reads `PORT` from `server/.env` so proxy target stays in sync with the API.

### Module Federation

`src/remote/WatchLogApp.tsx` no longer duplicates bootstrap logic — it exports `App` plus styles/i18n. Auth works in the remote because webpack devServer proxies `/api` the same way Vite does.

`App.tsx` hides React Query Devtools when bundled with webpack (`WATCHLOG_BUNDLER === 'webpack'`) to avoid duplicate devtools in the host.

---

## What did **not** change

- Open Library / TMDB search and popular titles
- Watchlist CRUD via TanStack Query + **`localStorage`** (`src/utils/watchlistStorage.ts`)
- Module Federation host/remote layout (Stage 8)
- Vitest coverage gates and journey test flow (Stage 9) — login step now hits MSW auth instead of client storage

---

## Commands

From repo root:

```bash
# Terminal 1 — API (needs server/.env with SESSION_SECRET + MONGODB_URI)
npm run dev:server

# Terminal 2 — React (Vite)
npm run dev

# Or MF remote + host (keep API running for login)
npm run dev:remote    # :3001
npm run dev:host      # :3000
```

From `server/`:

```bash
npm run check:mongo   # Atlas / URI / TLS diagnostics
npm run test:smoke    # login → me → logout via curl
npm test              # unit tests (bcrypt + toPublicUser)
```

Full app tests (include MSW auth):

```bash
npm test
npm run test:coverage
npm run type-check
```

---

## Testing updates

### MSW (`src/__tests__/mswServer.ts`)

Default handlers:

- `GET /api/auth/me` → 401 (logged out)
- `POST /api/auth/login` → success for `arjunsharma@demo.com` / `123`
- `POST /api/auth/logout` → 204

Existing Open Library / TMDB stubs remain. Unhandled requests still fail tests.

### Journey test (`src/__tests__/userJourney.test.tsx`)

Still: login → search → add → detail → status → rate. Login now exercises the MSW auth routes instead of `localStorage` users.

### Server tests (`server/src/__tests__/users.test.ts`)

- `verifyPassword` with bcrypt
- `toPublicUser` never exposes `passwordHash`

---

## Port map (local dev)

| Service | Default port |
|---------|----------------|
| Vite app | 5173 |
| MF remote | 3001 |
| Host shell | 3000 |
| WatchLog API | **3002** |

Run the API on 3002 whenever the webpack remote uses 3001.

---

## Operational notes

- **Fail fast:** Missing `SESSION_SECRET` or `MONGODB_URI` exits at startup with `logName=requiredEnvVarMissing`.
- **Stale session:** If `/me` finds a missing user id, the server destroys the session and returns 401.
- **Production:** Set `NODE_ENV=production`, strong `SESSION_SECRET`, HTTPS, and a real `CLIENT_ORIGIN`; cookies use `secure: true` when production is detected.

---

## Suggested follow-ups (not in this stage)

- Persist watchlist per user in MongoDB behind authenticated API routes
- Refresh root `README.md` and `docs/ARCHITECTURE.md` to describe cookie auth instead of `localStorage` login
- Register server env vars in an `env.yaml` if this API is deployed as a Celigo-style service
