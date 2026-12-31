import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { PortalService } from './portal.service';
import { PortalGuard } from './portal.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard, PortalGuard)
@Controller('portal')
export class PortalController {
  constructor(private readonly portalService: PortalService) {}

  @Get('monitors')
  async listMonitors(@Req() request: Request) {
    const client = (request as any).portalClient;
    return this.portalService.getMonitors(client.id, client.workspaceId);
  }

  @Get('monitors/:monitorId')
  async getMonitor(
    @Param('monitorId') monitorId: string,
    @Req() request: Request,
  ) {
    const client = (request as any).portalClient;
    return this.portalService.getMonitorDetail(
      client.id,
      client.workspaceId,
      monitorId,
    );
  }

  @Get('monitors/:monitorId/checks')
  async getChecks(
    @Param('monitorId') monitorId: string,
    @Query('cursor') cursor: string | undefined,
    @Query('limit') limit: string | undefined,
    @Req() request: Request,
  ) {
    const client = (request as any).portalClient;
    return this.portalService.getChecks(
      client.id,
      client.workspaceId,
      monitorId,
      cursor,
      limit ? parseInt(limit, 10) : undefined,
    );
  }
}
