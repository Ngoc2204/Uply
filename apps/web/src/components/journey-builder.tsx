"use client";

import {
  Activity,
  ArrowLeft,
  Braces,
  ChevronDown,
  ChevronUp,
  FileUp,
  KeyRound,
  LoaderCircle,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  apiRequest,
  type ApiJourney,
  type JourneyStepInput,
} from "@/lib/journey-types";
import { useWorkspace } from "@/lib/workspace-context";
import { useLanguage } from "@/lib/language-context";
import { journeyCopy } from "@/lib/journey-copy";
import { LanguageSwitcher } from "@/components/language-switcher";

type Client = { id: string; name: string };
type EditableAssertion = {
  type: "STATUS" | "JSON_PATH" | "RESPONSE_TIME";
  path: string;
  operator: "EQUALS" | "EXISTS" | "LT";
  value: string;
};
type EditableStep = {
  name: string;
  method: string;
  url: string;
  headers: string;
  body: string;
  extracts: Array<{ name: string; path: string }>;
  assertions: EditableAssertion[];
};
type SecretInput = { name: string; value: string };

const newStep = (position: number): EditableStep => ({
  name: `Step ${position}`,
  method: "GET",
  url: "",
  headers: "",
  body: "",
  extracts: [],
  assertions: [
    { type: "STATUS", path: "", operator: "EQUALS", value: "200" },
  ],
});

