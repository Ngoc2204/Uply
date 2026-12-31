import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/authenticated-request';
import { ClientsService } from './clients.service';
import {
  CreateClientDto,
  UpdateClientDto,
  ListClientsQueryDto,
} from './clients.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { WorkspaceRbacGuard } from '../workspaces/workspace-rbac.guard';
import { AuditService } from '../audit/audit.service';

@UseGuards(JwtAuthGuard, WorkspaceRbacGuard)
@Controller('workspaces/:workspaceId/clients')
export class ClientsController {
  constructor(
    private readonly clientsService: ClientsService,
    private readonly audit: AuditService,
  ) {}

  @Post()
  async create(
    @Param('workspaceId') workspaceId: string,
    @Body() input: CreateClientDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const client = await this.clientsService.create(workspaceId, input);
    await this.audit.log({
      workspaceId,
      actorId: request.user.id,
      action: 'client.create',
      entityType: 'Client',
      entityId: client.id,
      metadata: { name: client.name, slug: client.slug },
    });
    return client;
  }

  @Get()
  async list(
    @Param('workspaceId') workspaceId: string,
    @Query() query: ListClientsQueryDto,
  ) {
    return this.clientsService.list(workspaceId, query);
  }

  @Get(':clientId')
  async getById(
    @Param('workspaceId') workspaceId: string,
    @Param('clientId') clientId: string,
  ) {
    return this.clientsService.getById(workspaceId, clientId);
  }

  @Patch(':clientId')
  async update(
    @Param('workspaceId') workspaceId: string,
    @Param('clientId') clientId: string,
    @Body() input: UpdateClientDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const client = await this.clientsService.update(
      workspaceId,
      clientId,
      input,
    );
    await this.audit.log({
      workspaceId,
      actorId: request.user.id,
      action: 'client.update',
      entityType: 'Client',
      entityId: clientId,
      metadata: { changes: input },
    });
    return client;
  }

  @Delete(':clientId')
  async archive(
    @Param('workspaceId') workspaceId: string,
    @Param('clientId') clientId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    const client = await this.clientsService.archive(workspaceId, clientId);
    await this.audit.log({
      workspaceId,
      actorId: request.user.id,
      action: 'client.archive',
      entityType: 'Client',
      entityId: clientId,
    });
    return client;
  }
}
