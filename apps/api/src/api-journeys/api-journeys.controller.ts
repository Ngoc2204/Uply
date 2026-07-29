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
import { AuditService } from '../audit/audit.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { WorkspaceRbacGuard } from '../workspaces/workspace-rbac.guard';
import {
  CreateApiJourneyDto,
  UpdateApiJourneyDto,
  UpsertJourneySecretDto,
} from './api-journeys.dto';
import { ApiJourneysService } from './api-journeys.service';

@UseGuards(JwtAuthGuard, WorkspaceRbacGuard)
@Controller('workspaces/:workspaceId')
export class ApiJourneysController {
  constructor(
    private readonly journeys: ApiJourneysService,
    private readonly audit: AuditService,
  ) {}

  @Post('clients/:clientId/api-journeys')
  async create(
    @Param('workspaceId') workspaceId: string,
    @Param('clientId') clientId: string,
    @Body() input: CreateApiJourneyDto,
    @Req() request: Request,
  ) {
    const journey = await this.journeys.create(workspaceId, clientId, input);
    const actorId =
      request.user &&
      'id' in request.user &&
      typeof request.user.id === 'string'
        ? request.user.id
        : undefined;
    await this.audit.log({
      workspaceId,
      actorId,
      action: 'api-journey.create',
      entityType: 'ApiJourney',
      entityId: journey.id,
      metadata: { name: journey.name, steps: journey.steps.length },
    });
    return journey;
  }

  @Get('api-journeys')
  list(@Param('workspaceId') workspaceId: string) {
    return this.journeys.list(workspaceId);
  }

  @Get('deployment-webhook')
  getDeploymentWebhook(@Param('workspaceId') workspaceId: string) {
    return this.journeys.getDeploymentWebhook(workspaceId);
  }

  @Post('deployment-webhook/rotate')
  rotateDeploymentWebhook(@Param('workspaceId') workspaceId: string) {
    return this.journeys.rotateDeploymentWebhook(workspaceId);
  }

  @Get('api-journeys/:journeyId')
  getById(
    @Param('workspaceId') workspaceId: string,
    @Param('journeyId') journeyId: string,
  ) {
    return this.journeys.getById(workspaceId, journeyId);
  }

  @Patch('api-journeys/:journeyId')
  update(
    @Param('workspaceId') workspaceId: string,
    @Param('journeyId') journeyId: string,
    @Body() input: UpdateApiJourneyDto,
  ) {
    return this.journeys.update(workspaceId, journeyId, input);
  }

  @Post('api-journeys/:journeyId/run')
  runNow(
    @Param('workspaceId') workspaceId: string,
    @Param('journeyId') journeyId: string,
  ) {
    return this.journeys.runNow(workspaceId, journeyId);
  }

  @Get('api-journeys/:journeyId/runs')
  getRuns(
    @Param('workspaceId') workspaceId: string,
    @Param('journeyId') journeyId: string,
    @Query('limit') limit?: string,
  ) {
    return this.journeys.getRuns(workspaceId, journeyId, Number(limit) || 30);
  }

  @Get('api-journeys/:journeyId/secrets')
  listSecrets(
    @Param('workspaceId') workspaceId: string,
    @Param('journeyId') journeyId: string,
  ) {
    return this.journeys.listSecrets(workspaceId, journeyId);
  }

  @Post('api-journeys/:journeyId/secrets')
  upsertSecret(
    @Param('workspaceId') workspaceId: string,
    @Param('journeyId') journeyId: string,
    @Body() input: UpsertJourneySecretDto,
  ) {
    return this.journeys.upsertSecret(
      workspaceId,
      journeyId,
      input.name,
      input.value,
    );
  }

  @Delete('api-journeys/:journeyId/secrets/:secretId')
  deleteSecret(
    @Param('workspaceId') workspaceId: string,
    @Param('journeyId') journeyId: string,
    @Param('secretId') secretId: string,
  ) {
    return this.journeys.deleteSecret(workspaceId, journeyId, secretId);
  }

  @Delete('api-journeys/:journeyId')
  delete(
    @Param('workspaceId') workspaceId: string,
    @Param('journeyId') journeyId: string,
  ) {
    return this.journeys.delete(workspaceId, journeyId);
  }
}
