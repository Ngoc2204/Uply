const SENSITIVE_KEY =
  /^(authorization|proxy-authorization|cookie|set-cookie|x-api-key|api[-_]?key|password|passwd|token|access[-_]?token|refresh[-_]?token|secret|client[-_]?secret)$/i;
const LIMIT = 32_000;

export type EvidenceDiff = {
  path: string;
  before: unknown;
  after: unknown;
};

export function redactValue(
  value: unknown,
  secretValues: string[] = [],
  key = '',
): unknown {
  if (SENSITIVE_KEY.test(key)) return '[REDACTED]';
  if (typeof value === 'string') {
    return secretValues
      .filter(Boolean)
      .reduce((result, secret) => result.split(secret).join('[REDACTED]'), value);
  }
  if (Array.isArray(value))
    return value.map((item) => redactValue(item, secretValues));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([childKey, item]) => [
        childKey,
        redactValue(item, secretValues, childKey),
      ]),
    );
  }
  return value;
}

export function redactUrl(value: string, secretValues: string[]) {
  const redacted = redactValue(value, secretValues) as string;
  try {
    const url = new URL(redacted);
    for (const key of [...url.searchParams.keys()]) {
      if (SENSITIVE_KEY.test(key)) url.searchParams.set(key, '[REDACTED]');
    }
    return url.toString();
  } catch {
    return redacted;
  }
}

export function safeBody(
  text: string | undefined,
  secretValues: string[],
): string | null {
  if (!text) return null;
  let value: unknown = text;
  try {
    value = JSON.parse(text);
  } catch {
    // Preserve non-JSON responses.
  }
  const redacted =
    typeof value === 'string'
      ? (redactValue(value, secretValues) as string)
      : JSON.stringify(redactValue(value, secretValues), null, 2);
  return redacted.slice(0, LIMIT);
}

export function classifyJourneyError(message: string, statusCode?: number) {
  if (/SSRF|URL validation/i.test(message)) return 'SECURITY' as const;
  if (/abort|timed out|timeout/i.test(message)) return 'TIMEOUT' as const;
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|Connection failed/i.test(message))
    return 'NETWORK' as const;
  if (/Variable ".+" (is not defined|must be)/i.test(message))
    return 'VARIABLE' as const;
  if (/Extract ".+" did not match/i.test(message)) return 'EXTRACTION' as const;
  if (/^STATUS/i.test(message) || (statusCode && statusCode >= 400))
    return 'STATUS' as const;
  if (/expected .+, got /i.test(message)) return 'ASSERTION' as const;
  return 'UNKNOWN' as const;
}

export function diffEvidence(
  before: unknown,
  after: unknown,
  path = '$',
  output: EvidenceDiff[] = [],
): EvidenceDiff[] {
  if (output.length >= 25) return output;
  if (Object.is(before, after)) return output;
  if (
    before &&
    after &&
    typeof before === 'object' &&
    typeof after === 'object'
  ) {
    const keys = new Set([
      ...Object.keys(before as object),
      ...Object.keys(after as object),
    ]);
    for (const key of keys)
      diffEvidence(
        (before as Record<string, unknown>)[key],
        (after as Record<string, unknown>)[key],
        `${path}.${key}`,
        output,
      );
    return output;
  }
  output.push({ path, before, after });
  return output;
}

export function buildCurl(
  method: string,
  url: string,
  headers: Record<string, unknown>,
  body: string | null,
) {
  const quote = (value: string) => `'${value.replace(/'/g, `'\\''`)}'`;
  const parts = [`curl -X ${method}`, quote(url)];
  for (const [key, value] of Object.entries(headers))
    parts.push(`-H ${quote(`${key}: ${String(value)}`)}`);
  if (body) parts.push(`--data-raw ${quote(body)}`);
  return parts.join(' \\\n  ');
}
