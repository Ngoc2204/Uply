"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle,
  Clock,
  LoaderCircle,
  LogOut,
  XCircle,
  Bell,
  Pause,
} from "lucide-react";

type Monitor = {
  id: string;
  name: string;
  url: string;
  status: string;
  method: string;
  lastCheckedAt: string | null;
  lastResponseTimeMs: number | null;
};

type ClientInfo = {
  id: string;
  name: string;
  slug: string;
};

export function PortalClient() {
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [client, setClient] = useState<ClientInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("uply_access_token");

    // First, check if user has portal access via /auth/me
    fetch("/api/v1/auth/me", {
      credentials: "include",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(async (res) => {
        if (res.status === 401) {
          window.location.replace("/login");
          return null;
        }
        if (!res.ok) throw new Error("Failed to authenticate");
        return res.json();
      })
      .then((user) => {
        if (!user) return;
        // Now fetch portal monitors
        return fetch("/api/v1/portal/monitors", {
          credentials: "include",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
      })
      .then(async (res) => {
        if (!res) return;
        if (res.status === 403) {
          setError("This account does not have client portal access.");
          return;
        }
        if (!res.ok) throw new Error("Failed to load portal data");
        return res.json();
      })
      .then((data) => {
        if (data && Array.isArray(data)) {
          setMonitors(data);
          if (data.length > 0) {
            setClient({
              id: data[0].client?.id ?? "",
              name: data[0].client?.name ?? "Your Company",
              slug: data[0].client?.slug ?? "",
            });
          }
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const logout = async () => {
    await fetch("/api/v1/auth/logout", {
      method: "POST",
      credentials: "include",
    });
    localStorage.removeItem("uply_access_token");
    window.location.assign("/");
  };

  const statusConfig: Record<string, { icon: typeof CheckCircle; color: string; bg: string; label: string }> = {
    UP: { icon: CheckCircle, color: "text-emerald-400", bg: "bg-emerald-400/10", label: "Up" },
    DOWN: { icon: XCircle, color: "text-red-400", bg: "bg-red-400/10", label: "Down" },
    UNSTABLE: { icon: Bell, color: "text-amber-400", bg: "bg-amber-400/10", label: "Unstable" },
    PENDING: { icon: Clock, color: "text-slate-400", bg: "bg-slate-400/10", label: "Pending" },
    PAUSED: { icon: Pause, color: "text-slate-500", bg: "bg-slate-500/10", label: "Paused" },
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0d110e]">
        <LoaderCircle size={24} className="animate-spin text-mint" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0d110e] text-cloud">
      <header className="border-b border-white/8 bg-ink/80 px-5 backdrop-blur-xl md:px-8">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between">
          <div className="flex items-center gap-2 font-bold tracking-[-0.03em] text-white">
            <span className="grid size-8 place-items-center rounded-full bg-mint text-ink">
              <Activity size={16} />
            </span>
            Uply Portal
          </div>
          <button
            type="button"
            onClick={logout}
            className="grid size-9 place-items-center rounded-full border border-white/10 text-white/50 transition-colors hover:bg-white/8 hover:text-white"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-[1320px] px-5 py-8 md:px-8 md:py-12">
        {error ? (
          <div className="rounded-2xl border border-red-400/20 bg-red-400/8 p-5 text-red-200">
            {error}
          </div>
        ) : (
          <>
            <div className="mb-8">
              <p className="text-sm font-medium text-mint">Client Portal</p>
              <h1 className="mt-2 text-3xl font-bold tracking-[-0.045em] text-white md:text-4xl">
                {client?.name ?? "Your Services"}
              </h1>
              <p className="mt-2 text-sm text-white/35">
                Real-time status of your monitored services
              </p>
            </div>

            {monitors.length === 0 ? (
              <div className="grid min-h-64 place-items-center rounded-2xl border border-dashed border-white/12 bg-white/[0.035]">
                <p className="text-white/35">No monitors configured for your account yet.</p>
              </div>
            ) : (
              <div className="divide-y divide-white/5 rounded-xl border border-white/8 bg-white/[0.035]">
                {monitors.map((monitor) => {
                  const cfg = statusConfig[monitor.status] ?? statusConfig.PENDING;
                  const Icon = cfg.icon;
                  return (
                    <div
                      key={monitor.id}
                      className="flex items-center justify-between px-5 py-4"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <Icon size={14} className={cfg.color} />
                          <p className="truncate text-sm font-semibold text-white">
                            {monitor.name}
                          </p>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-white/30">
                          {monitor.url}
                        </p>
                      </div>
                      <div className="ml-4 flex items-center gap-3">
                        {monitor.lastResponseTimeMs != null && (
                          <span className="text-xs text-white/40">
                            {monitor.lastResponseTimeMs}ms
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${cfg.bg} ${cfg.color}`}
                        >
                          {cfg.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-6 rounded-xl border border-white/8 bg-white/[0.02] p-5 text-center">
              <p className="text-xs text-white/25">
                Powered by Uply — Website & API Monitoring
              </p>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
