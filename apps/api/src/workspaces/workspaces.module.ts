import { Module } from '@nestjs/common';
import { WorkspacesController } from './workspaces.controller';
import { WorkspacesService } from './workspaces.service';
import { DatabaseService } from '../database.service';

@Module({
  controllers: [WorkspacesController],
  providers: [WorkspacesService, DatabaseService],
})
export class WorkspacesModule {}
