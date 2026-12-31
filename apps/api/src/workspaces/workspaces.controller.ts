import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/authenticated-request';
import { WorkspacesService } from './workspaces.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { WorkspaceRbacGuard } from './workspace-rbac.guard';

@UseGuards(JwtAuthGuard)
@Controller('workspaces')
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Get()
  async getWorkspaces(@Req() request: AuthenticatedRequest) {
    return this.workspacesService.getUserWorkspaces(request.user.id);
  }

  @UseGuards(WorkspaceRbacGuard)
  @Get(':workspaceId')
  async getWorkspaceDetails(@Param('workspaceId') workspaceId: string) {
    return this.workspacesService.getWorkspaceDetails(workspaceId);
  }
}
