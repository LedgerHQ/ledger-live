import type { ReactNode } from "react";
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
  hasExperimentalHeader: boolean;
  onContinue: () => void;
  onQuit: () => void;
}>;

type SyncOfferSynchronizingViewProps = Readonly<{
  phase: "synchronizing";
  showGlow: boolean;
  title: string;
  closeLabel: string;
  hasExperimentalHeader: boolean;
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
  hasExperimentalHeader: boolean;
  onActivate: () => void;
  onOpenSkip: () => void;
  onLearnMore: () => void;
  onQuit: () => void;
  skipDrawer: SkipLedgerSyncSlotProps;
  renderSkipLedgerSync: (props: SkipLedgerSyncSlotProps) => ReactNode;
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
  /** The app's experimental header already takes the top inset. */
  hasExperimentalHeader?: boolean;
  /** Set in a tracked funnel, seeded or unseeded. */
  funnelProps?: FunnelProps | null;
}>;
