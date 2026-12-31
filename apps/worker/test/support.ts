import { randomUUID } from 'node:crypto';
import { createServer, type RequestListener } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { DatabaseClient } from '@uply/database';
import { SsrfService } from '../src/monitoring/ssrf.service';

/** The real client, except that the loopback test server is reachable. */
export class LoopbackSsrfService extends SsrfService {
  validateIp(ip: string) {
    if (ip !== '127.0.0.1') super.validateIp(ip);
  }
}

export async function startServer(listener: RequestListener) {
  const server = createServer(listener);
  await new Promise<void>((resolve) =>
    server.listen(0, '127.0.0.1', () => resolve()),
  );
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      }),
  };
}

export async function createTenant(db: DatabaseClient) {
  const workspace = await db.workspace.create({
    data: { name: 'Test', slug: `test-${randomUUID()}` },
  });
  const client = await db.client.create({
    data: { workspaceId: workspace.id, name: 'Client', slug: 'client' },
  });
  const channel = await db.notificationChannel.create({
    data: {
      workspaceId: workspace.id,
      name: 'Email',
      config: { to: 'ops@uply.test' },
    },
  });
  return { workspaceId: workspace.id, clientId: client.id, channel };
}
