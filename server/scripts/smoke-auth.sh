#!/usr/bin/env bash
set -euo pipefail

PORT="${PORT:-3002}"
BASE="http://localhost:${PORT}"
COOKIE_JAR="${TMPDIR:-/tmp}/watchlog-smoke-cookies.txt"

echo "logName=smokeAuthStart, baseUrl=${BASE}"

health="$(curl -sf "${BASE}/health")"
if [[ "${health}" != *'"ok":true'* ]]; then
  echo "logName=smokeAuthFailed, step=health, response=${health}"
  exit 1
fi
echo "logName=smokeAuthHealthOk"

login_status="$(curl -s -o /tmp/watchlog-smoke-login.json -w '%{http_code}' -c "${COOKIE_JAR}" \
  -X POST "${BASE}/api/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"arjunsharma@demo.com","password":"123"}')"
if [[ "${login_status}" != "200" ]]; then
  echo "logName=smokeAuthFailed, step=login, httpStatus=${login_status}"
  cat /tmp/watchlog-smoke-login.json
  exit 1
fi
echo "logName=smokeAuthLoginOk"

me_status="$(curl -s -o /tmp/watchlog-smoke-me.json -w '%{http_code}' -b "${COOKIE_JAR}" "${BASE}/api/auth/me")"
if [[ "${me_status}" != "200" ]]; then
  echo "logName=smokeAuthFailed, step=me, httpStatus=${me_status}"
  cat /tmp/watchlog-smoke-me.json
  exit 1
fi
echo "logName=smokeAuthMeOk, body=$(cat /tmp/watchlog-smoke-me.json)"

logout_status="$(curl -s -o /dev/null -w '%{http_code}' -b "${COOKIE_JAR}" -X POST "${BASE}/api/auth/logout")"
if [[ "${logout_status}" != "204" ]]; then
  echo "logName=smokeAuthFailed, step=logout, httpStatus=${logout_status}"
  exit 1
fi
echo "logName=smokeAuthLogoutOk"

me_after="$(curl -s -o /dev/null -w '%{http_code}' -b "${COOKIE_JAR}" "${BASE}/api/auth/me")"
if [[ "${me_after}" != "401" ]]; then
  echo "logName=smokeAuthFailed, step=meAfterLogout, httpStatus=${me_after}"
  exit 1
fi
echo "logName=smokeAuthComplete"
