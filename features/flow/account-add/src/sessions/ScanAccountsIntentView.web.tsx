import React from "react";
import { Button, Spinner } from "@ledgerhq/lumen-ui-react";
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
    <section
      className="flex w-full flex-col items-center gap-16 py-24"
      data-testid="add-account-scanning"
    >
      <Spinner size={32} />
      <div className="flex flex-col items-center gap-4 text-center">
        <h3 className="heading-4-semi-bold text-base">{extraProps.title}</h3>
        {count > 0 ? <p className="body-2 text-muted">{extraProps.foundLabel(count)}</p> : null}
      </div>
      {jobState?.type === "scanning" ? (
        <Button
          appearance="gray"
          size="lg"
          isFull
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
