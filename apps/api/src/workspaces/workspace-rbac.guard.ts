import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { DatabaseService } from '../database.service';
import type { Request } from 'express';

@Injectable()
export class WorkspaceRbacGuard implements CanActivate {
  constructor(private readonly database: DatabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const user: any = request.user;
    const workspaceId = request.params.workspaceId as string;

    if (!user || !user.id) {
      throw new ForbiddenException('User not authenticated');
    }

    if (!workspaceId) {
      return true; // No workspaceId in params, bypass
    }

    const client = await this.database.getClient();
    const membership = await client.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: user.id,
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException('You do not have access to this workspace');
    }

    // Attach membership to request for later use if needed
    (request as any).workspaceMembership = membership;

    return true;
  }
}
