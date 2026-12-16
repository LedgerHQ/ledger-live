import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { Karaoke } from "@shared/ui-karaoke/web";
import { DeviceOnboardingCloseBar } from "../../components/CloseBar/CloseBar";
import { unseededIntroKaraokeTestIds } from "../../testIds";
import type { UnseededIntroWebViewProps } from "./types";

export function UnseededIntroView({
  phrases,
  tapLabel,
  actionLabel,
  closeLabel,
  autoAdvanceMs,
  onAction,
  onClose,
  counterfeitWarning,
  renderCounterfeitWarning,
}: UnseededIntroWebViewProps) {
  return (
    <>
      <Karaoke.Root
        phrases={phrases}
        tapLabel={tapLabel}
        autoAdvanceMs={autoAdvanceMs}
        testID={unseededIntroKaraokeTestIds.screen}
        action={
          <Button
            appearance="base"
            size="lg"
            isFull
            data-testid={unseededIntroKaraokeTestIds.action}
            onClick={onAction}
          >
            {actionLabel}
          </Button>
        }
      >
        <Karaoke.Sequence />
        <DeviceOnboardingCloseBar
          label={closeLabel}
          testID={unseededIntroKaraokeTestIds.close}
          onPress={onClose}
          className="absolute inset-x-0 top-0 flex justify-end px-[28px] pt-[30px]"
        />
      </Karaoke.Root>
      {counterfeitWarning ? renderCounterfeitWarning(counterfeitWarning) : null}
    </>
  );
}
