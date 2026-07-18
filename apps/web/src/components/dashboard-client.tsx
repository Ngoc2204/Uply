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
  const [user, setUser] = useState<SessionUser | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/v1/auth/me", { credentials: "include" })
      .then(async (response) => {
        if (response.status === 401) {
          window.location.replace("/login");
          return null;
        }
        if (!response.ok) throw new Error("Could not load your workspace");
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
              : "Could not load dashboard",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function logout() {
    await fetch("/api/v1/auth/logout", {
      method: "POST",
      credentials: "include",
    });
    window.location.assign("/");
  }

  if (!user && !error) {
    return (
      <main className="grid min-h-screen place-items-center bg-ink text-cloud">
        <div className="flex items-center gap-3 text-sm text-white/45">
          <LoaderCircle size={18} className="animate-spin text-mint" />
          Loading your workspace
        </div>
      </main>
    );
  }

  const membership = user?.memberships[0];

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
              aria-label="Log out"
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
                  {membership?.workspace.name ?? "Your workspace"}
                </p>
                <h1 className="mt-2 text-4xl font-bold tracking-[-0.045em] text-white md:text-5xl">
                  Good to see you, {user?.displayName.split(" ")[0]}.
                </h1>
                <p className="mt-3 text-sm text-white/40">
                  Your account and secure session are working.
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
                      Websites and APIs in this workspace
                    </p>
                  </div>
                  <span className="text-sm text-white/30">0 total</span>
                </div>
                <div className="mt-8 grid min-h-64 place-items-center rounded-2xl border border-dashed border-white/12 bg-black/10 px-5 text-center">
                  <div className="max-w-sm">
                    <span className="mx-auto grid size-11 place-items-center rounded-xl bg-mint/10 text-mint">
                      <Globe2 size={21} />
                    </span>
                    <h2 className="mt-4 text-xl font-bold text-white">
                      No monitors yet
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-white/38">
                      Authentication is live. Creating and scheduling a real
                      monitor is the next product milestone.
                    </p>
                    <button
                      type="button"
                      disabled
                      className="mt-5 inline-flex cursor-not-allowed items-center gap-2 rounded-full bg-white/8 px-4 py-2.5 text-sm font-semibold text-white/35"
                    >
                      <Plus size={15} />
                      Add monitor soon
                    </button>
                  </div>
                </div>
              </div>

              <aside className="rounded-[1.5rem] bg-mint p-6 text-ink md:p-8">
                <p className="text-sm font-bold">Account verified</p>
                <h2 className="mt-5 text-3xl font-bold leading-[1.02] tracking-[-0.045em]">
                  Your full authentication flow is ready.
                </h2>
                <ul className="mt-7 space-y-3 text-sm text-ink/60">
                  <li>PostgreSQL user record</li>
                  <li>Owner workspace membership</li>
                  <li>Signed HttpOnly session</li>
                </ul>
                <Link
                  href="/"
                  className="mt-8 inline-flex items-center gap-2 font-bold text-ink"
                >
                  Back to homepage <ArrowRight size={16} />
                </Link>
              </aside>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
