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
      <div className="flex justify-center self-stretch" data-testid="avatar-picker-spinner">
        <progress className="sr-only" aria-busy="true" aria-label={loadingLabel} />
        <Spinner size={32} aria-hidden />
      </div>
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
