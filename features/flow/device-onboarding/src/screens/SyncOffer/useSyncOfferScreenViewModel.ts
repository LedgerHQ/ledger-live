import { useState } from "react";
import {
  onboardingButtons,
  onboardingPages,
  trackOnboardingClick,
  trackOnboardingPage,
  type ScreenTracking,
  type OnboardingButton,
  type OnboardingPage,
} from "@features/platform-device-onboarding-analytics";
import { useSyncOfferCopy } from "../../copy/useSyncOfferCopy";
import type {
  SyncOfferPromptViewProps,
  SyncOfferViewModelInput,
  SyncOfferViewProps,
} from "./types";

export function useSyncOfferScreenViewModel(
  input: SyncOfferViewModelInput & Readonly<{ phase: "offer" }>,
): SyncOfferPromptViewProps;
export function useSyncOfferScreenViewModel(input: SyncOfferViewModelInput): SyncOfferViewProps;
export function useSyncOfferScreenViewModel({
  onActivate,
  onSkip,
  onLearnMore,
  onQuit,
  onContinue,
  phase,
  showGlow = false,
  isUnseeded = false,
  hasExperimentalHeader = false,
  funnelProps,
  renderSkipLedgerSync,
}: SyncOfferViewModelInput): SyncOfferViewProps {
  const copy = useSyncOfferCopy();
  const [isSkipDrawerOpen, setIsSkipDrawerOpen] = useState(false);
  const [dismissCount, setDismissCount] = useState(0);
  const closeSkipDrawer = () => setIsSkipDrawerOpen(false);
  const dismissSkipDrawer = () => {
    closeSkipDrawer();
    setDismissCount(count => count + 1);
  };
  const trackingProps = funnelProps ?? undefined;
  const screenTracking = (category: OnboardingPage): ScreenTracking | null =>
    trackingProps ? { category, ...trackingProps } : null;
  const trackClick = (button: OnboardingButton) => {
    if (funnelProps) trackOnboardingClick(button, funnelProps);
  };
  const quit = () => {
    trackClick(onboardingButtons.close);
    onQuit();
  };

  if (phase === "success") {
    return {
      phase,
      showGlow,
      screenTracking: screenTracking(onboardingPages.ledgerSyncSuccess),
      title: copy.success.title,
      continueLabel: copy.success.continueLabel,
      closeLabel: copy.closeLabel,
      hasExperimentalHeader,
      onContinue: () => {
        trackClick(onboardingButtons.continue);
        onContinue();
      },
      onQuit: quit,
    };
  }

  if (phase === "synchronizing") {
    return {
      phase,
      showGlow,
      title: copy.synchronizingTitle,
      closeLabel: copy.closeLabel,
      hasExperimentalHeader,
      onQuit: quit,
    };
  }

  return {
    phase,
    showGlow,
    screenTracking: screenTracking(onboardingPages.ledgerSync),
    screenTrackingRevision: dismissCount,
    title: copy.offer.title,
    description: copy.offer.description,
    learnMoreLabel: copy.offer.learnMoreLabel,
    activateLabel: copy.offer.activateLabel,
    skipLabel: copy.offer.skipLabel,
    closeLabel: copy.closeLabel,
    hasExperimentalHeader,
    onActivate: () => {
      trackClick(onboardingButtons.activateSync);
      onActivate();
    },
    onOpenSkip: () => {
      trackClick(onboardingButtons.skip);
      setIsSkipDrawerOpen(true);
    },
    onLearnMore: () => {
      trackClick(onboardingButtons.learnMore);
      onLearnMore();
    },
    onQuit: quit,
    renderSkipLedgerSync,
    skipDrawer: {
      trackingProps,
      declineAction: isUnseeded ? "enableSync" : "goBack",
      isOpen: isSkipDrawerOpen,
      onClose: dismissSkipDrawer,
      onClosePressed: () => trackClick(onboardingButtons.close),
      onGoBackPressed: () => trackClick(onboardingButtons.enableSync),
      onSkip: () => {
        trackClick(onboardingButtons.yesSkip);
        if (funnelProps) trackOnboardingPage(onboardingPages.ledgerSyncRefused, funnelProps);
        closeSkipDrawer();
        onSkip();
      },
      onActivate: () => {
        trackClick(onboardingButtons.enableSync);
        closeSkipDrawer();
        onActivate();
      },
    },
  };
}
