"use client";

import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Copy,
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
import { useLanguage } from "@/lib/language-context";
import { journeyCopy } from "@/lib/journey-copy";
import { LanguageSwitcher } from "@/components/language-switcher";

type Secret = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export function JourneyDetailClient({ journeyId }: { journeyId: string }) {
  const { lang } = useLanguage();
  const copy = journeyCopy(lang);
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
  const [webhookPath, setWebhookPath] = useState("");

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
      !window.confirm(copy.deleteConfirm)
    )
      return;
    await apiRequest(
      `/api/v1/workspaces/${currentWorkspace.id}/api-journeys/${journeyId}`,
      { method: "DELETE" },
    );
    router.push("/dashboard/journeys");
  }

  async function rotateWebhook() {
    if (!currentWorkspace) return;
    const result = await apiRequest<{ path: string }>(
      `/api/v1/workspaces/${currentWorkspace.id}/deployment-webhook/rotate`,
      { method: "POST" },
    );
    setWebhookPath(`${window.location.origin}${result.path}`);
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
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/dashboard/journeys"
              className="flex items-center gap-2 text-sm text-white/50 hover:text-white"
            >
              <ArrowLeft size={15} />
              {copy.journeys}
            </Link>
          </div>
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
              {journey.description ||
                `${journey.steps?.length ?? 0} ${copy.orderedSteps}`}
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href={`/dashboard/journeys/${journeyId}/edit`}
              className="inline-flex items-center gap-2 rounded-full border border-white/12 px-4 py-2.5 text-sm font-bold hover:border-mint/40 hover:text-mint"
            >
              <Pencil size={15} />
              {copy.edit}
            </Link>
            <button
              type="button"
              disabled={actionLoading}
              onClick={toggleActive}
              className="inline-flex items-center gap-2 rounded-full border border-white/12 px-4 py-2.5 text-sm font-bold hover:border-mint/40 hover:text-mint"
            >
              {journey.isActive ? <Pause size={15} /> : <Play size={15} />}
              {journey.isActive ? copy.pause : copy.resume}
            </button>
            <button
              type="button"
              onClick={() => void deleteJourney()}
              className="grid size-10 place-items-center rounded-full border border-red-400/15 text-red-300/60 hover:bg-red-400/10 hover:text-red-200"
              title={copy.deleteJourney}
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
              {copy.runNow}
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
            label={copy.lastStatus}
            value={
              journey.lastStatus
                ? copy.statuses[journey.lastStatus]
                : copy.never
            }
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
            label={copy.duration}
            value={
              journey.lastDurationMs === null
                ? "—"
                : `${journey.lastDurationMs} ms`
            }
          />
          <Summary
            className="md:col-span-4"
            icon={Route}
            label={copy.schedule}
            value={`${copy.every} ${journey.intervalSeconds / 60} phút/min`}
          />
        </section>

        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-8">
            <section>
              <h2 className="text-2xl font-bold tracking-[-0.035em]">
                {copy.requestSequence}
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
                          {step.assertions.length} {copy.assertionCount} ·{" "}
                          {step.extracts?.length ?? 0} {copy.extractionCount}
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
                    {copy.runHistory}
                  </h2>
                  <p className="mt-1 text-sm text-white/35">
                    {copy.evidenceHelp}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void load()}
                  className="text-sm font-semibold text-mint"
                >
                  {copy.refresh}
                </button>
              </div>
              <div className="mt-5 space-y-3">
                {runs.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/12 p-8 text-center text-sm text-white/35">
                    {copy.noRuns}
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
                      copy={copy}
                    />
                  ))
                )}
              </div>
            </section>
          </div>

          <aside className="lg:sticky lg:top-6 lg:self-start">
            <section className="mb-4 rounded-[1.35rem] border border-mint/15 bg-mint/[0.04] p-5">
              <h2 className="font-bold">{copy.deploymentWebhook}</h2>
              <p className="mt-2 text-sm leading-6 text-white/35">
                {copy.deploymentWebhookHelp}
              </p>
              {webhookPath && (
                <div className="mt-3">
                  <p className="text-xs text-amber-100/65">{copy.webhookWarning}</p>
                  <code className="mt-2 block break-all rounded-lg bg-black/25 p-3 text-[11px] text-mint">
                    {webhookPath}
                  </code>
                </div>
              )}
              <button
                type="button"
                onClick={() => void rotateWebhook()}
                className="mt-4 text-sm font-semibold text-mint hover:text-white"
              >
                {copy.createWebhook}
              </button>
            </section>
            <section className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-5">
              <div className="flex items-center gap-2">
                <KeyRound size={17} className="text-mint" />
                <h2 className="font-bold">{copy.vault}</h2>
              </div>
              <p className="mt-2 text-sm leading-6 text-white/35">
                {copy.vaultHelp}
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
                  placeholder={copy.secretValue}
                  className={inputClass}
                />
                <button className="flex items-center gap-1.5 text-sm font-semibold text-mint">
                  <Plus size={14} />
                  {copy.saveSecret}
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
  copy,
}: {
  run: JourneyRun;
  open: boolean;
  onToggle: () => void;
  copy: ReturnType<typeof journeyCopy>;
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
          <p className="text-sm font-bold">{copy.statuses[run.status]}</p>
          <p className="mt-0.5 text-xs text-white/30">
            {new Date(run.startedAt).toLocaleString()} ·{" "}
            {run.durationMs === null ? copy.inProgress : `${run.durationMs} ms`}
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
          {run.deployment && (
            <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-mint/15 bg-mint/[0.05] px-3 py-2 text-xs">
              <span className="text-white/40">{copy.deployment}</span>
              <code className="text-mint">{run.deployment.commitSha.slice(0, 12)}</code>
              {run.deployment.branch && (
                <span className="text-white/30">· {run.deployment.branch}</span>
              )}
              {run.deployment.repository && (
                <span className="truncate text-white/30">
                  · {run.deployment.repository}
                </span>
              )}
            </div>
          )}
          <div className="space-y-2">
            {run.stepResults.map((result) => (
              <div key={result.id}>
              <div
                className="grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-lg bg-black/15 px-3 py-2.5"
              >
                {result.isSuccess ? (
                  <CheckCircle2 size={14} className="text-emerald-300" />
                ) : (
                  <XCircle size={14} className="text-red-300" />
                )}
                <div>
                  <p className="text-xs font-semibold">
                    {copy.step} {result.position}
                  </p>
                  {result.errorMessage && (
                    <p className="mt-0.5 text-xs text-red-200/75">
                      {result.errorMessage}
                    </p>
                  )}
                  {result.extracted &&
                    Object.keys(result.extracted).length > 0 && (
                      <p className="mt-0.5 text-xs text-white/25">
                        {copy.extracted}: {Object.keys(result.extracted).join(", ")}
                      </p>
                    )}
                </div>
                <span className="text-xs text-white/30">
                  {result.statusCode ?? "—"} · {result.responseTimeMs ?? "—"} ms
                </span>
              </div>
              {!result.isSuccess && (
                <Evidence result={result} copy={copy} />
              )}
              </div>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

function Evidence({
  result,
  copy,
}: {
  result: JourneyRun["stepResults"][number];
  copy: ReturnType<typeof journeyCopy>;
}) {
  const [copied, setCopied] = useState(false);
  const type = result.errorType ?? "UNKNOWN";
  async function copyCurl() {
    if (!result.curlCommand) return;
    await navigator.clipboard.writeText(result.curlCommand);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }
  return (
    <div className="col-span-3 mt-1 rounded-xl border border-red-300/15 bg-black/25 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-red-200/60">
            {copy.evidence}
          </p>
          <p className="mt-1 text-sm font-bold text-red-100">
            {copy.errorType}: {copy.types[type]}
          </p>
        </div>
        {result.curlCommand && (
          <button
            type="button"
            onClick={() => void copyCurl()}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 px-3 py-1.5 text-xs font-semibold hover:border-mint/40 hover:text-mint"
          >
            <Copy size={13} />
            {copied ? copy.copied : copy.copyCurl}
          </button>
        )}
      </div>
      <div className="mt-4 grid gap-px overflow-hidden rounded-lg bg-white/10 md:grid-cols-2">
        <EvidenceCode
          label={copy.request}
          value={`${result.requestMethod ?? ""} ${result.requestUrl ?? ""}\n\n${
            result.requestBody ?? ""
          }`}
        />
        <EvidenceCode
          label={`${copy.response} · ${result.statusCode ?? "—"}`}
          value={result.responseBody ?? copy.noBody}
        />
      </div>
      {!!result.baselineDiff?.length && (
        <div className="mt-4">
          <p className="text-xs font-semibold text-amber-100/70">
            {copy.changedSincePass}
          </p>
          <div className="mt-2 space-y-1">
            {result.baselineDiff.slice(0, 8).map((item) => (
              <div
                key={item.path}
                className="grid gap-1 rounded-lg bg-amber-300/[0.06] px-3 py-2 font-mono text-[11px] md:grid-cols-[140px_1fr]"
              >
                <span className="text-amber-200">{item.path}</span>
                <span className="break-all text-white/45">
                  {JSON.stringify(item.before)} → {JSON.stringify(item.after)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function EvidenceCode({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 bg-[#111713] p-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/30">
        {label}
      </p>
      <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-all font-mono text-[11px] leading-5 text-white/55">
        {value}
      </pre>
    </div>
  );
}

const inputClass =
  "w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/20 focus:border-mint/50";
