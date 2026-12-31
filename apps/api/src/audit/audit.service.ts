import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database.service';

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

    // Sanitize metadata — remove any sensitive fields
    const safeMetadata = entry.metadata
      ? this.sanitize(entry.metadata)
      : undefined;

    await db.auditLog.create({
      data: {
        workspaceId: entry.workspaceId,
        actorId: entry.actorId ?? null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        metadata: (safeMetadata as any) ?? undefined,
      },
    });
  }

  private sanitize(obj: Record<string, unknown>): Record<string, unknown> {
    const sensitiveKeys = [
      'password',
      'passwordHash',
      'token',
      'secret',
      'apiKey',
      'authorization',
      'cookie',
      'refreshToken',
    ];

    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (sensitiveKeys.some((k) => key.toLowerCase().includes(k))) {
        result[key] = '[REDACTED]';
      } else if (
        typeof value === 'object' &&
        value !== null &&
        !Array.isArray(value)
      ) {
        result[key] = this.sanitize(value as Record<string, unknown>);
      } else {
        result[key] = value;
      }
    }
    return result;
  }
}
