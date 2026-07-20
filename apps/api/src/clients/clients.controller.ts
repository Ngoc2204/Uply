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
import type { Request } from 'express';
import { ClientsService } from './clients.service';
import { CreateClientDto, UpdateClientDto, ListClientsQueryDto } from './clients.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { WorkspaceRbacGuard } from '../workspaces/workspace-rbac.guard';

@UseGuards(JwtAuthGuard, WorkspaceRbacGuard)
@Controller('workspaces/:workspaceId/clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Post()
  async create(
    @Param('workspaceId') workspaceId: string,
    @Body() input: CreateClientDto,
  ) {
    return this.clientsService.create(workspaceId, input);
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
  ) {
    return this.clientsService.update(workspaceId, clientId, input);
  }

  @Delete(':clientId')
  async archive(
    @Param('workspaceId') workspaceId: string,
    @Param('clientId') clientId: string,
  ) {
    return this.clientsService.archive(workspaceId, clientId);
  }
}
