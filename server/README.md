# WatchLog API (Stage 10 + Stage 11)

Express server for session-based auth with **HttpOnly** cookies.

- **Local:** run on port `3002` (default); Vite/Webpack proxy `/api` here.
- **Production:** deploy this package on **Render**; Vercel rewrites `/api` and `/health` to the Render URL (same-origin cookies).

## Setup

```bash
cd server
cp .env.example .env
# Edit .env — set SESSION_SECRET and MONGODB_URI (Atlas)
npm install
```

On startup the server connects to MongoDB (`watchlog` database, `users` collection), creates indexes, and upserts demo users with bcrypt password hashes (password `123`).

If the server fails to start with **SSL** or **DNS** errors, run:

```bash
npm run check:mongo
```

Common fixes: re-copy `MONGODB_URI` from Atlas (Connect → Drivers), URL-encode `@` `#` in the DB password, add your IP under Atlas **Network Access**, use `PORT=3002` when webpack remote uses 3001.

## Run (local)

```bash
npm run dev
# Listens on http://localhost:3002 by default (or PORT from .env)
```

From the repo root:

```bash
npm run dev:server
```

## Port

Webpack **remote** uses port **3001**. Set `PORT=3002` in `.env` for this API so both can run together.

On **Render**, do not set `PORT` yourself — the platform injects it. The app already reads `process.env.PORT` in `src/config.ts`.

## Deploy on Render (Stage 11)

| Setting | Value |
|---------|--------|
| Root Directory | `server` |
| Build Command | `npm install` (Render may also run `npm run build` after install) |
| Start Command | `npm start` |
| Health Check Path | `/health` |

`npm run build` is a **no-op** (no `dist/`). Runtime uses **tsx**, which is in **`dependencies`** (not `devDependencies`) so production `npm install` still installs it. Do not run `tsc` on Render: production installs skip `devDependencies` (`typescript`, `@types/*`). Typecheck locally with `npm run type-check`.

Repo Blueprint: [`../render.yaml`](../render.yaml).

### Render environment

| Variable | Required | Notes |
|----------|----------|--------|
| `NODE_ENV` | yes | `production` |
| `SESSION_SECRET` | yes | Long random string |
| `MONGODB_URI` | yes | Atlas URI |
| `CLIENT_ORIGIN` | yes | `https://watchlog-app.vercel.app` (no trailing slash) |
| `MONGODB_DB_NAME` | no | Default `watchlog` |
| `PORT` | no | Set by Render |
| `MONGODB_TLS_INSECURE` | no | Never in production |

After deploy:

```bash
curl https://YOUR-SERVICE.onrender.com/health
# → {"ok":true}
```

Then put that hostname into repo-root [`vercel.json`](../vercel.json) rewrites and redeploy Vercel. Full steps: [`../STAGE-11.md`](../STAGE-11.md).

Production hardening already in `src/index.ts`:

- `trust proxy` (TLS terminated at the load balancer)
- session `proxy: true` with `secure` cookies when `NODE_ENV=production`
- CORS `credentials: true` for `CLIENT_ORIGIN`

## Verify auth

With the server running (`npm run dev`):

```bash
npm run test:smoke
```

Or manually with curl:

```bash
curl -i -c /tmp/watchlog-cookies.txt -X POST http://localhost:3002/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"arjunsharma@demo.com","password":"123"}'

curl -b /tmp/watchlog-cookies.txt http://localhost:3002/api/auth/me

curl -b /tmp/watchlog-cookies.txt -X POST http://localhost:3002/api/auth/logout
```

Demo users use password `123` (same emails as the former client seed).

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Liveness (`{ ok: true }`) — use for Render health checks |
| POST | `/api/auth/register` | JSON `{ email, password, firstName, lastName }` → 201, sets session cookie |
| POST | `/api/auth/login` | JSON `{ email, password }` → sets session cookie |
| GET | `/api/auth/me` | Current user or 401 |
| POST | `/api/auth/logout` | Clears session |

## Environment

| Variable | Required | Default |
|----------|----------|---------|
| `SESSION_SECRET` | yes | — |
| `MONGODB_URI` | yes | — |
| `MONGODB_DB_NAME` | no | `watchlog` |
| `PORT` | no | `3002` (use 3002 when webpack remote uses 3001) |
| `CLIENT_ORIGIN` | no | `http://localhost:5173` |
| `NODE_ENV` | no | `development` |

Config is loaded in `src/config.ts` (also reads repo root `.env` if present).
