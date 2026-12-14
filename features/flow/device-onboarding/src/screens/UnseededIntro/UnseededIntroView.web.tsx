import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { Karaoke } from "@shared/ui-karaoke/web";
import { unseededIntroKaraokeTestIds } from "../../testIds";
import type { UnseededIntroWebViewProps } from "./types";

export function UnseededIntroView({
  phrases,
  tapLabel,
  actionLabel,
  autoAdvanceMs,
  onAction,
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
      </Karaoke.Root>
      {counterfeitWarning ? renderCounterfeitWarning(counterfeitWarning) : null}
    </>
  );
}
