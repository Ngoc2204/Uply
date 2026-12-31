import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/authenticated-request';
import { MonitorsService } from './monitors.service';
import {
  CreateMonitorDto,
  UpdateMonitorDto,
  ListMonitorsQueryDto,
} from './monitors.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { WorkspaceRbacGuard } from '../workspaces/workspace-rbac.guard';
import { AuditService } from '../audit/audit.service';
import { parseLimit } from '../pagination';

@UseGuards(JwtAuthGuard, WorkspaceRbacGuard)
@Controller('workspaces/:workspaceId')
export class MonitorsController {
  constructor(
    private readonly monitorsService: MonitorsService,
    private readonly audit: AuditService,
  ) {}

  @Post('clients/:clientId/monitors')
  async create(
    @Param('workspaceId') workspaceId: string,
    @Param('clientId') clientId: string,
    @Body() input: CreateMonitorDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const monitor = await this.monitorsService.create(
      workspaceId,
      clientId,
      input,
    );
    await this.audit.log({
      workspaceId,
      actorId: request.user.id,
      action: 'monitor.create',
      entityType: 'Monitor',
      entityId: monitor.id,
      metadata: { name: monitor.name, url: monitor.url },
    });
    return monitor;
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

  @Get('monitors/:monitorId/checks')
  async getChecks(
    @Param('workspaceId') workspaceId: string,
    @Param('monitorId') monitorId: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ) {
    return this.monitorsService.getChecks(
      workspaceId,
      monitorId,
      cursor,
      parseLimit(limit),
    );
  }

  @Get('monitors/:monitorId/uptime')
  async getUptime(
    @Param('workspaceId') workspaceId: string,
    @Param('monitorId') monitorId: string,
  ) {
    return this.monitorsService.getUptime(workspaceId, monitorId);
  }

  @Patch('monitors/:monitorId')
  async update(
    @Param('workspaceId') workspaceId: string,
    @Param('monitorId') monitorId: string,
    @Body() input: UpdateMonitorDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const monitor = await this.monitorsService.update(
      workspaceId,
      monitorId,
      input,
    );
    await this.audit.log({
      workspaceId,
      actorId: request.user.id,
      action: 'monitor.update',
      entityType: 'Monitor',
      entityId: monitorId,
      metadata: { changes: input },
    });
    return monitor;
  }

  @Post('monitors/:monitorId/pause')
  async pause(
    @Param('workspaceId') workspaceId: string,
    @Param('monitorId') monitorId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    const result = await this.monitorsService.pause(workspaceId, monitorId);
    await this.audit.log({
      workspaceId,
      actorId: request.user.id,
      action: 'monitor.pause',
      entityType: 'Monitor',
      entityId: monitorId,
    });
    return result;
  }

  @Post('monitors/:monitorId/resume')
  async resume(
    @Param('workspaceId') workspaceId: string,
    @Param('monitorId') monitorId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    const result = await this.monitorsService.resume(workspaceId, monitorId);
    await this.audit.log({
      workspaceId,
      actorId: request.user.id,
      action: 'monitor.resume',
      entityType: 'Monitor',
      entityId: monitorId,
    });
    return result;
  }

  @Post('monitors/:monitorId/check-now')
  async checkNow(
    @Param('workspaceId') workspaceId: string,
    @Param('monitorId') monitorId: string,
  ) {
    return this.monitorsService.checkNow(workspaceId, monitorId);
  }
}
