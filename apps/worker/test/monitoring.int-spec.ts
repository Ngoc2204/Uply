import { randomUUID } from 'node:crypto';
import { Queue, type Job } from 'bullmq';
import type { DatabaseClient } from '@uply/database';
import { DatabaseService } from '../src/database.service';
import { CheckProcessor } from '../src/monitoring/check.processor';
import { DispatcherService } from '../src/monitoring/dispatcher.service';
import { createTenant, LoopbackSsrfService, startServer } from './support';

const connection = {
  host: process.env.REDIS_HOST ?? 'localhost',
  port: Number(process.env.REDIS_PORT ?? 6379),
};

describe('monitoring against real PostgreSQL and Redis', () => {
  // A unique name keeps a running worker from consuming the test's jobs.
  const notifications = new Queue(`test-notifications-${randomUUID()}`, {
    connection,
  });
  const database = new DatabaseService();
  const ssrf = new LoopbackSsrfService();
  const processor = new CheckProcessor(database, ssrf, notifications);
  const target = { status: 200, body: 'hello', delayBodyMs: 0 };
  let onRequest: (() => Promise<void>) | undefined;
  let db: DatabaseClient;
  let server: Awaited<ReturnType<typeof startServer>>;
  let tenant: Awaited<ReturnType<typeof createTenant>>;
  let slot = Date.now();

  beforeAll(async () => {
    db = await database.getClient();
    server = await startServer((_, res) => {
      void (async () => {
        await onRequest?.();
        res.writeHead(target.status);
        res.flushHeaders();
        setTimeout(() => res.end(target.body), target.delayBodyMs).unref();
      })();
    });
  });
  beforeEach(async () => {
    Object.assign(target, { status: 200, body: 'hello', delayBodyMs: 0 });
    onRequest = undefined;
    tenant = await createTenant(db);
  });
  // Clients, monitors, checks and incidents cascade from the workspace.
  afterEach(() => db.workspace.delete({ where: { id: tenant.workspaceId } }));
  afterAll(async () => {
    await notifications.obliterate({ force: true });
    await notifications.close();
    await server.close();
    await ssrf.onModuleDestroy();
    await database.onModuleDestroy();
  });

  const createMonitor = (data: object = {}) =>
    db.monitor.create({
      data: {
        workspaceId: tenant.workspaceId,
        clientId: tenant.clientId,
        name: 'Target',
        url: server.url,
        ...data,
      },
    });
  const check = (monitorId: string, scheduledAt = new Date((slot += 1000))) =>
    processor.process({
      data: {
        monitorId,
        workspaceId: tenant.workspaceId,
        scheduledAt: scheduledAt.toISOString(),
      },
    } as Job);
  const statusOf = async (id: string) =>
    (await db.monitor.findUniqueOrThrow({ where: { id } })).status;
  const incidentsOf = (monitorId: string) =>
    db.incident.findMany({ where: { monitorId } });

  it('opens one incident after three failures and resolves it after two successes', async () => {
    const { id } = await createMonitor();
    const seen: string[] = [];
    const step = async (status: number) => {
      target.status = status;
      await check(id);
      seen.push(await statusOf(id));
    };

    for (const status of [200, 500, 500, 500, 500]) await step(status);
    expect(seen).toEqual(['UP', 'UNSTABLE', 'UNSTABLE', 'DOWN', 'DOWN']);
    const [incident, ...others] = await incidentsOf(id);
    expect(others).toHaveLength(0);
    expect(incident.status).toBe('OPEN');

    for (const status of [200, 200, 200]) await step(status);
    expect(seen.slice(5)).toEqual(['DOWN', 'UP', 'UP']);
    const [resolved] = await incidentsOf(id);
    expect(resolved.status).toBe('RESOLVED');
    expect(resolved.resolvedAt).not.toBeNull();

    // Goes through real BullMQ, which rejects malformed job ids.
    const jobs = await notifications.getJobs(['waiting']);
    const events = jobs
      .map((job) => job.data as { incidentId: string; eventType: string })
      .filter((data) => data.incidentId === incident.id)
      .map((data) => data.eventType);
    expect(events.sort()).toEqual(['MONITOR_DOWN', 'MONITOR_RECOVERED']);
  });

  it('records a redelivered job only once, even concurrently', async () => {
    const { id } = await createMonitor();
    target.status = 500;
    const scheduledAt = new Date((slot += 1000));
    await Promise.all([1, 2, 3, 4].map(() => check(id, scheduledAt)));

    expect(await db.monitorCheck.count({ where: { monitorId: id } })).toBe(1);
    const monitor = await db.monitor.findUniqueOrThrow({ where: { id } });
    expect(monitor.consecutiveFailures).toBe(1);
  });

  it('opens a single incident when different checks fail concurrently', async () => {
    const { id } = await createMonitor({ failureThreshold: 1 });
    target.status = 500;
    await Promise.all([1, 2, 3, 4].map(() => check(id)));
    expect(await incidentsOf(id)).toHaveLength(1);
  });

  it('does not un-pause a monitor paused while its check was running', async () => {
    const { id } = await createMonitor({ status: 'UP' });
    target.status = 500;
    onRequest = async () => {
      await db.monitor.update({
        where: { id },
        data: { status: 'PAUSED', isActive: false },
      });
    };
    await check(id);
    expect(await statusOf(id)).toBe('PAUSED');
  });

  it('resolves an incident left open by pause and resume', async () => {
    const { id } = await createMonitor({ status: 'PENDING' });
    await db.incident.create({
      data: { monitorId: id, workspaceId: tenant.workspaceId },
    });
    await check(id);
    expect((await incidentsOf(id))[0].status).toBe('RESOLVED');
  });

  it('fails the keyword check on an empty body', async () => {
    const { id } = await createMonitor({ expectedKeyword: 'hello' });
    target.body = '';
    await check(id);
    const [result] = await db.monitorCheck.findMany({
      where: { monitorId: id },
    });
    expect(result.errorMessage).toBe('keyword "hello" not found');
  });

  it('times out when the body stalls after the headers', async () => {
    const { id } = await createMonitor({
      expectedKeyword: 'hello',
      timeoutMs: 200,
    });
    target.delayBodyMs = 2_000;
    await check(id);
    const [result] = await db.monitorCheck.findMany({
      where: { monitorId: id },
    });
    expect(result.errorMessage).toBe('Request timed out');
  });

  it('claims each due monitor once across concurrent dispatchers', async () => {
    const monitors = await Promise.all(
      Array.from({ length: 10 }, () => createMonitor()),
    );
    // Collect what each dispatcher enqueues: a real queue would hide a double
    // claim made in the same millisecond behind an identical job id.
    const claimed: string[] = [];
    const queue = {
      addBulk: (jobs: Array<{ data: { monitorId: string } }>) =>
        Promise.resolve(claimed.push(...jobs.map((job) => job.data.monitorId))),
    } as unknown as Queue;
    const dispatchers = [1, 2, 3, 4].map(
      () => new DispatcherService(database, queue, queue),
    );
    await Promise.all(dispatchers.map((item) => item.dispatchDueMonitors()));

    const ids = new Set(monitors.map((monitor) => monitor.id));
    const queued = claimed.filter((id) => ids.has(id));
    expect(queued.sort()).toEqual([...ids].sort());
  });
});
