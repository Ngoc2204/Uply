# syntax=docker/dockerfile:1.7

FROM node:24.12.0-alpine AS build

RUN corepack enable
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/api/package.json apps/api/package.json
COPY apps/worker/package.json apps/worker/package.json
COPY packages/database/package.json packages/database/package.json
COPY packages/database/prisma.config.ts packages/database/prisma.config.ts
COPY packages/database/prisma packages/database/prisma

RUN pnpm install --frozen-lockfile

COPY . .

RUN pnpm --filter @uply/database generate \
  && pnpm -r build \
  && pnpm store prune

ENV NODE_ENV=production

LABEL org.opencontainers.image.source="https://github.com/Ngoc2204/Uply"
LABEL org.opencontainers.image.description="Uply web, API and worker runtime"

CMD ["pnpm", "--filter", "@uply/web", "start"]
