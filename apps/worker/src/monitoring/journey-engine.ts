export type JourneyAssertion = {
  type: 'STATUS' | 'JSON_PATH' | 'RESPONSE_TIME';
  path?: string;
  operator:
    | 'EQUALS'
    | 'NOT_EQUALS'
    | 'EXISTS'
    | 'GT'
    | 'GTE'
    | 'LT'
    | 'LTE'
    | 'CONTAINS';
  value?: unknown;
};

export type JourneyExtract = { name: string; path: string };

export function interpolate<T>(
  value: T,
  variables: Record<string, unknown>,
): T {
  if (typeof value === 'string') {
    return value.replace(/\{\{([a-zA-Z0-9_.-]+)\}\}/g, (_, name: string) => {
      const replacement = variables[name];
      if (replacement === undefined)
        throw new Error(`Variable "${name}" is not defined`);
      if (
        typeof replacement !== 'string' &&
        typeof replacement !== 'number' &&
        typeof replacement !== 'boolean'
      ) {
        throw new Error(`Variable "${name}" must be a scalar value`);
      }
      return `${replacement}`;
    }) as T;
  }
  if (Array.isArray(value)) {
    const items = value as unknown[];
    return items.map((item) => interpolate(item, variables)) as T;
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        interpolate(item, variables),
      ]),
    ) as T;
  }
  return value;
}

export function readJsonPath(source: unknown, path: string): unknown {
  const normalized = path.replace(/^\$\.?/, '').replace(/\[(\d+)\]/g, '.$1');
  if (!normalized) return source;
  return normalized.split('.').reduce<unknown>((current, key) => {
    if (
      current === null ||
      current === undefined ||
      typeof current !== 'object'
    ) {
      return undefined;
    }
    return (current as Record<string, unknown>)[key];
  }, source);
}

export function extractVariables(
  json: unknown,
  extracts: JourneyExtract[],
): Record<string, unknown> {
  return Object.fromEntries(
    extracts.map(({ name, path }) => {
      const value = readJsonPath(json, path);
      if (value === undefined)
        throw new Error(`Extract "${name}" did not match ${path}`);
      return [name, value];
    }),
  );
}

export function evaluateAssertions(
  assertions: JourneyAssertion[],
  context: { statusCode: number; responseTimeMs: number; json: unknown },
): string[] {
  const failures: string[] = [];
  for (const assertion of assertions) {
    const actual =
      assertion.type === 'STATUS'
        ? context.statusCode
        : assertion.type === 'RESPONSE_TIME'
          ? context.responseTimeMs
          : readJsonPath(context.json, assertion.path ?? '');
    if (!compare(actual, assertion.operator, assertion.value)) {
      const target = assertion.type === 'JSON_PATH' ? ` ${assertion.path}` : '';
      failures.push(
        `${assertion.type}${target}: expected ${assertion.operator} ${format(assertion.value)}, got ${format(actual)}`,
      );
    }
  }
  return failures;
}

function compare(
  actual: unknown,
  operator: JourneyAssertion['operator'],
  expected: unknown,
) {
  switch (operator) {
    case 'EQUALS':
      return actual === expected;
    case 'NOT_EQUALS':
      return actual !== expected;
    case 'EXISTS':
      return actual !== undefined && actual !== null;
    case 'GT':
      return (
        typeof actual === 'number' &&
        typeof expected === 'number' &&
        actual > expected
      );
    case 'GTE':
      return (
        typeof actual === 'number' &&
        typeof expected === 'number' &&
        actual >= expected
      );
    case 'LT':
      return (
        typeof actual === 'number' &&
        typeof expected === 'number' &&
        actual < expected
      );
    case 'LTE':
      return (
        typeof actual === 'number' &&
        typeof expected === 'number' &&
        actual <= expected
      );
    case 'CONTAINS':
      return typeof actual === 'string' && actual.includes(String(expected));
  }
}

function format(value: unknown) {
  const output = JSON.stringify(value);
  return (output ?? String(value)).slice(0, 200);
}
