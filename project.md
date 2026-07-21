# Uply — Website & API Monitoring Platform

> Đặc tả sản phẩm và roadmap portfolio cho vị trí Junior Fullstack Developer.  
> Cập nhật: 18/07/2026.

## 1. Đánh giá

Uply **đủ sức nặng cho một portfolio Junior Fullstack nổi bật** nếu hoàn thành tốt Portfolio MVP. Dự án chứng minh được dashboard thực tế, REST API, authentication, RBAC, multi-tenancy, PostgreSQL, background jobs, state machine, security, testing, Docker và CI/CD.

Điểm mạnh không nằm ở số lượng tính năng. Một MVP chạy ổn định, có test, live demo và giải thích được trade-off thuyết phục hơn một đặc tả lớn nhưng dở dang.

## 2. Sản phẩm

Uply giúp agency, freelancer và đội phát triển theo dõi tập trung website/API của nhiều khách hàng. Hệ thống tự gửi HTTP request theo chu kỳ, đo response time, kiểm tra status/keyword, phát hiện downtime, tạo incident, gửi email và hiển thị lịch sử trên dashboard.

Người dùng gồm:

- **Agency/Freelancer:** quản lý nhiều khách hàng và monitor.
- **Đội phát triển:** theo dõi website/API production.
- **Client user:** chỉ xem dữ liệu của công ty mình.

## 3. Phạm vi

### Portfolio MVP — phải hoàn thành trước khi đưa vào CV

1. Authentication và quản lý session.
2. Workspace multi-tenant, workspace switcher và RBAC.
3. CRUD client và HTTP monitor; pause/resume/check now.
4. Scheduler, Redis queue và HTTP worker.
5. Monitor state machine và incident lifecycle.
6. Email DOWN/RECOVERED có retry và deduplication.
7. Dashboard, biểu đồ, monitor detail.
8. Client portal chỉ đọc, có data isolation.
9. Audit log và SSRF protection.
10. Unit, integration, E2E test.
11. Docker Compose, CI và live deployment.

### Portfolio Plus — chỉ làm sau MVP

- Invitation qua email, SSL expiry monitoring, maintenance window.
- Monthly report trên web/PDF, public status page, in-app notification.
- Monitor `POST`, custom headers/body được mã hóa.
- Aggregate table theo giờ/ngày và retention job.

### Không làm ở bản đầu

Payment, mobile app, multi-region/browser/infrastructure/log monitoring, AI analysis, on-call, SMS, nhiều notification integration, microservices và Kubernetes.

## 4. Definition of Done

- Reviewer chạy được hệ thống bằng Docker Compose theo README.
- User đăng ký, đăng nhập và chuyển workspace được.
- User không thể đọc/sửa dữ liệu workspace hoặc client khác.
- Worker tự kiểm tra theo lịch và lưu kết quả.
- Ba lỗi liên tiếp mở đúng một incident; hai lần thành công đóng incident.
- Email DOWN/RECOVERED chỉ gửi một lần cho mỗi event/channel.
- Dashboard hiển thị đúng trạng thái và lịch sử.
- Demo fail/recover chạy không cần sửa database thủ công.
- Test quan trọng xanh trong CI.
- Có live demo, demo account, README và video 2–4 phút.

## 5. Multi-tenancy và RBAC

Mỗi agency là một `Workspace`; mọi entity nghiệp vụ gắn trực tiếp hoặc gián tiếp với `workspaceId`.

```text
Workspace
├── Members
├── Clients
│   ├── Client Users
│   └── Monitors
│       ├── Monitor Checks
│       └── Incidents
├── Notification Channels
└── Audit Logs
```

| Role     | Quyền chính                                     |
| -------- | ----------------------------------------------- |
| `OWNER`  | Toàn quyền, quản lý workspace/member            |
| `ADMIN`  | Quản lý client, monitor, incident, notification |
| `MEMBER` | Xem monitor/check, acknowledge incident         |
| `VIEWER` | Chỉ đọc dashboard, monitor, incident            |

