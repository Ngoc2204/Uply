import { Processor, WorkerHost, InjectQueue } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../database.service';
import { readLimitedText } from './http-body';
import { nextMonitorState } from './monitor-state';
import { SsrfError, SsrfService } from './ssrf.service';

interface CheckJobData {
  monitorId: string;
  workspaceId: string;
  scheduledAt: string;
}

interface CheckTarget {
  url: string;
  method: string;
  timeoutMs: number;
  expectedStatusCode: number;
  expectedKeyword: string | null;
}

interface CheckResult {
  isSuccess: boolean;
  statusCode?: number;
  errorMessage?: string;
  responseTimeMs: number;
}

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
    const { monitorId, workspaceId } = job.data;
    const checkedAt = new Date(job.data.scheduledAt);
    const db = await this.database.getClient();

    const monitor = await db.monitor.findFirst({
      where: { id: monitorId, workspaceId },
    });
    if (!monitor?.isActive) {
      this.logger.log(`Monitor ${monitorId} is missing or paused, skipping`);
      return;
    }

    // Avoids a pointless request when a job is redelivered. The unique index on
    // (monitorId, checkedAt) below is what actually guarantees idempotency.
    const alreadyChecked = await db.monitorCheck.findUnique({
      where: { monitorId_checkedAt: { monitorId, checkedAt } },
      select: { id: true },
    });
    if (alreadyChecked) return;

    const result = await this.runCheck(monitor);

    const event = await db.$transaction(async (tx) => {
      // Serialise state changes per monitor, then re-read: the monitor may have
      // been paused, edited or checked again while the request was in flight.
      await tx.$queryRaw`SELECT id FROM "Monitor" WHERE id = ${monitorId} FOR UPDATE`;
      const current = await tx.monitor.findUnique({ where: { id: monitorId } });
      if (!current?.isActive) return null;

      const { count } = await tx.monitorCheck.createMany({
        data: [
          {
            monitorId,
            workspaceId,
            statusCode: result.statusCode ?? null,
            responseTimeMs: result.responseTimeMs,
            isSuccess: result.isSuccess,
            errorMessage: result.errorMessage,
            checkedAt,
          },
        ],
        skipDuplicates: true,
      });
      if (count === 0) return null;

      const next = nextMonitorState(current, current, result.isSuccess);
      await tx.monitor.update({
        where: { id: monitorId },
        data: {
          status: next.status,
          consecutiveFailures: next.consecutiveFailures,
          consecutiveSuccesses: next.consecutiveSuccesses,
          lastCheckedAt: checkedAt,
          lastResponseTimeMs: result.responseTimeMs,
        },
      });

      // An incident can outlive the DOWN state when a monitor is paused and
      // resumed, so look it up instead of inferring it from the transition.
      const openIncident = await tx.incident.findFirst({
        where: { monitorId, resolvedAt: null },
        select: { id: true },
      });

      if (next.status === 'DOWN' && !openIncident) {
        const incident = await tx.incident.create({
          data: { monitorId, workspaceId },
        });
        return {
          incidentId: incident.id,
          eventType: 'MONITOR_DOWN' as const,
        };
      }
      if (next.status === 'UP' && openIncident) {
        await tx.incident.update({
          where: { id: openIncident.id },
          data: { status: 'RESOLVED', resolvedAt: new Date() },
        });
        return {
          incidentId: openIncident.id,
          eventType: 'MONITOR_RECOVERED' as const,
        };
      }
      return null;
    });

    if (event) {
      await this.notificationQueue.add(
        'send-notification',
        {
          ...event,
          workspaceId,
          monitorId,
          monitorName: monitor.name,
          monitorUrl: monitor.url,
        },
        {
          // BullMQ rejects custom job ids containing ":".
          jobId: `${event.eventType}-${event.incidentId}`,
          attempts: 3,
          backoff: { type: 'exponential', delay: 30000 },
          removeOnComplete: 50,
          removeOnFail: 50,
        },
      );
    }

    this.logger.log(
      `Check ${monitorId}: ${result.isSuccess ? 'OK' : 'FAILED'} (${result.responseTimeMs}ms)`,
    );
  }

  private async runCheck(target: CheckTarget): Promise<CheckResult> {
    const startTime = Date.now();
    let statusCode: number | undefined;
    const reasons: string[] = [];

    try {
      // The timeout covers the body too, not just the response headers.
      const response = await this.ssrf.fetch(target.url, {
        method: target.method,
        signal: AbortSignal.timeout(target.timeoutMs),
      });
      statusCode = response.status;

      if (statusCode !== target.expectedStatusCode)
        reasons.push(
          `expected status ${target.expectedStatusCode}, got ${statusCode}`,
        );

      // HEAD responses never have a body to search.
      if (target.expectedKeyword && target.method !== 'HEAD') {
        const { text } = await readLimitedText(response);
        if (!text.includes(target.expectedKeyword))
          reasons.push(`keyword "${target.expectedKeyword}" not found`);
      } else {
        await response.body?.cancel();
      }
    } catch (error) {
      reasons.push(this.describeError(error));
    }

    return {
      isSuccess: reasons.length === 0,
      statusCode,
      errorMessage: reasons.join('; ') || undefined,
      responseTimeMs: Date.now() - startTime,
    };
  }

  /** Maps network errors to safe messages that do not leak internal details. */
  private describeError(error: unknown) {
    if (error instanceof SsrfError) return 'URL validation failed';
    const { name, message } = error as Error;
    if (name === 'TimeoutError') return 'Request timed out';
    if (message === 'Too many redirects') return message;
    if (message.includes('fetch failed')) return 'Connection failed';
    return 'Check failed';
  }
}
