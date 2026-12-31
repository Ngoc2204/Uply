import type { NestExpressApplication } from '@nestjs/platform-express';
import type { DatabaseClient } from '@uply/database';
import request from 'supertest';
import { createApp, refreshCookie, register } from './support';

describe('Sessions (e2e)', () => {
  let app: NestExpressApplication;
  let db: DatabaseClient;

  beforeAll(async () => {
    ({ app, db } = await createApp());
  });
  afterAll(() => app.close());

  const refresh = (cookie: string) =>
    request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie);
  const activeSessions = (userId: string) =>
    db.refreshSession.count({ where: { userId, revokedAt: null } });

  it('gives a new workspace an alert channel for its owner', async () => {
    const account = await register(app);
    const channels = await db.notificationChannel.findMany({
      where: { workspaceId: account.workspaceId },
    });
    expect(channels).toMatchObject([
      { type: 'EMAIL', config: { to: account.email } },
    ]);
  });

  it('rotates the refresh token and issues a working access token', async () => {
    const account = await register(app);
    const response = await refresh(account.cookie).expect(200);
    expect(refreshCookie(response)).not.toBe(account.cookie);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .auth((response.body as { accessToken: string }).accessToken, {
        type: 'bearer',
      })
      .expect(200);
  });

  it('lets only one of two concurrent refreshes win, without ending the session', async () => {
    const account = await register(app);
    const responses = await Promise.all([
      refresh(account.cookie),
      refresh(account.cookie),
    ]);
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 401]);
    expect(await activeSessions(account.userId)).toBe(1);
  });

  it('ends every session when a rotated token is replayed later', async () => {
    const account = await register(app);
    await refresh(account.cookie).expect(200);
    await db.refreshSession.updateMany({
      where: { userId: account.userId, revokedAt: { not: null } },
      data: { revokedAt: new Date(Date.now() - 60_000) },
    });
    await refresh(account.cookie).expect(401);
    expect(await activeSessions(account.userId)).toBe(0);
  });

  it('revokes a session on logout only when the secret matches', async () => {
    const account = await register(app);
    const [sessionId] = account.cookie.split('.');
    const logout = (cookie: string) =>
      request(app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Cookie', cookie)
        .expect(204);

    await logout(`${sessionId}.forged`);
    expect(await activeSessions(account.userId)).toBe(1);
    await logout(account.cookie);
    expect(await activeSessions(account.userId)).toBe(0);
  });
});
