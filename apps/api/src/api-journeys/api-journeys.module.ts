import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { DatabaseService } from '../database.service';
import { ApiJourneysController } from './api-journeys.controller';
import { ApiJourneysService } from './api-journeys.service';

@Module({
  imports: [AuditModule],
  controllers: [ApiJourneysController],
  providers: [ApiJourneysService, DatabaseService],
})
export class ApiJourneysModule {}
