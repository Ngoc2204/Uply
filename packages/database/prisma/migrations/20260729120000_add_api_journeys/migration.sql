CREATE TYPE "JourneyRunStatus" AS ENUM ('RUNNING', 'PASSED', 'FAILED');

CREATE TABLE "ApiJourney" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "intervalSeconds" INTEGER NOT NULL DEFAULT 300,
    "timeoutMs" INTEGER NOT NULL DEFAULT 10000,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastRunAt" TIMESTAMP(3),
    "nextRunAt" TIMESTAMP(3),
    "lastStatus" "JourneyRunStatus",
    "lastDurationMs" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ApiJourney_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ApiJourneyStep" (
    "id" TEXT NOT NULL,
    "journeyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'GET',
    "url" TEXT NOT NULL,
    "headers" JSONB,
    "body" JSONB,
    "extracts" JSONB,
    "assertions" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ApiJourneyStep_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ApiJourneySecret" (
    "id" TEXT NOT NULL,
    "journeyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "encryptedValue" TEXT NOT NULL,
    "iv" TEXT NOT NULL,
    "authTag" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ApiJourneySecret_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ApiJourneyRun" (
    "id" TEXT NOT NULL,
    "journeyId" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "status" "JourneyRunStatus" NOT NULL DEFAULT 'RUNNING',
    "durationMs" INTEGER,
    "failedStep" INTEGER,
    "errorMessage" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    CONSTRAINT "ApiJourneyRun_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ApiJourneyStepResult" (
    "id" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "stepId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "statusCode" INTEGER,
    "responseTimeMs" INTEGER,
    "isSuccess" BOOLEAN NOT NULL,
    "errorMessage" TEXT,
    "extracted" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ApiJourneyStepResult_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ApiJourney_workspaceId_isActive_idx" ON "ApiJourney"("workspaceId", "isActive");
CREATE INDEX "ApiJourney_isActive_nextRunAt_idx" ON "ApiJourney"("isActive", "nextRunAt");
CREATE INDEX "ApiJourney_clientId_idx" ON "ApiJourney"("clientId");
CREATE UNIQUE INDEX "ApiJourneyStep_journeyId_position_key" ON "ApiJourneyStep"("journeyId", "position");
CREATE INDEX "ApiJourneyStep_journeyId_idx" ON "ApiJourneyStep"("journeyId");
CREATE UNIQUE INDEX "ApiJourneySecret_journeyId_name_key" ON "ApiJourneySecret"("journeyId", "name");
CREATE INDEX "ApiJourneySecret_journeyId_idx" ON "ApiJourneySecret"("journeyId");
CREATE INDEX "ApiJourneyRun_journeyId_startedAt_idx" ON "ApiJourneyRun"("journeyId", "startedAt");
CREATE INDEX "ApiJourneyRun_workspaceId_startedAt_idx" ON "ApiJourneyRun"("workspaceId", "startedAt");
CREATE INDEX "ApiJourneyStepResult_runId_position_idx" ON "ApiJourneyStepResult"("runId", "position");

ALTER TABLE "ApiJourney" ADD CONSTRAINT "ApiJourney_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ApiJourney" ADD CONSTRAINT "ApiJourney_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ApiJourneyStep" ADD CONSTRAINT "ApiJourneyStep_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "ApiJourney"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ApiJourneySecret" ADD CONSTRAINT "ApiJourneySecret_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "ApiJourney"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ApiJourneyRun" ADD CONSTRAINT "ApiJourneyRun_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "ApiJourney"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ApiJourneyStepResult" ADD CONSTRAINT "ApiJourneyStepResult_runId_fkey" FOREIGN KEY ("runId") REFERENCES "ApiJourneyRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ApiJourneyStepResult" ADD CONSTRAINT "ApiJourneyStepResult_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "ApiJourneyStep"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "NotificationDelivery" ALTER COLUMN "incidentId" DROP NOT NULL;
ALTER TABLE "NotificationDelivery" ADD COLUMN "journeyRunId" TEXT;
CREATE INDEX "NotificationDelivery_journeyRunId_idx" ON "NotificationDelivery"("journeyRunId");
ALTER TABLE "NotificationDelivery" ADD CONSTRAINT "NotificationDelivery_journeyRunId_fkey" FOREIGN KEY ("journeyRunId") REFERENCES "ApiJourneyRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;
