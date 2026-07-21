# Task Status

## Phase 1 Backend Tasks
- [x] Rewrite `auth.service.ts` and `auth.controller.ts` to use `@nestjs/passport`, `passport-jwt`, and `argon2`.
- [x] Implement Register, Login, Refresh, Logout, and `/auth/me`.
- [x] Access token expires in 15 mins. Refresh token randomly generated, saved in DB, returned as HttpOnly cookie.
- [x] Implement JWT Strategy (`jwt.strategy.ts`) and Auth Guard (`jwt-auth.guard.ts`). Update `auth.module.ts`.
- [x] Create `workspaces` module (`apps/api/src/workspaces`).
- [x] Implement `GET /workspaces` (list user's workspaces).
- [x] Implement `GET /workspaces/:workspaceId` (details).
- [x] Implement RBAC Guard (`WorkspaceRbacGuard`) to ensure user is part of the workspace.

## Phase 2: Data Model + CRUD
- [x] Add Client, ClientUser, Monitor, MonitorCheck, Incident, NotificationChannel, NotificationDelivery, AuditLog to Prisma schema.
- [x] Run migration (manual SQL created, needs DB to apply).
- [x] Create `clients` module: CRUD, search, pagination, archive.
- [x] Create `monitors` module: CRUD, pause/resume/check now, state machine.
- [x] Create `incidents` module: timeline, acknowledge, resolve.
- [x] Create `notification-channels` module: CRUD email channels.
- [x] Create `audit-logs` module: read-only list with filters.

## Phase 3: Monitoring Engine
- [x] Set up BullMQ in worker (`@nestjs/bullmq`, Redis connection).
- [x] Build dispatcher: find due monitors, claim, enqueue.
- [x] Build HTTP worker: validate URL (SSRF), send request, save MonitorCheck.
- [x] Implement monitor state machine (PENDING→UP→UNSTABLE→DOWN, PAUSED).
- [x] Implement incident lifecycle (open after 3 failures, resolve after 2 successes).

## Phase 4: Notification
- [x] Implement email notification (SMTP/Mailpit via nodemailer).
- [x] MONITOR_DOWN and MONITOR_RECOVERED events.
- [x] Retry with backoff (BullMQ), deduplication.
- [x] Notification worker via notifications queue.

## Phase 5: Dashboard + Portal
- [x] Dashboard: monitor summary with status cards, monitor list.
- [x] Monitor detail page: history, stats, config display.
- [x] Client portal: read-only, data isolation (PortalGuard checks ClientUser).

## Phase 6: Polish
- [x] Fix outdated unit tests (scrypt → argon2).
- [x] Fix E2E tenant isolation test.
- [x] Audit log hooks in services.
- [x] Seed script with demo data (clients, monitors, notification channel, portal user).
- [x] Dashboard: Add Monitor form (client + monitor inline).
- [x] Pause / Resume / Check Now buttons on dashboard + monitor detail.
- [x] Fix workspace context (extract workspace from membership response).
- [x] Fix landing page: show Dashboard button when logged in.
- [x] Fix dashboard logo: link to /dashboard instead of /.
- [x] Fix worker Redis auth (REDIS_PASSWORD).
- [x] Fix BullMQ job ID format (no colons).
- [x] Live deployment on 159.65.129.140 (Caddy + Docker Compose).
- [ ] CI pipeline (GitHub Actions).

## 🎉 MVP COMPLETE — ~95%
Chỉ còn CI/CD pipeline là hoàn thiện Portfolio MVP.
