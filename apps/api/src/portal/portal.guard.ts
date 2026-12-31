import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/authenticated-request';
import { DatabaseService } from '../database.service';

export type PortalRequest = AuthenticatedRequest & {
  portalClient: { id: string; workspaceId: string };
};

@Injectable()
export class PortalGuard implements CanActivate {
  constructor(private readonly database: DatabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // JwtAuthGuard runs first, so request.user is always present here.
    const request = context.switchToHttp().getRequest<PortalRequest>();

    const db = await this.database.getClient();
    const clientUser = await db.clientUser.findFirst({
      where: { userId: request.user.id },
      select: { client: { select: { id: true, workspaceId: true } } },
    });

    if (!clientUser) {
      throw new ForbiddenException(
        'No client access. This portal is for client users only.',
      );
    }

    request.portalClient = clientUser.client;
    return true;
  }
}
