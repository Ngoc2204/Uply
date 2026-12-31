import type { MonitorStatus } from '@uply/database';

export type MonitorState = {
  status: MonitorStatus;
  consecutiveFailures: number;
  consecutiveSuccesses: number;
};

/**
 * Applies one check result to a monitor.
 *
 * Failures accumulate across PENDING/UP/UNSTABLE until `failureThreshold` is
 * reached. A DOWN monitor needs `recoveryThreshold` consecutive successes; any
 * other state recovers on the first success.
 */
export function nextMonitorState(
  current: MonitorState,
  thresholds: { failureThreshold: number; recoveryThreshold: number },
  isSuccess: boolean,
): MonitorState {
  if (current.status === 'PAUSED') return current;

  if (isSuccess) {
    const consecutiveSuccesses = current.consecutiveSuccesses + 1;
    const stillDown =
      current.status === 'DOWN' &&
      consecutiveSuccesses < thresholds.recoveryThreshold;
    return {
      status: stillDown ? 'DOWN' : 'UP',
      consecutiveFailures: 0,
      consecutiveSuccesses,
    };
  }

  const consecutiveFailures = current.consecutiveFailures + 1;
  const isDown =
    current.status === 'DOWN' ||
    consecutiveFailures >= thresholds.failureThreshold;
  return {
    status: isDown ? 'DOWN' : 'UNSTABLE',
    consecutiveFailures,
    consecutiveSuccesses: 0,
  };
}
