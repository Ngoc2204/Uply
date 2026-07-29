import {
  evaluateAssertions,
  extractVariables,
  interpolate,
  readJsonPath,
} from './journey-engine';

describe('journey engine', () => {
  const response = {
    data: { token: 'abc', order: { id: 42, status: 'paid' } },
  };

  it('reads paths, extracts values and interpolates later requests', () => {
    expect(readJsonPath(response, '$.data.order.id')).toBe(42);
    const variables = extractVariables(response, [
      { name: 'token', path: '$.data.token' },
      { name: 'orderId', path: '$.data.order.id' },
    ]);
    expect(interpolate('/orders/{{orderId}}?token={{token}}', variables)).toBe(
      '/orders/42?token=abc',
    );
  });

  it('reports business assertion failures even when HTTP status is 200', () => {
    const failures = evaluateAssertions(
      [
        { type: 'STATUS', operator: 'EQUALS', value: 200 },
        {
          type: 'JSON_PATH',
          path: '$.data.order.status',
          operator: 'EQUALS',
          value: 'confirmed',
        },
      ],
      { statusCode: 200, responseTimeMs: 120, json: response },
    );
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('got "paid"');
  });

  it('supports response-time assertions', () => {
    expect(
      evaluateAssertions(
        [{ type: 'RESPONSE_TIME', operator: 'LT', value: 500 }],
        { statusCode: 200, responseTimeMs: 120, json: null },
      ),
    ).toEqual([]);
  });
});
