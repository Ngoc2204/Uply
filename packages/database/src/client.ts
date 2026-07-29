import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Prisma } from "./generated/client/client.js";
import * as $Enums from "./generated/client/enums.js";

export { Prisma, $Enums };
export type MonitorStatus = $Enums.MonitorStatus;
export type ClientStatus = $Enums.ClientStatus;
export type IncidentStatus = $Enums.IncidentStatus;
export type DeliveryStatus = $Enums.DeliveryStatus;
export type WorkspaceRole = $Enums.WorkspaceRole;
export type JourneyRunStatus = $Enums.JourneyRunStatus;

export function createPrismaClient(
  connectionString = process.env.DATABASE_URL,
) {
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to create PrismaClient");
  }

  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

export type DatabaseClient = ReturnType<typeof createPrismaClient>;
