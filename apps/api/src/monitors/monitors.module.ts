import { Module } from '@nestjs/common';
import { MonitorsController } from './monitors.controller';
import { MonitorsService } from './monitors.service';
import { DatabaseService } from '../database.service';

@Module({
  controllers: [MonitorsController],
  providers: [MonitorsService, DatabaseService],
  exports: [MonitorsService],
})
export class MonitorsModule {}
