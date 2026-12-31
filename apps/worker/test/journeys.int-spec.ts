import type { Job, Queue } from 'bullmq';
import type { DatabaseClient } from '@uply/database';
import { DatabaseService } from '../src/database.service';
import { JourneyProcessor } from '../src/monitoring/journey.processor';
import { createTenant, LoopbackSsrfService, startServer } from './support';

describe('API journeys against a real database', () => {
  const database = new DatabaseService();
  const ssrf = new LoopbackSsrfService();
  const queue = { add: jest.fn() } as unknown as Queue;
  const processor = new JourneyProcessor(database, ssrf, queue);
  let db: DatabaseClient;
  let server: Awaited<ReturnType<typeof startServer>>;
  let requests = 0;

  beforeAll(async () => {
    db = await database.getClient();
    server = await startServer((req, res) => {
      requests += 1;
      if (req.url === '/login') res.end('{"accessToken":"super-secret"}');
      else
        res.end(
          JSON.stringify({
            ok: req.headers.authorization === 'Bearer super-secret',
          }),
        );
    });
  });
  afterAll(async () => {
    await server.close();
    await ssrf.onModuleDestroy();
    await database.onModuleDestroy();
  });

  it('resumes a crashed run, hides extracted tokens and keeps evidence after edits', async () => {
    const tenant = await createTenant(db);
    const status = { type: 'STATUS', operator: 'EQUALS', value: 200 };
    const journey = await db.apiJourney.create({
      data: {
        workspaceId: tenant.workspaceId,
        clientId: tenant.clientId,
        name: 'Checkout',
        steps: {
          create: [
            {
              name: 'Login',
              position: 1,
              url: `${server.url}/login`,
              extracts: [{ name: 'accessToken', path: '$.accessToken' }],
              assertions: [status],
            },
            {
              name: 'Order',
              position: 2,
              url: `${server.url}/order`,
              headers: { Authorization: 'Bearer {{accessToken}}' },
              assertions: [
                {
                  type: 'JSON_PATH',
                  path: '$.ok',
                  operator: 'EQUALS',
                  value: true,
                },
              ],
            },
          ],
        },
      },
      include: { steps: { orderBy: { position: 'asc' } } },
    });

    // State left behind by a worker that died after the first step.
    const startedAt = new Date();
    const run = await db.apiJourneyRun.create({
      data: {
        journeyId: journey.id,
        workspaceId: tenant.workspaceId,
        startedAt,
        stepResults: {
          create: {
            stepId: journey.steps[0].id,
            position: 1,
            isSuccess: true,
          },
        },
      },
    });
    const job = {
      data: {
        journeyId: journey.id,
        workspaceId: tenant.workspaceId,
        scheduledAt: startedAt.toISOString(),
      },
    } as Job;
    const load = () =>
      db.apiJourneyRun.findUniqueOrThrow({
        where: { id: run.id },
        include: { stepResults: { orderBy: { position: 'asc' } } },
      });

    await processor.process(job);
    const finished = await load();
    expect(finished.status).toBe('PASSED');
    expect(finished.stepResults.map((result) => result.position)).toEqual([
      1, 2,
    ]);
    expect(JSON.stringify(finished)).not.toContain('super-secret');

    await processor.process(job);
    expect(requests).toBe(2);

    await db.apiJourneyStep.deleteMany({ where: { journeyId: journey.id } });
    expect((await load()).stepResults).toHaveLength(2);
    await db.workspace.delete({ where: { id: tenant.workspaceId } });
  });
});
