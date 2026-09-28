# WatchLog API (Stage 10)

Express server for session-based auth with **HttpOnly** cookies.

## Setup

```bash
cd server
cp .env.example .env
# Edit .env — set SESSION_SECRET to a long random string
npm install
```

## Run

```bash
npm run dev
# Listens on http://localhost:3001 (or PORT from .env)
```

From the repo root:

```bash
npm run dev:server
```

## Verify auth (curl)

```bash
curl -i -c /tmp/watchlog-cookies.txt -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"arjunsharma@demo.com","password":"123"}'

curl -b /tmp/watchlog-cookies.txt http://localhost:3001/api/auth/me

curl -b /tmp/watchlog-cookies.txt -X POST http://localhost:3001/api/auth/logout
```

Demo users use password `123` (same emails as the former client seed).

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Liveness |
| POST | `/api/auth/login` | JSON `{ email, password }` → sets session cookie |
| GET | `/api/auth/me` | Current user or 401 |
| POST | `/api/auth/logout` | Clears session |

## Environment

| Variable | Required | Default |
|----------|----------|---------|
| `SESSION_SECRET` | yes | — |
| `PORT` | no | `3001` |
| `CLIENT_ORIGIN` | no | `http://localhost:5173` |
| `NODE_ENV` | no | `development` |

Config is loaded in `src/config.ts` (also reads repo root `.env` if present).
