import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database.service';
import type {
  CreateMonitorDto,
  UpdateMonitorDto,
  ListMonitorsQueryDto,
} from './monitors.dto';
import type { MonitorStatus, Prisma } from '@uply/database';

type DbClient = Awaited<ReturnType<DatabaseService['getClient']>>;

@Injectable()
export class MonitorsService {
  constructor(private readonly database: DatabaseService) {}

  async create(workspaceId: string, clientId: string, input: CreateMonitorDto) {
    const db = await this.database.getClient();

    const client = await db.client.findFirst({
      where: { id: clientId, workspaceId },
      select: { id: true },
    });

    if (!client) {
      throw new NotFoundException('Client not found in this workspace');
    }

    const monitor = await db.monitor.create({
      data: {
        workspaceId,
        clientId,
        name: input.name.trim(),
        url: input.url.trim(),
        method: input.method ?? 'GET',
        expectedStatusCode: input.expectedStatusCode ?? 200,
        expectedKeyword: input.expectedKeyword?.trim() || null,
        intervalSeconds: input.intervalSeconds ?? 300,
        timeoutMs: input.timeoutMs ?? 10000,
        failureThreshold: input.failureThreshold ?? 3,
        recoveryThreshold: input.recoveryThreshold ?? 2,
        status: 'PENDING',
        isActive: true,
      },
    });

    return monitor;
  }

  async list(
    workspaceId: string,
    clientId: string | undefined,
    query: ListMonitorsQueryDto,
  ) {
    const db = await this.database.getClient();

    const where: Prisma.MonitorWhereInput = { workspaceId };
    if (clientId) where.clientId = clientId;
    if (query.status) where.status = query.status;
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { url: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    return db.monitor.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { client: { select: { id: true, name: true, slug: true } } },
    });
  }

  async getById(workspaceId: string, monitorId: string) {
    const db = await this.database.getClient();
    const monitor = await db.monitor.findFirst({
      where: { id: monitorId, workspaceId },
      include: { client: { select: { id: true, name: true, slug: true } } },
    });

    if (!monitor) throw new NotFoundException('Monitor not found');
    return monitor;
  }

  async getChecks(
    workspaceId: string,
    monitorId: string,
    cursor?: string,
    take = 30,
  ) {
    const db = await this.database.getClient();
    const monitor = await db.monitor.findFirst({
      where: { id: monitorId, workspaceId },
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
    const data = hasMore ? checks.slice(0, take) : checks;

    return {
      data,
      nextCursor: hasMore ? data[data.length - 1]?.id : null,
    };
  }

  async getUptime(workspaceId: string, monitorId: string) {
    const db = await this.database.getClient();
    const monitor = await db.monitor.findFirst({
      where: { id: monitorId, workspaceId },
      select: { id: true },
    });

    if (!monitor) throw new NotFoundException('Monitor not found');

    // Last 24h
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [total, successful] = await Promise.all([
      db.monitorCheck.count({
        where: { monitorId, checkedAt: { gte: since } },
      }),
      db.monitorCheck.count({
        where: { monitorId, checkedAt: { gte: since }, isSuccess: true },
      }),
    ]);

    const uptime =
      total > 0 ? Math.round((successful / total) * 10000) / 100 : null;

    // Average response time
    const avgResult = await db.monitorCheck.aggregate({
      where: { monitorId, checkedAt: { gte: since }, isSuccess: true },
      _avg: { responseTimeMs: true },
    });

    return {
      totalChecks: total,
      successfulChecks: successful,
      uptimePercentage: uptime,
      averageResponseTimeMs: avgResult._avg.responseTimeMs
        ? Math.round(avgResult._avg.responseTimeMs)
        : null,
      period: '24h',
    };
  }

  async update(
    workspaceId: string,
    monitorId: string,
    input: UpdateMonitorDto,
  ) {
    const db = await this.database.getClient();
    const monitor = await db.monitor.findFirst({
      where: { id: monitorId, workspaceId },
    });
    if (!monitor) throw new NotFoundException('Monitor not found');

    const data: Prisma.MonitorUpdateInput = {};
    if (input.name !== undefined) data.name = input.name.trim();
    if (input.url !== undefined) data.url = input.url.trim();
    if (input.method !== undefined) data.method = input.method;
    if (input.expectedStatusCode !== undefined)
      data.expectedStatusCode = input.expectedStatusCode;
    if (input.expectedKeyword !== undefined)
      data.expectedKeyword = input.expectedKeyword.trim() || null;
    if (input.intervalSeconds !== undefined)
      data.intervalSeconds = input.intervalSeconds;
    if (input.timeoutMs !== undefined) data.timeoutMs = input.timeoutMs;
    if (input.failureThreshold !== undefined)
      data.failureThreshold = input.failureThreshold;
    if (input.recoveryThreshold !== undefined)
      data.recoveryThreshold = input.recoveryThreshold;

    return db.monitor.update({ where: { id: monitorId }, data });
  }

  async pause(workspaceId: string, monitorId: string) {
    const db = await this.database.getClient();
    return this.transitionStatus(db, workspaceId, monitorId, 'PAUSED');
  }

  async resume(workspaceId: string, monitorId: string) {
    const db = await this.database.getClient();
    return this.transitionStatus(db, workspaceId, monitorId, 'PENDING');
  }

  async checkNow(workspaceId: string, monitorId: string) {
    const db = await this.database.getClient();
    const monitor = await db.monitor.findFirst({
      where: { id: monitorId, workspaceId },
    });
    if (!monitor) throw new NotFoundException('Monitor not found');
    if (monitor.status === 'PAUSED') {
      throw new BadRequestException('Cannot check a paused monitor');
    }

    await db.monitor.update({
      where: { id: monitorId },
      data: { nextCheckAt: new Date() },
    });

    return { scheduled: true };
  }

  private async transitionStatus(
    db: DbClient,
    workspaceId: string,
    monitorId: string,
    targetStatus: MonitorStatus,
  ) {
    const monitor = await db.monitor.findFirst({
      where: { id: monitorId, workspaceId },
    });
    if (!monitor) throw new NotFoundException('Monitor not found');

    const validTransitions: Record<string, MonitorStatus[]> = {
      PENDING: ['PAUSED'],
      UP: ['PAUSED'],
      UNSTABLE: ['PAUSED'],
      DOWN: ['PAUSED'],
      PAUSED: ['PENDING'],
    };

    const allowedTargets = validTransitions[monitor.status] ?? [];
    if (!allowedTargets.includes(targetStatus)) {
      throw new BadRequestException(
        `Cannot transition from ${monitor.status} to ${targetStatus}`,
      );
    }

    const updateData: Prisma.MonitorUpdateInput = { status: targetStatus };
    if (targetStatus === 'PENDING') {
      updateData.consecutiveFailures = 0;
      updateData.consecutiveSuccesses = 0;
      updateData.isActive = true;
    }
    if (targetStatus === 'PAUSED') {
      updateData.isActive = false;
    }

    return db.monitor.update({ where: { id: monitorId }, data: updateData });
  }
}
