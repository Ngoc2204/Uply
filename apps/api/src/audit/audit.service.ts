import { Injectable } from '@nestjs/common';
import type { Prisma } from '@uply/database';
import { DatabaseService } from '../database.service';

const SENSITIVE_KEY = /password|token|secret|api[-_]?key|authorization|cookie/i;

export interface AuditEntry {
  workspaceId: string;
  actorId?: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  constructor(private readonly database: DatabaseService) {}

  async log(entry: AuditEntry): Promise<void> {
    const db = await this.database.getClient();

    await db.auditLog.create({
      data: {
        workspaceId: entry.workspaceId,
        actorId: entry.actorId ?? null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        metadata: this.sanitize(entry.metadata) as Prisma.InputJsonValue,
      },
    });
  }

  private sanitize(value: unknown): unknown {
    if (Array.isArray(value)) return value.map((item) => this.sanitize(item));
    if (typeof value !== 'object' || value === null) return value;
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        SENSITIVE_KEY.test(key) ? '[REDACTED]' : this.sanitize(item),
      ]),
    );
  }
}
