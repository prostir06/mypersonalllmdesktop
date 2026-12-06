#!/bin/sh
set -e

# Fail closed in production: no placeholder secrets, no ts-node fallback.
if [ "${NODE_ENV}" = "production" ]; then
  case "${JWT_SECRET}" in
    ""|"change_me"|"change_this_secret_in_production"|"your_jwt_secret_key_change_this_in_production")
      echo "FATAL: JWT_SECRET must be set to a strong non-default value in production" >&2
      exit 1
      ;;
  esac
  if [ "${#JWT_SECRET}" -lt 32 ]; then
    echo "FATAL: JWT_SECRET must be at least 32 characters in production" >&2
    exit 1
  fi
  case "${DB_PASSWORD}" in
    ""|"password"|"change_me")
      echo "FATAL: DB_PASSWORD must be set to a strong non-default value in production" >&2
      exit 1
      ;;
  esac
  case "${ENCRYPTION_KEY}" in
    ""|"change_me"|"000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f")
      echo "FATAL: ENCRYPTION_KEY must be set to a strong non-default value in production (32-byte base64 or 64 hex chars)" >&2
      exit 1
      ;;
  esac
  if [ "${#ENCRYPTION_KEY}" -lt 32 ]; then
    echo "FATAL: ENCRYPTION_KEY must be at least 32 characters in production" >&2
    exit 1
  fi
  if [ -z "${CORS_ORIGIN}" ]; then
    echo "FATAL: CORS_ORIGIN must be set in production" >&2
    exit 1
  fi
  if [ ! -f dist/server.js ]; then
    echo "FATAL: dist/server.js missing; production refuses ts-node bind-mount fallback" >&2
    exit 1
  fi
fi

# Named volumes / bind mounts may be root-owned; ensure appuser has a writable HOME and uploads+logs.
mkdir -p /home/appuser /app/logs /app/uploads/chat-temp
if [ "$(id -u)" = "0" ]; then
  chown -R appuser:appgroup /home/appuser /app/logs /app/uploads || true
fi

run_step_as_app() {
  if [ "$(id -u)" = "0" ] && command -v su-exec >/dev/null 2>&1; then
    HOME=/home/appuser su-exec appuser "$@"
  else
    "$@"
  fi
}

exec_as_app() {
  if [ "$(id -u)" = "0" ] && command -v su-exec >/dev/null 2>&1; then
    export HOME=/home/appuser
    exec su-exec appuser "$@"
  fi
  exec "$@"
}

# Prisma Client is generated in the image build. Fresh dev bind-mounts generate locally if missing.
if [ "${NODE_ENV}" != "production" ] && [ -d prisma ] && [ ! -d src/generated/prisma ]; then
  echo "Generating Prisma Client for fresh dev bind-mount..."
  if run_step_as_app test -w src; then
    run_step_as_app ./node_modules/.bin/prisma generate --config prisma/prisma.config.ts
  elif [ "$(id -u)" = "0" ] && command -v su-exec >/dev/null 2>&1 && command -v stat >/dev/null 2>&1; then
    HOME=/tmp su-exec "$(stat -c '%u:%g' src)" ./node_modules/.bin/prisma generate --config prisma/prisma.config.ts
  else
    ./node_modules/.bin/prisma generate --config prisma/prisma.config.ts
  fi
fi

echo "Waiting for database and applying Prisma migrations..."
attempt=1
max_attempts=15
until run_step_as_app ./node_modules/.bin/prisma migrate deploy --config prisma/prisma.config.ts; do
  if [ "${attempt}" -ge "${max_attempts}" ]; then
    echo "FATAL: Prisma migrate deploy failed after ${max_attempts} attempts" >&2
    exit 1
  fi
  echo "Prisma migrate deploy attempt ${attempt}/${max_attempts} failed; retrying in 2s..." >&2
  attempt=$((attempt + 1))
  sleep 2
done

run_dev_rebuild() {
  if run_step_as_app test -w dist; then
    run_step_as_app npm run build
  elif [ "$(id -u)" = "0" ] && command -v su-exec >/dev/null 2>&1 && command -v stat >/dev/null 2>&1; then
    HOME=/tmp su-exec "$(stat -c '%u:%g' dist)" npm run build
  else
    npm run build
  fi
}

if [ "${NODE_ENV}" != "production" ] && [ -d src ] && [ -f dist/server.js ]; then
  if find src -name '*.ts' -type f -newer dist/server.js | grep -q .; then
    echo "WARNING: src is newer than dist/server.js; rebuilding backend..."
    if ! run_dev_rebuild; then
      echo "FATAL: backend rebuild failed; refusing to start stale dist/server.js" >&2
      exit 1
    fi
  fi
fi

if [ -f dist/server.js ]; then
  echo "Starting backend from dist/..."
  exec_as_app node dist/server.js
fi

echo "Starting backend via ts-node (dev bind-mount fallback)..."
exec_as_app node -r ts-node/register src/server.ts
