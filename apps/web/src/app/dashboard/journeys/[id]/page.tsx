import type { Metadata } from "next";
import { JourneyDetailClient } from "@/components/journey-detail-client";

export const metadata: Metadata = { title: "API Journey — Uply" };

export default async function JourneyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <JourneyDetailClient journeyId={id} />;
}
