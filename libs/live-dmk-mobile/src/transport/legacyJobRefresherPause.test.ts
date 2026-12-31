import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { LegacyJobRefresherPause, isLegacyJobRunning } from "./legacyJobRefresherPause";

const createDmk = () => {
  const releases: jest.Mock[] = [];
  const disableDeviceSessionRefresher = jest.fn(() => {
    const release = jest.fn();
    releases.push(release);
    return release;
  });
  return {
    dmk: { disableDeviceSessionRefresher } as unknown as DeviceManagementKit,
    disableDeviceSessionRefresher,
    releases,
  };
};

describe("LegacyJobRefresherPause", () => {
  it("pauses the refresher of the session while a job runs", () => {
    const { dmk, disableDeviceSessionRefresher, releases } = createDmk();
    const pause = new LegacyJobRefresherPause(dmk);

    pause.start("session");

    expect(disableDeviceSessionRefresher).toHaveBeenCalledWith({
      sessionId: "session",
      blockerId: "legacy-job",
    });
    expect(isLegacyJobRunning("session")).toBe(true);

    pause.end();

    expect(releases[0]).toHaveBeenCalledTimes(1);
    expect(isLegacyJobRunning("session")).toBe(false);
  });

  it("keeps the session paused until every job of the transport ends", () => {
    const { dmk, releases } = createDmk();
    const pause = new LegacyJobRefresherPause(dmk);

    pause.start("session");
    pause.start("session");
    pause.end();

    expect(isLegacyJobRunning("session")).toBe(true);
    expect(releases.filter(release => release.mock.calls.length > 0)).toHaveLength(1);

    pause.end();

    expect(isLegacyJobRunning("session")).toBe(false);
  });

  it("ignores an end without a running job", () => {
    const { dmk } = createDmk();
    const pause = new LegacyJobRefresherPause(dmk);

    expect(() => pause.end()).not.toThrow();
  });

  it("still counts the job when the session can't be paused", () => {
    const dmk = {
      disableDeviceSessionRefresher: jest.fn(() => {
        throw new Error("No session");
      }),
    } as unknown as DeviceManagementKit;
    const pause = new LegacyJobRefresherPause(dmk);

    pause.start("gone");

    expect(isLegacyJobRunning("gone")).toBe(true);
    pause.end();
    expect(isLegacyJobRunning("gone")).toBe(false);
  });

  it("moves the running jobs to the session adopted after a reconnect", () => {
    const { dmk, disableDeviceSessionRefresher, releases } = createDmk();
    const pause = new LegacyJobRefresherPause(dmk);
    pause.start("old");

    pause.moveTo("new");

    expect(releases[0]).toHaveBeenCalledTimes(1);
    expect(disableDeviceSessionRefresher).toHaveBeenLastCalledWith({
      sessionId: "new",
      blockerId: "legacy-job",
    });
    expect(isLegacyJobRunning("old")).toBe(false);
    expect(isLegacyJobRunning("new")).toBe(true);
    pause.end();
  });
});
