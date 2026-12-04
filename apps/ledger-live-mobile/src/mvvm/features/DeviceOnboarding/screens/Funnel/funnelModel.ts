import {
  type ReconnectSheetProps,
  type SuccessScreenProps,
} from "@features/flow-device-onboarding";
import { type DeviceUnlockSheetProps } from "LLM/features/DeviceOnboarding/types";
import { type PowerOnSheetProps } from "LLM/features/DeviceOnboarding/components/PowerOnSheet";
import { type ChecksScreenProps } from "LLM/features/DeviceOnboarding/screens/Checks";
import { type SetupScreenProps } from "LLM/features/DeviceOnboarding/screens/Setup";
import { type UnseededIntroKaraokeScreenProps } from "LLM/features/DeviceOnboarding/screens/UnseededIntroKaraoke";
import { type UnseededSuccessKaraokeScreenProps } from "LLM/features/DeviceOnboarding/screens/UnseededSuccessKaraoke";
import { type RecoverNewSeedScreenProps } from "LLM/features/DeviceOnboarding/screens/Recover/NewSeed";
import { type RecoverRestoreScreenProps } from "LLM/features/DeviceOnboarding/screens/Recover/Restore";

export const awaitingSessionAfterFirmwareUpdateState = "awaitingSessionAfterFirmwareUpdate";

export type QuitConfirmationModel = {
  isOpen: boolean;
  stepName: string;
  onContinue: () => void;
  onLeave: () => void;
};

export type DeviceOnboardingFunnelModel = (
  | {
      status: "unseededIntroKaraoke";
      unseededIntroKaraoke: UnseededIntroKaraokeScreenProps;
      unlockSheet: DeviceUnlockSheetProps | null;
    }
  | { status: "unseededSuccessKaraoke"; unseededSuccessKaraoke: UnseededSuccessKaraokeScreenProps }
  | {
      status: "checks";
      checks: ChecksScreenProps;
      unlockSheet: DeviceUnlockSheetProps | null;
      powerOnSheet: PowerOnSheetProps | null;
      reconnectSheet: ReconnectSheetProps | null;
    }
  | {
      status: "setup";
      setup: SetupScreenProps;
      unlockSheet: DeviceUnlockSheetProps | null;
      powerOnSheet: PowerOnSheetProps | null;
      reconnectSheet: ReconnectSheetProps | null;
    }
  | {
      status: "recoverRestore";
      recoverRestore: RecoverRestoreScreenProps;
      unlockSheet: DeviceUnlockSheetProps | null;
    }
  | {
      status: "recoverNewSeed";
      recoverNewSeed: RecoverNewSeedScreenProps;
      unlockSheet: DeviceUnlockSheetProps | null;
    }
  | {
      status: "success";
      success: SuccessScreenProps;
      unlockSheet: DeviceUnlockSheetProps | null;
    }
  | { status: "connecting"; title: string; closeLabel: string; onQuit: () => void }
  | {
      status: "failed";
      title: string;
      retryLabel: string;
      closeLabel: string;
      onRetry: () => void;
      onQuit: () => void;
    }
) & { quitConfirmation: QuitConfirmationModel | null };
