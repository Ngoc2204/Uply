import type { Metadata } from "next";
import { JourneyBuilder } from "@/components/journey-builder";

export const metadata: Metadata = { title: "New API Journey — Uply" };

export default function NewJourneyPage() {
  return <JourneyBuilder />;
}
