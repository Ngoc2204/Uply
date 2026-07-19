import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database.service';

@Injectable()
export class WorkspacesService {
  constructor(private readonly database: DatabaseService) {}

  async getUserWorkspaces(userId: string) {
    const db = await this.database.getClient();
    const memberships = await db.workspaceMember.findMany({
      where: { userId },
      include: {
        workspace: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    return memberships.map((m) => ({
      role: m.role,
      joinedAt: m.createdAt,
      workspace: {
        id: m.workspace.id,
        name: m.workspace.name,
        slug: m.workspace.slug,
        timezone: m.workspace.timezone,
        createdAt: m.workspace.createdAt,
      },
    }));
  }

  async getWorkspaceDetails(workspaceId: string) {
    const db = await this.database.getClient();
    const workspace = await db.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                displayName: true,
              },
            },
          },
        },
      },
    });

    if (!workspace) {
      throw new NotFoundException('Workspace not found');
    }

    return {
      id: workspace.id,
      name: workspace.name,
      slug: workspace.slug,
      timezone: workspace.timezone,
      createdAt: workspace.createdAt,
      members: workspace.members.map((m) => ({
        role: m.role,
        joinedAt: m.createdAt,
        user: m.user,
      })),
    };
  }
}
