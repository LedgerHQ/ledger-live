import type { KeyRingFailureReason } from "@features/platform-key-ring";
import { ledgerSyncFailureScreen } from "@features/platform-ledger-sync";
import { SceneKind, type DrawerProps } from "./useFollowInstructionDrawer";

/** The scene of the error drawer for the reason a key ring device call failed. */
export function sceneOfFailure(reason: KeyRingFailureReason, error: Error): DrawerProps["scene"] {
  switch (ledgerSyncFailureScreen(reason)) {
    case "already-secured-same-seed":
      return { kind: SceneKind.AlreadySecuredSameSeed };
    case "already-secured-other-seed":
      return { kind: SceneKind.AlreadySecuredOtherSeed };
    case "unbacked":
      return { kind: SceneKind.UnbackedError };
    case "key-error":
      return { kind: SceneKind.KeyError };
    case "generic":
      return { kind: SceneKind.GenericError, error };
  }
}
