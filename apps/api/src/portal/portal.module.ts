import { Module } from '@nestjs/common';
import { PortalController } from './portal.controller';
import { PortalService } from './portal.service';
import { PortalGuard } from './portal.guard';
import { DatabaseService } from '../database.service';

@Module({
  controllers: [PortalController],
  providers: [PortalService, PortalGuard, DatabaseService],
})
export class PortalModule {}
