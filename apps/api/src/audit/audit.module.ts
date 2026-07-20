import { Global, Module } from '@nestjs/common';
import { AuditService } from './audit.service';
import { DatabaseService } from '../database.service';

@Global()
@Module({
  providers: [AuditService, DatabaseService],
  exports: [AuditService],
})
export class AuditModule {}
