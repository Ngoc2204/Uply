# Uply

Uply is a multi-tenant website and API monitoring platform for agencies. It schedules HTTP checks, detects incidents after configurable failure thresholds, notifies teams, and exposes isolated client dashboards.

## Status

Working today (see [task.md](./task.md) for what is still open):

- Compact Next.js 16 interface with landing, registration, login, and authenticated dashboard routes.
- NestJS 11 REST API with registration, login, logout, `GET /auth/me`, strict validation, and liveness.
- Passwords hashed with Argon2id; 15-minute access tokens with rotating refresh tokens in an HttpOnly cookie and reuse detection.
- Role-aware workspaces: every member can read, only `OWNER` and `ADMIN` can change data.
- Monitor state machine that opens an incident after 3 failures and resolves it after 2 successes, with DOWN/RECOVERED emails.
- Outbound requests pinned to validated public IPs on every redirect hop (SSRF and DNS-rebinding protection).
- Registration creates the first workspace and owner membership in one PostgreSQL transaction.
- NestJS standalone worker process running idempotent BullMQ processors.
- pnpm workspace and Turborepo task orchestration.
- PostgreSQL 18, Redis 8, and Mailpit local services through Docker Compose.
- Multi-step API journeys with response variable extraction and business assertions.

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
pnpm --filter @uply/database build
pnpm --filter @uply/database migrate:deploy
pnpm --filter @uply/database seed
pnpm dev
```

Local endpoints:

- Web: `http://localhost:3000` (seeded accounts are in `packages/database/prisma/seed.ts`)
- API liveness: `http://localhost:4000/api/v1/health/live`
- Mailpit: `http://localhost:8025`

## Quality checks

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm test:e2e
pnpm build
```

`pnpm test:e2e` needs migrated PostgreSQL and Redis instances. Point `DATABASE_URL`,
`REDIS_HOST` and `REDIS_PORT` at disposable ones: the tests write to them.

## Workspace layout

```text
apps/web       Next.js interface
apps/api       NestJS REST API
apps/worker    NestJS background worker
packages/      Shared packages added as domains are implemented
```

## Current limitation

HTTP monitoring is available end to end. The API journey engine and REST endpoints
are implemented with a visual builder, encrypted secret vault, Postman/OpenAPI
imports, per-step run evidence, and journey-specific notifications.

### API Journey example

Create an ordered flow such as:

```text
POST /login → extract $.accessToken as token
POST /orders with Authorization: Bearer {{token}} → extract $.id as orderId
GET /orders/{{orderId}} → assert $.status EQUALS "confirmed"
```

Journey secrets are encrypted with AES-256-GCM. Set the same
`JOURNEY_ENCRYPTION_KEY` (at least 32 random characters) for the API and worker.
Apply database migrations before starting the updated services:

```bash
pnpm --filter @uply/database migrate:deploy
```

## Live demo on Render and Vercel

The web app runs on Vercel and the API on a free Render web service. Render has
no free background workers, so `RUN_WORKER=true` starts the worker inside the API
process. The two remain separate processes everywhere else.

Render (`uply-api`):

```text
Build: pnpm install --frozen-lockfile && pnpm --filter @uply/database build && pnpm --filter @uply/api build
Start: pnpm --filter @uply/database migrate:deploy && pnpm --filter @uply/api start:prod
```

| Variable | Where | Value |
| --- | --- | --- |
| `DATABASE_URL` | Render | PostgreSQL connection URL |
| `REDIS_URL` | Render | Redis URL; use the `noeviction` policy |
| `RUN_WORKER` | Render | `true` |
| `JWT_ACCESS_SECRET`, `JOURNEY_ENCRYPTION_KEY` | Render | At least 32 random characters each |
| `WEB_ORIGIN` | Render | URL of the web app |
| `COOKIE_SECURE` | Render | `true` |
| `API_ORIGIN` | Vercel | URL of the API, read at build time |
| `PROXY_SECRET` | Both | The same random value; lets the API rate-limit each visitor |

A free Render service sleeps after 15 minutes without traffic, and monitoring
stops with it. It also blocks SMTP ports, so alert emails are not delivered there.

## Production deployment with Docker Compose

The production stack exposes only Caddy on port 80. PostgreSQL and Redis stay on the private Compose network.

```bash
cp .env.production.example .env.production
# Replace every placeholder with a strong random secret.
docker compose --env-file .env.production -f docker-compose.prod.yml config
docker compose --env-file .env.production -f docker-compose.prod.yml build
docker compose --env-file .env.production -f docker-compose.prod.yml up -d postgres redis
docker compose --env-file .env.production -f docker-compose.prod.yml --profile tools run --rm migrate
docker compose --env-file .env.production -f docker-compose.prod.yml up -d
```

Verify the deployment:

```bash
curl --fail http://127.0.0.1/api/v1/health/live
curl --fail http://127.0.0.1/
docker compose --env-file .env.production -f docker-compose.prod.yml ps
```

### One-command production deploy

If this repository exists on the server (for example `/opt/uply`), use:

```bash
cd /opt/uply
chmod +x deploy/deploy.sh
bash deploy/deploy.sh
```

The script will:

- Pull latest code from `origin/main`
- Build the production image
- Run database migrations
- Start and update all services
- Print final container status

When a domain is available, replace `:80` in `deploy/Caddyfile` with the domain and set `WEB_ORIGIN` to its HTTPS URL. Caddy will then manage TLS automatically.