`CLIENT` không phải workspace role. Client user liên kết qua `ClientUser` và chỉ truy cập portal.

Quy tắc bắt buộc:

- Backend lấy workspace từ route/header đã validate với membership; không tin `workspaceId` trong body.
- Repository/query nhận `workspaceId` từ authorization context.
- Query entity bằng `workspaceId + entityId`, không chỉ bằng `id`.
- Client user phải lọc thêm `clientId` từ `ClientUser`.
- Backend luôn kiểm tra quyền; ẩn nút frontend chỉ là UX.
- Có automated test truy cập chéo workspace/client.

## 6. Chức năng cốt lõi

### 6.1 Authentication

MVP gồm register, login, refresh, logout, `GET /auth/me`, xem/thu hồi session và demo seed.

- Lowercase + trim email; email unique; password tối thiểu 8 ký tự.
- Hash password bằng Argon2id; access token khoảng 15 phút.
- Refresh token ngẫu nhiên, chỉ lưu hash; cookie `HttpOnly`, `Secure` ở production.
- Rotate refresh token; reuse token cũ phải revoke session.
- Rate limit login/refresh.
- Forgot/reset password và email verification thuộc Portfolio Plus.

### 6.2 Workspace và client

- Onboarding tạo workspace đầu tiên; list/switch/update workspace.
- List member và đổi role; invitation để sau MVP.
- Client có name, slug, contact, logo, internal note và status.
- CRUD, search, pagination, archive; không hard-delete client có history.

### 6.3 HTTP monitor

- MVP hỗ trợ `GET`, `HEAD`.
- Interval: 60, 180, 300, 600, 900, 1800, 3600 giây.
- Timeout 1.000–30.000 ms; expected status mặc định 200.
- Expected keyword tùy chọn; giới hạn độ dài.
- `failureThreshold = 3`, `recoveryThreshold = 2` mặc định.
- Follow redirect có giới hạn; pause/resume/check now.
- Demo mặc định 60 giây; production mặc định 5 phút.

```text
PENDING → UP
PENDING → UNSTABLE → DOWN
DOWN → UP
ANY ACTIVE STATE → PAUSED
PAUSED → PENDING
```

| Status     | Ý nghĩa                                |
| ---------- | -------------------------------------- |
| `PENDING`  | Chưa có check hợp lệ sau create/resume |
| `UP`       | Check thành công, không trong recovery |
| `UNSTABLE` | Có lỗi nhưng chưa đủ failure threshold |
| `DOWN`     | Đủ ngưỡng lỗi và có incident mở        |
| `PAUSED`   | User chủ động tạm dừng                 |

Check thành công khi không có timeout/DNS/connect/TLS error, HTTP status đúng, keyword đúng và URL cuối sau redirect vượt SSRF validation. Không lưu toàn bộ response; chỉ đọc giới hạn nhỏ và lưu error đã sanitize.

### 6.4 Monitoring engine

```text
BullMQ Job Scheduler
        ↓
Dispatcher tìm monitor đến hạn
        ↓
Claim monitor + cập nhật nextCheckAt
        ↓
Enqueue check với deterministic jobId
        ↓
Worker validate URL, gửi request
        ↓
Transaction: MonitorCheck + Monitor + Incident
        ↓
Enqueue notification event
```

- Một BullMQ Job Scheduler chạy dispatcher mỗi 15–30 giây; không tạo cron riêng cho từng monitor.
- Query theo batch: `isActive = true`, `nextCheckAt <= now()`.
- Claim bằng transaction + `FOR UPDATE SKIP LOCKED` hoặc atomic strategy tương đương.
- Cập nhật `nextCheckAt` trước enqueue; `jobId = monitor:{id}:{scheduledAt}`.
- Unique `(monitorId, scheduledAt)` là lớp chống trùng cuối.
- Worker concurrency qua env; job có timeout/retry hữu hạn.
- HTTP 500 là check FAILED, không phải queue error cần retry.
- Worker idempotent; job lặp không tạo check/incident trùng.
- Payload chỉ gồm `monitorId`, `workspaceId`, `scheduledAt`; worker đọc config mới nhất.
- Monitor đã pause sau enqueue thì worker bỏ qua, không tạo failed check.

