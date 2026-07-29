ALTER TABLE "Workspace" ADD COLUMN "deployWebhookTokenHash" TEXT;
ALTER TABLE "ApiJourney" ADD COLUMN "pendingDeploymentId" TEXT;
ALTER TABLE "ApiJourneyRun" ADD COLUMN "deploymentId" TEXT;

CREATE TABLE "DeploymentEvent" (
  "id" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "commitSha" TEXT NOT NULL,
  "branch" TEXT,
  "repository" TEXT,
  "actor" TEXT,
  "environment" TEXT NOT NULL DEFAULT 'production',
  "provider" TEXT NOT NULL DEFAULT 'custom',
  "externalId" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DeploymentEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DeploymentEvent_workspaceId_createdAt_idx"
  ON "DeploymentEvent"("workspaceId", "createdAt");
CREATE INDEX "ApiJourneyRun_deploymentId_idx"
  ON "ApiJourneyRun"("deploymentId");
ALTER TABLE "DeploymentEvent"
  ADD CONSTRAINT "DeploymentEvent_workspaceId_fkey"
  FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ApiJourneyRun"
  ADD CONSTRAINT "ApiJourneyRun_deploymentId_fkey"
  FOREIGN KEY ("deploymentId") REFERENCES "DeploymentEvent"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
