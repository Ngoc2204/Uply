import { nextMonitorState, type MonitorState } from './monitor-state';

const thresholds = { failureThreshold: 3, recoveryThreshold: 2 };
const fresh = (status: MonitorState['status']): MonitorState => ({
  status,
  consecutiveFailures: 0,
  consecutiveSuccesses: 0,
});

function run(start: MonitorState, results: boolean[], limits = thresholds) {
  const statuses: string[] = [];
  let state = start;
  for (const result of results) {
    state = nextMonitorState(state, limits, result);
    statuses.push(state.status);
  }
  return { state, statuses };
}

describe('nextMonitorState', () => {
  it.each(['UP', 'PENDING'] as const)(
    'goes %s -> UNSTABLE -> UNSTABLE -> DOWN with the default threshold',
    (status) => {
      expect(run(fresh(status), [false, false, false]).statuses).toEqual([
        'UNSTABLE',
        'UNSTABLE',
        'DOWN',
      ]);
    },
  );

  it('goes straight to DOWN when the threshold is 1', () => {
    expect(
      run(fresh('UP'), [false], { failureThreshold: 1, recoveryThreshold: 1 })
        .statuses,
    ).toEqual(['DOWN']);
  });

  it('resets the failure counter when an unstable monitor succeeds', () => {
    const { statuses, state } = run(fresh('UP'), [
      false,
      false,
      true,
      false,
      false,
    ]);
    expect(statuses).toEqual([
      'UNSTABLE',
      'UNSTABLE',
      'UP',
      'UNSTABLE',
      'UNSTABLE',
    ]);
    expect(state.consecutiveFailures).toBe(2);
  });

  it('needs consecutive successes to leave DOWN', () => {
    expect(run(fresh('DOWN'), [true, false, true, true]).statuses).toEqual([
      'DOWN',
      'DOWN',
      'DOWN',
      'UP',
    ]);
  });

  it('leaves a paused monitor untouched', () => {
    const paused = fresh('PAUSED');
    expect(nextMonitorState(paused, thresholds, false)).toBe(paused);
  });
});
