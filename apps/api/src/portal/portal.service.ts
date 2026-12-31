import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database.service';

@Injectable()
export class PortalService {
  constructor(private readonly database: DatabaseService) {}

  async getMonitors(clientId: string, workspaceId: string) {
    const db = await this.database.getClient();
    return db.monitor.findMany({
      where: { clientId, workspaceId },
      orderBy: { createdAt: 'desc' },
      include: { client: { select: { id: true, name: true, slug: true } } },
    });
  }

  async getMonitorDetail(
    clientId: string,
    workspaceId: string,
    monitorId: string,
  ) {
    const db = await this.database.getClient();
    const monitor = await db.monitor.findFirst({
      where: { id: monitorId, clientId, workspaceId },
    });

    if (!monitor) throw new NotFoundException('Monitor not found');
    return monitor;
  }

  async getChecks(
    clientId: string,
    workspaceId: string,
    monitorId: string,
    cursor?: string,
    take = 30,
  ) {
    const db = await this.database.getClient();
    const monitor = await db.monitor.findFirst({
      where: { id: monitorId, clientId, workspaceId },
      select: { id: true },
    });

    if (!monitor) throw new NotFoundException('Monitor not found');

    const checks = await db.monitorCheck.findMany({
      where: { monitorId },
      orderBy: { checkedAt: 'desc' },
      take: take + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = checks.length > take;
    return {
      data: hasMore ? checks.slice(0, take) : checks,
      nextCursor: hasMore ? checks[checks.length - 2]?.id : null,
    };
  }
}
