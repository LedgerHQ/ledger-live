import {
  type QuitConfirmationModel,
  type RecoverNewSeedScreenProps,
  type RecoverRestoreScreenProps,
  type ReconnectSheetProps,
  type SuccessScreenProps,
} from "@features/flow-device-onboarding";
import { type DeviceUnlockSheetProps } from "LLM/features/DeviceOnboarding/types";
import type { ContinueOnDeviceSheetProps } from "LLM/features/DeviceOnboarding/components/ContinueOnDeviceSheet";
import { type PowerOnSheetProps } from "LLM/features/DeviceOnboarding/components/PowerOnSheet";
import { type ChecksScreenProps } from "LLM/features/DeviceOnboarding/screens/Checks";
import { type SetupScreenProps } from "LLM/features/DeviceOnboarding/screens/Setup";
import { type UnseededIntroKaraokeScreenProps } from "LLM/features/DeviceOnboarding/screens/UnseededIntroKaraoke";

export type DeviceOnboardingFunnelModel = (
  | {
      status: "unseededIntroKaraoke";
      unseededIntroKaraoke: UnseededIntroKaraokeScreenProps;
      unlockSheet: DeviceUnlockSheetProps | null;
    }
  | {
      status: "unseededSuccessKaraoke";
      unseededSuccessKaraoke: Readonly<{ wasReadOnlyAtEntry: boolean; onDone?: () => void }>;
    }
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
    }
  | {
      status: "success";
      success: SuccessScreenProps;
    }
  | { status: "deviceBusy"; continueOnDevice: ContinueOnDeviceSheetProps }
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
