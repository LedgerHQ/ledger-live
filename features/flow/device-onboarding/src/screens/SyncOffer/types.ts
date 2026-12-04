import type { FunnelProps, ScreenTracking } from "@features/platform-device-onboarding-analytics";
import type { SkipLedgerSyncSlotProps } from "../../model/ports";

export type SyncOfferPhase = "offer" | "synchronizing" | "success";

type SyncOfferSuccessViewProps = Readonly<{
  phase: "success";
  showGlow: boolean;
  screenTracking: ScreenTracking | null;
  title: string;
  continueLabel: string;
  closeLabel: string;
  onContinue: () => void;
  onQuit: () => void;
}>;

type SyncOfferSynchronizingViewProps = Readonly<{
  phase: "synchronizing";
  showGlow: boolean;
  title: string;
  closeLabel: string;
  onQuit: () => void;
}>;

type SyncOfferPromptViewProps = Readonly<{
  phase: "offer";
  showGlow: boolean;
  screenTracking: ScreenTracking | null;
  title: string;
  description: string;
  learnMoreLabel: string;
  activateLabel: string;
  skipLabel: string;
  closeLabel: string;
  onActivate: () => void;
  onOpenSkip: () => void;
  onLearnMore: () => void;
  onQuit: () => void;
  skipDrawer: SkipLedgerSyncSlotProps;
}>;

export type SyncOfferViewProps =
  | SyncOfferSuccessViewProps
  | SyncOfferSynchronizingViewProps
  | SyncOfferPromptViewProps;

export type SyncOfferScreenProps = Readonly<{
  onActivate: () => void;
  onSkip: () => void;
  onLearnMore: () => void;
  onQuit: () => void;
  onContinue: () => void;
  phase: SyncOfferPhase;
  showGlow?: boolean;
  /** Set in a tracked funnel, seeded or unseeded. */
  funnelProps?: FunnelProps | null;
}>;
