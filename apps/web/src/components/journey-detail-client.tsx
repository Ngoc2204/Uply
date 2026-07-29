"use client";

import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  KeyRound,
  LoaderCircle,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Route,
  Trash2,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  apiRequest,
  type ApiJourney,
  type JourneyRun,
} from "@/lib/journey-types";
import { useWorkspace } from "@/lib/workspace-context";

type Secret = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export function JourneyDetailClient({ journeyId }: { journeyId: string }) {
  const router = useRouter();
  const { currentWorkspace } = useWorkspace();
  const [journey, setJourney] = useState<ApiJourney | null>(null);
  const [runs, setRuns] = useState<JourneyRun[]>([]);
  const [secrets, setSecrets] = useState<Secret[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [secretName, setSecretName] = useState("");
  const [secretValue, setSecretValue] = useState("");
  const [openRun, setOpenRun] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!currentWorkspace) return;
    try {
      const base = `/api/v1/workspaces/${currentWorkspace.id}/api-journeys/${journeyId}`;
      const [journeyData, runData, secretData] = await Promise.all([
        apiRequest<ApiJourney>(base),
        apiRequest<JourneyRun[]>(`${base}/runs?limit=50`),
        apiRequest<Secret[]>(`${base}/secrets`),
      ]);
      setJourney(journeyData);
      setRuns(runData);
      setSecrets(secretData);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load journey");
    } finally {
      setLoading(false);
    }
  }, [currentWorkspace, journeyId]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timeout);
  }, [load]);

  async function runNow() {
    if (!currentWorkspace) return;
    setActionLoading(true);
    try {
      await apiRequest(
        `/api/v1/workspaces/${currentWorkspace.id}/api-journeys/${journeyId}/run`,
        { method: "POST" },
      );
      window.setTimeout(() => void load(), 1500);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to schedule run");
    } finally {
      setActionLoading(false);
    }
  }

  async function toggleActive() {
    if (!currentWorkspace || !journey) return;
    setActionLoading(true);
    try {
      const updated = await apiRequest<ApiJourney>(
        `/api/v1/workspaces/${currentWorkspace.id}/api-journeys/${journeyId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ isActive: !journey.isActive }),
        },
      );
      setJourney(updated);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update journey");
    } finally {
      setActionLoading(false);
    }
  }

  async function saveSecret(event: React.FormEvent) {
    event.preventDefault();
    if (!currentWorkspace || !secretName || !secretValue) return;
    try {
      await apiRequest(
        `/api/v1/workspaces/${currentWorkspace.id}/api-journeys/${journeyId}/secrets`,
        {
          method: "POST",
          body: JSON.stringify({ name: secretName, value: secretValue }),
        },
      );
      setSecretName("");
      setSecretValue("");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to save secret");
    }
  }

  async function removeSecret(secretId: string) {
    if (!currentWorkspace) return;
    await apiRequest(
      `/api/v1/workspaces/${currentWorkspace.id}/api-journeys/${journeyId}/secrets/${secretId}`,
      { method: "DELETE" },
    );
    setSecrets((current) => current.filter((secret) => secret.id !== secretId));
  }

  async function deleteJourney() {
    if (
      !currentWorkspace ||
      !window.confirm("Delete this journey and all of its run history?")
    )
      return;
    await apiRequest(
      `/api/v1/workspaces/${currentWorkspace.id}/api-journeys/${journeyId}`,
      { method: "DELETE" },
    );
    router.push("/dashboard/journeys");
  }

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#0d110e] text-mint">
        <LoaderCircle className="animate-spin" />
      </main>
    );
  }

  if (!journey) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#0d110e] text-red-200">
        {error || "Journey not found"}
      </main>
    );
  }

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
          <Link
            href="/dashboard/journeys"
            className="flex items-center gap-2 text-sm text-white/50 hover:text-white"
          >
            <ArrowLeft size={15} />
            Journeys
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-[1320px] px-5 py-10 md:px-8 md:py-14">
        <section className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-5xl">
            <p className="font-medium text-mint">
              {journey.client?.name ?? "API Journey"}
            </p>
            <h1 className="mt-2 text-4xl font-bold tracking-[-0.05em] md:text-6xl">
              {journey.name}
            </h1>
            <p className="mt-4 max-w-2xl text-white/40">
              {journey.description || `${journey.steps?.length ?? 0} ordered request steps`}
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href={`/dashboard/journeys/${journeyId}/edit`}
              className="inline-flex items-center gap-2 rounded-full border border-white/12 px-4 py-2.5 text-sm font-bold hover:border-mint/40 hover:text-mint"
            >
              <Pencil size={15} />
              Edit
            </Link>
            <button
              type="button"
              disabled={actionLoading}
              onClick={toggleActive}
              className="inline-flex items-center gap-2 rounded-full border border-white/12 px-4 py-2.5 text-sm font-bold hover:border-mint/40 hover:text-mint"
            >
              {journey.isActive ? <Pause size={15} /> : <Play size={15} />}
              {journey.isActive ? "Pause" : "Resume"}
            </button>
            <button
              type="button"
              onClick={() => void deleteJourney()}
              className="grid size-10 place-items-center rounded-full border border-red-400/15 text-red-300/60 hover:bg-red-400/10 hover:text-red-200"
              title="Delete journey"
            >
              <Trash2 size={15} />
            </button>
            <button
              type="button"
              disabled={actionLoading || !journey.isActive}
              onClick={runNow}
              className="inline-flex items-center gap-2 rounded-full bg-mint px-4 py-2.5 text-sm font-bold text-ink disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={actionLoading ? "animate-spin" : ""}
              />
              Run now
            </button>
          </div>
        </section>

        {error && (
          <div className="mt-6 rounded-xl border border-red-400/20 bg-red-400/8 p-4 text-sm text-red-200">
            {error}
          </div>
        )}

        <section className="mt-10 grid grid-flow-dense grid-cols-1 overflow-hidden rounded-[1.5rem] border border-white/10 md:grid-cols-12">
          <Summary
            className="md:col-span-4"
            icon={journey.lastStatus === "FAILED" ? XCircle : CheckCircle2}
            label="Last status"
            value={journey.lastStatus ?? "Never run"}
            accent={
              journey.lastStatus === "FAILED"
                ? "text-red-300"
                : journey.lastStatus === "PASSED"
                  ? "text-emerald-300"
                  : "text-white"
            }
          />
          <Summary
            className="md:col-span-4"
            icon={Clock3}
            label="Duration"
            value={
              journey.lastDurationMs === null
                ? "—"
                : `${journey.lastDurationMs} ms`
            }
          />
          <Summary
            className="md:col-span-4"
            icon={Route}
            label="Schedule"
            value={`Every ${journey.intervalSeconds / 60} min`}
          />
        </section>

        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-8">
            <section>
              <h2 className="text-2xl font-bold tracking-[-0.035em]">
                Request sequence
              </h2>
              <div className="mt-5 space-y-3">
                {journey.steps?.map((step) => (
                  <div
                    key={step.id}
                    className="group rounded-[1.2rem] border border-white/10 bg-white/[0.035] p-5 transition-colors hover:bg-white/[0.07]"
                  >
                    <div className="flex items-start gap-4">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-mint/10 text-sm font-bold text-mint">
                        {step.position}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold">{step.name}</p>
                        <p className="mt-1 break-all font-mono text-xs text-white/35">
                          {step.method} {step.url}
                        </p>
                        <p className="mt-3 text-xs text-white/25">
                          {step.assertions.length} assertions ·{" "}
                          {step.extracts?.length ?? 0} extractions
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <div className="flex items-end justify-between">
                <div>
                  <h2 className="text-2xl font-bold tracking-[-0.035em]">
                    Run history
                  </h2>
                  <p className="mt-1 text-sm text-white/35">
                    Per-step evidence for each execution.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void load()}
                  className="text-sm font-semibold text-mint"
                >
                  Refresh
                </button>
              </div>
              <div className="mt-5 space-y-3">
                {runs.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/12 p-8 text-center text-sm text-white/35">
                    No runs yet. Select Run now to schedule the first execution.
                  </div>
                ) : (
                  runs.map((run) => (
                    <RunRow
                      key={run.id}
                      run={run}
                      open={openRun === run.id}
                      onToggle={() =>
                        setOpenRun(openRun === run.id ? null : run.id)
                      }
                    />
                  ))
                )}
              </div>
            </section>
          </div>

          <aside className="lg:sticky lg:top-6 lg:self-start">
            <section className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-5">
              <div className="flex items-center gap-2">
                <KeyRound size={17} className="text-mint" />
                <h2 className="font-bold">Secret vault</h2>
              </div>
              <p className="mt-2 text-sm leading-6 text-white/35">
                Update a value by saving the same name. Existing values are
                never displayed.
              </p>
              <div className="mt-4 space-y-2">
                {secrets.map((secret) => (
                  <div
                    key={secret.id}
                    className="flex items-center justify-between rounded-xl border border-white/8 px-3 py-2.5"
                  >
                    <code className="text-xs text-mint">
                      {`{{${secret.name}}}`}
                    </code>
                    <button
                      type="button"
                      onClick={() => void removeSecret(secret.id)}
                      className="text-white/25 hover:text-red-300"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
              <form onSubmit={saveSecret} className="mt-4 space-y-2">
                <input
                  value={secretName}
                  onChange={(event) => setSecretName(event.target.value)}
                  placeholder="API_TOKEN"
                  className={inputClass}
                />
                <input
                  type="password"
                  value={secretValue}
                  onChange={(event) => setSecretValue(event.target.value)}
                  placeholder="New secret value"
                  className={inputClass}
                />
                <button className="flex items-center gap-1.5 text-sm font-semibold text-mint">
                  <Plus size={14} />
                  Save secret
                </button>
              </form>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

function Summary({
  icon: Icon,
  label,
  value,
  className,
  accent = "text-white",
}: {
  icon: typeof Route;
  label: string;
  value: string;
  className: string;
  accent?: string;
}) {
  return (
    <div
      className={`${className} border-b border-white/10 bg-white/[0.035] p-6 md:border-r md:p-7`}
    >
      <div className="flex items-center gap-2 text-sm text-white/35">
        <Icon size={16} />
        {label}
      </div>
      <p className={`mt-3 text-2xl font-bold tracking-[-0.03em] ${accent}`}>
        {value}
      </p>
    </div>
  );
}

function RunRow({
  run,
  open,
  onToggle,
}: {
  run: JourneyRun;
  open: boolean;
  onToggle: () => void;
}) {
  const passed = run.status === "PASSED";
  return (
    <article className="overflow-hidden rounded-[1.2rem] border border-white/10 bg-white/[0.035]">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-3 p-4 text-left"
      >
        {passed ? (
          <CheckCircle2 size={17} className="text-emerald-300" />
        ) : run.status === "RUNNING" ? (
          <LoaderCircle size={17} className="animate-spin text-amber-200" />
        ) : (
          <XCircle size={17} className="text-red-300" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">{run.status}</p>
          <p className="mt-0.5 text-xs text-white/30">
            {new Date(run.startedAt).toLocaleString()} ·{" "}
            {run.durationMs === null ? "in progress" : `${run.durationMs} ms`}
          </p>
        </div>
        {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
      </button>
      {open && (
        <div className="border-t border-white/8 p-4">
          {run.errorMessage && (
            <div className="mb-3 rounded-lg bg-red-400/8 p-3 text-sm text-red-200">
              {run.errorMessage}
            </div>
          )}
          <div className="space-y-2">
            {run.stepResults.map((result) => (
              <div
                key={result.id}
                className="grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-lg bg-black/15 px-3 py-2.5"
              >
                {result.isSuccess ? (
                  <CheckCircle2 size={14} className="text-emerald-300" />
                ) : (
                  <XCircle size={14} className="text-red-300" />
                )}
                <div>
                  <p className="text-xs font-semibold">Step {result.position}</p>
                  {result.errorMessage && (
                    <p className="mt-0.5 text-xs text-red-200/75">
                      {result.errorMessage}
                    </p>
                  )}
                  {result.extracted &&
                    Object.keys(result.extracted).length > 0 && (
                      <p className="mt-0.5 text-xs text-white/25">
                        Extracted: {Object.keys(result.extracted).join(", ")}
                      </p>
                    )}
                </div>
                <span className="text-xs text-white/30">
                  {result.statusCode ?? "—"} · {result.responseTimeMs ?? "—"} ms
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

const inputClass =
  "w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/20 focus:border-mint/50";
