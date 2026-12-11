import {
  KeyRingPairingClosedError,
  mapKeyRingErrorToFailure,
  toKeyRingError,
  type KeyRingFailureReason,
} from "@features/platform-key-ring";
import { ledgerSyncErrorForDisplay } from "../ledgerSyncErrorForDisplay";

const V1_ERROR_NAMES = [
  "TrustchainEjected",
  "TrustchainNotAllowed",
  "TrustchainNotFound",
  "NoTrustchainInitialized",
  "TrustchainOutdated",
  "TrustchainAlreadyInitialized",
  "TrustchainAlreadyInitializedWithOtherSeed",
  "UserRefusedOnDevice",
  "NetworkDown",
  "LedgerAPI5xx",
  "QRCodeWSClosed",
  "InvalidDigitsError",
  "QRCodeProtocolError",
  "ScannedOldImportQrCode",
  "ScannedNewImportQrCode",
  "ScannedInvalidQrCode",
];

function v1Error(name: string, message = `${name} message`): Error {
  return Object.assign(new Error(message), { name });
}

describe("ledgerSyncErrorForDisplay", () => {
  it.each(V1_ERROR_NAMES)(
    "should give an error screen the original v1 error for %s, so its translation is unchanged",
    name => {
      const original = v1Error(name);
      const typed = toKeyRingError(original);
      if (!typed) throw new Error(`${name} is not a key ring error`);

      const displayed = ledgerSyncErrorForDisplay(typed);

      expect(displayed).toBe(original);
      expect(displayed.name).toBe(name);
    },
  );

  it("should give the original backend error for a missing key tree", () => {
    const original = v1Error("LedgerAPI4xx", "No such trustchain");
    const typed = toKeyRingError(original);
    if (!typed) throw new Error("not a key ring error");

    expect(ledgerSyncErrorForDisplay(typed)).toBe(original);
  });

  it("should keep an error that is not a key ring failure", () => {
    const error = new Error("boom");

    expect(ledgerSyncErrorForDisplay(error)).toBe(error);
  });

  it("should show a pairing closed error under its legacy name", () => {
    const displayed = ledgerSyncErrorForDisplay(
      new KeyRingPairingClosedError("closed", { elapsedMs: 1234 }),
    );

    expect(displayed.name).toBe("QRCodeWSClosed");
  });
});

describe("failure reason of a device intent", () => {
  it.each<[string, KeyRingFailureReason]>([
    ["TrustchainAlreadyInitialized", "already-secured-same-seed"],
    ["TrustchainAlreadyInitializedWithOtherSeed", "already-secured-other-seed"],
    ["TrustchainNotAllowed", "not-allowed"],
    ["NoTrustchainInitialized", "no-trustchain"],
    ["SomethingElse", "unknown"],
  ])("should map %s to %s", (name, reason) => {
    const error = v1Error(name);

    expect(mapKeyRingErrorToFailure(toKeyRingError(error) ?? error)).toMatchObject({
      type: "failed",
      reason,
    });
  });
});
