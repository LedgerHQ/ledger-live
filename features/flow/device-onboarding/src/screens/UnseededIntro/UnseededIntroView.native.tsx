import React from "react";
import { Button } from "@ledgerhq/lumen-ui-rnative";
import { TrackScreen } from "@shared/analytics-react";
import { DeviceOnboardingCloseBar } from "../../components/CloseBar/CloseBar";
import { Karaoke } from "@shared/ui-karaoke/native";
import { unseededIntroKaraokeTestIds } from "../../testIds";
import type { UnseededIntroViewProps } from "./types";

export function UnseededIntroView({
  phrases,
  tapLabel,
  actionLabel,
  closeLabel,
  hasExperimentalHeader,
  screenTracking,
  onAdvance,
  onAction,
  onClose,
  counterfeitWarning,
  renderCounterfeitWarning,
}: UnseededIntroViewProps) {
  return (
    <Karaoke.Root
      phrases={phrases}
      tapLabel={tapLabel}
      onAdvance={onAdvance}
      testID={unseededIntroKaraokeTestIds.screen}
      action={
        <Button
          appearance="base"
          size="lg"
          isFull
          testID={unseededIntroKaraokeTestIds.action}
          onPress={onAction}
        >
          {actionLabel}
        </Button>
      }
    >
      {screenTracking ? <TrackScreen {...screenTracking} /> : null}
      <Karaoke.Sequence />
      <DeviceOnboardingCloseBar
        label={closeLabel}
        testID={unseededIntroKaraokeTestIds.close}
        onPress={onClose}
        hasExperimentalHeader={hasExperimentalHeader}
      />
      {counterfeitWarning ? renderCounterfeitWarning(counterfeitWarning) : null}
    </Karaoke.Root>
  );
}
