import React from "react";
import { Button, ListItemDescription, ListItemTitle } from "@ledgerhq/lumen-ui-react";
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
    <section className="flex flex-col gap-8" data-testid="add-account-scanning">
      <ListItemTitle>{extraProps.title}</ListItemTitle>
      <ListItemDescription>{extraProps.foundLabel(count)}</ListItemDescription>
      {jobState?.type === "scanning" ? (
        <Button
          appearance="gray"
          onClick={() => {
            extraProps.onStop();
            jobState.stop();
          }}
          data-testid="add-account-stop"
        >
          {extraProps.stopLabel}
        </Button>
      ) : null}
    </section>
  );
}
