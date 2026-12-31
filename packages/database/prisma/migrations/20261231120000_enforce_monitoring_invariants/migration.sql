-- One check per monitor and scheduled slot (last line of defence against
-- redelivered jobs). Existing duplicates are collapsed first.
DELETE FROM "MonitorCheck" a
USING "MonitorCheck" b
WHERE a."monitorId" = b."monitorId"
  AND a."checkedAt" = b."checkedAt"
  AND a."id" > b."id";
DROP INDEX "MonitorCheck_monitorId_checkedAt_idx";
CREATE UNIQUE INDEX "MonitorCheck_monitorId_checkedAt_key"
  ON "MonitorCheck"("monitorId", "checkedAt");

-- One run per journey and scheduled slot.
DELETE FROM "ApiJourneyRun" a
USING "ApiJourneyRun" b
WHERE a."journeyId" = b."journeyId"
  AND a."startedAt" = b."startedAt"
  AND a."id" > b."id";
DROP INDEX "ApiJourneyRun_journeyId_startedAt_idx";
CREATE UNIQUE INDEX "ApiJourneyRun_journeyId_startedAt_key"
  ON "ApiJourneyRun"("journeyId", "startedAt");

-- At most one unresolved incident per monitor. Prisma cannot express partial
-- indexes, so this exists only here.
UPDATE "Incident" a
SET "status" = 'RESOLVED', "resolvedAt" = CURRENT_TIMESTAMP
FROM "Incident" b
WHERE a."monitorId" = b."monitorId"
  AND a."resolvedAt" IS NULL
  AND b."resolvedAt" IS NULL
  AND a."id" > b."id";
CREATE UNIQUE INDEX "Incident_one_open_per_monitor"
  ON "Incident"("monitorId") WHERE "resolvedAt" IS NULL;

-- Editing a journey replaces its steps; keep the evidence of past runs.
ALTER TABLE "ApiJourneyStepResult"
  DROP CONSTRAINT "ApiJourneyStepResult_stepId_fkey";
ALTER TABLE "ApiJourneyStepResult" ALTER COLUMN "stepId" DROP NOT NULL;
ALTER TABLE "ApiJourneyStepResult"
  ADD CONSTRAINT "ApiJourneyStepResult_stepId_fkey" FOREIGN KEY ("stepId")
  REFERENCES "ApiJourneyStep"("id") ON DELETE SET NULL ON UPDATE CASCADE;
