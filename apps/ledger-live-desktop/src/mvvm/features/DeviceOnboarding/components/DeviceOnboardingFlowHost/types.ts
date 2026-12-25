import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { OnboardingRun } from "@features/platform-device-onboarding";
import type { FunnelProps } from "@features/platform-device-onboarding-analytics";
import type { ReactNode } from "react";
import type { DeviceLanguageOffer } from "../../hooks/useDeviceLanguageStep";
import type {
  FlowModel,
  RecoverNewSeedWebScreenProps,
  RestoreDismissal,
  SyncOfferWebScreenProps,
} from "@features/flow-device-onboarding";
import type { AllowManagerDialogProps } from "@features/flow-device-onboarding/web";
import type { DeviceOnboardingRunHost } from "LLD/features/DeviceOnboarding/hooks/useDeviceOnboardingRunHost";

export type DeviceOnboardingFlowHostLiveDevice = Readonly<{
  deviceId: string;
  deviceName?: string | null;
  modelId: string;
  wired?: boolean;
}>;

export type DeviceOnboardingFlowHostRun = Pick<
  OnboardingRun<Device>,
  "status" | "state" | "error" | "context" | "snapshot" | "device" | "connect" | "send" | "actorRef"
> &
  Readonly<{ liveDevice: DeviceOnboardingFlowHostLiveDevice | null }> &
  Partial<Pick<OnboardingRun<Device>, "abortFirmwareReconnect">>;

export type DeviceOnboardingFlowHostUpdateHost = Pick<
  DeviceOnboardingRunHost,
  "sessionDevice" | "updateFlow"
>;

export type DeviceOnboardingFlowHostProps = Readonly<{
  run: DeviceOnboardingFlowHostRun;
  restoreDismissal: RestoreDismissal;
  unseededFunnelProps: FunnelProps | null;
  unseededSyncOffered: boolean;
  postSetup:
    | {
        status: "recoverNewSeed";
        recoverNewSeed: Omit<RecoverNewSeedWebScreenProps, "onClose" | "suspendSheets">;
      }
    | Extract<FlowModel, { status: "success" | "unseededSuccessKaraoke" }>
    | null;
  /** Ends the funnel of a seeded device from its Ledger Sync offer, whichever way the offer ends. */
  onFinishSyncOffer: () => void;
  applyExits?: boolean;
  onClose: () => void;
  onRetry?: () => void;
  /** Leaves the app when a finished run exits to it (`applyExits`). The host never navigates itself. */
  onExitToApp?: () => void;
  onDismissFunnel?: () => void;
  closeFirmwareHandover?: () => void;
  updateHost?: DeviceOnboardingFlowHostUpdateHost;
}>;

export type DeviceOnboardingFlowHostSyncOffer = Readonly<{
  screen: Omit<SyncOfferWebScreenProps, "renderSkipLedgerSync">;
  activationRun: ReactNode;
}>;

export type DeviceOnboardingFlowHostViewProps = Readonly<{
  model: FlowModel;
  continueOnDevice: AllowManagerDialogProps | null;
  syncOffer: DeviceOnboardingFlowHostSyncOffer | null;
  updateDialogs: DeviceOnboardingFlowHostUpdateHost | null;
  languageOffer: DeviceLanguageOffer | null;
}>;
