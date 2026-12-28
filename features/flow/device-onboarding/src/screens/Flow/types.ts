import type { UnlockSheetSlotProps, PowerOnSheetSlotProps } from "../../model/ports";
import type { ReconnectSheetProps } from "../../components/ReconnectSheet/ReconnectSheet.types";
import type { QuitConfirmationModel } from "../../types";
import type { ChecksScreenProps } from "../Checks/types";
import type { RecoverNewSeedScreenProps } from "../RecoverNewSeed/types";
import type { RecoverRestoreScreenProps } from "../RecoverRestore/types";
import type { SetupScreenProps } from "../Setup/types";
import type { SuccessScreenProps } from "../Success/types";
import type { UnseededIntroScreenProps } from "../UnseededIntro/types";
import type { UnseededSuccessScreenProps } from "../UnseededSuccess/types";

/** What the app gives through the ports, so the funnel model does not carry it. */
type FromPorts = "hasExperimentalHeader" | "onOpenExperimentalSettings";

export type FlowModel = (
  | {
      status: "unseededIntroKaraoke";
      unseededIntroKaraoke: Omit<
        UnseededIntroScreenProps,
        "counterfeitWarningEnabled" | "hasExperimentalHeader"
      >;
      unlockSheet: UnlockSheetSlotProps | null;
    }
  | { status: "unseededSuccessKaraoke"; unseededSuccessKaraoke: UnseededSuccessScreenProps }
  | {
      status: "checks";
      checks: Omit<ChecksScreenProps, FromPorts>;
      unlockSheet: UnlockSheetSlotProps | null;
      powerOnSheet: PowerOnSheetSlotProps | null;
      reconnectSheet: ReconnectSheetProps | null;
    }
  | {
      status: "setup";
      setup: Omit<SetupScreenProps, FromPorts>;
      unlockSheet: UnlockSheetSlotProps | null;
      powerOnSheet: PowerOnSheetSlotProps | null;
      reconnectSheet: ReconnectSheetProps | null;
    }
  | {
      status: "recoverRestore";
      recoverRestore: RecoverRestoreScreenProps;
      unlockSheet: UnlockSheetSlotProps | null;
    }
  | {
      status: "recoverNewSeed";
      recoverNewSeed: RecoverNewSeedScreenProps;
    }
  | {
      status: "success";
      success: SuccessScreenProps;
    }
  | {
      status: "connecting";
      title: string | null;
      closeLabel: string;
      onQuit?: () => void;
      unlockSheet?: UnlockSheetSlotProps | null;
      powerOnSheet?: PowerOnSheetSlotProps | null;
      reconnectSheet?: ReconnectSheetProps | null;
      suspendSheets?: boolean;
    }
  | {
      status: "failed";
      title: string;
      retryLabel: string;
      closeLabel: string;
      onRetry: () => void;
      onQuit?: () => void;
    }
) & { quitConfirmation: QuitConfirmationModel | null };

export type FlowScreenProps = Readonly<{ model: FlowModel }>;