### 6.5 Incident engine

```text
FAILED #1 → UNSTABLE
FAILED #2 → UNSTABLE
FAILED #3 → DOWN + mở Incident

SUCCESS #1 khi DOWN → vẫn DOWN
SUCCESS #2 khi DOWN → UP + resolve Incident
```

- SUCCESS khi `UNSTABLE` đưa về `UP`; SUCCESS/FAILED reset counter đối nghịch.
- Mỗi monitor tối đa một incident chưa resolve.
- Tạo/đóng incident và cập nhật monitor trong cùng transaction.
- Partial unique index bảo vệ invariant một incident mở.
- Status: `OPEN`, `ACKNOWLEDGED`, `RESOLVED`.
- Có timeline, acknowledge, note và resolve thủ công.

### 6.6 Notification

- MVP dùng email SMTP; local dùng Mailpit.
- Event: `MONITOR_DOWN`, `MONITOR_RECOVERED`.
- Retry gợi ý: 30 giây, 2 phút, 10 phút.
- Delivery: `PENDING`, `SENT`, `FAILED`.
- `deduplicationKey = {eventType}:{incidentId}:{channelId}` có unique constraint.
- Notification worker phải idempotent khi queue retry.

### 6.7 Dashboard, uptime và portal

Dashboard có tổng monitor theo status, incident mở, uptime, average/p95 response time, incident gần đây, timeseries và filter client/thời gian. Monitor detail có last/next check, chart, cursor-paginated history, incident và action theo quyền.

```text
uptimePercentage = successfulChecks / validChecks × 100
validChecks = successfulChecks + failedChecks
```

Paused/skipped/internal error trước request không tính uptime. README phải nêu đây là phép xấp xỉ theo mẫu, không chính xác bằng duration-based SLA.

Client portal `/portal` chỉ hiển thị monitor/metric/incident thuộc client được gán. MVP dùng seeded client account để tập trung chứng minh authorization.

### 6.8 Audit log

Ghi create/update/pause/resume monitor, create/archive client, đổi role, acknowledge/resolve và system open/close incident. Metadata phải lọc secret. Không có API chỉnh sửa/xóa audit log.

## 7. Bảo mật

### SSRF protection

- Chỉ cho `http:`/`https:`; cấm credential trong URL.
- Parse và normalize URL/hostname bằng parser chuẩn.
- Resolve DNS trước request; chặn loopback, private, link-local, multicast, unspecified, cloud metadata cho IPv4/IPv6.
- Validate lại DNS/IP sau mỗi redirect; giới hạn redirect và xử lý DNS rebinding.
- Chặn port nhạy cảm theo policy; giới hạn timeout, response/header size.
- Không trả response body/chi tiết mạng nhạy cảm về client.
- Nếu có thể, cô lập worker bằng network policy/egress proxy.

### API và dữ liệu

- DTO allowlist, Helmet, CORS allowlist, body limit, rate limit.
- Không trả stack trace production; gắn request ID.
- Không log token, password, cookie, authorization header.
- Migration có FK, unique constraint và index quan trọng.
- Secret ở Portfolio Plus dùng authenticated encryption; key nằm ngoài database.

## 8. Kiến trúc và stack

Chọn **modular monolith + worker process riêng**: đủ dễ vận hành nhưng vẫn thể hiện queue và process separation.

```text
Browser → Next.js Web → NestJS REST API → PostgreSQL
                              │
                              └→ Redis/BullMQ → Worker → Website/API
```

