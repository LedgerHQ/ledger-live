import type { DeviceActionModelId } from "@features/platform-device-action-content";
import type { RebootStep } from "./illustrations/rebootStep";
import type { RebootRestartButton, RebootTurnOff } from "./rebootIllustrations";

export type RebootTimedOutContentViewProps = Readonly<{
  actionModelId: DeviceActionModelId | null;
  currentPage: number;
  onPageChange: (page: number) => void;
  activeStep: RebootStep;
  turnOff: RebootTurnOff;
  restartButton: RebootRestartButton;
  onContinue: () => void;
  onCancel: () => void;
}>;
