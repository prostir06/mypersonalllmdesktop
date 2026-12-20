# ============================================================
# Multi-stage Dockerfile for BACKEND
# deps installs the full tree.
# build generates Prisma Client and compiles TypeScript (dev image target: keeps devDependencies).
# production installs runtime deps only and copies dist/.
# ============================================================

# --- Stage 1: Dependencies + Prisma Client ---
FROM node:24-alpine AS deps

WORKDIR /app

RUN apk add --no-cache python3 make g++ openssl

COPY package*.json ./
RUN npm ci

# --- Stage 2: Compile (also the dev compose target) ---
FROM node:24-alpine AS build

WORKDIR /app

RUN apk upgrade --no-cache && apk add --no-cache openssl su-exec

COPY --from=deps /app/node_modules ./node_modules
COPY package.json tsconfig.json ./
COPY prisma ./prisma
COPY src ./src
COPY docker-entrypoint.sh ./docker-entrypoint.sh
# generate після COPY src: output лежить у src/generated і інакше затреться
ENV DATABASE_URL="postgresql://postgres:password@localhost:5432/llm_assistant"
RUN chmod +x /app/docker-entrypoint.sh \
  && npx prisma generate --config prisma/prisma.config.ts \
  && npm run build \
  && addgroup -S appgroup && adduser -S -h /home/appuser appuser -G appgroup \
  && mkdir -p /home/appuser /app/logs /app/uploads/chat-temp \
  && chown -R appuser:appgroup /home/appuser /app

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD node -e "const req=require('http').get('http://127.0.0.1:'+(process.env.PORT||5000)+'/api/health',(r)=>process.exit(r.statusCode===200?0:1));req.on('error',()=>process.exit(1));req.setTimeout(8000,()=>{req.destroy();process.exit(1);});"

ENTRYPOINT ["/bin/sh", "/app/docker-entrypoint.sh"]

# --- Stage 3: Production runtime without devDependencies ---
FROM node:24-alpine AS production

WORKDIR /app

ARG APK_CACHE_BUST=1
RUN apk upgrade --no-cache && apk add --no-cache openssl su-exec

COPY package*.json ./
# prisma CLI stays available for `migrate deploy` via ./node_modules/.bin/prisma;
# remove npm/corepack after install so the production runtime ships no package manager or bundled npm CVEs.
RUN npm ci --omit=dev \
  && PRISMA_VERSION="$(node -p "require('./package-lock.json').packages['node_modules/prisma'].version")" \
  && npm install --no-save --omit=dev "prisma@${PRISMA_VERSION}" \
  && rm -rf node_modules/typescript node_modules/.bin/tsc node_modules/.bin/tsserver \
  && npm cache clean --force \
  && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
            /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /root/.npm

COPY --from=build /app/dist ./dist
COPY prisma ./prisma
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh \
  && addgroup -S appgroup && adduser -S -h /home/appuser appuser -G appgroup \
  && mkdir -p /home/appuser /app/logs /app/uploads/chat-temp \
  && chown -R appuser:appgroup /home/appuser /app

USER root

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD node -e "const req=require('http').get('http://127.0.0.1:'+(process.env.PORT||5000)+'/api/health',(r)=>process.exit(r.statusCode===200?0:1));req.on('error',()=>process.exit(1));req.setTimeout(8000,()=>{req.destroy();process.exit(1);});"

ENTRYPOINT ["/bin/sh", "/app/docker-entrypoint.sh"]
