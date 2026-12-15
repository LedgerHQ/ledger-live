import type { ReactNode } from "react";
import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { FunnelProps, ScreenTracking } from "@features/platform-device-onboarding-analytics";
import type { CounterfeitWarningSlotProps } from "../../model/ports";

export type UnseededIntroScreenProps = Readonly<{
  deviceModelId: DeviceModelId;
  /** The `lwmOnboardingCounterfeitWarning` flag: legacy Nanos then see a warning first. */
  counterfeitWarningEnabled: boolean;
  /** Set for a tracked funnel: the karaoke then sends its events. */
  funnelProps?: FunnelProps | null;
  /** True while another sheet (unlock, quit confirmation) must show on top. Hides the warning. */
  suspendSheets?: boolean;
  /** The app's experimental header already takes the top inset. */
  hasExperimentalHeader?: boolean;
  /** Returns true when the funnel took the step; false (for example while locked) allows a retry. */
  onFinish: () => boolean;
  onClose?: () => void;
}>;

export type UnseededIntroViewProps = Readonly<{
  phrases: readonly string[];
  tapLabel: string;
  actionLabel: string;
  closeLabel: string;
  hasExperimentalHeader: boolean;
  screenTracking: ScreenTracking | null;
  onAdvance: (shownIndex: number) => void;
  onAction: () => void;
  onClose?: () => void;
  /** Null when this device and flag need no warning. */
  counterfeitWarning: CounterfeitWarningSlotProps | null;
  renderCounterfeitWarning: (props: CounterfeitWarningSlotProps) => ReactNode;
}>;

/** The web intro: no tracking yet. The close button shows only when `onClose` is given. */
export type UnseededIntroWebScreenProps = Readonly<{
  deviceModelId: DeviceModelId;
  /** The app decides, from its flag and the device, if a counterfeit warning comes first. */
  counterfeitWarningEnabled: boolean;
  /** True while another dialog must show on top. Hides the warning. */
  suspendSheets?: boolean;
  onFinish: () => void;
  /** Absent in previews, where the funnel does not own the quit. */
  onClose?: () => void;
}>;

export type UnseededIntroWebViewProps = Readonly<
  Pick<
    UnseededIntroViewProps,
    | "phrases"
    | "tapLabel"
    | "actionLabel"
    | "closeLabel"
    | "onAction"
    | "counterfeitWarning"
    | "renderCounterfeitWarning"
  > & {
    autoAdvanceMs: number;
    onClose?: () => void;
  }
>;
