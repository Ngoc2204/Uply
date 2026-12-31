import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '@uply/database';
import { Job, Queue } from 'bullmq';
import { DatabaseService } from '../database.service';
import {
  evaluateAssertions,
  extractVariables,
  interpolate,
  type JourneyAssertion,
  type JourneyExtract,
} from './journey-engine';
import { SsrfService } from './ssrf.service';
import { decryptJourneySecret } from './journey-crypto';
import {
  buildCurl,
  classifyJourneyError,
  diffEvidence,
  redactUrl,
  redactValue,
  safeBody,
} from './journey-evidence';

type JourneyJobData = {
  journeyId: string;
  workspaceId: string;
  scheduledAt: string;
  deploymentId?: string;
};

@Processor('api-journeys')
@Injectable()
export class JourneyProcessor extends WorkerHost {
  private readonly logger = new Logger(JourneyProcessor.name);

  constructor(
    private readonly database: DatabaseService,
    private readonly ssrf: SsrfService,
    @InjectQueue('notifications') private readonly notificationQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<JourneyJobData>) {
    const { journeyId, workspaceId, scheduledAt, deploymentId } = job.data;
    const db = await this.database.getClient();
    const journey = await db.apiJourney.findFirst({
      where: { id: journeyId, workspaceId },
      include: {
        steps: { orderBy: { position: 'asc' } },
        secrets: true,
      },
    });
    if (!journey || !journey.isActive) return;

    const existing = await db.apiJourneyRun.findFirst({
      where: { journeyId, startedAt: new Date(scheduledAt) },
      select: { id: true },
    });
    if (existing) return;

    const run = await db.apiJourneyRun.create({
      data: {
        journeyId,
        workspaceId,
        startedAt: new Date(scheduledAt),
        deploymentId,
      },
    });
    const variables: Record<string, unknown> = Object.fromEntries(
      journey.secrets.map((secret) => [
        secret.name,
        decryptJourneySecret(secret),
      ]),
    );
    const secretValues = Object.values(variables).map(String);
    const journeyStart = Date.now();
    let failedStep: number | undefined;
    let journeyError: string | undefined;

    for (const step of journey.steps) {
      const stepStart = Date.now();
      let statusCode: number | undefined;
      let extracted: Record<string, unknown> = {};
      let errorMessage: string | undefined;
      let requestUrl: string | undefined;
      let requestHeaders: Record<string, string> = {};
      let requestBody: string | undefined;
      let responseHeaders: Record<string, string> = {};
      let responseBody: string | undefined;
      let responseSizeBytes: number | undefined;

      try {
        const urlString = interpolate(step.url, variables);
        requestUrl = urlString;
        const url = this.ssrf.validateUrl(urlString);
        await this.ssrf.resolveAndValidate(url.hostname);
        const headers = interpolate(
          (step.headers ?? {}) as Record<string, string>,
          variables,
        );
        requestHeaders = headers;
        const body =
          step.body === null
            ? undefined
            : JSON.stringify(interpolate(step.body, variables));
        requestBody = body;
        if (
          body &&
          !Object.keys(headers).some(
            (key) => key.toLowerCase() === 'content-type',
          )
        ) {
          headers['content-type'] = 'application/json';
        }

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), journey.timeoutMs);
        let response: Response;
        try {
          response = await fetch(urlString, {
            method: step.method,
            headers,
            body: ['GET', 'HEAD'].includes(step.method) ? undefined : body,
            signal: controller.signal,
            redirect: 'error',
          });
        } finally {
          clearTimeout(timeout);
        }
        statusCode = response.status;
        responseHeaders = Object.fromEntries(response.headers.entries());
        const rawText = await response.text();
        responseSizeBytes = Buffer.byteLength(rawText);
        const text = rawText.slice(0, 1_000_000);
        responseBody = text;
        let json: unknown;
        try {
          json = text ? JSON.parse(text) : null;
        } catch {
          json = null;
        }

        const assertionFailures = evaluateAssertions(
          step.assertions as unknown as JourneyAssertion[],
          {
            statusCode,
            responseTimeMs: Date.now() - stepStart,
            json,
          },
        );
        if (assertionFailures.length)
          throw new Error(assertionFailures.join('; '));

        extracted = extractVariables(
          json,
          (step.extracts ?? []) as unknown as JourneyExtract[],
        );
        Object.assign(variables, extracted);
      } catch (error) {
        errorMessage = this.safeError(error);
        failedStep = step.position;
        journeyError = `${step.name}: ${errorMessage}`;
      }

