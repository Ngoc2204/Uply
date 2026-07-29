import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { DispatcherService } from './dispatcher.service';
import { CheckProcessor } from './check.processor';
import { NotificationProcessor } from './notification.processor';
import { SsrfService } from './ssrf.service';
import { DatabaseService } from '../database.service';
import { JourneyProcessor } from './journey.processor';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    BullModule.registerQueue(
      { name: 'monitor-checks' },
      { name: 'notifications' },
      { name: 'api-journeys' },
    ),
  ],
  providers: [
    DispatcherService,
    CheckProcessor,
    NotificationProcessor,
    SsrfService,
    DatabaseService,
    JourneyProcessor,
  ],
})
export class MonitoringModule {}
