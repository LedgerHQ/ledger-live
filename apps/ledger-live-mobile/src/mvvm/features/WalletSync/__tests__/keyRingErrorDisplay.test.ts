import {
  KeyRingDeviceUnsupportedError,
  KeyRingError,
  KeyRingMemberRemovedError,
  KeyRingNetworkError,
  KeyRingNotAllowedError,
  KeyRingOutdatedError,
  KeyRingPairingClosedError,
  KeyRingTreeNotFoundError,
  toKeyRingError,
  type KeyRingErrorCategory,
} from "@features/platform-key-ring";
import { ledgerSyncErrorForDisplay } from "@features/platform-ledger-sync";
import { isTreeNotFoundError } from "../utils/errors";

function v1Error(name: string, message = `${name} message`): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

// The names the error screens translate (`errors.<name>`) for each category, as before typed errors.
const V1_NAME_OF_CATEGORY = {
  "member-removed": "TrustchainEjected",
  "not-allowed": "TrustchainNotAllowed",
  "tree-not-found": "TrustchainNotFound",
  "no-tree-for-seed": "NoTrustchainInitialized",
  outdated: "TrustchainOutdated",
  "already-member": "TrustchainAlreadyInitialized",
  "member-of-other-tree": "TrustchainAlreadyInitializedWithOtherSeed",
  "user-refused": "UserRefusedOnDevice",
  network: "NetworkDown",
  "pairing-closed": "QRCodeWSClosed",
  "pairing-invalid-code": "InvalidDigitsError",
  "pairing-protocol": "QRCodeProtocolError",
  "pairing-outdated-qr-code": "ScannedOldImportQrCode",
  "pairing-newer-qr-code": "ScannedNewImportQrCode",
  "pairing-invalid-qr-code": "ScannedInvalidQrCode",
} as const satisfies Partial<Record<KeyRingErrorCategory, string>>;

describe("the error screens of Ledger Sync", () => {
  describe.each(Object.entries(V1_NAME_OF_CATEGORY))("for the category %s", (category, v1Name) => {
    it("shows the original protocol error, unchanged, when the client wrapped it", () => {
      const original = v1Error(v1Name, "text of the protocol");
      const wrapped = toKeyRingError(original);

      expect(wrapped?.category).toBe(category);
      const shown = ledgerSyncErrorForDisplay(wrapped as Error);
      expect(shown).toBe(original);
      expect(shown.name).toBe(v1Name);
      expect(shown.message).toBe("text of the protocol");
    });

    it("shows the same name for an error that lost its protocol error", () => {
      const lost = new KeyRingError(category as KeyRingErrorCategory, "kept message");

      const shown = ledgerSyncErrorForDisplay(lost);
      expect(shown.name).toBe(v1Name);
      expect(shown.message).toBe("kept message");
    });
  });

  it.each([
    [new KeyRingMemberRemovedError("m"), "TrustchainEjected"],
    [new KeyRingNotAllowedError("m"), "TrustchainNotAllowed"],
    [new KeyRingTreeNotFoundError("m"), "TrustchainNotFound"],
    [new KeyRingOutdatedError("m"), "TrustchainOutdated"],
    [new KeyRingNetworkError("m"), "NetworkDown"],
    [new KeyRingPairingClosedError("m"), "QRCodeWSClosed"],
  ])("translates the typed error %s under its protocol name", (error, v1Name) => {
    expect(ledgerSyncErrorForDisplay(error).name).toBe(v1Name);
  });

  it("translates a backend refusal of a non member under the 4xx name with its message", () => {
    const shown = ledgerSyncErrorForDisplay(new KeyRingError("not-member", "You are not member"));

    expect(shown.name).toBe("LedgerAPI4xx");
    expect(shown.message).toBe("You are not member");
  });

  it("names the unsupported device error for the generic error view", () => {
    const shown = ledgerSyncErrorForDisplay(new KeyRingDeviceUnsupportedError());

    expect(shown.name).toBe("KeyRingDeviceUnsupportedError");
  });

  it("leaves an error that is not a key ring failure as it is", () => {
    const other = new Error("boom");

    expect(ledgerSyncErrorForDisplay(other)).toBe(other);
  });
});

describe("isTreeNotFoundError", () => {
  it("should match the protocol error as thrown and as wrapped by the client", () => {
    const original = v1Error("TrustchainNotFound");

    expect(isTreeNotFoundError(original)).toBe(true);
    expect(isTreeNotFoundError(toKeyRingError(original) as Error)).toBe(true);
    expect(isTreeNotFoundError(new KeyRingTreeNotFoundError())).toBe(true);
  });

  it("should not match another key ring failure", () => {
    expect(isTreeNotFoundError(v1Error("TrustchainNotAllowed"))).toBe(false);
    expect(isTreeNotFoundError(new Error("network down"))).toBe(false);
  });
});
