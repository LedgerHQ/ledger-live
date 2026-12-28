import type { ScreenTracking } from "@features/platform-device-onboarding-analytics";
import type { QuitConfirmationModel } from "../../types";

export type QuitConfirmationProps = Readonly<QuitConfirmationModel>;

export type QuitConfirmationViewProps = Readonly<{
  isOpen: boolean;
  title: string;
  description: string;
  restart: string;
  leaveLabel: string;
  continueLabel: string;
  screenTracking?: ScreenTracking | null;
  onLeave: () => void;
  onContinue: () => void;
  onDismiss?: () => void;
}>;
