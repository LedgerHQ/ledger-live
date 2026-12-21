import React from "react";
import { Button, Spinner } from "@ledgerhq/lumen-ui-react";
import type { CatalogueStatusProps } from "./CatalogueStatus.types";

export function CatalogueStatus({
  status,
  loadingLabel,
  errorLabel,
  retryLabel,
  onRetry,
}: CatalogueStatusProps) {
  if (status === "loading") {
    return (
      <output
        aria-busy="true"
        aria-label={loadingLabel}
        className="flex justify-center self-stretch"
        data-testid="avatar-picker-spinner"
      >
        <Spinner size={32} />
      </output>
    );
  }

  return (
    <div className="flex flex-col items-center gap-16 self-stretch">
      <p className="text-center body-2 text-muted" data-testid="avatar-picker-status">
        {errorLabel}
      </p>
      <Button appearance="gray" size="md" onClick={onRetry} data-testid="avatar-picker-retry">
        {retryLabel}
      </Button>
    </div>
  );
}
