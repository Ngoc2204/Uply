import type { Metadata } from "next";
import { PortalClient } from "@/components/portal-client";

export const metadata: Metadata = { title: "Client Portal — Uply" };

export default function PortalPage() {
  return <PortalClient />;
}
