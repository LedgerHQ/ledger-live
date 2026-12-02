import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { Check } from "@ledgerhq/lumen-ui-react/symbols";
import type { AdvancedLogsContentViewProps } from "./types";

export function AdvancedLogsContentView({
  json,
  copyLabel,
  isCopied,
  onCopy,
}: AdvancedLogsContentViewProps) {
  return (
    <div className="flex flex-col gap-24" data-testid="account-settings-advanced-logs-content">
      <p
        className="break-all whitespace-pre-wrap body-1 text-muted"
        data-testid="account-settings-advanced-logs-json"
      >
        {json}
      </p>
      <Button
        appearance="base"
        size="lg"
        isFull
        icon={isCopied ? Check : undefined}
        onClick={onCopy}
        data-testid="account-settings-copy-logs"
      >
        {copyLabel}
      </Button>
    </div>
  );
}
