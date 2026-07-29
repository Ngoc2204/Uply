"use client";

import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  CircleDot,
  Clock3,
  LoaderCircle,
  Plus,
  Route,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useWorkspace } from "@/lib/workspace-context";
import { useLanguage } from "@/lib/language-context";
import { journeyCopy } from "@/lib/journey-copy";
import { LanguageSwitcher } from "@/components/language-switcher";
import {
  apiRequest,
  type ApiJourney,
  type JourneyStatus,
} from "@/lib/journey-types";

const statusStyle: Record<
  Exclude<JourneyStatus, null>,
  { icon: typeof CheckCircle2; className: string }
> = {
  PASSED: {
    icon: CheckCircle2,
    className: "bg-emerald-400/10 text-emerald-300",
  },
  FAILED: {
    icon: XCircle,
    className: "bg-red-400/10 text-red-300",
  },
  RUNNING: {
    icon: LoaderCircle,
    className: "bg-amber-400/10 text-amber-200",
  },
};

export function JourneysClient() {
  const { lang } = useLanguage();
  const copy = journeyCopy(lang);
  const { currentWorkspace } = useWorkspace();
  const [journeys, setJourneys] = useState<ApiJourney[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!currentWorkspace) return;
    apiRequest<ApiJourney[]>(
      `/api/v1/workspaces/${currentWorkspace.id}/api-journeys`,
    )
      .then(setJourneys)
      .catch((caught: unknown) =>
        setError(caught instanceof Error ? caught.message : copy.loadError),
      )
      .finally(() => setLoading(false));
  }, [currentWorkspace, copy.loadError]);

  const passed = journeys.filter((journey) => journey.lastStatus === "PASSED").length;
  const failed = journeys.filter((journey) => journey.lastStatus === "FAILED").length;
  const avgDuration = journeys.filter((journey) => journey.lastDurationMs !== null);
  const average = avgDuration.length
    ? Math.round(
        avgDuration.reduce(
          (sum, journey) => sum + (journey.lastDurationMs ?? 0),
          0,
        ) / avgDuration.length,
      )
    : null;

  return (
    <main className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#0d110e] text-white">
      <header className="border-b border-white/8 bg-ink/85 px-5 backdrop-blur-xl md:px-8">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 font-bold tracking-[-0.03em]"
          >
            <span className="grid size-8 place-items-center rounded-full bg-mint text-ink">
              <Activity size={16} />
            </span>
            Uply
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/dashboard"
              className="flex items-center gap-2 text-sm text-white/50 transition-colors hover:text-white"
            >
              <ArrowLeft size={15} />
              {copy.backDashboard}
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1320px] px-5 py-10 md:px-8 md:py-14">
        <section className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
          <div className="max-w-5xl">
            <p className="font-medium text-mint">
              {currentWorkspace?.name ?? "Workspace"}
            </p>
            <h1 className="mt-3 max-w-5xl text-[clamp(2.8rem,6vw,5.6rem)] font-bold leading-[0.93] tracking-[-0.06em]">
              {copy.title}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-white/42">
              {copy.intro}
            </p>
          </div>
          <Link
            href="/dashboard/journeys/new"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-mint px-5 py-3 font-bold text-ink transition-transform hover:scale-[1.03]"
          >
            <Plus size={17} />
            {copy.build}
          </Link>
        </section>

        <section className="mt-12 grid grid-flow-dense grid-cols-1 overflow-hidden rounded-[1.5rem] border border-white/10 md:grid-cols-12">
          <Metric
            className="md:col-span-4"
            icon={Route}
            label={copy.total}
            value={journeys.length}
          />
          <Metric
            className="md:col-span-4"
            icon={ShieldCheck}
            label={copy.passing}
            value={passed}
            accent="text-emerald-300"
          />
          <Metric
            className="md:col-span-4"
            icon={XCircle}
            label={copy.attention}
            value={failed}
            accent={failed ? "text-red-300" : "text-white"}
          />
          <Metric
            className="md:col-span-8"
            icon={CircleDot}
            label={copy.assertions}
            value={copy.assertionsValue}
            compact
          />
          <Metric
            className="md:col-span-4"
            icon={Clock3}
            label={copy.average}
            value={average === null ? "—" : `${average} ms`}
            compact
          />
        </section>

        <section className="mt-12">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-[-0.035em]">
                {copy.journeys}
              </h2>
              <p className="mt-1 text-sm text-white/35">
                {copy.scheduled}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="grid min-h-72 place-items-center">
              <LoaderCircle className="animate-spin text-mint" />
            </div>
          ) : error ? (
            <div className="mt-6 rounded-2xl border border-red-400/20 bg-red-400/8 p-5 text-red-200">
              {error}
            </div>
          ) : journeys.length === 0 ? (
            <div className="mt-6 grid min-h-72 place-items-center rounded-[1.5rem] border border-dashed border-white/12 bg-white/[0.025] p-8 text-center">
              <div className="max-w-md">
                <Route className="mx-auto text-mint" />
                <h3 className="mt-4 text-xl font-bold">{copy.none}</h3>
                <p className="mt-2 text-sm leading-6 text-white/40">
                  {copy.noneHelp}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-2">
              {journeys.map((journey) => (
                <JourneyCard key={journey.id} journey={journey} copy={copy} />
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  className,
  accent = "text-white",
  compact = false,
}: {
  icon: typeof Route;
  label: string;
  value: string | number;
  className: string;
  accent?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`${className} border-b border-white/10 bg-white/[0.035] p-6 last:border-b-0 md:border-r md:p-7`}
    >
      <div className="flex items-center gap-2 text-sm text-white/40">
        <Icon size={16} />
        {label}
      </div>
      <p
        className={`mt-3 font-bold tracking-[-0.035em] ${accent} ${
          compact ? "text-xl" : "text-4xl"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function JourneyCard({
  journey,
  copy,
}: {
  journey: ApiJourney;
  copy: ReturnType<typeof journeyCopy>;
}) {
  const cfg = journey.lastStatus ? statusStyle[journey.lastStatus] : null;
  const Icon = cfg?.icon ?? CircleDot;
  return (
    <Link
      href={`/dashboard/journeys/${journey.id}`}
      className="group overflow-hidden rounded-[1.35rem] border border-white/10 bg-white/[0.035] p-6 transition-colors duration-500 hover:bg-white/[0.075]"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-lg font-bold tracking-[-0.025em]">
            {journey.name}
          </p>
          <p className="mt-1 text-sm text-white/35">
            {journey.client?.name ?? copy.client} · {journey._count?.steps ?? 0}{" "}
            {copy.steps}
          </p>
        </div>
        <ArrowUpRight
          size={19}
          className="text-white/25 transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-mint"
        />
      </div>
      <div className="mt-8 flex items-center justify-between">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
            cfg?.className ?? "bg-white/8 text-white/45"
          }`}
        >
          <Icon
            size={13}
            className={journey.lastStatus === "RUNNING" ? "animate-spin" : ""}
          />
          {journey.lastStatus ? copy.statuses[journey.lastStatus] : copy.never}
        </span>
        <span className="text-xs text-white/30">
          {journey.lastDurationMs === null
            ? `${copy.every} ${journey.intervalSeconds}s`
            : `${journey.lastDurationMs} ms`}
        </span>
      </div>
    </Link>
  );
}
