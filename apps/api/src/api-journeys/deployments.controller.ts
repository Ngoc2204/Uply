import { Body, Controller, Param, Post } from '@nestjs/common';
import { DeploymentEventDto } from './api-journeys.dto';
import { ApiJourneysService } from './api-journeys.service';

@Controller('deployments')
export class DeploymentsController {
  constructor(private readonly journeys: ApiJourneysService) {}

  @Post(':workspaceId/:token')
  receive(
    @Param('workspaceId') workspaceId: string,
    @Param('token') token: string,
    @Body() input: DeploymentEventDto,
  ) {
    return this.journeys.receiveDeployment(workspaceId, token, input);
  }
}
