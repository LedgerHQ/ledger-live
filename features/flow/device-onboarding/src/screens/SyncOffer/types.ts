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

export type SyncOfferPromptViewProps = Readonly<{
  phase: "offer";
  showGlow: boolean;
  screenTracking: ScreenTracking | null;
  /** Changes each time the skip confirmation is dismissed, so a view can send the offer page again. */
  screenTrackingRevision: number;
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
  /** The skip confirmation then offers to enable sync instead of going back. */
  isUnseeded?: boolean;
  /** The app's experimental header already takes the top inset. */
  hasExperimentalHeader?: boolean;
  /** Set in a tracked funnel, seeded or unseeded. */
  funnelProps?: FunnelProps | null;
}>;

/** What the ViewModel needs: the screen props and the slot that renders the skip confirmation. */
export type SyncOfferViewModelInput = SyncOfferScreenProps &
  Readonly<{ renderSkipLedgerSync: (props: SkipLedgerSyncSlotProps) => ReactNode }>;

/** What the web screen takes: no learn more link or experimental header on the web. */
export type SyncOfferWebScreenProps = Readonly<
  Pick<
    SyncOfferScreenProps,
    | "onActivate"
    | "onSkip"
    | "onQuit"
    | "onContinue"
    | "phase"
    | "showGlow"
    | "isUnseeded"
    | "funnelProps"
  > &
    Pick<SyncOfferViewModelInput, "renderSkipLedgerSync">
>;
