import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Cron } from '@nestjs/schedule';
import { DatabaseService } from '../database.service';

const DISPATCH_BATCH = 50;

@Injectable()
export class DispatcherService {
  private readonly logger = new Logger(DispatcherService.name);

  constructor(
    private readonly database: DatabaseService,
    @InjectQueue('monitor-checks') private readonly checkQueue: Queue,
    @InjectQueue('api-journeys') private readonly journeyQueue: Queue,
  ) {}

  @Cron('*/20 * * * * *')
  async dispatchDueMonitors() {
    try {
      const now = new Date();
      const monitors = await this.claimDueMonitors(now);
      if (monitors.length === 0) return;

      const scheduledAt = now.toISOString();
      await this.checkQueue.addBulk(
        monitors.map((monitor) => ({
          name: 'http-check',
          data: {
            monitorId: monitor.id,
            workspaceId: monitor.workspaceId,
            scheduledAt,
          },
          opts: {
            jobId: `monitor-${monitor.id}-${now.getTime()}`,
            attempts: 3,
            backoff: { type: 'exponential', delay: 1000 },
            removeOnComplete: 100,
            removeOnFail: 50,
          },
        })),
      );
      this.logger.log(`Dispatched ${monitors.length} monitor checks`);
    } catch (error) {
      this.logger.error('Dispatch error', (error as Error).message);
    }
  }

  @Cron('10,30,50 * * * * *')
  async dispatchDueJourneys() {
    try {
      const now = new Date();
      const journeys = await this.claimDueJourneys(now);
      if (journeys.length === 0) return;

      const scheduledAt = now.toISOString();
      await this.journeyQueue.addBulk(
        journeys.map((journey) => ({
          name: 'api-journey',
          data: {
            journeyId: journey.id,
            workspaceId: journey.workspaceId,
            scheduledAt,
            deploymentId: journey.pendingDeploymentId ?? undefined,
          },
          opts: {
            jobId: `journey-${journey.id}-${now.getTime()}`,
            attempts: 2,
            backoff: { type: 'exponential', delay: 1000 },
            removeOnComplete: 100,
            removeOnFail: 50,
          },
        })),
      );
      this.logger.log(`Dispatched ${journeys.length} API journeys`);
    } catch (error) {
      this.logger.error('Journey dispatch error', (error as Error).message);
    }
  }

  // Row locks only last as long as their transaction, so selecting due rows and
  // moving them to the next slot must share one. Otherwise two workers can
  // claim the same row.
  private async claimDueMonitors(now: Date) {
    const db = await this.database.getClient();
    return db.$transaction(async (tx) => {
      const due = await tx.$queryRaw<
        Array<{ id: string; workspaceId: string; intervalSeconds: number }>
      >`
        SELECT id, "workspaceId", "intervalSeconds"
        FROM "Monitor"
        WHERE "isActive" = true
          AND ("nextCheckAt" IS NULL
            OR "nextCheckAt" <= (NOW() AT TIME ZONE 'UTC'))
        ORDER BY "nextCheckAt" ASC NULLS FIRST
        LIMIT ${DISPATCH_BATCH}
        FOR UPDATE SKIP LOCKED`;
      for (const monitor of due) {
        await tx.monitor.update({
          where: { id: monitor.id },
          data: { nextCheckAt: addSeconds(now, monitor.intervalSeconds) },
        });
      }
      return due;
    });
  }

  private async claimDueJourneys(now: Date) {
    const db = await this.database.getClient();
    return db.$transaction(async (tx) => {
      const due = await tx.$queryRaw<
        Array<{
          id: string;
          workspaceId: string;
          intervalSeconds: number;
          pendingDeploymentId: string | null;
        }>
      >`
        SELECT id, "workspaceId", "intervalSeconds", "pendingDeploymentId"
        FROM "ApiJourney"
        WHERE "isActive" = true
          AND ("nextRunAt" IS NULL
            OR "nextRunAt" <= (NOW() AT TIME ZONE 'UTC'))
        ORDER BY "nextRunAt" ASC NULLS FIRST
        LIMIT ${DISPATCH_BATCH}
        FOR UPDATE SKIP LOCKED`;
      for (const journey of due) {
        await tx.apiJourney.update({
          where: { id: journey.id },
          data: {
            nextRunAt: addSeconds(now, journey.intervalSeconds),
            pendingDeploymentId: null,
          },
        });
      }
      return due;
    });
  }
}

function addSeconds(date: Date, seconds: number) {
  return new Date(date.getTime() + seconds * 1000);
}