      const sanitizedUrl = redactUrl(requestUrl ?? step.url, secretValues);
      const sanitizedHeaders = redactValue(
        requestHeaders,
        secretValues,
      ) as Record<string, unknown>;
      const sanitizedRequestBody = safeBody(requestBody, secretValues);
      const sanitizedResponseBody = safeBody(responseBody, secretValues);
      const sanitizedResponseHeaders = redactValue(
        responseHeaders,
        secretValues,
      ) as Record<string, unknown>;
      let baselineDiff: ReturnType<typeof diffEvidence> = [];
      if (errorMessage && sanitizedResponseBody) {
        const baseline = await db.apiJourneyStepResult.findFirst({
          where: {
            stepId: step.id,
            isSuccess: true,
            responseBody: { not: null },
          },
          orderBy: { createdAt: 'desc' },
          select: { responseBody: true },
        });
        if (baseline?.responseBody) {
          try {
            baselineDiff = diffEvidence(
              JSON.parse(baseline.responseBody),
              JSON.parse(sanitizedResponseBody),
            );
          } catch {
            if (baseline.responseBody !== sanitizedResponseBody)
              baselineDiff = [
                {
                  path: '$',
                  before: baseline.responseBody.slice(0, 500),
                  after: sanitizedResponseBody.slice(0, 500),
                },
              ];
          }
        }
      }

      await db.apiJourneyStepResult.create({
        data: {
          runId: run.id,
          stepId: step.id,
          position: step.position,
          statusCode: statusCode ?? null,
          responseTimeMs: Date.now() - stepStart,
          isSuccess: !errorMessage,
          errorMessage,
          errorType: errorMessage
            ? classifyJourneyError(errorMessage, statusCode)
            : null,
          extracted: extracted as Prisma.InputJsonValue,
          requestUrl: sanitizedUrl,
          requestMethod: step.method,
          requestHeaders: sanitizedHeaders as Prisma.InputJsonValue,
          requestBody: sanitizedRequestBody,
          responseHeaders: sanitizedResponseHeaders as Prisma.InputJsonValue,
          responseBody: sanitizedResponseBody,
          responseSizeBytes,
          curlCommand: buildCurl(
            step.method,
            sanitizedUrl,
            sanitizedHeaders,
            sanitizedRequestBody,
          ),
          baselineDiff: baselineDiff as unknown as Prisma.InputJsonValue,
        },
      });
      if (errorMessage) break;
    }

    const durationMs = Date.now() - journeyStart;
    const status = failedStep === undefined ? 'PASSED' : 'FAILED';
    await db.$transaction([
      db.apiJourneyRun.update({
        where: { id: run.id },
        data: {
          status,
          durationMs,
          failedStep,
          errorMessage: journeyError,
          finishedAt: new Date(),
        },
      }),
      db.apiJourney.update({
        where: { id: journeyId },
        data: {
          lastRunAt: new Date(scheduledAt),
          lastStatus: status,
          lastDurationMs: durationMs,
        },
      }),
    ]);
    const shouldNotify =
      (status === 'FAILED' && journey.lastStatus !== 'FAILED') ||
      (status === 'PASSED' && journey.lastStatus === 'FAILED');
    if (shouldNotify) {
      const eventType =
        status === 'FAILED' ? 'JOURNEY_FAILED' : 'JOURNEY_RECOVERED';
      await this.notificationQueue.add(
        'send-notification',
        {
          journeyRunId: run.id,
          workspaceId,
          eventType,
          journeyName: journey.name,
          failedStep,
          errorMessage: journeyError,
        },
        {
          jobId: `${eventType}-${run.id}`,
          attempts: 3,
          backoff: { type: 'exponential', delay: 30000 },
          removeOnComplete: 50,
          removeOnFail: 50,
        },
      );
    }
    this.logger.log(`Journey ${journeyId}: ${status} (${durationMs}ms)`);
  }

  private safeError(error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Journey step failed';
    if (message.startsWith('SSRF blocked:')) return 'URL validation failed';
    if (/fetch failed|ENOTFOUND|ECONNREFUSED/i.test(message))
      return 'Connection failed';
    if (/abort|timeout/i.test(message)) return 'Request timed out';
    return message.slice(0, 1000);
  }
}
