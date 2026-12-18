import React from "react";
import { Box, Button } from "@ledgerhq/lumen-ui-rnative";
import type { AddAccountViewProps } from "./AddAccountView.types";

type AddAccountActionsProps = Readonly<
  Pick<
    AddAccountViewProps,
    | "continueLabel"
    | "rescanLabel"
    | "backLabel"
    | "canContinue"
    | "busy"
    | "onContinue"
    | "onRescan"
    | "onBack"
  >
>;

export function AddAccountActions({
  continueLabel,
  rescanLabel,
  backLabel,
  canContinue,
  busy,
  onContinue,
  onRescan,
  onBack,
}: AddAccountActionsProps) {
  return (
    <Box lx={{ gap: "s8", padding: "s16" }}>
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
      <Box lx={{ flexDirection: "row", gap: "s8" }}>
        <Button
          appearance="gray"
          size="lg"
          lx={{ flex: 1 }}
          onPress={onRescan}
          disabled={busy}
          testID="add-account-rescan"
        >
          {rescanLabel}
        </Button>
        <Button
          appearance="gray"
          size="lg"
          lx={{ flex: 1 }}
          onPress={onBack}
          disabled={busy}
          testID="add-account-back"
        >
          {backLabel}
        </Button>
      </Box>
    </Box>
  );
}
