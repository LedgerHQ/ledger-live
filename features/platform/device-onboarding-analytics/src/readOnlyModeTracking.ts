import { track } from "@shared/analytics";

export const READ_ONLY_MODE_EXITED_EVENT = "readonly_mode_exited" as const;

export type ReadOnlyModeExitSource =
  | "device_connection"
  | "seeded_onboarding"
  | "sync_onboarding"
  | "wallet_sync"
  | "recover_bypass";

export function trackReadOnlyModeExited(source: ReadOnlyModeExitSource): void {
  track(READ_ONLY_MODE_EXITED_EVENT, { source });
}
