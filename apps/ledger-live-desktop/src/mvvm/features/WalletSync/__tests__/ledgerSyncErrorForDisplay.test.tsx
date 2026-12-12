import React from "react";
import {
  KeyRingPairingClosedError,
  keyRingDeviceUnsupportedFailure,
  mapKeyRingErrorToFailure,
  toKeyRingError,
  type KeyRingFailureReason,
} from "@features/platform-key-ring";
import { render, screen } from "tests/testSetup";
import TranslatedError from "~/renderer/components/TranslatedError";
import { ledgerSyncErrorForDisplay } from "@features/platform-ledger-sync";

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
  ])("should map %s to %s and show the original error", (name, reason) => {
    const original = v1Error(name);

    const failure = mapKeyRingErrorToFailure(toKeyRingError(original) ?? original);

    expect(failure).toMatchObject({ type: "failed", reason });
    if (failure.type !== "failed") throw new Error("not a failure");
    const displayed = ledgerSyncErrorForDisplay(failure.error);
    expect(displayed).toBe(original);
    expect(displayed.name).toBe(name);
    expect(displayed.message).toBe(`${name} message`);
  });

  it("should show the generic error screen with the OS requirement for device-unsupported", () => {
    const failure = keyRingDeviceUnsupportedFailure({
      kind: "os-feature",
      feature: "key ring support",
      minimumOsVersion: "2.5.0",
    });

    expect(failure.reason).toBe("device-unsupported");
    const displayed = ledgerSyncErrorForDisplay(failure.error);
    expect(displayed.name).toBe("KeyRingDeviceUnsupportedError");
    expect(displayed.message).toBe("The device needs key ring support from OS 2.5.0");

    render(
      <>
        <p>
          <TranslatedError error={displayed} field="title" />
        </p>
        <p>
          <TranslatedError error={displayed} field="description" />
        </p>
      </>,
    );
    expect(screen.getByText("The device needs key ring support from OS 2.5.0")).toBeInTheDocument();
    expect(
      screen.getByText("Something went wrong. Please retry or contact Ledger Support."),
    ).toBeInTheDocument();
  });
});
