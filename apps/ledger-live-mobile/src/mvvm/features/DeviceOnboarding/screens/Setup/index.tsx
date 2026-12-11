import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { SetupScreenProps as FlowSetupScreenProps } from "@features/flow-device-onboarding";

export type SetupScreenProps = Omit<
  FlowSetupScreenProps,
  "device" | "hasExperimentalHeader" | "onOpenExperimentalSettings"
> & { device: Device };
