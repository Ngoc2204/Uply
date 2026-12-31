import { Processor, WorkerHost, InjectQueue } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '@uply/database';
import { DatabaseService } from '../database.service';
import { SsrfService } from './ssrf.service';

interface CheckJobData {
  monitorId: string;
  workspaceId: string;
  scheduledAt: string;
}

type TxClient = Omit<
  Prisma.TransactionClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
>;

@Processor('monitor-checks')
@Injectable()
export class CheckProcessor extends WorkerHost {
  private readonly logger = new Logger(CheckProcessor.name);

  constructor(
    private readonly database: DatabaseService,
    private readonly ssrf: SsrfService,
    @InjectQueue('notifications') private readonly notificationQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<CheckJobData>): Promise<void> {
    const { monitorId, workspaceId, scheduledAt } = job.data;
    const db = await this.database.getClient();

    // Fetch current monitor config
    const monitor = await db.monitor.findFirst({
      where: { id: monitorId, workspaceId },
    });

    if (!monitor) {
      this.logger.warn(`Monitor ${monitorId} not found, skipping`);
      return;
    }

    // Skip if paused or inactive
    if (monitor.status === 'PAUSED' || !monitor.isActive) {
      this.logger.log(`Monitor ${monitorId} is paused, skipping`);
      return;
    }

    // Idempotency: check if a check already exists for this scheduledAt
    const existingCheck = await db.monitorCheck.findFirst({
      where: {
        monitorId,
        checkedAt: new Date(scheduledAt),
      },
    });

    if (existingCheck) {
      this.logger.log(
        `Check already exists for monitor ${monitorId} at ${scheduledAt}, skipping`,
      );
      return;
    }

    // Perform HTTP check
    const startTime = Date.now();
    let statusCode: number | undefined;
    let errorMessage: string | undefined;
    let isSuccess = false;

    try {
      const url = this.ssrf.validateUrl(monitor.url);
      await this.ssrf.resolveAndValidate(url.hostname);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), monitor.timeoutMs);

      const response = await fetch(monitor.url, {
        method: monitor.method,
        signal: controller.signal,
        redirect: 'follow',
      });

      clearTimeout(timeoutId);

      statusCode = response.status;

      // Read limited body for keyword check
      let body = '';
      if (monitor.expectedKeyword) {
        const text = await response.text();
        body = text.slice(0, 10000);
      }

      // Check status code
      const statusOk = statusCode === monitor.expectedStatusCode;

      // Check keyword
      let keywordOk = true;
      if (monitor.expectedKeyword && body) {
        keywordOk = body.includes(monitor.expectedKeyword);
      }

      isSuccess = statusOk && keywordOk;

      if (!isSuccess) {
        const reasons: string[] = [];
        if (!statusOk)
          reasons.push(
            `expected status ${monitor.expectedStatusCode}, got ${statusCode}`,
          );
        if (!keywordOk)
          reasons.push(`keyword "${monitor.expectedKeyword}" not found`);
        errorMessage = reasons.join('; ');
      }
    } catch (err) {
      isSuccess = false;
      const msg = (err as Error).message;
      // Sanitize error - don't leak internal details
      if (
        msg.includes('fetch failed') ||
        msg.includes('ENOTFOUND') ||
        msg.includes('ECONNREFUSED')
      ) {
        errorMessage = 'Connection failed';
      } else if (msg.includes('aborted') || msg.includes('timeout')) {
        errorMessage = 'Request timed out';
      } else if (msg.startsWith('SSRF blocked:')) {
        errorMessage = 'URL validation failed';
      } else {
        errorMessage = 'Check failed';
      }
    }

    const responseTimeMs = Date.now() - startTime;

    // Collect notification events to dispatch after transaction
    const notificationEvents: Array<{
      incidentId: string;
      workspaceId: string;
      monitorId: string;
      eventType: 'MONITOR_DOWN' | 'MONITOR_RECOVERED';
      monitorName: string;
      monitorUrl: string;
    }> = [];

    // Save check and update monitor state in a transaction
    await db.$transaction(async (tx: TxClient) => {
      await tx.monitorCheck.create({
        data: {
          monitorId,
          workspaceId,
          statusCode: statusCode ?? null,
          responseTimeMs,
          isSuccess,
          errorMessage,
          checkedAt: new Date(scheduledAt),
        },
      });

      const updateData: any = {
        lastCheckedAt: new Date(scheduledAt),
        lastResponseTimeMs: responseTimeMs,
      };

      if (isSuccess) {
        updateData.consecutiveSuccesses = { increment: 1 };
        updateData.consecutiveFailures = 0;

        if (monitor.status === 'UNSTABLE' || monitor.status === 'PENDING') {
          updateData.status = 'UP';
        } else if (monitor.status === 'DOWN') {
          const newSuccessCount = monitor.consecutiveSuccesses + 1;
          if (newSuccessCount >= monitor.recoveryThreshold) {
            updateData.status = 'UP';
            const resolved = await tx.incident.updateMany({
              where: { monitorId, status: { in: ['OPEN', 'ACKNOWLEDGED'] } },
              data: { status: 'RESOLVED', resolvedAt: new Date() },
            });
            if (resolved.count > 0) {
              const incident = await tx.incident.findFirst({
                where: { monitorId, status: 'RESOLVED' },
                orderBy: { resolvedAt: 'desc' },
              });
              if (incident) {
                notificationEvents.push({
                  incidentId: incident.id,
                  workspaceId,
                  monitorId,
                  eventType: 'MONITOR_RECOVERED',
                  monitorName: monitor.name,
                  monitorUrl: monitor.url,
                });
              }
            }
          }
        }
      } else {
        updateData.consecutiveFailures = { increment: 1 };
        updateData.consecutiveSuccesses = 0;

        if (monitor.status === 'UP' || monitor.status === 'PENDING') {
          const newFailCount = monitor.consecutiveFailures + 1;
          if (newFailCount >= monitor.failureThreshold) {
            updateData.status = 'DOWN';
            const existingIncident = await tx.incident.findFirst({
              where: { monitorId, status: { in: ['OPEN', 'ACKNOWLEDGED'] } },
            });
            if (!existingIncident) {
              const incident = await tx.incident.create({
                data: { monitorId, workspaceId, status: 'OPEN' },
              });
              notificationEvents.push({
                incidentId: incident.id,
                workspaceId,
                monitorId,
                eventType: 'MONITOR_DOWN',
                monitorName: monitor.name,
                monitorUrl: monitor.url,
              });
            }
          } else {
            updateData.status = 'UNSTABLE';
          }
        }
      }

      await tx.monitor.update({
        where: { id: monitorId },
        data: updateData,
      });
    });

    // Dispatch notifications after transaction
    for (const event of notificationEvents) {
      await this.notificationQueue.add('send-notification', event, {
        jobId: `${event.eventType}:${event.incidentId}`,
        attempts: 3,
        backoff: { type: 'exponential', delay: 30000 },
        removeOnComplete: 50,
        removeOnFail: 50,
      });
    }

    this.logger.log(
      `Check ${monitorId}: ${isSuccess ? 'UP' : 'FAILED'} (${responseTimeMs}ms)`,
    );
  }
}