export function JourneyBuilder({ journeyId }: { journeyId?: string }) {
  const { lang } = useLanguage();
  const common = journeyCopy(lang);
  const c = builderCopy[lang];
  const router = useRouter();
  const { currentWorkspace } = useWorkspace();
  const [clients, setClients] = useState<Client[]>([]);
  const [clientId, setClientId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [intervalSeconds, setIntervalSeconds] = useState(300);
  const [timeoutMs, setTimeoutMs] = useState(10000);
  const [steps, setSteps] = useState<EditableStep[]>([newStep(1)]);
  const [secrets, setSecrets] = useState<SecretInput[]>([]);
  const [openStep, setOpenStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!currentWorkspace) return;
    apiRequest<{ data: Client[] }>(
      `/api/v1/workspaces/${currentWorkspace.id}/clients?status=ACTIVE&limit=100`,
    )
      .then((result) => {
        setClients(result.data);
        setClientId((current) => current || result.data[0]?.id || "");
      })
      .catch((caught: unknown) =>
        setError(caught instanceof Error ? caught.message : "Unable to load clients"),
      );
  }, [currentWorkspace]);

  useEffect(() => {
    if (!currentWorkspace || !journeyId) return;
    apiRequest<ApiJourney>(
      `/api/v1/workspaces/${currentWorkspace.id}/api-journeys/${journeyId}`,
    )
      .then((journey) => {
        setName(journey.name);
        setDescription(journey.description ?? "");
        setClientId(journey.clientId);
        setIntervalSeconds(journey.intervalSeconds);
        setTimeoutMs(journey.timeoutMs);
        setSteps(
          (journey.steps ?? []).map((step) => ({
            name: step.name,
            method: step.method,
            url: step.url,
            headers: step.headers
              ? JSON.stringify(step.headers, null, 2)
              : "",
            body:
              step.body === undefined || step.body === null
                ? ""
                : JSON.stringify(step.body, null, 2),
            extracts: step.extracts ?? [],
            assertions: step.assertions.map((assertion) => ({
              type: assertion.type,
              path: assertion.path ?? "",
              operator:
                assertion.operator === "EXISTS" ||
                assertion.operator === "LT" ||
                assertion.operator === "EQUALS"
                  ? assertion.operator
                  : "EQUALS",
              value:
                assertion.value === undefined
                  ? ""
                  : String(assertion.value),
            })),
          })),
        );
      })
      .catch((caught: unknown) =>
        setError(
          caught instanceof Error ? caught.message : "Unable to load journey",
        ),
      );
  }, [currentWorkspace, journeyId]);

  function updateStep(index: number, next: EditableStep) {
    setSteps((current) =>
      current.map((step, stepIndex) => (stepIndex === index ? next : step)),
    );
  }

  function moveStep(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= steps.length) return;
    setSteps((current) => {
      const copy = [...current];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
    setOpenStep(target);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!currentWorkspace || !clientId) return;
    setSaving(true);
    setError("");
    try {
      const payload = {
        name,
        description,
        intervalSeconds,
        timeoutMs,
        steps: steps.map(toJourneyStep),
      };
      const journey = await apiRequest<{ id: string }>(
        journeyId
          ? `/api/v1/workspaces/${currentWorkspace.id}/api-journeys/${journeyId}`
          : `/api/v1/workspaces/${currentWorkspace.id}/clients/${clientId}/api-journeys`,
        {
          method: journeyId ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
      );
      await Promise.all(
        secrets
          .filter((secret) => secret.name.trim() && secret.value)
          .map((secret) =>
            apiRequest(
              `/api/v1/workspaces/${currentWorkspace.id}/api-journeys/${journey.id}/secrets`,
              {
                method: "POST",
                body: JSON.stringify(secret),
              },
            ),
          ),
      );
      router.push(`/dashboard/journeys/${journey.id}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to save journey");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#0d110e] text-white">
      <header className="sticky top-0 z-30 border-b border-white/8 bg-ink/90 px-5 backdrop-blur-xl md:px-8">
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
              {common.journeys}
            </Link>
          </div>
        </div>
      </header>

      <form
        onSubmit={submit}
        className="mx-auto grid max-w-[1320px] gap-8 px-5 py-10 md:px-8 lg:grid-cols-[minmax(0,1fr)_340px]"
      >
        <div>
          <div className="max-w-5xl">
            <p className="font-medium text-mint">
              {journeyId ? c.edit : c.new}
            </p>
            <h1 className="mt-2 text-4xl font-bold tracking-[-0.05em] md:text-6xl">
              {c.title}
            </h1>
            <p className="mt-4 max-w-2xl leading-7 text-white/40">
              {c.intro} <code className="text-mint">{"{{token}}"}</code>.
            </p>
          </div>

          <section className="mt-10 grid gap-4 rounded-[1.5rem] border border-white/10 bg-white/[0.035] p-6 md:grid-cols-2 md:p-8">
            <Field label={c.name}>
              <input
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={c.nameExample}
                className={inputClass}
              />
            </Field>
            <Field label={c.client}>
              <select
                required
                value={clientId}
                onChange={(event) => setClientId(event.target.value)}
                className={inputClass}
              >
                <option value="">{c.selectClient}</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={c.description} className="md:col-span-2">
              <input
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder={c.descriptionExample}
                className={inputClass}
              />
            </Field>
            <Field label={c.runEvery}>
              <select
                value={intervalSeconds}
                onChange={(event) => setIntervalSeconds(Number(event.target.value))}
                className={inputClass}
              >
                {[60, 180, 300, 600, 900, 1800, 3600].map((seconds) => (
                  <option key={seconds} value={seconds}>
                    {seconds < 60 ? `${seconds}s` : `${seconds / 60} ${c.minutes}`}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={c.timeout}>
              <select
                value={timeoutMs}
                onChange={(event) => setTimeoutMs(Number(event.target.value))}
                className={inputClass}
              >
                {[3000, 5000, 10000, 15000, 30000].map((value) => (
                  <option key={value} value={value}>
                    {value / 1000} {c.seconds}
                  </option>
                ))}
              </select>
            </Field>
          </section>

          <section className="mt-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-[-0.035em]">
                  {c.requestSteps}
                </h2>
                <p className="mt-1 text-sm text-white/35">
                  {c.stopHelp}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSteps((current) => [...current, newStep(current.length + 1)]);
                  setOpenStep(steps.length);
                }}
                className="rounded-full border border-white/12 px-4 py-2 text-sm font-bold hover:border-mint/40 hover:text-mint"
              >
                <Plus size={15} className="mr-1 inline" />
                {c.addStep}
              </button>
              <label className="cursor-pointer rounded-full border border-white/12 px-4 py-2 text-sm font-bold hover:border-mint/40 hover:text-mint">
                <FileUp size={15} className="mr-1 inline" />
                {c.import}
                <input
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    file
                      .text()
                      .then((text) => {
                        const imported = importApiDefinition(JSON.parse(text));
                        if (!imported.length)
                          throw new Error("No requests found in this file");
                        setSteps(imported);
                        setOpenStep(0);
                      })
                      .catch((caught: unknown) =>
                        setError(
                          caught instanceof Error
                            ? caught.message
                            : "Unable to import file",
                        ),
                      );
                  }}
                />
              </label>
            </div>
            <div className="mt-5 space-y-3">
              {steps.map((step, index) => (
                <StepEditor
                  key={index}
                  index={index}
                  step={step}
                  open={openStep === index}
                  onToggle={() => setOpenStep(openStep === index ? -1 : index)}
                  onChange={(next) => updateStep(index, next)}
                  onMove={(direction) => moveStep(index, direction)}
                  onRemove={() => {
                    if (steps.length === 1) return;
                    setSteps((current) =>
                      current.filter((_, stepIndex) => stepIndex !== index),
                    );
                    setOpenStep(Math.max(0, index - 1));
                  }}
                  copy={c}
                />
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-5">
            <div className="flex items-center gap-2">
              <KeyRound size={17} className="text-mint" />
              <h2 className="font-bold">{c.encryptedSecrets}</h2>
            </div>
            <p className="mt-2 text-sm leading-6 text-white/35">
              {c.secretHelp}
            </p>
            <div className="mt-4 space-y-3">
              {secrets.map((secret, index) => (
                <div key={index} className="rounded-xl border border-white/8 p-3">
                  <input
                    value={secret.name}
                    onChange={(event) =>
                      setSecrets((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, name: event.target.value }
                            : item,
                        ),
                      )
                    }
                    placeholder="API_TOKEN"
                    className={smallInputClass}
                  />
                  <input
                    type="password"
                    value={secret.value}
                    onChange={(event) =>
                      setSecrets((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, value: event.target.value }
                            : item,
                        ),
                      )
                    }
                    placeholder={c.secretValue}
                    className={`${smallInputClass} mt-2`}
                  />
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                setSecrets((current) => [...current, { name: "", value: "" }])
              }
              className="mt-3 text-sm font-semibold text-mint hover:text-white"
            >
              <Plus size={14} className="mr-1 inline" />
              {c.addSecret}
            </button>
          </section>

          {error && (
            <div className="rounded-xl border border-red-400/20 bg-red-400/8 p-4 text-sm text-red-200">
              {error}
            </div>
          )}
          <button
            disabled={saving || !currentWorkspace || !clientId}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-mint px-5 py-3 font-bold text-ink transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? <LoaderCircle size={17} className="animate-spin" /> : <Save size={17} />}
            {journeyId ? c.update : c.save}
          </button>
        </aside>
      </form>
    </main>
  );
}

function StepEditor({
  step,
  index,
  open,
  onToggle,
  onChange,
  onMove,
  onRemove,
  copy,
}: {
  step: EditableStep;
  index: number;
  open: boolean;
  onToggle: () => void;
  onChange: (step: EditableStep) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  copy: (typeof builderCopy)[keyof typeof builderCopy];
}) {
  return (
    <article className="overflow-hidden rounded-[1.25rem] border border-white/10 bg-white/[0.035]">
      <div className="flex items-center gap-3 p-4">
        <button
          type="button"
          onClick={onToggle}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-mint/10 text-sm font-bold text-mint">
            {index + 1}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-bold">{step.name}</span>
            <span className="block truncate text-xs text-white/30">
              {step.method} {step.url || copy.requestUrl}
            </span>
          </span>
        </button>
        <button type="button" onClick={() => onMove(-1)} className={iconButtonClass}>
          <ChevronUp size={15} />
        </button>
        <button type="button" onClick={() => onMove(1)} className={iconButtonClass}>
          <ChevronDown size={15} />
        </button>
        <button type="button" onClick={onRemove} className={iconButtonClass}>
          <Trash2 size={15} />
        </button>
      </div>

      {open && (
        <div className="grid gap-5 border-t border-white/8 p-5 md:grid-cols-12 md:p-6">
          <Field label={copy.stepName} className="md:col-span-5">
            <input
              required
              value={step.name}
              onChange={(event) => onChange({ ...step, name: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label={copy.method} className="md:col-span-2">
            <select
              value={step.method}
              onChange={(event) => onChange({ ...step, method: event.target.value })}
              className={inputClass}
            >
              {["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"].map((method) => (
                <option key={method}>{method}</option>
              ))}
            </select>
          </Field>
          <Field label="URL" className="md:col-span-5">
            <input
              required
              type="url"
              value={step.url}
              onChange={(event) => onChange({ ...step, url: event.target.value })}
              placeholder="https://api.example.com/orders/{{orderId}}"
              className={inputClass}
            />
          </Field>
          <Field label={copy.headers} className="md:col-span-6">
            <textarea
              value={step.headers}
              onChange={(event) => onChange({ ...step, headers: event.target.value })}
              placeholder={'{"Authorization":"Bearer {{API_TOKEN}}"}'}
              className={`${inputClass} min-h-28 resize-y font-mono text-xs`}
            />
          </Field>
          <Field label={copy.body} className="md:col-span-6">
            <textarea
              value={step.body}
              onChange={(event) => onChange({ ...step, body: event.target.value })}
              placeholder={'{"sku":"demo","quantity":1}'}
              className={`${inputClass} min-h-28 resize-y font-mono text-xs`}
            />
          </Field>

          <div className="md:col-span-12">
            <Subheading icon={Braces} title={copy.extractVariables} />
            <div className="mt-3 space-y-2">
              {step.extracts.map((extract, extractIndex) => (
                <div key={extractIndex} className="grid gap-2 md:grid-cols-[1fr_2fr_auto]">
                  <input
                    value={extract.name}
                    onChange={(event) =>
                      onChange({
                        ...step,
                        extracts: step.extracts.map((item, itemIndex) =>
                          itemIndex === extractIndex
                            ? { ...item, name: event.target.value }
                            : item,
                        ),
                      })
                    }
                    placeholder="orderId"
                    className={smallInputClass}
                  />
                  <input
                    value={extract.path}
                    onChange={(event) =>
                      onChange({
                        ...step,
                        extracts: step.extracts.map((item, itemIndex) =>
                          itemIndex === extractIndex
                            ? { ...item, path: event.target.value }
                            : item,
                        ),
                      })
                    }
                    placeholder="$.data.order.id"
                    className={smallInputClass}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...step,
                        extracts: step.extracts.filter(
                          (_, itemIndex) => itemIndex !== extractIndex,
                        ),
                      })
                    }
                    className={iconButtonClass}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...step,
                  extracts: [...step.extracts, { name: "", path: "" }],
                })
              }
              className="mt-3 text-sm font-semibold text-mint"
            >
              <Plus size={14} className="mr-1 inline" />
              {copy.addExtraction}
            </button>
          </div>

          <div className="md:col-span-12">
            <Subheading icon={Braces} title={copy.assertions} />
            <div className="mt-3 space-y-2">
              {step.assertions.map((assertion, assertionIndex) => (
                <div
                  key={assertionIndex}
                  className="grid gap-2 rounded-xl border border-white/8 p-3 md:grid-cols-[1fr_1.4fr_1fr_1fr_auto]"
                >
                  <select
                    value={assertion.type}
                    onChange={(event) =>
                      onChange({
                        ...step,
                        assertions: step.assertions.map((item, itemIndex) =>
                          itemIndex === assertionIndex
                            ? {
                                ...item,
                                type: event.target.value as EditableAssertion["type"],
                              }
                            : item,
                        ),
                      })
                    }
                    className={smallInputClass}
                  >
                    <option value="STATUS">{copy.status}</option>
                    <option value="JSON_PATH">JSON path</option>
                    <option value="RESPONSE_TIME">{copy.responseTime}</option>
                  </select>
                  <input
                    disabled={assertion.type !== "JSON_PATH"}
                    value={assertion.path}
                    onChange={(event) =>
                      changeAssertion(step, assertionIndex, { path: event.target.value }, onChange)
                    }
                    placeholder="$.data.status"
                    className={smallInputClass}
                  />
                  <select
                    value={assertion.operator}
                    onChange={(event) =>
                      changeAssertion(
                        step,
                        assertionIndex,
                        { operator: event.target.value as EditableAssertion["operator"] },
                        onChange,
                      )
                    }
                    className={smallInputClass}
                  >
                    <option value="EQUALS">{copy.equals}</option>
                    <option value="EXISTS">{copy.exists}</option>
                    <option value="LT">{copy.lessThan}</option>
                  </select>
                  <input
                    disabled={assertion.operator === "EXISTS"}
                    value={assertion.value}
                    onChange={(event) =>
                      changeAssertion(step, assertionIndex, { value: event.target.value }, onChange)
                    }
                    placeholder={copy.expected}
                    className={smallInputClass}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...step,
                        assertions: step.assertions.filter(
                          (_, itemIndex) => itemIndex !== assertionIndex,
                        ),
                      })
                    }
                    className={iconButtonClass}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...step,
                  assertions: [
                    ...step.assertions,
                    {
                      type: "JSON_PATH",
                      path: "",
                      operator: "EQUALS",
                      value: "",
                    },
                  ],
                })
              }
              className="mt-3 text-sm font-semibold text-mint"
            >
              <Plus size={14} className="mr-1 inline" />
              {copy.addAssertion}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

function toJourneyStep(step: EditableStep): JourneyStepInput {
  const headers = step.headers.trim() ? JSON.parse(step.headers) : undefined;
  const body = step.body.trim() ? JSON.parse(step.body) : undefined;
  return {
    name: step.name,
    method: step.method,
    url: step.url,
    headers,
    body,
    extracts: step.extracts.filter((item) => item.name && item.path),
    assertions: step.assertions.map((assertion) => ({
      type: assertion.type,
      ...(assertion.path ? { path: assertion.path } : {}),
      operator: assertion.operator,
      ...(assertion.operator === "EXISTS"
        ? {}
        : { value: parseValue(assertion.value) }),
    })),
  };
}

function parseValue(value: string): unknown {
  if (value === "true") return true;
  if (value === "false") return false;
  if (value !== "" && Number.isFinite(Number(value))) return Number(value);
  return value;
}

function importApiDefinition(document: unknown): EditableStep[] {
  if (!document || typeof document !== "object") return [];
  const source = document as Record<string, unknown>;
  if (source.info && Array.isArray(source.item)) {
    const requests = flattenPostmanItems(source.item);
    return requests.map((request, index) => {
      const url =
        typeof request.url === "string"
          ? request.url
          : request.url &&
              typeof request.url === "object" &&
              "raw" in request.url &&
              typeof request.url.raw === "string"
            ? request.url.raw
            : "";
      const headers = Array.isArray(request.header)
        ? Object.fromEntries(
            request.header
              .filter(
                (header): header is { key: string; value: string } =>
                  Boolean(
                    header &&
                      typeof header === "object" &&
                      "key" in header &&
                      "value" in header &&
                      typeof header.key === "string" &&
                      typeof header.value === "string",
                  ),
              )
              .map((header) => [header.key, header.value]),
          )
        : {};
      const rawBody =
        request.body &&
        typeof request.body === "object" &&
        "raw" in request.body &&
        typeof request.body.raw === "string"
          ? request.body.raw
          : "";
      return {
        ...newStep(index + 1),
        name:
          typeof request.name === "string" ? request.name : `Step ${index + 1}`,
        method: typeof request.method === "string" ? request.method : "GET",
        url: url.replace(/\{\{([^}]+)\}\}/g, "{{$1}}"),
        headers: Object.keys(headers).length
          ? JSON.stringify(headers, null, 2)
          : "",
        body: rawBody,
      };
    });
  }

  if (
    typeof source.openapi === "string" &&
    source.paths &&
    typeof source.paths === "object"
  ) {
    const baseUrl =
      Array.isArray(source.servers) &&
      source.servers[0] &&
      typeof source.servers[0] === "object" &&
      "url" in source.servers[0] &&
      typeof source.servers[0].url === "string"
        ? source.servers[0].url
        : "";
    const steps: EditableStep[] = [];
    for (const [path, methods] of Object.entries(
      source.paths as Record<string, unknown>,
    )) {
      if (!methods || typeof methods !== "object") continue;
      for (const [method, operation] of Object.entries(
        methods as Record<string, unknown>,
      )) {
        if (!["get", "post", "put", "patch", "delete", "head"].includes(method))
          continue;
        const operationData =
          operation && typeof operation === "object"
            ? (operation as Record<string, unknown>)
            : {};
        steps.push({
          ...newStep(steps.length + 1),
          name:
            typeof operationData.summary === "string"
              ? operationData.summary
              : `${method.toUpperCase()} ${path}`,
          method: method.toUpperCase(),
          url: `${baseUrl}${path}`.replace(
            /\{([^}]+)\}/g,
            (_match, name: string) => `{{${name}}}`,
          ),
        });
      }
    }
    return steps;
  }
  return [];
}

function flattenPostmanItems(items: unknown[]): Array<Record<string, unknown>> {
  const requests: Array<Record<string, unknown>> = [];
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    if (Array.isArray(record.item)) {
      requests.push(...flattenPostmanItems(record.item));
    } else if (record.request && typeof record.request === "object") {
      requests.push({
        name: record.name,
        ...(record.request as Record<string, unknown>),
      });
    }
  }
  return requests;
}

function changeAssertion(
  step: EditableStep,
  index: number,
  patch: Partial<EditableAssertion>,
  onChange: (step: EditableStep) => void,
) {
  onChange({
    ...step,
    assertions: step.assertions.map((item, itemIndex) =>
      itemIndex === index ? { ...item, ...patch } : item,
    ),
  });
}

function Field({
  label,
  className = "",
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-white/35">
        {label}
      </span>
      {children}
    </label>
  );
}

function Subheading({
  icon: Icon,
  title,
}: {
  icon: typeof Braces;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2 font-bold">
      <Icon size={16} className="text-mint" />
      {title}
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-white/10 bg-black/20 px-3.5 py-3 text-sm text-white outline-none transition-colors placeholder:text-white/20 focus:border-mint/50";
const smallInputClass =
  "w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none placeholder:text-white/20 focus:border-mint/50 disabled:opacity-35";
const iconButtonClass =
  "grid size-8 shrink-0 place-items-center rounded-full text-white/30 transition-colors hover:bg-white/8 hover:text-white";

const builderCopy = {
  en: {
    edit: "Edit API journey", new: "New API journey",
    title: "Model a real customer action.",
    intro: "Add requests in execution order. Values extracted in one step can be reused later as",
    name: "Journey name", nameExample: "Checkout flow", client: "Client",
    selectClient: "Select client", description: "Description",
    descriptionExample: "Login, create an order and verify its state",
    runEvery: "Run every", minutes: "minutes", timeout: "Step timeout",
    seconds: "seconds", requestSteps: "Request steps",
    stopHelp: "Execution stops on the first failed assertion.",
    addStep: "Add step", import: "Import", encryptedSecrets: "Encrypted secrets",
    secretHelp: "Values are encrypted with AES-256-GCM and are never returned by the API.",
    secretValue: "Secret value", addSecret: "Add secret",
    update: "Update journey", save: "Save journey", requestUrl: "Request URL",
    stepName: "Step name", method: "Method", headers: "Headers as JSON",
    body: "JSON body", extractVariables: "Extract variables",
    addExtraction: "Add extraction", assertions: "Assertions", status: "Status",
    responseTime: "Response time", equals: "Equals", exists: "Exists",
    lessThan: "Less than", expected: "Expected", addAssertion: "Add assertion",
  },
  vi: {
    edit: "Chỉnh sửa hành trình API", new: "Tạo hành trình API",
    title: "Mô phỏng một hành động thật của khách hàng.",
    intro: "Thêm request theo thứ tự chạy. Dữ liệu lấy ở bước trước có thể dùng lại ở bước sau dưới dạng",
    name: "Tên hành trình", nameExample: "Luồng thanh toán", client: "Khách hàng",
    selectClient: "Chọn khách hàng", description: "Mô tả",
    descriptionExample: "Đăng nhập, tạo đơn hàng và kiểm tra trạng thái",
    runEvery: "Chu kỳ chạy", minutes: "phút", timeout: "Thời gian chờ mỗi bước",
    seconds: "giây", requestSteps: "Các bước request",
    stopHelp: "Quá trình dừng ở điều kiện kiểm tra thất bại đầu tiên.",
    addStep: "Thêm bước", import: "Nhập file",
    encryptedSecrets: "Dữ liệu bí mật được mã hóa",
    secretHelp: "Giá trị được mã hóa AES-256-GCM và không bao giờ được API trả ngược lại.",
    secretValue: "Giá trị bí mật", addSecret: "Thêm bí mật",
    update: "Cập nhật hành trình", save: "Lưu hành trình",
    requestUrl: "URL của request", stepName: "Tên bước", method: "Phương thức",
    headers: "Header dạng JSON", body: "Nội dung JSON",
    extractVariables: "Lấy biến từ response", addExtraction: "Thêm dữ liệu cần lấy",
    assertions: "Điều kiện kiểm tra", status: "Trạng thái HTTP",
    responseTime: "Thời gian phản hồi", equals: "Bằng", exists: "Tồn tại",
    lessThan: "Nhỏ hơn", expected: "Giá trị mong đợi",
    addAssertion: "Thêm điều kiện",
  },
} as const;
