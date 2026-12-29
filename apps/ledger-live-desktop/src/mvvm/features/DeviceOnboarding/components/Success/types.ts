import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { SeedPath } from "@features/platform-device-onboarding";

export type UnseededSuccessProps = Readonly<{
  device: Device | null;
  seedPath: SeedPath | null;
  wasReadOnlyAtEntry: boolean;
  sawRecoverPitch: boolean;
  trackUnseededDone: () => void;
}>;
