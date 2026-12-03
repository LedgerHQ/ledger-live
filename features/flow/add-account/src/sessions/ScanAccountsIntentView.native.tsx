import React from "react";
import { Box, Button, ListItemDescription, ListItemTitle } from "@ledgerhq/lumen-ui-rnative";
import type { ScanAccountsIntentJobState } from "@features/platform-intent-scan-accounts";
import type { ScannedAccount } from "@features/platform-account-discovery";
import type { ScanAccountsIntentExtra } from "./ScanAccountsIntentView.types";

type Props = {
  readonly jobState: ScanAccountsIntentJobState<ScannedAccount> | undefined;
  readonly extraProps: ScanAccountsIntentExtra;
  readonly onClose: () => void;
};

export function ScanAccountsIntentView({ jobState, extraProps }: Props) {
  const count = jobState?.items.length ?? 0;
  return (
    <Box testID="add-account-scanning">
      <ListItemTitle>{extraProps.title}</ListItemTitle>
      <ListItemDescription>{extraProps.foundLabel(count)}</ListItemDescription>
      {jobState?.type === "scanning" ? (
        <Button
          appearance="gray"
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
