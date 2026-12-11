/** Timing of the key ring watch loop. Every field is optional; the app feature flag usually carries it. */
export type KeyRingWatchConfig = {
  /** Also runs a cycle on each Cloud Sync notification. Defaults to false. */
  notificationsEnabled?: boolean;
  /** Milliseconds between two polling cycles. Defaults to 10000. */
  pollingInterval?: number;
  /** Milliseconds before the first cycle. Defaults to 1000. */
  initialTimeout?: number;
  /** Milliseconds a user refresh intent waits before its cycle runs. Defaults to 1000. */
  userIntentDebounce?: number;
};

/** When the key ring watch loop reports a cycle as visibly pending. */
export type KeyRingVisualConfig = {
  /** Milliseconds a cycle runs before `setVisualPending(true)`. 0 falls back to 1000. */
  visualPendingTimeout: number;
};

/** A running key ring watch loop. */
export type KeyRingWatchLoopHandle = {
  /** Runs a cycle after the debounce delay instead of waiting for the next poll. */
  onUserRefreshIntent: () => void;
  /**
   * Stops polling and notifications. A cycle in flight stops at its next step, reporting no
   * error.
   */
  unsubscribe: () => void;
};
