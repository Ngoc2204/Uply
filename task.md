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
