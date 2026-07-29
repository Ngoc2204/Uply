import type { Metadata } from "next";
import { JourneysClient } from "@/components/journeys-client";

export const metadata: Metadata = { title: "API Journeys — Uply" };

export default function JourneysPage() {
  return <JourneysClient />;
}
