import type { Job } from 'bullmq';
import type { DatabaseClient } from '@uply/database';
import { createTransport } from 'nodemailer';
import { DatabaseService } from '../src/database.service';
import { NotificationProcessor } from '../src/monitoring/notification.processor';
import { createTenant } from './support';

jest.mock('nodemailer', () => ({ createTransport: jest.fn() }));

describe('notification delivery', () => {
  const database = new DatabaseService();
  const processor = new NotificationProcessor(database);
  const sendMail = jest.fn();
  let db: DatabaseClient;

  beforeAll(async () => {
    jest.mocked(createTransport).mockReturnValue({ sendMail } as never);
    db = await database.getClient();
  });
  afterAll(() => database.onModuleDestroy());

  it('retries a failed email and never sends it twice', async () => {
    const tenant = await createTenant(db);
    const monitor = await db.monitor.create({
      data: {
        workspaceId: tenant.workspaceId,
        clientId: tenant.clientId,
        name: 'Shop',
        url: 'https://example.com',
      },
    });
    const incident = await db.incident.create({
      data: { monitorId: monitor.id, workspaceId: tenant.workspaceId },
    });
    const job = {
      data: {
        incidentId: incident.id,
        workspaceId: tenant.workspaceId,
        eventType: 'MONITOR_DOWN',
        monitorName: 'Shop',
        monitorUrl: 'https://example.com',
      },
    } as Job;
    const delivery = () =>
      db.notificationDelivery.findFirstOrThrow({
        where: { incidentId: incident.id },
      });

    sendMail.mockRejectedValueOnce(new Error('SMTP unavailable'));
    await expect(processor.process(job)).rejects.toThrow('SMTP unavailable');
    expect(await delivery()).toMatchObject({ status: 'FAILED', attempts: 1 });

    sendMail.mockResolvedValue({});
    await processor.process(job);
    expect(await delivery()).toMatchObject({
      status: 'SENT',
      attempts: 2,
      errorMessage: null,
    });

    await processor.process(job);
    expect(sendMail).toHaveBeenCalledTimes(2);
    await db.workspace.delete({ where: { id: tenant.workspaceId } });
  });
});
