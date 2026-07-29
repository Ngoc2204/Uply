export type JourneyStatus = "RUNNING" | "PASSED" | "FAILED" | null;

export type JourneyAssertion = {
  type: "STATUS" | "JSON_PATH" | "RESPONSE_TIME";
  path?: string;
  operator:
    | "EQUALS"
    | "NOT_EQUALS"
    | "EXISTS"
    | "GT"
    | "GTE"
    | "LT"
    | "LTE"
    | "CONTAINS";
  value?: unknown;
};

export type JourneyExtract = { name: string; path: string };

export type JourneyStepInput = {
  name: string;
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: unknown;
  extracts?: JourneyExtract[];
  assertions: JourneyAssertion[];
};

export type ApiJourney = {
  id: string;
  workspaceId: string;
  clientId: string;
  name: string;
  description: string | null;
  intervalSeconds: number;
  timeoutMs: number;
  isActive: boolean;
  lastRunAt: string | null;
  nextRunAt: string | null;
  lastStatus: JourneyStatus;
  lastDurationMs: number | null;
  client?: { id: string; name: string };
  steps?: Array<
    JourneyStepInput & {
      id: string;
      position: number;
    }
  >;
  _count?: { steps: number; runs: number };
};

export type JourneyRun = {
  id: string;
  status: Exclude<JourneyStatus, null>;
  durationMs: number | null;
  failedStep: number | null;
  errorMessage: string | null;
  deployment: {
    id: string;
    commitSha: string;
    branch: string | null;
    repository: string | null;
    actor: string | null;
    environment: string;
    provider: string;
    createdAt: string;
  } | null;
  startedAt: string;
  finishedAt: string | null;
  stepResults: Array<{
    id: string;
    position: number;
    statusCode: number | null;
    responseTimeMs: number | null;
    isSuccess: boolean;
    errorMessage: string | null;
    extracted: Record<string, unknown> | null;
    errorType:
      | "NETWORK"
      | "TIMEOUT"
      | "STATUS"
      | "ASSERTION"
      | "EXTRACTION"
      | "VARIABLE"
      | "SECURITY"
      | "RESPONSE_PARSE"
      | "UNKNOWN"
      | null;
    requestUrl: string | null;
    requestMethod: string | null;
    requestHeaders: Record<string, unknown> | null;
    requestBody: string | null;
    responseHeaders: Record<string, unknown> | null;
    responseBody: string | null;
    responseSizeBytes: number | null;
    curlCommand: string | null;
    baselineDiff: Array<{ path: string; before: unknown; after: unknown }> | null;
  }>;
};

export function authHeaders(json = false): HeadersInit {
  const token =
    typeof window === "undefined"
      ? null
      : localStorage.getItem("uply_access_token");
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(url, {
    credentials: "include",
    ...options,
    headers: {
      ...authHeaders(Boolean(options.body)),
      ...options.headers,
    },
  });
  if (response.status === 401 && typeof window !== "undefined") {
    window.location.replace("/login");
    throw new Error("Session expired");
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      message?: string | string[];
    } | null;
    throw new Error(
      Array.isArray(body?.message)
        ? body.message.join(", ")
        : body?.message || `Request failed (${response.status})`,
    );
  }
  return (await response.json()) as T;
}
