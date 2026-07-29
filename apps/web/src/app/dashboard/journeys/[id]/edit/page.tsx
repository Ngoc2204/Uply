import type { Metadata } from "next";
import { JourneyBuilder } from "@/components/journey-builder";

export const metadata: Metadata = { title: "Edit API Journey — Uply" };

export default async function EditJourneyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <JourneyBuilder journeyId={id} />;
}
