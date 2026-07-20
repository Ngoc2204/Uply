import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database.service';
import type { CreateClientDto, UpdateClientDto, ListClientsQueryDto } from './clients.dto';
import type { PrismaClient } from '@uply/database';

type DatabaseClient = ReturnType<PrismaClient['$transaction']> extends Promise<infer T> ? T : PrismaClient;

@Injectable()
export class ClientsService {
  constructor(private readonly database: DatabaseService) {}

  async create(workspaceId: string, input: CreateClientDto) {
    const db = await this.database.getClient();
    const slug = input.slug.trim().toLowerCase();

    const existing = await db.client.findUnique({
      where: { workspaceId_slug: { workspaceId, slug } },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('A client with this slug already exists');
    }

    const client = await db.client.create({
      data: {
        workspaceId,
        name: input.name.trim(),
        slug,
        contact: input.contact?.trim() ?? null,
        notes: input.notes?.trim() ?? null,
      },
    });

    return client;
  }

  async list(workspaceId: string, query: ListClientsQueryDto) {
    const db = await this.database.getClient();
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where: any = { workspaceId };

    if (query.status) {
      where.status = query.status;
    }

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { slug: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [clients, total] = await Promise.all([
      db.client.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      db.client.count({ where }),
    ]);

    return {
      data: clients,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getById(workspaceId: string, clientId: string) {
    const db = await this.database.getClient();
    const client = await db.client.findFirst({
      where: { id: clientId, workspaceId },
      include: {
        _count: {
          select: { monitors: true },
        },
      },
    });

    if (!client) {
      throw new NotFoundException('Client not found');
    }

    return client;
  }

  async update(workspaceId: string, clientId: string, input: UpdateClientDto) {
    const db = await this.database.getClient();
    const client = await db.client.findFirst({
      where: { id: clientId, workspaceId },
    });

    if (!client) {
      throw new NotFoundException('Client not found');
    }

    const data: any = {};
    if (input.name !== undefined) data.name = input.name.trim();
    if (input.contact !== undefined) data.contact = input.contact.trim() || null;
    if (input.notes !== undefined) data.notes = input.notes.trim() || null;

    return db.client.update({
      where: { id: clientId },
      data,
    });
  }

  async archive(workspaceId: string, clientId: string) {
    const db = await this.database.getClient();
    const client = await db.client.findFirst({
      where: { id: clientId, workspaceId },
    });

    if (!client) {
      throw new NotFoundException('Client not found');
    }

    return db.client.update({
      where: { id: clientId },
      data: { status: 'ARCHIVED' },
    });
  }
}
