/**
 * The agent's encrypted completion channel. `connect` proves the agent is reachable before any
 * device work; `deliver` sends the completion once the device steps are done and may be retried
 * after a failure.
 */
export interface EnrollmentChannelPort {
  connect(): Promise<void>;
  deliver(payload: string): Promise<void>;
  /** Tells the agent the user rejected the request. Never after the device committed it. */
  reject(): Promise<void>;
  close(): void;
}
