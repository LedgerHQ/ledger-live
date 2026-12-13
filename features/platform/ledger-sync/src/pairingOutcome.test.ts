import { KeyRingError, type KeyRingErrorCategory } from "@features/platform-key-ring";
import { ledgerSyncPairingOutcome, type LedgerSyncPairingOutcome } from "./pairingOutcome";

describe("ledgerSyncPairingOutcome", () => {
  it.each<[KeyRingErrorCategory, LedgerSyncPairingOutcome]>([
    ["pairing-invalid-code", "invalid-code"],
    ["pairing-protocol", "retry-qr"],
    ["no-tree-for-seed", "unbacked"],
    ["already-member", "already-member"],
  ])("should give the %s failure the %s outcome", (category, outcome) => {
    expect(ledgerSyncPairingOutcome(new KeyRingError(category))).toBe(outcome);
  });

  it.each<KeyRingErrorCategory>([
    "member-of-other-tree",
    "pairing-closed",
    "pairing-outdated-qr-code",
    "not-allowed",
  ])("should give the %s failure no outcome", category => {
    expect(ledgerSyncPairingOutcome(new KeyRingError(category))).toBeUndefined();
  });

  it("should give an error that is not a key ring error no outcome", () => {
    expect(ledgerSyncPairingOutcome(new Error("boom"))).toBeUndefined();
  });
});
