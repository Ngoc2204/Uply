import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import type { WorkspaceRole } from '@uply/database';
import type { AuthenticatedRequest } from '../auth/authenticated-request';
import { DatabaseService } from '../database.service';

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const WRITE_ROLES = new Set<WorkspaceRole>(['OWNER', 'ADMIN']);

/**
 * Requires membership of `:workspaceId`. Every member may read; only OWNER and
 * ADMIN may change anything, so new write routes are restricted by default.
 */
@Injectable()
export class WorkspaceRbacGuard implements CanActivate {
  constructor(private readonly database: DatabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const workspaceId = request.params.workspaceId as string;

    const client = await this.database.getClient();
    const membership = await client.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId: request.user.id } },
      select: { role: true },
    });

    if (!membership) {
      throw new ForbiddenException('You do not have access to this workspace');
    }
    if (
      !READ_METHODS.has(request.method) &&
      !WRITE_ROLES.has(membership.role)
    ) {
      throw new ForbiddenException('Your role cannot change this workspace');
    }

    return true;
  }
}
