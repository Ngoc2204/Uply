import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../database.service';
import { createTransport } from 'nodemailer';

interface NotificationJobData {
  incidentId?: string;
  journeyRunId?: string;
  workspaceId: string;
  monitorId?: string;
  eventType:
    | 'MONITOR_DOWN'
    | 'MONITOR_RECOVERED'
    | 'JOURNEY_FAILED'
    | 'JOURNEY_RECOVERED';
  monitorName?: string;
  monitorUrl?: string;
  journeyName?: string;
  failedStep?: number;
  errorMessage?: string;
}

@Processor('notifications')
@Injectable()
export class NotificationProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationProcessor.name);

  constructor(private readonly database: DatabaseService) {
    super();
  }

  async process(job: Job<NotificationJobData>): Promise<void> {
    const {
      incidentId,
      journeyRunId,
      workspaceId,
      eventType,
      monitorName,
      monitorUrl,
      journeyName,
      failedStep,
      errorMessage,
    } = job.data;
    const db = await this.database.getClient();

    // Get notification channels for workspace
    const channels = await db.notificationChannel.findMany({
      where: { workspaceId, type: 'EMAIL' },
    });

    if (channels.length === 0) {
      this.logger.log(`No notification channels for workspace ${workspaceId}`);
      return;
    }

    const entityId = incidentId ?? journeyRunId;
    if (!entityId) throw new Error('Notification entity is required');
    let lastError: Error | undefined;

    for (const channel of channels) {
      const deduplicationKey = `${eventType}:${entityId}:${channel.id}`;

      // One row per event and channel. A row that is not SENT is a previous
      // attempt that failed, so a queue retry must pick it up again.
      const delivery = await db.notificationDelivery.upsert({
        where: { deduplicationKey },
        update: {},
        create: {
          channelId: channel.id,
          incidentId,
          journeyRunId,
          eventType,
          deduplicationKey,
        },
      });

      if (delivery.status === 'SENT') {
        this.logger.log(`Notification already delivered: ${deduplicationKey}`);
        continue;
      }

      // Send email
      try {
        const config = channel.config as { to: string };
        const isJourney = eventType.startsWith('JOURNEY_');
        const isFailure =
          eventType === 'MONITOR_DOWN' || eventType === 'JOURNEY_FAILED';
        const subject = isJourney
          ? isFailure
            ? `[FAILED] API journey ${journeyName}`
            : `[RECOVERED] API journey ${journeyName}`
          : isFailure
            ? `[DOWN] ${monitorName} is down`
            : `[RECOVERED] ${monitorName} has recovered`;

        const body = isJourney
          ? isFailure
            ? `API journey "${journeyName}" failed at step ${failedStep ?? 'unknown'}.\n\n${errorMessage ?? 'Open Uply for details.'}`
            : `API journey "${journeyName}" has recovered. All business assertions are passing.`
          : isFailure
            ? `Monitor "${monitorName}" (${monitorUrl}) is DOWN.\n\nPlease check the dashboard for details.`
            : `Monitor "${monitorName}" (${monitorUrl}) has RECOVERED.\n\nAll checks are now passing.`;

        // Use Mailpit (local) or real SMTP (production)
        const transport = createTransport({
          host: process.env.SMTP_HOST ?? 'localhost',
          port: parseInt(process.env.SMTP_PORT ?? '1025', 10),
          secure: false,
        });

        await transport.sendMail({
          from: process.env.SMTP_FROM ?? 'uply@localhost',
          to: config.to,
          subject,
          text: body,
        });

        await db.notificationDelivery.update({
          where: { id: delivery.id },
          data: {
            status: 'SENT',
            attempts: { increment: 1 },
            lastAttemptAt: new Date(),
            errorMessage: null,
          },
        });

        this.logger.log(`Sent ${eventType} notification to ${config.to}`);
      } catch (err) {
        this.logger.error(
          `Failed to send notification: ${(err as Error).message}`,
        );

        await db.notificationDelivery.update({
          where: { id: delivery.id },
          data: {
            status: 'FAILED',
            attempts: { increment: 1 },
            lastAttemptAt: new Date(),
            errorMessage: (err as Error).message.slice(0, 500),
          },
        });

        lastError = err as Error;
      }
    }

    // Every channel got its attempt; throwing lets BullMQ retry the failed ones.
    if (lastError) throw lastError;
  }
}
