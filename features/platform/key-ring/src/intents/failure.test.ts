import {
  NoTrustchainInitialized,
  TrustchainAlreadyInitialized,
  TrustchainAlreadyInitializedWithOtherSeed,
  TrustchainEjected,
  TrustchainNotAllowed,
} from "@ledgerhq/ledger-key-ring-protocol/errors";
import { KeyRingDeviceUnsupportedError, KeyRingError } from "../errors";
import type { KeyRingErrorCategory } from "../types";
import {
  isUserRefusedOnDevice,
  ledgerSyncDeviceUnsupportedFailure,
  mapLedgerSyncErrorToFailure,
} from "./failure";
import { failedState, namedError } from "../internals/job/ledgerSyncJobTestKit";

describe("mapLedgerSyncErrorToFailure", () => {
  it.each([
    [new TrustchainAlreadyInitialized(), "already-secured-same-seed"],
    [new TrustchainAlreadyInitializedWithOtherSeed(), "already-secured-other-seed"],
    [new TrustchainNotAllowed(), "not-allowed"],
    [new NoTrustchainInitialized(), "no-trustchain"],
  ] as const)("should map %s to its reason", (error, reason) => {
    expect(mapLedgerSyncErrorToFailure(error)).toEqual(failedState(reason, error));
  });

  it.each([
    ["already-member", "already-secured-same-seed"],
    ["member-of-other-tree", "already-secured-other-seed"],
    ["not-allowed", "not-allowed"],
    ["no-tree-for-seed", "no-trustchain"],
    ["device-unsupported", "device-unsupported"],
    ["user-refused", "unknown"],
    ["member-removed", "unknown"],
    ["outdated", "unknown"],
    ["tree-not-found", "unknown"],
    ["not-member", "unknown"],
    ["network", "unknown"],
    ["pairing-closed", "unknown"],
  ] as const satisfies ReadonlyArray<readonly [KeyRingErrorCategory, string]>)(
    "should map the %s category to the %s reason",
    (category, reason) => {
      const error = new KeyRingError(category);

      expect(mapLedgerSyncErrorToFailure(error)).toEqual(failedState(reason, error));
    },
  );

  it("should match on the name, not the class", () => {
    const error = { name: "TrustchainNotAllowed", message: "serialized across a bridge" };

    const failure = mapLedgerSyncErrorToFailure(error);

    expect(failure.reason).toBe("not-allowed");
    expect(failure.error).toBeInstanceOf(Error);
    expect(failure.error.name).toBe("TrustchainNotAllowed");
    expect(failure.error.message).toBe("serialized across a bridge");
  });

  it.each([
    ["another Ledger Sync error", new TrustchainEjected()],
    ["a refusal, which is not a failure", namedError("UserRefusedOnDevice")],
    ["a plain error", new Error("network down")],
  ])("should map %s to unknown", (_, error) => {
    expect(mapLedgerSyncErrorToFailure(error)).toEqual(failedState("unknown", error));
  });

  it.each([
    ["a string", "boom"],
    ["undefined", undefined],
    ["null", null],
    ["an object without name", { code: 42 }],
  ])("should wrap %s into an Error", (_, error) => {
    const failure = mapLedgerSyncErrorToFailure(error);

    expect(failure.reason).toBe("unknown");
    expect(failure.error).toBeInstanceOf(Error);
  });
});

describe("isUserRefusedOnDevice", () => {
  it("should recognise the SDK refusal by its name", () => {
    expect(isUserRefusedOnDevice(namedError("UserRefusedOnDevice"))).toBe(true);
  });

  it.each([
    new TrustchainNotAllowed(),
    new Error("UserRefusedOnDevice"),
    null,
    "UserRefusedOnDevice",
  ])("should not match %p", error => {
    expect(isUserRefusedOnDevice(error)).toBe(false);
  });
});

describe("the device-unsupported reason", () => {
  it("should map a device-unsupported key ring error to its own reason", () => {
    const error = new KeyRingDeviceUnsupportedError();
    expect(mapLedgerSyncErrorToFailure(error)).toEqual(failedState("device-unsupported", error));
  });

  it.each([
    [{ kind: "os-feature", feature: "lkrp", minimumOsVersion: "2.0.0" }, "lkrp from OS 2.0.0"],
    [{ kind: "os-feature", feature: "lkrp" }, "lkrp"],
  ] as const)("should report %p as device-unsupported", (init, what) => {
    const failure = ledgerSyncDeviceUnsupportedFailure(init);

    expect(failure.type).toBe("failed");
    expect(failure.reason).toBe("device-unsupported");
    expect(failure.error).toBeInstanceOf(KeyRingDeviceUnsupportedError);
    expect(failure.error.message).toBe(`The device needs ${what}`);
  });
});
