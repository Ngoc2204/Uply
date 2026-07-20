import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../database.service';
import { createTransport } from 'nodemailer';

interface NotificationJobData {
  incidentId: string;
  workspaceId: string;
  monitorId: string;
  eventType: 'MONITOR_DOWN' | 'MONITOR_RECOVERED';
  monitorName: string;
  monitorUrl: string;
}

@Processor('notifications')
@Injectable()
export class NotificationProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationProcessor.name);

  constructor(private readonly database: DatabaseService) {
    super();
  }

  async process(job: Job<NotificationJobData>): Promise<void> {
    const { incidentId, workspaceId, monitorId, eventType, monitorName, monitorUrl } = job.data;
    const db = await this.database.getClient();

    // Get notification channels for workspace
    const channels = await db.notificationChannel.findMany({
      where: { workspaceId, type: 'EMAIL' },
    });

    if (channels.length === 0) {
      this.logger.log(`No notification channels for workspace ${workspaceId}`);
      return;
    }

    for (const channel of channels) {
      const deduplicationKey = `${eventType}:${incidentId}:${channel.id}`;

      // Check deduplication
      const existing = await db.notificationDelivery.findUnique({
        where: { deduplicationKey },
      });

      if (existing) {
        this.logger.log(`Notification already delivered: ${deduplicationKey}`);
        continue;
      }

      // Create delivery record
      const delivery = await db.notificationDelivery.create({
        data: {
          channelId: channel.id,
          incidentId,
          eventType,
          deduplicationKey,
          status: 'PENDING',
          attempts: 0,
        },
      });

      // Send email
      try {
        const config = channel.config as { to: string };
        const subject =
          eventType === 'MONITOR_DOWN'
            ? `[DOWN] ${monitorName} is down`
            : `[RECOVERED] ${monitorName} has recovered`;

        const body =
          eventType === 'MONITOR_DOWN'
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
            lastAttemptAt: new Date(),
          },
        });

        this.logger.log(`Sent ${eventType} notification to ${config.to}`);
      } catch (err) {
        this.logger.error(`Failed to send notification: ${(err as Error).message}`);

        await db.notificationDelivery.update({
          where: { id: delivery.id },
          data: {
            status: 'FAILED',
            attempts: { increment: 1 },
            lastAttemptAt: new Date(),
            errorMessage: (err as Error).message.slice(0, 500),
          },
        });

        throw err; // BullMQ will retry
      }
    }
  }
}
