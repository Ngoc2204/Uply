import type { Metadata } from "next";
import { MonitorDetailClient } from "@/components/monitor-detail-client";

export const metadata: Metadata = { title: "Monitor Detail" };

export default async function MonitorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <MonitorDetailClient monitorId={id} />;
}
