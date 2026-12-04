import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import { COPY } from "./copy";

export function DeviceOnboardingFunnelPlaceholder({
  wasReadOnlyAtEntry,
  status,
  error,
  canContinue,
  onContinue,
  onRetry,
  onClose,
}: DeviceOnboardingQaFunnelProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-16 p-16">
      <p className="heading-4-semi-bold text-base">{COPY.funnelTitle}</p>
      <p className="body-3 text-muted">{COPY.funnelHint}</p>
      <p className="body-2 text-base" data-testid="device-onboarding-qa-read-only">
        {COPY.readOnlyAtEntry}: {wasReadOnlyAtEntry ? COPY.yes : COPY.no}
      </p>
      <p className="body-2 text-base" data-testid="device-onboarding-qa-status">
        {COPY.status}: {status}
      </p>
      {error ? (
        <p className="body-2 text-base" data-testid="device-onboarding-qa-error">
          {COPY.error}: {error}
        </p>
      ) : null}
      {error ? (
        <Button size="sm" appearance="base" onClick={onRetry}>
          {COPY.retry}
        </Button>
      ) : null}
      {canContinue ? (
        <Button size="sm" appearance="accent" onClick={onContinue}>
          {COPY.continue}
        </Button>
      ) : null}
      <Button size="sm" appearance="base" onClick={onClose}>
        {COPY.close}
      </Button>
    </div>
  );
}
