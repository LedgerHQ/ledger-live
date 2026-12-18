import React from "react";
import { Box, Button, Spinner, Text } from "@ledgerhq/lumen-ui-rnative";
import type { ScanAccountsIntentViewModel } from "./useScanAccountsIntentViewModel";

export function ScanAccountsIntentBody({
  pendingGate,
  title,
  foundText,
  stopLabel,
  canStop,
  onStop,
}: ScanAccountsIntentViewModel) {
  if (pendingGate) {
    return <pendingGate.Component onAllow={pendingGate.onAllow} onCancel={pendingGate.onCancel} />;
  }
  return (
    <Box
      lx={{ alignItems: "center", gap: "s16", paddingHorizontal: "s16", paddingTop: "s32" }}
      testID="add-account-scanning"
    >
      <Spinner size={32} />
      <Box lx={{ alignItems: "center", gap: "s4" }}>
        <Text typography="heading4SemiBold" lx={{ color: "base", textAlign: "center" }}>
          {title}
        </Text>
        {foundText ? (
          <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
            {foundText}
          </Text>
        ) : null}
      </Box>
      {canStop ? (
        <Button appearance="gray" size="lg" isFull onPress={onStop} testID="add-account-stop">
          {stopLabel}
        </Button>
      ) : null}
    </Box>
  );
}
