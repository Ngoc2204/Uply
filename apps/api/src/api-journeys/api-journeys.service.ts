import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@uply/database';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { DatabaseService } from '../database.service';
import type {
  CreateApiJourneyDto,
  JourneyStepDto,
  UpdateApiJourneyDto,
  DeploymentEventDto,
} from './api-journeys.dto';
import { encryptJourneySecret } from './journey-crypto';

@Injectable()
export class ApiJourneysService {
  constructor(private readonly database: DatabaseService) {}

  async create(
    workspaceId: string,
    clientId: string,
    input: CreateApiJourneyDto,
  ) {
    const db = await this.database.getClient();
    await this.requireClient(db, workspaceId, clientId);

    return db.apiJourney.create({
      data: {
        workspaceId,
        clientId,
        name: input.name.trim(),
        description: input.description?.trim() || null,
        intervalSeconds: input.intervalSeconds,
        timeoutMs: input.timeoutMs,
        steps: { create: this.stepsData(input.steps) },
      },
      include: { steps: { orderBy: { position: 'asc' } } },
    });
  }

  async list(workspaceId: string) {
    const db = await this.database.getClient();
    return db.apiJourney.findMany({
      where: { workspaceId },
      include: {
        client: { select: { id: true, name: true } },
        _count: { select: { steps: true, runs: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getById(workspaceId: string, journeyId: string) {
    const db = await this.database.getClient();
    const journey = await db.apiJourney.findFirst({
      where: { id: journeyId, workspaceId },
      include: {
        client: { select: { id: true, name: true } },
        steps: { orderBy: { position: 'asc' } },
      },
    });
    if (!journey) throw new NotFoundException('API journey not found');
    return journey;
  }

  async update(
    workspaceId: string,
    journeyId: string,
    input: UpdateApiJourneyDto,
  ) {
    const db = await this.database.getClient();
    await this.requireJourney(db, workspaceId, journeyId);

    return db.$transaction(async (tx) => {
      if (input.steps) {
        await tx.apiJourneyStep.deleteMany({ where: { journeyId } });
      }
      return tx.apiJourney.update({
        where: { id: journeyId },
        data: {
          ...(input.name !== undefined ? { name: input.name.trim() } : {}),
          ...(input.description !== undefined
            ? { description: input.description.trim() || null }
            : {}),
          ...(input.intervalSeconds !== undefined
            ? { intervalSeconds: input.intervalSeconds }
            : {}),
          ...(input.timeoutMs !== undefined
            ? { timeoutMs: input.timeoutMs }
            : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          ...(input.steps
            ? { steps: { create: this.stepsData(input.steps) } }
            : {}),
        },
        include: { steps: { orderBy: { position: 'asc' } } },
      });
    });
  }

  async runNow(workspaceId: string, journeyId: string) {
    const db = await this.database.getClient();
    const journey = await this.requireJourney(db, workspaceId, journeyId);
    if (!journey.isActive) {
      return { scheduled: false, reason: 'Journey is paused' };
    }
    await db.apiJourney.update({
      where: { id: journeyId },
      data: { nextRunAt: new Date() },
    });
    return { scheduled: true };
  }

  async getRuns(workspaceId: string, journeyId: string, limit = 30) {
    const db = await this.database.getClient();
    await this.requireJourney(db, workspaceId, journeyId);
    return db.apiJourneyRun.findMany({
      where: { journeyId },
      take: Math.min(Math.max(limit, 1), 100),
      orderBy: { startedAt: 'desc' },
      include: {
        stepResults: { orderBy: { position: 'asc' } },
        deployment: true,
      },
    });
  }

  async rotateDeploymentWebhook(workspaceId: string) {
    const db = await this.database.getClient();
    const token = randomBytes(32).toString('base64url');
    await db.workspace.update({
      where: { id: workspaceId },
      data: { deployWebhookTokenHash: this.hashToken(token) },
    });
    return {
      token,
      path: `/api/v1/deployments/${workspaceId}/${token}`,
      warning: 'This token is shown once. Store it in your CI secret manager.',
    };
  }

  async getDeploymentWebhook(workspaceId: string) {
    const db = await this.database.getClient();
    const workspace = await db.workspace.findUnique({
      where: { id: workspaceId },
      select: { deployWebhookTokenHash: true },
    });
    if (!workspace) throw new NotFoundException('Workspace not found');
    return { configured: Boolean(workspace.deployWebhookTokenHash) };
  }

  async receiveDeployment(
    workspaceId: string,
    token: string,
    input: DeploymentEventDto,
  ) {
    const db = await this.database.getClient();
    const workspace = await db.workspace.findUnique({
      where: { id: workspaceId },
      select: { deployWebhookTokenHash: true },
    });
    if (
      !workspace?.deployWebhookTokenHash ||
      !this.tokensEqual(workspace.deployWebhookTokenHash, this.hashToken(token))
    )
      throw new ForbiddenException('Invalid deployment webhook token');

    return db.$transaction(async (tx) => {
      const deployment = await tx.deploymentEvent.create({
        data: {
          workspaceId,
          commitSha: input.commitSha.trim(),
          branch: input.branch?.trim(),
          repository: input.repository?.trim(),
          actor: input.actor?.trim(),
          environment: input.environment?.trim() || 'production',
          provider: input.provider?.trim() || 'custom',
          externalId: input.externalId?.trim(),
        },
      });
      const triggered = await tx.apiJourney.updateMany({
        where: { workspaceId, isActive: true },
        data: { nextRunAt: new Date(), pendingDeploymentId: deployment.id },
      });
      return {
        accepted: true,
        deploymentId: deployment.id,
        journeysTriggered: triggered.count,
      };
    });
  }

  async listSecrets(workspaceId: string, journeyId: string) {
    const db = await this.database.getClient();
    await this.requireJourney(db, workspaceId, journeyId);
    return db.apiJourneySecret.findMany({
      where: { journeyId },
      select: { id: true, name: true, createdAt: true, updatedAt: true },
      orderBy: { name: 'asc' },
    });
  }

  async upsertSecret(
    workspaceId: string,
    journeyId: string,
    name: string,
    value: string,
  ) {
    const db = await this.database.getClient();
    await this.requireJourney(db, workspaceId, journeyId);
    const normalizedName = name.trim();
    const encrypted = encryptJourneySecret(value);
    const secret = await db.apiJourneySecret.upsert({
      where: { journeyId_name: { journeyId, name: normalizedName } },
      create: { journeyId, name: normalizedName, ...encrypted },
      update: encrypted,
      select: { id: true, name: true, createdAt: true, updatedAt: true },
    });
    return secret;
  }

  async deleteSecret(workspaceId: string, journeyId: string, secretId: string) {
    const db = await this.database.getClient();
    await this.requireJourney(db, workspaceId, journeyId);
    const result = await db.apiJourneySecret.deleteMany({
      where: { id: secretId, journeyId },
    });
    if (!result.count) throw new NotFoundException('Journey secret not found');
    return { deleted: true };
  }

  async delete(workspaceId: string, journeyId: string) {
    const db = await this.database.getClient();
    await this.requireJourney(db, workspaceId, journeyId);
    await db.apiJourney.delete({ where: { id: journeyId } });
    return { deleted: true };
  }

  private stepsData(steps: JourneyStepDto[]) {
    return steps.map((step, index) => ({
      name: step.name.trim(),
      position: index + 1,
      method: step.method,
      url: step.url.trim(),
      headers: step.headers ?? undefined,
      body: step.body as Prisma.InputJsonValue | undefined,
      extracts: (step.extracts ?? undefined) as
        Prisma.InputJsonValue | undefined,
      assertions: step.assertions as unknown as Prisma.InputJsonValue,
    }));
  }

  private async requireClient(
    db: Awaited<ReturnType<DatabaseService['getClient']>>,
    workspaceId: string,
    clientId: string,
  ) {
    const client = await db.client.findFirst({
      where: { id: clientId, workspaceId, status: 'ACTIVE' },
      select: { id: true },
    });
    if (!client) throw new NotFoundException('Client not found');
    return client;
  }

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private tokensEqual(expected: string, actual: string) {
    const left = Buffer.from(expected);
    const right = Buffer.from(actual);
    return left.length === right.length && timingSafeEqual(left, right);
  }

  private async requireJourney(
    db: Awaited<ReturnType<DatabaseService['getClient']>>,
    workspaceId: string,
    journeyId: string,
  ) {
    const journey = await db.apiJourney.findFirst({
      where: { id: journeyId, workspaceId },
    });
    if (!journey) throw new NotFoundException('API journey not found');
    return journey;
  }
}
