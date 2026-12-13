import type { KeyRingFailureReason } from "@features/platform-key-ring";
import { ledgerSyncFailureScreen, type LedgerSyncFailureScreen } from "./failureScreen";

describe("ledgerSyncFailureScreen", () => {
  it.each<[KeyRingFailureReason, LedgerSyncFailureScreen]>([
    ["already-member", "already-secured-same-seed"],
    ["member-of-other-tree", "already-secured-other-seed"],
    ["no-tree-for-seed", "unbacked"],
    ["not-allowed", "key-error"],
    ["device-unsupported", "generic"],
    ["unknown", "generic"],
  ])("should show the %s failure on the %s screen", (reason, screen) => {
    expect(ledgerSyncFailureScreen(reason)).toBe(screen);
  });
});
