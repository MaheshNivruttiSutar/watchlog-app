# WatchLog — Stage 11

Stage 10 built the **Express auth API** and made login/signup work **locally** (Vite/Webpack proxy → `localhost:3002` → MongoDB). Stage 11 makes that API usable from the **deployed UI** (Vercel) by hosting Express on **Render** and fronting it with a **same-origin Vercel rewrite**.

Watchlist data stays **unchanged**: still browser `localStorage`. Stage 11 is about **where the auth API runs** and **how the frontend reaches it**.

---

## Problem Stage 10 left open

| Environment | UI | API (`server/`) | Signup / login |
|-------------|----|-----------------|----------------|
| Local | Vite `5173` (or MF remote) | Express on `3002` via dev proxy | Works |
| Production (before Stage 11) | Vercel static site | **Not deployed** | Fails: `Could not reach the server` |

On Vercel, `fetch('/api/auth/...')` hit the SPA origin. With no Express and no Vite proxy, `/api/auth/register` returned **404**. MongoDB env vars on the **frontend** project do not start the API.

---

## Before vs after

| Topic | Stage 10 | Stage 11 |
|-------|----------|----------|
| API host | Laptop only (`npm run dev:server`) | **Render** web service (`server/`) |
| Frontend → API (prod) | Relative `/api` → 404 on Vercel | Relative `/api` → **Vercel rewrite** → Render |
| Frontend → API (local) | Vite/Webpack proxy → `3002` | **Unchanged** |
| API env | `server/.env` locally | Render dashboard env |
| Cookies | `SameSite=Lax` + local HTTP | Same; `Secure` when `NODE_ENV=production`; `trust proxy` on Render |
| Atlas | Dev machine IP | Allow Render egress (often `0.0.0.0/0` on free tier) |

---

## Architecture

```
Browser (https://watchlog-app.vercel.app)
  fetch('/api/auth/…', { credentials: 'include' })
       │
       ▼
Vercel rewrite (same origin)
  /api/*  → https://YOUR-SERVICE.onrender.com/api/*
  /health → https://YOUR-SERVICE.onrender.com/health
       │
       ▼
Express on Render
  trust proxy + session (HttpOnly cookie watchlog.sid)
  CORS + credentials for CLIENT_ORIGIN (= Vercel URL)
  /health, /api/auth/register | login | me | logout
       │
       ▼
MongoDB Atlas (watchlog.users)
```

**Why rewrite instead of calling Render from the browser?**  
Cross-site cookies need `SameSite=None` and fight browser third-party cookie rules. With a rewrite, the browser thinks the API is on `vercel.app` — first-party cookie, same mental model as the local Vite proxy.

**Optional escape hatch:** set `VITE_API_BASE_URL` to the Render origin only if you deliberately bypass the rewrite (cross-origin). Leave it **unset** for local + Vercel rewrite.

---

## Code changes (what and why)

| Change | Why |
|--------|-----|
| `app.set('trust proxy', 1)` + session `proxy: true` | Render terminates TLS; without trust proxy, `Secure` cookies may not stick |
| `VITE_API_BASE_URL` → `AUTH_BASE` in `src/api/auth.ts` | Env-based API origin; empty default keeps `/api/auth` |
| `vercel.json` rewrites | Production same-origin proxy to Render |
| `render.yaml` | Documents Render root dir, build/start, health path |
| Docs / `.env.example` | Exact env tables and deploy steps |

Local Vite (`vite.config.ts`) and Webpack (`webpack/devApiProxy.cjs`) proxies are **unchanged**.

---

## Environment variables

### Render (API) — secrets live here

| Variable | Required | Notes |
|----------|----------|--------|
| `NODE_ENV` | yes | `production` |
| `SESSION_SECRET` | yes | Long random string (not the local placeholder) |
| `MONGODB_URI` | yes | Atlas SRV URI |
| `MONGODB_DB_NAME` | no | Default `watchlog` |
| `CLIENT_ORIGIN` | yes in prod | `https://watchlog-app.vercel.app` (no trailing slash) |
| `PORT` | no | Render injects this — do not hardcode |
| `MONGODB_TLS_INSECURE` | no | Must stay unset / false in production |