- **Runtime:** Node.js 24 LTS, TypeScript strict, pnpm, Turborepo.
- **Web:** Next.js App Router, Tailwind, shadcn/ui, TanStack Query, React Hook Form, Zod, Recharts, date-fns.
- **API:** NestJS, Swagger/OpenAPI, Passport JWT, class-validator, Argon2, Pino.
- **Data:** PostgreSQL 18, Prisma ORM.
- **Queue:** Redis, `@nestjs/bullmq`, BullMQ Job Schedulers.
- **Test:** Jest, Supertest, Playwright; Testcontainers khi integration suite ổn định.
- **DevOps:** Docker, Compose, GitHub Actions, Caddy/Nginx, DigitalOcean.

Pin dependency bằng `pnpm-lock.yaml`; không dùng tag `latest` trong CI. Server Components dùng cho shell/data ít tương tác; Client Components cho form, chart và polling.

## 9. Source structure

```text
uply/
├── apps/
│   ├── web/
│   ├── api/src/
│   └── worker/src/
├── packages/
│   ├── database/
│   ├── contracts/
│   ├── eslint-config/
│   └── tsconfig/
├── docker/
├── docs/
├── .github/workflows/
├── docker-compose.yml
├── pnpm-workspace.yaml
├── turbo.json
└── README.md
```

Backend modules: `auth`, `users`, `workspaces`, `memberships`, `clients`, `client-users`, `monitors`, `monitor-checks`, `incidents`, `notifications`, `dashboard`, `audit-logs`, `health`.

## 10. Data model tối thiểu

```text
User(id, email, passwordHash, displayName, timestamps)
RefreshSession(id, userId, tokenHash, ipAddress, userAgent, expiresAt, revokedAt)
Workspace(id, name, slug, timezone, timestamps)
WorkspaceMember(id, workspaceId, userId, role, createdAt)
  UNIQUE(workspaceId, userId)
Client(id, workspaceId, name, slug, contact*, notes, status, timestamps)
  UNIQUE(workspaceId, slug)
ClientUser(id, clientId, userId, createdAt)
  UNIQUE(clientId, userId)

Monitor(id, workspaceId, clientId, name, url, method,
  expectedStatusCode, expectedKeyword, intervalSeconds, timeoutMs,
  failureThreshold, recoveryThreshold, status,
  consecutiveFailures, consecutiveSuccesses,
  lastCheckedAt, nextCheckAt, lastResponseTimeMs, isActive, timestamps)
  INDEX(workspaceId, status)
  INDEX(isActive, nextCheckAt)

MonitorCheck(id, workspaceId, monitorId, scheduledAt, checkedAt,
  status, httpStatusCode, responseTimeMs, errorType, errorMessage)
  UNIQUE(monitorId, scheduledAt)
  INDEX(monitorId, checkedAt DESC)

Incident(id, workspaceId, clientId, monitorId, status, cause,
  startedAt, acknowledgedAt, acknowledgedById, resolvedAt,
  resolutionNote, timestamps)
  PARTIAL UNIQUE(monitorId) WHERE resolvedAt IS NULL

IncidentEvent(id, incidentId, type, message, metadata, actorId, createdAt)
NotificationChannel(id, workspaceId, type, name, configurationEncrypted, isActive)
NotificationDelivery(id, workspaceId, incidentId, channelId,
  eventType, deduplicationKey, status, attemptCount, errorMessage, sentAt)
  UNIQUE(deduplicationKey)
AuditLog(id, workspaceId, actorId, action, entityType, entityId,
  metadata, ipAddress, userAgent, createdAt)
```

Nếu Prisma schema DSL không biểu diễn đủ partial index, thêm SQL có kiểm soát vào migration và ghi rõ trong README.

## 11. REST API dự kiến

Base URL: `/api/v1`.

