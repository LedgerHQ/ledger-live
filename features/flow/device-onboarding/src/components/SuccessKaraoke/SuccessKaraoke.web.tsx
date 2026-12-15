import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { Karaoke } from "@shared/ui-karaoke/web";
import { successKaraokeTestIds } from "../../testIds";

type SuccessKaraokeProps = Readonly<{
  phrases: readonly string[];
  tapLabel: string;
  actionLabel: string;
  autoAdvanceMs: number;
  onAction: () => void;
}>;

export function SuccessKaraoke({
  phrases,
  tapLabel,
  actionLabel,
  autoAdvanceMs,
  onAction,
}: SuccessKaraokeProps) {
  return (
    <Karaoke.Root
      phrases={phrases}
      tapLabel={tapLabel}
      autoAdvanceMs={autoAdvanceMs}
      testID={successKaraokeTestIds.screen}
      action={
        <Button
          appearance="base"
          size="lg"
          isFull
          data-testid={successKaraokeTestIds.action}
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      }
    >
      <Karaoke.Sequence />
    </Karaoke.Root>
  );
}
