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
    const db = await this.database.getClient();

    try {
      const monitors = await db.$queryRawUnsafe<
        Array<{
          id: string;
          workspaceId: string;
          intervalSeconds: number;
        }>
      >(
        `SELECT id, "workspaceId", "intervalSeconds"
         FROM "Monitor"
         WHERE "isActive" = true
           AND ("nextCheckAt" IS NULL OR "nextCheckAt" <= NOW())
         ORDER BY "nextCheckAt" ASC NULLS FIRST
         LIMIT ${DISPATCH_BATCH}
         FOR UPDATE SKIP LOCKED`,
      );

      if (monitors.length === 0) return;

      const now = new Date();
      const jobs: Array<{
        name: string;
        data: { monitorId: string; workspaceId: string; scheduledAt: string };
        opts: {
          jobId: string;
          attempts: number;
          backoff: { type: string; delay: number };
          removeOnComplete: number;
          removeOnFail: number;
        };
      }> = [];

      for (const m of monitors) {
        const scheduledAt = now.toISOString();
        const nextCheckAt = new Date(now.getTime() + m.intervalSeconds * 1000);
        const jobId = `monitor-${m.id}-${scheduledAt}`;

        // Update nextCheckAt
        await db.monitor.update({
          where: { id: m.id },
          data: { nextCheckAt },
        });

        jobs.push({
          name: 'http-check',
          data: {
            monitorId: m.id,
            workspaceId: m.workspaceId,
            scheduledAt,
          },
          opts: {
            jobId,
            attempts: 3,
            backoff: { type: 'exponential', delay: 1000 },
            removeOnComplete: 100,
            removeOnFail: 50,
          },
        });
      }

      await this.checkQueue.addBulk(jobs);

      if (monitors.length > 0) {
        this.logger.log(`Dispatched ${monitors.length} monitor checks`);
      }
    } catch (err) {
      this.logger.error('Dispatch error', (err as Error).message);
    }
  }

  @Cron('10,30,50 * * * * *')
  async dispatchDueJourneys() {
    const db = await this.database.getClient();
    try {
      const journeys = await db.$queryRawUnsafe<
        Array<{
          id: string;
          workspaceId: string;
          intervalSeconds: number;
          pendingDeploymentId: string | null;
        }>
      >(
        `SELECT id, "workspaceId", "intervalSeconds", "pendingDeploymentId"
         FROM "ApiJourney"
         WHERE "isActive" = true
           AND ("nextRunAt" IS NULL OR "nextRunAt" <= NOW())
         ORDER BY "nextRunAt" ASC NULLS FIRST
         LIMIT ${DISPATCH_BATCH}
         FOR UPDATE SKIP LOCKED`,
      );
      const now = new Date();
      const jobs = [];
      for (const journey of journeys) {
        const scheduledAt = now.toISOString();
        await db.apiJourney.update({
          where: { id: journey.id },
          data: {
            nextRunAt: new Date(now.getTime() + journey.intervalSeconds * 1000),
            pendingDeploymentId: null,
          },
        });
        jobs.push({
          name: 'api-journey',
          data: {
            journeyId: journey.id,
            workspaceId: journey.workspaceId,
            scheduledAt,
            deploymentId: journey.pendingDeploymentId ?? undefined,
          },
          opts: {
            jobId: `journey-${journey.id}-${scheduledAt}`,
            attempts: 2,
            backoff: { type: 'exponential', delay: 1000 },
            removeOnComplete: 100,
            removeOnFail: 50,
          },
        });
      }
      if (jobs.length) {
        await this.journeyQueue.addBulk(jobs);
        this.logger.log(`Dispatched ${jobs.length} API journeys`);
      }
    } catch (error) {
      this.logger.error('Journey dispatch error', (error as Error).message);
    }
  }
}
