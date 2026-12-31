import {
  classifyJourneyError,
  diffEvidence,
  redactValue,
} from './journey-evidence';

describe('journey evidence', () => {
  it('redacts sensitive keys and known secret values', () => {
    expect(
      redactValue(
        { authorization: 'Bearer abc', nested: { token: 'abc', ok: 'abc' } },
        ['abc'],
      ),
    ).toEqual({
      authorization: '[REDACTED]',
      nested: { token: '[REDACTED]', ok: '[REDACTED]' },
    });
  });

  it('classifies actionable failures', () => {
    expect(classifyJourneyError('Request timed out')).toBe('TIMEOUT');
    expect(
      classifyJourneyError('STATUS: expected EQUALS 200, got 500', 500),
    ).toBe('STATUS');
  });

  it('produces a compact baseline diff', () => {
    expect(diffEvidence({ ok: true }, { ok: false })).toEqual([
      { path: '$.ok', before: true, after: false },
    ]);
  });
});
