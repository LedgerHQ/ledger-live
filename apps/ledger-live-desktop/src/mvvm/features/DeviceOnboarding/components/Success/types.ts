import type { Device } from "@ledgerhq/live-common/hw/actions/types";

export type UnseededSuccessProps = Readonly<{
  device: Device | null;
  wasReadOnlyAtEntry: boolean;
  sawRecoverPitch: boolean;
  trackUnseededDone: () => void;
}>;
