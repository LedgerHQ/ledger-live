import { useEffect, useRef, useState } from "react";
import {
  karaokes,
  onboardingButtons,
  onboardingPages,
  trackKaraokeAdvanced,
  trackKaraokePage,
  trackOnboardingClick,
  trackOnboardingPage,
  trackRecoverOffered,
  type OnboardingButton,
  type OnboardingPage,
} from "@features/platform-device-onboarding-analytics";
import type { UnseededFunnel } from "../../hooks/useUnseededFunnelTracking";
import { useRecoverNewSeedCopy } from "../../copy/useRecoverCopy";
import type { RecoverNewSeedScreenProps, RecoverNewSeedViewProps } from "./types";

export function useRecoverNewSeedViewModel({
  funnel = null,
  suspendSheets = false,
  showsDetail = false,
  hasExperimentalHeader = false,
  onSkip,
  onRemindLater,
  onOpenLiveApp,
  onClose,
}: RecoverNewSeedScreenProps): RecoverNewSeedViewProps {
  const copy = useRecoverNewSeedCopy();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const sheetTracked = useRef(false);
  const funnelProps = funnel?.props ?? null;
  const phrases = copy.phrases;
  useRecoverOffered(funnel, phrases.length);
  const clickOnPitch = (button: OnboardingButton) => {
    if (funnelProps) {
      trackOnboardingClick(button, funnelProps, { page: onboardingPages.recoverOnboarding });
    }
  };
  const showPage = (page: OnboardingPage) => {
    if (funnelProps) trackOnboardingPage(page, funnelProps);
  };

  return {
    phrases,
    tapLabel: copy.tapLabel,
    closeLabel: copy.closeLabel,
    hasExperimentalHeader,
    title: copy.title,
    description: copy.description,
    price: copy.price,
    protectLabel: copy.protectLabel,
    skipLabel: copy.skipLabel,
    onAdvance: shownIndex => {
      const pitchShown = shownIndex === phrases.length;
      if (pitchShown) showPage(onboardingPages.recoverOnboarding);
      else if (funnelProps) {
        trackKaraokeAdvanced(karaokes.recover, funnelProps, shownIndex, phrases.length);
      }
    },
    onProtect: () => {
      clickOnPitch(onboardingButtons.protectWithRecover);
      if (!showsDetail) {
        onOpenLiveApp();
        return;
      }
      setIsSheetOpen(true);
    },
    onSkip: () => {
      clickOnPitch(onboardingButtons.skipRecover);
      onSkip();
    },
    onClose,
    sheet:
      showsDetail && isSheetOpen && !suspendSheets
        ? {
            ...copy.sheet,
            onStart: onOpenLiveApp,
            onRemind: onRemindLater,
            onClose: () => {
              sheetTracked.current = false;
              setIsSheetOpen(false);
            },
            onOpened: () => {
              // Opens again after a suspension: that is the same visit.
              if (sheetTracked.current) return;
              sheetTracked.current = true;
              showPage(onboardingPages.recoverSheet);
            },
          }
        : null,
  };
}

/** Not `TrackScreen`: coming back from the Recover Live App would send the pages again. */
function useRecoverOffered(funnel: UnseededFunnel | null, phraseCount: number) {
  const sent = useRef(false);
  useEffect(() => {
    if (!funnel || sent.current) return;
    sent.current = true;
    trackRecoverOffered(funnel.props, funnel.status);
    trackKaraokePage(karaokes.recover, funnel.props, phraseCount);
  }, [funnel, phraseCount]);
}
