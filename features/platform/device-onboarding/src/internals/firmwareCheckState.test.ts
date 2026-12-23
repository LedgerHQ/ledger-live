import {
  firmwareForNewSession,
  firmwareForReadVersion,
  firmwareSettled,
} from "./firmwareCheckState";
import type { AvailableFirmwareUpdate } from "../types";

describe("firmwareSettled", () => {
  it.each(["upToDate", "declined", "skipped", "deferred"] as const)(
    "treats %s as finished",
    kind => {
      expect(firmwareSettled({ kind })).toBe(true);
    },
  );

  it("leaves an offer and a missing check unfinished", () => {
    expect(firmwareSettled(null)).toBe(false);
    expect(
      firmwareSettled({
        kind: "offered",
        update: { finalFirmware: { version: "2.3.0" } } as AvailableFirmwareUpdate,
      }),
    ).toBe(false);
  });
});

describe("firmwareForNewSession", () => {
  it.each(["declined", "skipped"] as const)("keeps %s across a new session", kind => {
    expect(firmwareForNewSession({ kind })).toEqual({ kind });
  });

  it.each(["upToDate", "deferred"] as const)("resets %s on a new session", kind => {
    expect(firmwareForNewSession({ kind })).toBeNull();
  });

  it("resets an offer and a missing check on a new session", () => {
    expect(firmwareForNewSession(null)).toBeNull();
    expect(
      firmwareForNewSession({
        kind: "offered",
        update: { finalFirmware: { version: "2.3.0" } } as AvailableFirmwareUpdate,
      }),
    ).toBeNull();
  });
});

describe("firmwareForReadVersion", () => {
  it.each(["declined", "skipped"] as const)(
    "keeps %s when the device reads the version it was dismissed on",
    kind => {
      expect(firmwareForReadVersion({ kind }, "2.6.1", "2.6.1")).toEqual({ kind });
    },
  );

  it.each(["declined", "skipped"] as const)(
    "resets %s when the device reads another version",
    kind => {
      expect(firmwareForReadVersion({ kind }, "2.6.1", "1.4.0")).toBeNull();
    },
  );

  it("keeps the other firmware checks whatever the version read", () => {
    expect(firmwareForReadVersion({ kind: "upToDate" }, "2.6.1", "1.4.0")).toEqual({
      kind: "upToDate",
    });
    expect(firmwareForReadVersion({ kind: "deferred" }, null, "1.4.0")).toEqual({
      kind: "deferred",
    });
    expect(firmwareForReadVersion(null, "2.6.1", "1.4.0")).toBeNull();
  });
});
