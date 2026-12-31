# Task Status

## Portfolio MVP — 11 mục tiêu

| # | Mục tiêu (theo project.md) | Status |
|---|---|---|
| 1 | Authentication và quản lý session | ✅ |
| 2 | Workspace multi-tenant, workspace switcher và RBAC | 🚧 thiếu UI switcher, API member/role |
| 3 | CRUD client và HTTP monitor; pause/resume/check now | ✅ |
| 4 | Scheduler, Redis queue và HTTP worker | ✅ |
| 5 | Monitor state machine và incident lifecycle | 🚧 engine xong; thiếu API/UI list, acknowledge, resolve, timeline |
| 6 | Email DOWN/RECOVERED có retry và deduplication | 🚧 gửi được; thiếu CRUD notification channel, production vẫn trỏ Mailpit |
| 7 | Dashboard, biểu đồ, monitor detail | 🚧 thiếu biểu đồ, summary/timeseries, p95 |
| 8 | Client portal chỉ đọc, có data isolation | ✅ |
| 9 | Audit log và SSRF protection | ✅ |
| 10 | Unit, integration, E2E test | 🚧 có unit + integration/API e2e; thiếu test trình duyệt |
| 11 | Docker Compose, CI và live deployment | ✅ |

## Chi tiết từng Phase

### Phase 1: Auth + Workspace
- [x] Register, Login, Refresh, Logout, `/auth/me` với argon2 + passport-jwt
- [x] Access token 15 phút, Refresh token HttpOnly cookie
- [x] JWT Strategy + Auth Guard
- [x] Workspaces module: list + detail
- [x] RBAC Guard (`WorkspaceRbacGuard`): mọi role đọc, chỉ OWNER/ADMIN ghi
- [x] Rotate refresh token, phát hiện dùng lại token cũ
- [ ] API xem/thu hồi session, quản lý member và role

### Phase 2: Data Model
- [x] Prisma schema: Client, ClientUser, Monitor, MonitorCheck, Incident, NotificationChannel, NotificationDelivery, AuditLog
- [x] Migration SQL
- [x] Export enums + Prisma types từ `@uply/database`

### Phase 3: CRUD API
- [x] Clients: CRUD, search, pagination, archive
- [x] Monitors: CRUD + pause/resume/check-now + state machine validation
- [x] Monitor checks history (cursor pagination) + uptime stats

### Phase 4: Worker Engine
- [x] BullMQ + Redis connection (with REDIS_PASSWORD)
- [x] Dispatcher: Cron 20s, `FOR UPDATE SKIP LOCKED`, batch 50
- [x] Check Processor: HTTP request + SSRF validation + lưu MonitorCheck
- [x] State machine: PENDING→UP→UNSTABLE→DOWN, PAUSED↔PENDING
- [x] Incident: mở sau 3 lỗi, đóng sau 2 thành công (test với Postgres/Redis thật)
- [ ] API + UI incident: list, acknowledge, note, resolve

### Phase 5: Notification
- [x] Email qua nodemailer + SMTP/Mailpit
- [x] MONITOR_DOWN + MONITOR_RECOVERED events
- [x] Deduplication key + retry 3 lần
- [x] Tạo sẵn channel email của owner khi đăng ký
- [ ] CRUD notification channel

### Phase 6: Frontend
- [x] Landing page + Login/Register + Dashboard shell
- [x] Dashboard: status cards (UP/DOWN/UNSTABLE/PENDING/PAUSED) + monitor list
- [x] Monitor detail: uptime, avg response, config, check history
- [x] Add Monitor form (tạo client + monitor inline)
- [x] Pause / Resume / Check Now buttons
- [x] Client Portal `/portal`: read-only, PortalGuard data isolation
- [x] Navigation fix: logo → /dashboard, landing page hiện nút Dashboard

### Phase 7: Polish
- [x] Audit log hooks (ClientsController + MonitorsController)
- [x] SSRF protection (validate URL, DNS resolve, block private IPs)
- [x] Fix tests (scrypt→argon2, token→accessToken)
- [x] Seed script: demo user, clients, monitors, portal user
- [x] Docker Compose prod: Caddy proxy, PostgreSQL, Redis, API, Worker, Web
- [x] Live deploy: https://uply-web.vercel.app (web trên Vercel, API + worker trên Render)
- [x] CI pipeline (GitHub Actions); deploy chạy tay bằng `deploy/deploy.sh`
- [ ] Helmet, error shape thống nhất, structured log có requestId, `/health/ready`

### Phase 8: API Journey Monitoring
- [x] Data model: journey, ordered steps, runs và per-step results
- [x] CRUD API theo workspace/client và run-now scheduling
- [x] Multi-step worker với `{{variable}}` interpolation
- [x] Trích biến từ JSON response bằng path (`$.data.token`)
- [x] Assertions: HTTP status, JSON path/value và response time
- [x] Lưu failed step và thông báo assertion chi tiết dù API trả HTTP 200
- [x] SSRF validation cho từng request và chặn redirect tự động
- [x] Unit test cho journey execution engine
- [x] Secret vault mã hóa AES-256-GCM cho token/API key
- [x] Import Postman Collection/OpenAPI JSON
- [x] Journey builder, edit, delete và run detail trên frontend
- [x] Alert FAILED/RECOVERED cho journey
