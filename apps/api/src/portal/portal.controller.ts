import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';
import { PortalService } from './portal.service';
import { PortalGuard, type PortalRequest } from './portal.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { parseLimit } from '../pagination';

@UseGuards(JwtAuthGuard, PortalGuard)
@Controller('portal')
export class PortalController {
  constructor(private readonly portalService: PortalService) {}

  @Get('monitors')
  async listMonitors(@Req() request: PortalRequest) {
    const client = request.portalClient;
    return this.portalService.getMonitors(client.id, client.workspaceId);
  }

  @Get('monitors/:monitorId')
  async getMonitor(
    @Param('monitorId') monitorId: string,
    @Req() request: PortalRequest,
  ) {
    const client = request.portalClient;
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
    @Req() request: PortalRequest,
  ) {
    const client = request.portalClient;
    return this.portalService.getChecks(
      client.id,
      client.workspaceId,
      monitorId,
      cursor,
      parseLimit(limit),
    );
  }
}
