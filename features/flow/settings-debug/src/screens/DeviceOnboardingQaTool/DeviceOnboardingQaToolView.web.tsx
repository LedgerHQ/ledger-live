import React from "react";
import { Button, Switch } from "@ledgerhq/lumen-ui-react";
import { ArrowLeft } from "@ledgerhq/lumen-ui-react/symbols";
import type {
  DeviceOnboardingQaSwitchViewProps,
  DeviceOnboardingQaToolViewProps,
} from "./DeviceOnboardingQaToolView.types";

function SwitchRow({
  name,
  label,
  selected,
  onChange,
  explanation,
}: DeviceOnboardingQaSwitchViewProps) {
  return (
    <div className="flex flex-col gap-4">
      <label className="flex cursor-pointer items-center justify-between gap-16">
        <span className="body-2 text-base">{label}</span>
        <Switch name={name} selected={selected} onChange={onChange} />
      </label>
      {explanation ? <p className="body-3 text-muted">{explanation}</p> : null}
    </div>
  );
}

export function DeviceOnboardingQaToolView({
  header,
  machineInputs,
  applyExits,
  connectLabel,
  exit,
  funnel,
  renderFunnel,
  preview,
  onStart,
  testID,
}: DeviceOnboardingQaToolViewProps) {
  if (funnel) return <>{renderFunnel(funnel)}</>;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-16 p-16" data-testid={testID}>
      {header ? (
        <header className="flex items-center gap-8">
          <Button size="sm" appearance="no-background" onClick={header.onBack} icon={ArrowLeft}>
            {header.backLabel}
          </Button>
          <span className="heading-2-semi-bold text-base">{header.title}</span>
        </header>
      ) : null}

      <section className="flex flex-col gap-16 rounded-xl bg-surface p-16">
        {machineInputs.map(({ id, ...row }) => (
          <SwitchRow key={id} {...row} />
        ))}

        <SwitchRow {...applyExits} />

        <div className="flex gap-8">
          <Button size="sm" appearance="accent" onClick={onStart}>
            {connectLabel}
          </Button>
          {preview ? (
            <Button size="sm" appearance="base" onClick={preview.onOpen}>
              {preview.label}
            </Button>
          ) : null}
        </div>
      </section>

      <section
        className="flex flex-col gap-6 rounded-xl bg-surface p-16"
        data-testid="device-onboarding-qa-exit"
      >
        <p className="body-2 text-base">{exit.title}</p>
        {exit.exit ? (
          <>
            <p className="body-3 text-muted">
              {exit.reasonLabel}: {exit.exit.reason}
            </p>
            <p className="body-3 text-muted">
              {exit.modelLabel}: {exit.exit.deviceModelId}
            </p>
            <p className="body-3 text-muted">
              {exit.sessionLabel}: {exit.exit.sessionId}
            </p>
          </>
        ) : (
          <p className="body-3 text-muted">{exit.emptyLabel}</p>
        )}
      </section>
    </div>
  );
}
