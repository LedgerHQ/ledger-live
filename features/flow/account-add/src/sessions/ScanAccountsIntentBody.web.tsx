import React from "react";
import { Button, Spinner } from "@ledgerhq/lumen-ui-react";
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
    <section
      className="flex w-full flex-col items-center gap-16 py-24"
      data-testid="add-account-scanning"
    >
      <Spinner size={32} />
      <div className="flex flex-col items-center gap-4 text-center">
        <h3 className="heading-4-semi-bold text-base">{title}</h3>
        {foundText ? <p className="body-2 text-muted">{foundText}</p> : null}
      </div>
      {canStop ? (
        <Button appearance="gray" size="lg" isFull onClick={onStop} data-testid="add-account-stop">
          {stopLabel}
        </Button>
      ) : null}
    </section>
  );
}
