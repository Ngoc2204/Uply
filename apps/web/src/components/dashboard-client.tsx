"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  Globe2,
  LoaderCircle,
  LogOut,
  Plus,
} from "lucide-react";
import { useLanguage } from "@/lib/language-context";
import { LanguageSwitcher } from "./language-switcher";

type SessionUser = {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
  memberships: Array<{
    role: string;
    workspace: { id: string; name: string; slug: string };
  }>;
};

export function DashboardClient() {
  const { lang, t } = useLanguage();
  const [user, setUser] = useState<SessionUser | null>(null);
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

  const membership = user?.memberships[0];
  const firstName = user?.displayName.split(" ")[0] ?? "User";
  const authFeatures =
    lang === "en"
      ? [
          "User record in PostgreSQL",
          "Owner role in workspace",
          "Signed HttpOnly session",
        ]
      : [
          "Bản ghi người dùng trong PostgreSQL",
          "Quyền owner trong workspace",
          "Phiên HttpOnly đã ký",
        ];

  return (
    <main className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#0d110e] text-cloud">
      <header className="border-b border-white/8 bg-ink/80 px-5 backdrop-blur-xl md:px-8">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between">
          <Link
            href="/"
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
                  {membership?.workspace.name ??
                    (lang === "en" ? "Your Workspace" : "Workspace của bạn")}
                </p>
                <h1 className="mt-2 text-4xl font-bold tracking-[-0.045em] text-white md:text-5xl">
                  {lang === "en"
                    ? `Great to see you again, ${firstName}.`
                    : `Rất vui được gặp lại, ${firstName}.`}
                </h1>
                <p className="mt-3 text-sm text-white/40">
                  {t("dashboardAdditional.accountSecure")}
                </p>
              </div>
              <span className="w-fit rounded-full border border-white/10 px-3 py-1.5 text-xs font-semibold text-white/45">
                {membership?.role ?? "OWNER"}
              </span>
            </div>

            <section className="mt-10 grid gap-4 lg:grid-cols-[1.3fr_.7fr]">
              <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.035] p-6 md:p-8">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-white">Monitors</p>
                    <p className="mt-1 text-sm text-white/35">
                      {t("dashboardAdditional.monitorsDescription")}
                    </p>
                  </div>
                  <span className="text-sm text-white/30">
                    {t("dashboardAdditional.total")} 0
                  </span>
                </div>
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
                    <button
                      type="button"
                      disabled
                      className="mt-5 inline-flex cursor-not-allowed items-center gap-2 rounded-full bg-white/8 px-4 py-2.5 text-sm font-semibold text-white/35"
                    >
                      <Plus size={15} />
                      {t("dashboardAdditional.addMonitorButton")}
                    </button>
                  </div>
                </div>
              </div>

              <aside className="rounded-[1.5rem] bg-mint p-6 text-ink md:p-8">
                <p className="text-sm font-bold">
                  {t("dashboardAdditional.accountVerified")}
                </p>
                <h2 className="mt-5 text-3xl font-bold leading-[1.02] tracking-[-0.045em]">
                  {t("dashboardAdditional.fullAuthFlow")}
                </h2>
                <ul className="mt-7 space-y-3 text-sm text-ink/60">
                  {authFeatures.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
                <Link
                  href="/"
                  className="mt-8 inline-flex items-center gap-2 font-bold text-ink"
                >
                  {t("dashboardAdditional.backHome")} <ArrowRight size={16} />
                </Link>
              </aside>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
