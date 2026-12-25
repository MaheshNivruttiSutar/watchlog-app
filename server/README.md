# WatchLog API (Stage 10)

Express server for session-based auth with **HttpOnly** cookies.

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

## Run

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
| GET | `/health` | Liveness |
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