```text
POST   /auth/register | /auth/login | /auth/refresh | /auth/logout
GET    /auth/me | /auth/sessions
DELETE /auth/sessions/:sessionId

GET/POST   /workspaces
GET/PATCH  /workspaces/:workspaceId
GET        /workspaces/:workspaceId/members
PATCH      /workspaces/:workspaceId/members/:memberId

GET/POST   /workspaces/:workspaceId/clients
GET/PATCH/DELETE /workspaces/:workspaceId/clients/:clientId

GET/POST   /workspaces/:workspaceId/monitors
GET/PATCH/DELETE /workspaces/:workspaceId/monitors/:monitorId
POST /workspaces/:workspaceId/monitors/:monitorId/pause|resume|check-now
GET  /workspaces/:workspaceId/monitors/:monitorId/checks|stats

GET /workspaces/:workspaceId/incidents
GET /workspaces/:workspaceId/incidents/:incidentId
POST /workspaces/:workspaceId/incidents/:incidentId/acknowledge|notes|resolve

GET /workspaces/:workspaceId/dashboard/summary|timeseries
GET /portal/clients
GET /portal/clients/:clientId/summary|monitors|incidents
GET /health/live | /health/ready
```

API dùng cursor pagination cho check/audit history, error shape thống nhất (`code`, `message`, `details`, `requestId`) và ISO 8601 UTC; UI đổi sang timezone workspace.

## 12. Testing

### Unit — bắt buộc

- Incident mở/đóng đúng threshold và không mở trùng.
- Counter reset đúng; pause/resume đúng state.
- Uptime calculation; notification dedup key.
- Role policy cho phép/từ chối đúng.

### Integration — bắt buộc

- Register/login/refresh/logout và token rotation.
- Tenant/client isolation.
- Monitor CRUD/validation.
- Concurrent check không phá incident invariant.
- Worker idempotency và notification retry không tạo trùng.

### E2E chính

```text
Login agency → tạo client → tạo monitor → demo target fail
→ monitor DOWN + incident/email → target recover
→ monitor UP + incident RESOLVED + recovery email
```

Thêm E2E ngắn chứng minh client portal không thấy client khác. Load test 100–1.000 fake monitors là Portfolio Plus; chỉ ghi claim scale khi đã đo.

## 13. Observability, Docker và CI/CD

- JSON log có `requestId`, `jobId`, `workspaceId`, `monitorId`; không có secret.
- `/health/live` kiểm tra process; `/health/ready` kiểm tra PostgreSQL/Redis.
- Worker heartbeat trong Redis; log job duration/retry/failure.
- Compose local: `web`, `api`, `worker`, `postgres`, `redis`, `mailpit`.
- PR workflow: frozen install → lint/format → typecheck → test → build.
- Deploy image theo commit SHA; migration riêng; rollout xong kiểm tra readiness.
- Có backup và hướng dẫn rollback; không tuyên bố production-ready nếu chưa test restore.

## 14. Roadmap triển khai

### Giai đoạn 0 — Foundation

Monorepo, strict TS, lint/format, Compose, API/web/worker, Prisma, config validation, health endpoint.

**Exit:** install, migration, test và build chạy từ môi trường sạch.

### Giai đoạn 1 — Auth và tenancy

User/session/workspace/member, auth flow, workspace switcher, RBAC, seed hai workspace.

**Exit:** integration test chặn cross-tenant access.

### Giai đoạn 2 — Client và monitor CRUD

CRUD/archive, form, list/detail, pause/resume/check-now, SSRF validation.

**Exit:** URL private bị chặn và RBAC test xanh.

### Giai đoạn 3 — Monitoring engine

Job Scheduler, dispatcher, worker, check history, idempotency, monitor state.

**Exit:** restart worker không mất job; scheduled job không tạo check trùng.

### Giai đoạn 4 — Incident và email

Incident transaction/timeline, email DOWN/RECOVERED, retry/dedup, Mailpit demo.

**Exit:** threshold, concurrency, dedup tests xanh.

### Giai đoạn 5 — Dashboard và portal

Cards, filter, chart, pagination, seeded client portal.

**Exit:** client isolation xanh; dashboard không tải toàn bộ raw checks.

### Giai đoạn 6 — Release

Audit, E2E, accessibility pass, CI, deploy, README, API docs, demo video.

