import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { AppService } from './app.service';
import { MonitoringModule } from './monitoring/monitoring.module';
import { redisConnection } from './redis-connection';

@Module({
  imports: [
    BullModule.forRoot({ connection: redisConnection() }),
    MonitoringModule,
  ],
  providers: [AppService],
})
export class AppModule {}
