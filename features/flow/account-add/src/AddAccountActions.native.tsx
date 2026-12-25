import React from "react";
import { Box, Button } from "@ledgerhq/lumen-ui-rnative";
import type { AddAccountViewProps } from "./AddAccountView.types";

type AddAccountActionsProps = Readonly<
  Pick<AddAccountViewProps, "continueLabel" | "canContinue" | "busy" | "onContinue">
>;

export function AddAccountActions({
  continueLabel,
  canContinue,
  busy,
  onContinue,
}: AddAccountActionsProps) {
  return (
    <Box lx={{ padding: "s16" }}>
      <Button
        appearance="base"
        size="lg"
        isFull
        onPress={onContinue}
        disabled={!canContinue || busy}
        testID="add-account-continue"
      >
        {continueLabel}
      </Button>
    </Box>
  );
}
