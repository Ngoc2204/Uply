import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { DatabaseService } from '../database.service';
import type { Request } from 'express';

@Injectable()
export class PortalGuard implements CanActivate {
  constructor(private readonly database: DatabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const user: any = request.user;

    if (!user?.sub) {
      throw new ForbiddenException('Authentication required');
    }

    const db = await this.database.getClient();
    const clientUser = await db.clientUser.findFirst({
      where: { userId: user.sub },
      include: {
        client: {
          select: { id: true, name: true, slug: true, workspaceId: true },
        },
      },
    });

    if (!clientUser) {
      throw new ForbiddenException(
        'No client access. This portal is for client users only.',
      );
    }

    (request as any).portalClient = clientUser.client;
    (request as any).clientId = clientUser.clientId;

    return true;
  }
}
