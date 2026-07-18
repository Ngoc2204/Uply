# Uply

Uply is a multi-tenant website and API monitoring platform for agencies. It schedules HTTP checks, detects incidents after configurable failure thresholds, notifies teams, and exposes isolated client dashboards.

## Status

Foundation is in place:

- Next.js 16 App Router web application with a GSAP-powered landing page.
- NestJS 11 REST API with `/api/v1` prefix, strict validation, CORS, and liveness endpoint.
- NestJS standalone worker process ready for BullMQ processors.
- pnpm workspace and Turborepo task orchestration.
- PostgreSQL 18, Redis 8, and Mailpit local services through Docker Compose.

Product scope and implementation roadmap are documented in [project.md](./project.md).

## Architecture

```text
Browser → Next.js Web → NestJS API → PostgreSQL
                              │
                              └→ Redis/BullMQ → Worker → Website/API
```

## Requirements

- Node.js 24 LTS
- pnpm 11 through Corepack
- Docker Desktop with Docker Compose

## Getting started

```bash
corepack enable
pnpm install
copy .env.example .env
docker compose up -d
pnpm dev
```

Local endpoints:

- Web: `http://localhost:3000`
- API liveness: `http://localhost:4000/api/v1/health/live`
- Mailpit: `http://localhost:8025`

## Quality checks

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

## Workspace layout

```text
apps/web       Next.js interface
apps/api       NestJS REST API
apps/worker    NestJS background worker
packages/      Shared packages added as domains are implemented
```

## Current limitation

Docker is required to run PostgreSQL, Redis, and Mailpit. The applications can be built without Docker, but database and queue readiness checks will be added with the persistence layer in the next phase.
