import type { NestExpressApplication } from '@nestjs/platform-express';
import type { DatabaseClient, WorkspaceRole } from '@uply/database';
import request from 'supertest';
import { createApp, register, type Account } from './support';

describe('Access control (e2e)', () => {
  let app: NestExpressApplication;
  let db: DatabaseClient;
  let owner: Account;
  let other: Account;
  let clientId: string;
  let monitorId: string;

  const api = (account: Account, method: 'get' | 'post' | 'patch') => {
    return (path: string, body?: object) =>
      request(app.getHttpServer())
        [method](`/api/v1${path}`)
        .auth(account.token, { type: 'bearer' })
        .send(body);
  };

  beforeAll(async () => {
    ({ app, db } = await createApp());
    owner = await register(app);
    other = await register(app);

    const client = await api(owner, 'post')(
      `/workspaces/${owner.workspaceId}/clients`,
      { name: 'Acme', slug: 'acme' },
    ).expect(201);
    clientId = (client.body as { id: string }).id;
    const monitor = await api(owner, 'post')(
      `/workspaces/${owner.workspaceId}/clients/${clientId}/monitors`,
      { name: 'Home', url: 'https://example.com' },
    ).expect(201);
    monitorId = (monitor.body as { id: string }).id;
  });
  afterAll(() => app.close());

  it('lets members in and keeps other tenants out', async () => {
    const path = `/workspaces/${owner.workspaceId}`;
    await api(owner, 'get')(path).expect(200);
    await api(other, 'get')(path).expect(403);
    await api(other, 'get')(`${path}/monitors/${monitorId}`).expect(403);
    // A valid workspace must not expose another tenant's monitor by id.
    await api(
      other,
      'get',
    )(`/workspaces/${other.workspaceId}/monitors/${monitorId}`).expect(404);
  });

  it.each([
    ['OWNER', 201],
    ['ADMIN', 201],
    ['MEMBER', 403],
    ['VIEWER', 403],
  ] as Array<[WorkspaceRole, number]>)(
    '%s can read; pausing a monitor returns %i',
    async (role, expected) => {
      const member = await register(app);
      await db.workspaceMember.create({
        data: { workspaceId: owner.workspaceId, userId: member.userId, role },
      });
      const path = `/workspaces/${owner.workspaceId}/monitors/${monitorId}`;
      await db.monitor.update({
        where: { id: monitorId },
        data: { status: 'UP', isActive: true },
      });
      await api(member, 'get')(path).expect(200);
      await api(member, 'post')(`${path}/pause`).expect(expected);
    },
  );

  it('records who made a change', async () => {
    const entry = await db.auditLog.findFirstOrThrow({
      where: { workspaceId: owner.workspaceId, action: 'monitor.create' },
    });
    expect(entry.actorId).toBe(owner.userId);
  });

  it('shows portal users only the monitors of their client', async () => {
    const portalUser = await register(app);
    await api(portalUser, 'get')('/portal/monitors').expect(403);

    const hidden = await db.client.create({
      data: {
        workspaceId: owner.workspaceId,
        name: 'Other',
        slug: 'other',
        monitors: {
          create: {
            workspaceId: owner.workspaceId,
            name: 'Hidden',
            url: 'https://example.org',
          },
        },
      },
      include: { monitors: true },
    });
    await db.clientUser.create({
      data: { clientId, userId: portalUser.userId },
    });

    const response = await api(
      portalUser,
      'get',
    )('/portal/monitors').expect(200);
    expect(response.body).toMatchObject([
      { id: monitorId, client: { name: 'Acme' } },
    ]);
    await api(
      portalUser,
      'get',
    )(`/portal/monitors/${hidden.monitors[0].id}`).expect(404);
  });

  it('rejects monitor URLs the worker could never request', async () => {
    const path = `/workspaces/${owner.workspaceId}/clients/${clientId}/monitors`;
    for (const url of ['example.com', 'ftp://example.com'])
      await api(owner, 'post')(path, { name: 'Bad', url }).expect(400);
  });

  it('tolerates an invalid history limit', async () => {
    const path = `/workspaces/${owner.workspaceId}/monitors/${monitorId}/checks`;
    for (const limit of ['abc', '-5', '0'])
      await api(owner, 'get')(`${path}?limit=${limit}`).expect(200);
  });
});
