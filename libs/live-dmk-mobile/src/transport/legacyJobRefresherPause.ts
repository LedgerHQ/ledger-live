import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { LocalTracer } from "@ledgerhq/logs";

const tracer = new LocalTracer("live-dmk", { function: "legacyJobRefresherPause" });

const runningJobsBySession = new Map<string, number>();

/**
 * Whether a legacy job holds the session. Nothing else may send a command to it meanwhile: the job
 * sends each APDU as its own DMK intent, and a command between two of them can break it (DSDK-743).
 */
export const isLegacyJobRunning = (sessionId: string): boolean =>
  (runningJobsBySession.get(sessionId) ?? 0) > 0;

const countJob = (sessionId: string, delta: 1 | -1) => {
  const count = (runningJobsBySession.get(sessionId) ?? 0) + delta;
  if (count > 0) {
    runningJobsBySession.set(sessionId, count);
  } else {
    runningJobsBySession.delete(sessionId);
  }
};

/**
 * Pauses the DMK session refresher while a legacy transport runs a job, from its `open()` to its
 * `close()`. One transport can serve several opens, so it keeps one pause per open. Pausing a
 * session whose refresher is off does nothing.
 */
export class LegacyJobRefresherPause {
  private readonly pauses: Array<{ sessionId: string; release: () => void }> = [];

  constructor(private readonly dmk: DeviceManagementKit) {}

  start(sessionId: string): void {
    let release = () => {};
    try {
      release = this.dmk.disableDeviceSessionRefresher({ sessionId, blockerId: "legacy-job" });
    } catch (error) {
      tracer.trace("Could not pause the refresher", { sessionId, error });
    }
    countJob(sessionId, 1);
    this.pauses.push({ sessionId, release });
  }

  end(): void {
    const pause = this.pauses.pop();
    if (!pause) return;
    pause.release();
    countJob(pause.sessionId, -1);
  }

  /** Moves the running pauses to the session a transport adopts after a reconnect. */
  moveTo(sessionId: string): void {
    const runningJobs = this.pauses.length;
    while (this.pauses.length > 0) this.end();
    for (let job = 0; job < runningJobs; job++) this.start(sessionId);
  }
}
