# WatchLog — Stage 11

Stage 10 built the **Express auth API** and made login/signup work **locally** (Vite/Webpack proxy → `localhost:3002` → MongoDB). Stage 11 makes that API usable from the **deployed UI** (Vercel) by hosting Express on **Render**.

This document is the **stage plan**. Implementation steps will be filled in when we execute them — do not treat the “Implementation (TBD)” section as done work.

Watchlist data stays **unchanged**: still browser `localStorage`. Stage 11 is about **where the auth API runs** and **how the frontend reaches it**, not about new product features.

---

## Problem Stage 10 left open

| Environment | UI | API (`server/`) | Signup / login |
|-------------|----|-----------------|----------------|
| Local | Vite `5173` (or MF remote) | Express on `3002` via dev proxy | Works |
| Production today | Vercel static site | **Not deployed** | Fails: `Could not reach the server` |

On Vercel, `fetch('/api/auth/...')` hits the **same origin** as the SPA. There is no Express process and no Vite proxy in production, so `/api/auth/register` returns **404**. MongoDB env vars and Atlas IP allowlists on the **frontend** project do not start the API.

---

## Before vs after (intended)

| Topic | Stage 10 (today) | Stage 11 (goal) |
|-------|------------------|-----------------|
| API host | Laptop only (`npm run dev:server`) | **Render** web service running `server/` |
| Frontend → API | Same-origin `/api` via **dev proxy only** | Production UI talks to the **Render URL** (exact wiring TBD) |
| API env | `server/.env` locally | Render env: `MONGODB_URI`, `SESSION_SECRET`, `CLIENT_ORIGIN`, `NODE_ENV`, etc. |
| CORS / cookies | `CLIENT_ORIGIN` ≈ `http://localhost:5173` | `CLIENT_ORIGIN` must allow the **Vercel** origin; cookie `secure` / `sameSite` may need production tuning |
| Atlas network | Dev machine IP (or temporary `0.0.0.0/0`) | Allow **Render egress** (or Atlas-safe access pattern) |

---

## Architecture (target)

```
Browser (https://watchlog-app.vercel.app)
  fetch(…/api/auth/…)   ← base URL strategy TBD in implementation
       │
       ▼
Express on Render (https://<service>.onrender.com)
  CORS + credentials for CLIENT_ORIGIN (= Vercel URL)
  express-session cookie (HttpOnly; secure in production)
  /health, /api/auth/register | login | me | logout
       │
       ▼
MongoDB Atlas
  database: watchlog
  collection: users
```

Local development should keep working: Vite/Webpack proxy → local Express remains the Stage 10 path unless we deliberately change it.

---

## Scope for this stage

**In scope (when we implement):**

- Deploy `server/` as a Render **Web Service**
- Configure Render environment variables from `server/.env.example` / Stage 10 docs
- Point the production React app at the Render API (approach TBD: env-based API base URL, reverse proxy, or similar)
- Confirm `CLIENT_ORIGIN`, CORS, and session cookies work across Vercel ↔ Render (or document known limits)
- Smoke-check: `/health`, register, login, `/me`, logout from the live UI
- Document runbooks in this file and/or `server/README.md`

**Out of scope (unless we explicitly expand later):**

- Moving watchlist data to MongoDB
- Replacing Vercel for the frontend
- Celigo-style `env.yaml` / org deploy pipelines
- Full Module Federation production hosting on Render

---

## Implementation (TBD)

Details will be written here once we choose the exact approach. Expected decision points:

1. **Render service setup** — root directory (`server/`), build/start commands, Node version, free vs paid instance
2. **How the browser finds the API** — e.g. `VITE_API_BASE_URL` (or similar) vs same-origin rewrite on Vercel
3. **Cookies across origins** — same-site vs cross-site (`sameSite`, `secure`, CORS `credentials`)
4. **Secrets** — `SESSION_SECRET`, `MONGODB_URI` only on Render (never in the client bundle)
5. **Verification checklist** — curl against Render + signup on Vercel

> Stop here until implementation is requested. Scaffold only: this markdown + `stage-11` branch.

---

## Starting point (already in the repo from Stage 10)

| Path | Role |
|------|------|
| `server/` | Express app, Mongo users, session auth |
| `server/README.md` | Local setup, ports, curl smoke |
| `src/api/auth.ts` | Client fetch to `/api/auth` (relative today) |
| `vite.config.ts` / `webpack/devApiProxy.cjs` | Dev-only `/api` proxy → `localhost:3002` |
| Vercel | Hosts the Vite **static** build only |

---

## Success criteria (draft)

When Stage 11 is done:

1. `GET https://<render-host>/health` returns `{ ok: true }`
2. Signup / login from `https://watchlog-app.vercel.app` succeeds without “Could not reach the server”
3. Session cookie is set and `GET /api/auth/me` returns the logged-in user after refresh
4. Local `npm run dev` + `npm run dev:server` still work as in Stage 10
5. This file documents the real Render URL pattern, env vars, and how to redeploy

---

## Commands (local reminder — unchanged until we implement)

```bash
# UI
npm run dev

# API
npm run dev:server
# or: cd server && npm run dev
```

Production / Render commands will be added in the implementation pass.
