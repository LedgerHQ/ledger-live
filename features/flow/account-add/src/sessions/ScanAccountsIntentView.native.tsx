import React from "react";
import { Box, Button, Spinner, Text } from "@ledgerhq/lumen-ui-rnative";
import type { ScanAccountsIntentJobState } from "@features/platform-intent-scan-accounts";
import type { ScannedAccount } from "@features/platform-account-discovery";
import type { ScanAccountsIntentExtra } from "./ScanAccountsIntentView.types";

type Props = {
  readonly jobState: ScanAccountsIntentJobState<ScannedAccount> | undefined;
  readonly extraProps: ScanAccountsIntentExtra;
};

export function ScanAccountsIntentView({ jobState, extraProps }: Props) {
  const count = jobState?.items.length ?? 0;
  return (
    <Box
      lx={{ alignItems: "center", gap: "s16", paddingHorizontal: "s16", paddingTop: "s32" }}
      testID="add-account-scanning"
    >
      <Spinner size={32} />
      <Box lx={{ alignItems: "center", gap: "s4" }}>
        <Text typography="heading4SemiBold" lx={{ color: "base", textAlign: "center" }}>
          {extraProps.title}
        </Text>
        {count > 0 ? (
          <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
            {extraProps.foundLabel(count)}
          </Text>
        ) : null}
      </Box>
      {jobState?.type === "scanning" ? (
        <Button
          appearance="gray"
          size="lg"
          isFull
          onPress={() => {
            extraProps.onStop();
            jobState.stop();
          }}
          testID="add-account-stop"
        >
          {extraProps.stopLabel}
        </Button>
      ) : null}
    </Box>
  );
}
