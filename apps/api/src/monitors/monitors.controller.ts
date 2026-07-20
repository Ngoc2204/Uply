import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { MonitorsService } from './monitors.service';
import {
  CreateMonitorDto,
  UpdateMonitorDto,
  ListMonitorsQueryDto,
} from './monitors.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { WorkspaceRbacGuard } from '../workspaces/workspace-rbac.guard';

@UseGuards(JwtAuthGuard, WorkspaceRbacGuard)
@Controller('workspaces/:workspaceId')
export class MonitorsController {
  constructor(private readonly monitorsService: MonitorsService) {}

  @Post('clients/:clientId/monitors')
  async create(
    @Param('workspaceId') workspaceId: string,
    @Param('clientId') clientId: string,
    @Body() input: CreateMonitorDto,
  ) {
    return this.monitorsService.create(workspaceId, clientId, input);
  }

  @Get('monitors')
  async listAll(
    @Param('workspaceId') workspaceId: string,
    @Query() query: ListMonitorsQueryDto,
  ) {
    return this.monitorsService.list(workspaceId, undefined, query);
  }

  @Get('clients/:clientId/monitors')
  async listByClient(
    @Param('workspaceId') workspaceId: string,
    @Param('clientId') clientId: string,
    @Query() query: ListMonitorsQueryDto,
  ) {
    return this.monitorsService.list(workspaceId, clientId, query);
  }

  @Get('monitors/:monitorId')
  async getById(
    @Param('workspaceId') workspaceId: string,
    @Param('monitorId') monitorId: string,
  ) {
    return this.monitorsService.getById(workspaceId, monitorId);
  }

  @Patch('monitors/:monitorId')
  async update(
    @Param('workspaceId') workspaceId: string,
    @Param('monitorId') monitorId: string,
    @Body() input: UpdateMonitorDto,
  ) {
    return this.monitorsService.update(workspaceId, monitorId, input);
  }

  @Post('monitors/:monitorId/pause')
  async pause(
    @Param('workspaceId') workspaceId: string,
    @Param('monitorId') monitorId: string,
  ) {
    return this.monitorsService.pause(workspaceId, monitorId);
  }

  @Post('monitors/:monitorId/resume')
  async resume(
    @Param('workspaceId') workspaceId: string,
    @Param('monitorId') monitorId: string,
  ) {
    return this.monitorsService.resume(workspaceId, monitorId);
  }

  @Post('monitors/:monitorId/check-now')
  async checkNow(
    @Param('workspaceId') workspaceId: string,
    @Param('monitorId') monitorId: string,
  ) {
    return this.monitorsService.checkNow(workspaceId, monitorId);
  }
}
