"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  Globe2,
  LoaderCircle,
  Pause,
  Play,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { useWorkspace } from "@/lib/workspace-context";

type Monitor = {
  id: string;
  name: string;
  url: string;
  method: string;
  status: string;
  expectedStatusCode: number;
  intervalSeconds: number;
  timeoutMs: number;
  failureThreshold: number;
  recoveryThreshold: number;
  lastCheckedAt: string | null;
  lastResponseTimeMs: number | null;
  consecutiveFailures: number;
  consecutiveSuccesses: number;
  client: { id: string; name: string; slug: string } | null;
};

type MonitorCheck = {
  id: string;
  statusCode: number | null;
  responseTimeMs: number | null;
  isSuccess: boolean;
  errorMessage: string | null;
  checkedAt: string;
};

type UptimeData = {
  totalChecks: number;
  successfulChecks: number;
  uptimePercentage: number | null;
  averageResponseTimeMs: number | null;
  period: string;
};

export function MonitorDetailClient({ monitorId }: { monitorId: string }) {
  const { currentWorkspace } = useWorkspace();
  const [monitor, setMonitor] = useState<Monitor | null>(null);
  const [checks, setChecks] = useState<MonitorCheck[]>([]);
  const [uptime, setUptime] = useState<UptimeData | null>(null);
  const [loading, setLoading] = useState(true);

  async function doAction(action: string) {
    if (!currentWorkspace) return;
    const token = localStorage.getItem("uply_access_token");
    await fetch(
      `/api/v1/workspaces/${currentWorkspace.id}/monitors/${monitorId}/${action}`,
      {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: "include",
      },
    );
    // Refresh data
    const base = `/api/v1/workspaces/${currentWorkspace.id}/monitors/${monitorId}`;
    const t = localStorage.getItem("uply_access_token");
    fetch(base, {
      headers: t ? { Authorization: `Bearer ${t}` } : {},
      credentials: "include",
    }).then((r) => r.json()).then(setMonitor);
  }

  useEffect(() => {
    if (!currentWorkspace) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);

    const token = localStorage.getItem("uply_access_token");
    const base = `/api/v1/workspaces/${currentWorkspace.id}/monitors/${monitorId}`;

    Promise.all([
      fetch(base, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: "include",
      }).then((r) => r.json()),
      fetch(`${base}/checks?limit=30`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: "include",
      }).then((r) => r.json()),
      fetch(`${base}/uptime`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: "include",
      }).then((r) => r.json()),
    ])
      .then(([monitorData, checksData, uptimeData]) => {
        setMonitor(monitorData);
        setChecks(checksData.data ?? []);
        setUptime(uptimeData);
      })
      .finally(() => setLoading(false));
  }, [currentWorkspace, monitorId]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0d110e]">
        <LoaderCircle size={24} className="animate-spin text-mint" />
      </main>
    );
  }

  if (!monitor) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0d110e] text-white">
        <p>Monitor not found</p>
      </main>
    );
  }

  const statusColors: Record<string, string> = {
    UP: "text-emerald-400 bg-emerald-400/10",
    DOWN: "text-red-400 bg-red-400/10",
    UNSTABLE: "text-amber-400 bg-amber-400/10",
    PENDING: "text-slate-400 bg-slate-400/10",
    PAUSED: "text-slate-500 bg-slate-500/10",
  };

  return (
    <main className="min-h-screen bg-[#0d110e] text-cloud">
      <div className="mx-auto max-w-[1320px] px-5 py-8 md:px-8 md:py-12">
        <Link
          href="/dashboard"
          className="mb-6 inline-flex items-center gap-2 text-sm text-white/45 hover:text-white"
        >
          <ArrowLeft size={14} /> Back to Dashboard
        </Link>

        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <Globe2 size={20} className="text-mint" />
              <h1 className="text-2xl font-bold text-white md:text-3xl">
                {monitor.name}
              </h1>
            </div>
            <p className="mt-1 text-sm text-white/35">{monitor.url}</p>
            {monitor.client && (
              <p className="mt-0.5 text-xs text-white/25">
                Client: {monitor.client.name}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {monitor.status === "PAUSED" ? (
              <button
                type="button"
                onClick={() => doAction("resume")}
                className="grid size-9 place-items-center rounded-full border border-emerald-400/30 text-emerald-400 hover:bg-emerald-400/10"
                title="Resume"
              >
                <Play size={15} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => doAction("pause")}
                className="grid size-9 place-items-center rounded-full border border-amber-400/30 text-amber-400 hover:bg-amber-400/10"
                title="Pause"
              >
                <Pause size={15} />
              </button>
            )}
            <button
              type="button"
              onClick={() => doAction("check-now")}
              className="grid size-9 place-items-center rounded-full border border-mint/30 text-mint hover:bg-mint/10"
              title="Check Now"
            >
              <RefreshCw size={15} />
            </button>
            <span
              className={`rounded-full px-3 py-1.5 text-sm font-semibold ${statusColors[monitor.status] ?? statusColors.PENDING}`}
            >
              {monitor.status}
            </span>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          <div className="rounded-xl border border-white/8 bg-white/[0.035] p-4">
            <p className="text-xs text-white/40">Uptime (24h)</p>
            <p className="mt-1 text-2xl font-bold text-white">
              {uptime?.uptimePercentage != null
                ? `${uptime.uptimePercentage}%`
                : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-white/8 bg-white/[0.035] p-4">
            <p className="text-xs text-white/40">Avg Response</p>
            <p className="mt-1 text-2xl font-bold text-white">
              {uptime?.averageResponseTimeMs != null
                ? `${uptime.averageResponseTimeMs}ms`
                : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-white/8 bg-white/[0.035] p-4">
            <p className="text-xs text-white/40">Interval</p>
            <p className="mt-1 text-2xl font-bold text-white">
              {monitor.intervalSeconds}s
            </p>
          </div>
          <div className="rounded-xl border border-white/8 bg-white/[0.035] p-4">
            <p className="text-xs text-white/40">Last Check</p>
            <p className="mt-1 text-lg font-bold text-white">
              {monitor.lastResponseTimeMs != null
                ? `${monitor.lastResponseTimeMs}ms`
                : "—"}
            </p>
          </div>
        </div>

        {/* Config */}
        <div className="mt-6 rounded-xl border border-white/8 bg-white/[0.035] p-5">
          <h2 className="text-sm font-bold text-white">Configuration</h2>
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
            <div>
              <span className="text-white/35">Method:</span>{" "}
              <span className="text-white">{monitor.method}</span>
            </div>
            <div>
              <span className="text-white/35">Expected Status:</span>{" "}
              <span className="text-white">{monitor.expectedStatusCode}</span>
            </div>
            <div>
              <span className="text-white/35">Timeout:</span>{" "}
              <span className="text-white">{monitor.timeoutMs}ms</span>
            </div>
            <div>
              <span className="text-white/35">Thresholds:</span>{" "}
              <span className="text-white">
                {monitor.failureThreshold} fails / {monitor.recoveryThreshold}{" "}
                recovers
              </span>
            </div>
          </div>
        </div>

        {/* Checks history */}
        <div className="mt-8">
          <h2 className="text-lg font-bold text-white">Recent Checks</h2>
          {checks.length === 0 ? (
            <p className="mt-4 text-sm text-white/30">No checks yet</p>
          ) : (
            <div className="mt-4 divide-y divide-white/5 rounded-xl border border-white/8 bg-white/[0.035]">
              {checks.map((check) => (
                <div
                  key={check.id}
                  className="flex items-center justify-between px-5 py-3"
                >
                  <div className="flex items-center gap-3">
                    {check.isSuccess ? (
                      <CheckCircle size={14} className="text-emerald-400" />
                    ) : (
                      <XCircle size={14} className="text-red-400" />
                    )}
                    <span className="text-sm text-white/70">
                      {check.statusCode ?? "—"}
                    </span>
                    {check.errorMessage && (
                      <span className="text-xs text-red-400/70">
                        {check.errorMessage}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-white/30">
                    <span className="flex items-center gap-1">
                      <Clock size={11} />
                      {check.responseTimeMs != null
                        ? `${check.responseTimeMs}ms`
                        : "—"}
                    </span>
                    <span>
                      {new Date(check.checkedAt).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