**Exit:** đạt toàn bộ Definition of Done.

Sau đó chọn tối đa 2–3 Portfolio Plus; ưu tiêndocker compose --env-file .env.production -f docker-compose.prod.yml --profile tools run --rm seed SSL, maintenance, monthly report.

## 15. Demo

Seed workspace `Your Web Studio`, clients `Demo Store`, `Learning Hub`, `Status Sandbox`, monitor mẫu đủ trạng thái.

Demo target là service/container riêng:

```text
GET  /demo/health
POST /demo/state/fail
POST /demo/state/recover
```

Endpoint đổi state được bảo vệ bằng demo secret hoặc chỉ expose trong demo network. Video: login → dashboard → tạo monitor → fail → DOWN/incident/email → recover → RESOLVED → login client portal để chứng minh isolation.

## 16. Checklist đưa vào CV

- [ ] Live HTTPS, demo account và reset demo data hoạt động.
- [ ] README có screenshot/GIF, architecture, setup, env mẫu, trade-off.
- [ ] UI có loading, empty, error state và responsive cơ bản.
- [ ] Tenant isolation, incident threshold/race có automated test.
- [ ] CI xanh; repo không chứa secret hoặc `.env`.
- [ ] Commit history rõ; có issue/board hoặc changelog.
- [ ] CV chỉ mô tả tính năng đã chạy thật và demo được.

## 17. Nội dung CV sau khi hoàn thành

**Uply — Multi-tenant Website & API Monitoring Platform**

Built and deployed a multi-tenant monitoring platform for agencies, featuring scheduled HTTP checks, Redis-backed workers, automatic incident detection, RBAC, client-facing dashboards, and reliable downtime notifications.

- Designed workspace- and client-level isolation with automated cross-tenant tests.
- Built idempotent BullMQ workers with retry, deduplication, and concurrency controls.
- Implemented transactional incident creation/recovery using configurable thresholds.
- Developed agency/client dashboards for uptime, response-time trends, and incidents.
- Added SSRF protection, token rotation, structured logs, health checks, and audit trails.
- Containerized services and automated build/test/deployment with GitHub Actions.

Không ghi claim như “99.99% reliability”, “10,000 monitors” nếu chưa có phép đo thật.

## 18. Trade-off cần giải thích khi phỏng vấn

- Modular monolith giảm vận hành nhưng vẫn tách API/worker.
- Count-based uptime đủ cho MVP nhưng không chính xác bằng duration-based SLA.
- Database-driven scheduling dễ đổi interval, nhưng cần locking và dedup khi scale.
- Queue là at-least-once nên business logic phải idempotent.
- PostgreSQL cùng Droplet tiết kiệm cho demo; production thật cần managed DB/backup tốt hơn.
- GET/HEAD trước POST giúp hoàn thiện core engine và giảm bề mặt secret/security.

## 19. Tài liệu tham khảo

- [Node.js release schedule](https://nodejs.org/en/about/previous-releases)
- [PostgreSQL versioning policy](https://www.postgresql.org/support/versioning/)
- [Prisma system requirements](https://www.prisma.io/docs/orm/reference/system-requirements)
- [Prisma supported databases](https://www.prisma.io/docs/orm/reference/supported-databases)
- [NestJS queues](https://docs.nestjs.com/techniques/queues)
- [BullMQ Job Schedulers](https://docs.bullmq.io/guide/job-schedulers)
- [Next.js App Router](https://nextjs.org/docs/app)
- [OWASP SSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)

## 20. Kết luận

Uply không còn là bài CRUD thông thường. Portfolio MVP đủ chứng minh năng lực Junior Fullstack có tư duy frontend, backend, data, security và vận hành.

Thứ tự ưu tiên: foundation/tenant isolation → monitoring/incident có test → dashboard/portal → deploy/README/video → Portfolio Plus. Mục tiêu là một hệ thống nhỏ nhưng hoàn chỉnh, chạy được, đo được và giải thích được.
