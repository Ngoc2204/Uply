import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { DatabaseService } from '../database.service';
import { ApiJourneysController } from './api-journeys.controller';
import { ApiJourneysService } from './api-journeys.service';
import { DeploymentsController } from './deployments.controller';

@Module({
  imports: [AuditModule],
  controllers: [ApiJourneysController, DeploymentsController],
  providers: [ApiJourneysService, DatabaseService],
})
export class ApiJourneysModule {}