### Vercel (UI)

| Variable | Required | Notes |
|----------|----------|--------|
| `VITE_TMDB_API_KEY` | as today | Client-visible |
| `VITE_API_BASE_URL` | **leave unset** with rewrite | Empty → relative `/api/auth` |
| `SESSION_SECRET` / `MONGODB_URI` | **do not set** | Useless on a static SPA; risk of confusion |

The Render hostname goes in `vercel.json` (or Vercel dashboard rewrites). It is not a Mongo secret.

### Atlas

Allow Render to reach the cluster. Free Render egress IPs are not fixed; Atlas **Network Access** `0.0.0.0/0` is common for demos. Tighter lists need static outbound IPs (paid networking).

---

## Render service settings

| Setting | Value |
|---------|--------|
| Root Directory | `server` |
| Build Command | `npm install` |
| Start Command | `npm start` (`tsx src/index.ts`) |
| Health Check Path | `/health` |

`npm run build` exists as a **no-op** so Render’s default “run build after install” succeeds. Runtime uses **tsx** (no compile emit). **`tsx` must be in `dependencies`**, not `devDependencies` — otherwise production install skips it and `npm start` fails with `tsx: not found` (exit 127). Do **not** run `tsc` on Render for the same reason (`typescript` / `@types/*` are omitted). Run `npm run type-check` locally instead.

Blueprint: [`render.yaml`](render.yaml). Still set `MONGODB_URI` and `CLIENT_ORIGIN` in the dashboard (`sync: false`).

---

## Step-by-step deployment

1. Push this branch (`stage-11`) so Render/Vercel can build from git.
2. **Render:** New Web Service → connect the repo → Root Directory `server` → Build `npm install` → Start `npm start` → set the Render env table → deploy. Or apply `render.yaml` as a Blueprint and fill synced secrets.
3. Confirm health:
   ```bash
   curl https://YOUR-SERVICE.onrender.com/health
   # → {"ok":true}
   ```
4. Replace `YOUR-SERVICE` in [`vercel.json`](vercel.json) with the real Render hostname; commit and redeploy Vercel (or configure the same rewrite in the Vercel dashboard).
5. Confirm health **through** Vercel (same-origin path):
   ```bash
   curl https://watchlog-app.vercel.app/health
   # → {"ok":true}
   ```
6. Atlas Network Access allows Render connectivity.
7. On the live UI: signup → login → refresh (session via `/me`) → open a protected route (`/add`) → logout.
8. Local: `npm run dev` + `npm run dev:server` with **no** `VITE_API_BASE_URL` still works.

---

## Verification checklist

- [ ] Local: login / signup / logout / protected routes unchanged
- [ ] Render: `GET /health` → `{ ok: true }`
- [ ] Render: smoke register/login (curl with cookie jar) against the Render URL
- [ ] Vercel: `GET /health` proxies to Render
- [ ] Vercel UI: signup, login, refresh keeps session, logout clears it
- [ ] DevTools: `/api/auth/*` requests are on the **vercel.app** origin; cookie `watchlog.sid` is HttpOnly
- [ ] No `SESSION_SECRET` / `MONGODB_URI` in git or in `VITE_*` client env

---

## Known limits

| Limit | Notes |
|-------|--------|
| Free Render cold start | First request after idle can take ~30–60s; may look like a network error — retry or use always-on |
| MemoryStore sessions | Lost on process restart; not shared across instances — OK for one free web service |
| `vercel.json` placeholder | Must replace `YOUR-SERVICE` before production auth works through Vercel |

---

## Local commands (unchanged)

```bash
npm run dev          # UI — proxies /api → localhost:3002
npm run dev:server   # API
```

```bash
cd server && npm run test:smoke
```
