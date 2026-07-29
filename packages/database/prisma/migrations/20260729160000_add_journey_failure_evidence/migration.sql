CREATE TYPE "JourneyErrorType" AS ENUM (
  'NETWORK',
  'TIMEOUT',
  'STATUS',
  'ASSERTION',
  'EXTRACTION',
  'VARIABLE',
  'SECURITY',
  'RESPONSE_PARSE',
  'UNKNOWN'
);

ALTER TABLE "ApiJourneyStepResult"
  ADD COLUMN "errorType" "JourneyErrorType",
  ADD COLUMN "requestUrl" TEXT,
  ADD COLUMN "requestMethod" TEXT,
  ADD COLUMN "requestHeaders" JSONB,
  ADD COLUMN "requestBody" TEXT,
  ADD COLUMN "responseHeaders" JSONB,
  ADD COLUMN "responseBody" TEXT,
  ADD COLUMN "responseSizeBytes" INTEGER,
  ADD COLUMN "curlCommand" TEXT,
  ADD COLUMN "baselineDiff" JSONB;
