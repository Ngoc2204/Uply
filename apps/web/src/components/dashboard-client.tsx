"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  Bell,
  CheckCircle,
  Clock,
  Globe2,
  LoaderCircle,
  LogOut,
  Pause,
  Plus,
  XCircle,
} from "lucide-react";
import { useLanguage } from "@/lib/language-context";
import { LanguageSwitcher } from "./language-switcher";
import { useWorkspace } from "@/lib/workspace-context";

type SessionUser = {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
};

type Monitor = {
  id: string;
  name: string;
  url: string;
  status: string;
  method: string;
  intervalSeconds: number;
  lastCheckedAt: string | null;
  lastResponseTimeMs: number | null;
  client: { id: string; name: string; slug: string } | null;
};

export function DashboardClient() {
  const { lang, t } = useLanguage();
  const { currentWorkspace } = useWorkspace();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [monitorsLoading, setMonitorsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem("uply_access_token");
    fetch("/api/v1/auth/me", {
      credentials: "include",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(async (response) => {
        if (response.status === 401) {
          window.location.replace("/login");
          return null;
        }
        if (!response.ok)
          throw new Error(
            lang === "en"
              ? "Unable to load your workspace"
              : "Không thể tải workspace của bạn"
          );
        return (await response.json()) as SessionUser;
      })
      .then((result) => {
        if (active && result) setUser(result);
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(
            caught instanceof Error
              ? caught.message
              : lang === "en"
                ? "Unable to load dashboard"
                : "Không thể tải dashboard"
          );
        }
      });
    return () => {
      active = false;
    };
  }, [lang]);

  useEffect(() => {
    if (!currentWorkspace) return;
    setMonitorsLoading(true);
    const token = localStorage.getItem("uply_access_token");
    fetch(`/api/v1/workspaces/${currentWorkspace.id}/monitors`, {
      credentials: "include",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(async (res) => {
        if (res.ok) return (await res.json()) as Monitor[];
        return [];
      })
      .then((data) => setMonitors(data))
      .catch(() => setMonitors([]))
      .finally(() => setMonitorsLoading(false));
  }, [currentWorkspace]);

  async function logout() {
    await fetch("/api/v1/auth/logout", {
      method: "POST",
      credentials: "include",
    });
    localStorage.removeItem("uply_access_token");
    window.location.assign("/");
  }

  if (!user && !error) {
    return (
      <main className="grid min-h-screen place-items-center bg-ink text-cloud">
        <div className="flex items-center gap-3 text-sm text-white/45">
          <LoaderCircle size={18} className="animate-spin text-mint" />
          {t("dashboardAdditional.loadingWorkspace")}
        </div>
      </main>
    );
  }

  const firstName = user?.displayName.split(" ")[0] ?? "User";

  const statusCounts = {
    UP: monitors.filter((m) => m.status === "UP").length,
    DOWN: monitors.filter((m) => m.status === "DOWN").length,
    UNSTABLE: monitors.filter((m) => m.status === "UNSTABLE").length,
    PENDING: monitors.filter((m) => m.status === "PENDING").length,
    PAUSED: monitors.filter((m) => m.status === "PAUSED").length,
  };

  const statusConfig: Record<string, { icon: typeof CheckCircle; color: string; bg: string; label: string }> = {
    UP: { icon: CheckCircle, color: "text-emerald-400", bg: "bg-emerald-400/10", label: lang === "en" ? "Up" : "Hoạt động" },
    DOWN: { icon: XCircle, color: "text-red-400", bg: "bg-red-400/10", label: lang === "en" ? "Down" : "Sự cố" },
    UNSTABLE: { icon: Bell, color: "text-amber-400", bg: "bg-amber-400/10", label: lang === "en" ? "Unstable" : "Không ổn định" },
    PENDING: { icon: Clock, color: "text-slate-400", bg: "bg-slate-400/10", label: lang === "en" ? "Pending" : "Đang chờ" },
    PAUSED: { icon: Pause, color: "text-slate-500", bg: "bg-slate-500/10", label: lang === "en" ? "Paused" : "Tạm dừng" },
  };

  return (
    <main className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#0d110e] text-cloud">
      <header className="border-b border-white/8 bg-ink/80 px-5 backdrop-blur-xl md:px-8">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 font-bold tracking-[-0.03em] text-white"
          >
            <span className="grid size-8 place-items-center rounded-full bg-mint text-ink">
              <Activity size={16} />
            </span>
            Uply
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            {user && (
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold text-white">
                  {user.displayName}
                </p>
                <p className="text-xs text-white/35">{user.email}</p>
              </div>
            )}
            <button
              type="button"
              onClick={logout}
              className="grid size-9 place-items-center rounded-full border border-white/10 text-white/50 transition-colors hover:bg-white/8 hover:text-white"
              aria-label={t("common.logout")}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1320px] px-5 py-8 md:px-8 md:py-12">
        {error ? (
          <div className="rounded-2xl border border-red-400/20 bg-red-400/8 p-5 text-red-200">
            {error}
          </div>
        ) : (
          <>
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <p className="text-sm font-medium text-mint">
                  {currentWorkspace?.name ??
                    (lang === "en" ? "Your Workspace" : "Workspace của bạn")}
                </p>
                <h1 className="mt-2 text-4xl font-bold tracking-[-0.045em] text-white md:text-5xl">
                  {lang === "en"
                    ? `Great to see you again, ${firstName}.`
                    : `Rất vui được gặp lại, ${firstName}.`}
                </h1>
              </div>
              <span className="w-fit rounded-full border border-white/10 px-3 py-1.5 text-xs font-semibold text-white/45">
                {monitors.length} {lang === "en" ? "monitors" : "màn hình"}
              </span>
            </div>

            {/* Status summary cards */}
            <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-5">
              {Object.entries(statusCounts).map(([status, count]) => {
                const cfg = statusConfig[status];
                const Icon = cfg.icon;
                return (
                  <div
                    key={status}
                    className={`rounded-xl border border-white/8 ${cfg.bg} p-4`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon size={16} className={cfg.color} />
                      <span className="text-xs text-white/50">{cfg.label}</span>
                    </div>
                    <p className={`mt-2 text-2xl font-bold ${cfg.color}`}>
                      {count}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Monitors list */}
            <section className="mt-8 rounded-[1.5rem] border border-white/10 bg-white/[0.035] p-6 md:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-white">
                    {lang === "en" ? "Monitors" : "Màn hình theo dõi"}
                  </p>
                  <p className="mt-1 text-sm text-white/35">
                    {lang === "en"
                      ? "HTTP monitors across your clients"
                      : "Màn hình HTTP trên các client của bạn"}
                  </p>
                </div>
              </div>

              {monitorsLoading ? (
                <div className="mt-8 flex items-center justify-center py-16">
                  <LoaderCircle size={24} className="animate-spin text-white/30" />
                </div>
              ) : monitors.length === 0 ? (
                <div className="mt-8 grid min-h-64 place-items-center rounded-2xl border border-dashed border-white/12 bg-black/10 px-5 text-center">
                  <div className="max-w-sm">
                    <span className="mx-auto grid size-11 place-items-center rounded-xl bg-mint/10 text-mint">
                      <Globe2 size={21} />
                    </span>
                    <h2 className="mt-4 text-xl font-bold text-white">
                      {t("dashboardAdditional.noMonitors")}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-white/38">
                      {t("dashboardAdditional.setupDescription")}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-6 divide-y divide-white/5">
                  {monitors.map((monitor) => {
                    const cfg = statusConfig[monitor.status] ?? statusConfig.PENDING;
                    const Icon = cfg.icon;
                    return (
                      <div
                        key={monitor.id}
                        className="flex items-center justify-between py-4 first:pt-0 last:pb-0"
                      >
                        <Link
                          href={`/dashboard/monitors/${monitor.id}`}
                          className="min-w-0 flex-1 hover:opacity-80"
                        >
                          <div className="flex items-center gap-2">
                            <Icon size={14} className={cfg.color} />
                            <p className="truncate text-sm font-semibold text-white">
                              {monitor.name}
                            </p>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-white/30">
                            {monitor.url}
                          </p>
                          {monitor.client && (
                            <p className="mt-0.5 text-xs text-white/20">
                              {monitor.client.name}
                            </p>
                          )}
                        </Link>
                        <div className="ml-4 flex items-center gap-3 text-right">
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
            </section>
          </>
        )}
      </div>
    </main>
  );
}
