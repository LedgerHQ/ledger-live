import React from "react";
import { Button, Switch } from "@ledgerhq/lumen-ui-react";
import { ArrowLeft } from "@ledgerhq/lumen-ui-react/symbols";
import { COPY } from "./copy";
import { DeviceOnboardingFunnelPlaceholder } from "./DeviceOnboardingFunnelPlaceholder";
import type {
  DeviceOnboardingQaViewModel,
  MachineInputKey,
} from "./useDeviceOnboardingQaViewModel";

type Props = Readonly<DeviceOnboardingQaViewModel>;

type SwitchRowProps = Readonly<{
  name: string;
  label: string;
  selected: boolean;
  onChange: (selected: boolean) => void;
  explanation?: string;
}>;

function SwitchRow({ name, label, selected, onChange, explanation }: SwitchRowProps) {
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

const MACHINE_INPUT_ROWS: ReadonlyArray<{ key: MachineInputKey; label: string }> = [
  { key: "offerSync", label: COPY.offerSync },
  { key: "connectSeededDevice", label: COPY.connectSeededDevice },
  { key: "connectUnseededDevice", label: COPY.connectUnseededDevice },
];

export function DeviceOnboardingQaView({
  machineInputs,
  applyExits,
  exit,
  funnel,
  runStatus,
  onToggleMachineInput,
  onToggleApplyExits,
  onStart,
  onCloseFunnel,
  onBack,
}: Props) {
  if (funnel) {
    return (
      <DeviceOnboardingFunnelPlaceholder
        wasReadOnlyAtEntry={funnel.wasReadOnlyAtEntry}
        status={runStatus}
        onClose={onCloseFunnel}
      />
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-16 p-16">
      <header className="flex items-center gap-8">
        <Button size="sm" appearance="no-background" onClick={onBack} icon={ArrowLeft}>
          {COPY.back}
        </Button>
        <span className="heading-2-semi-bold text-base">{COPY.title}</span>
      </header>

      <section className="flex flex-col gap-16 rounded-xl bg-surface p-16">
        {MACHINE_INPUT_ROWS.map(row => (
          <SwitchRow
            key={row.key}
            name={`device-onboarding-qa-${row.key}`}
            label={row.label}
            selected={machineInputs[row.key]}
            onChange={value => onToggleMachineInput(row.key, value)}
          />
        ))}

        <SwitchRow
          name="device-onboarding-qa-apply-exits"
          label={COPY.applyExits}
          selected={applyExits}
          onChange={onToggleApplyExits}
          explanation={COPY.applyExitsHint}
        />

        <Button size="sm" appearance="accent" onClick={onStart}>
          {COPY.connect}
        </Button>
      </section>

      <section
        className="flex flex-col gap-6 rounded-xl bg-surface p-16"
        data-testid="device-onboarding-qa-exit"
      >
        <p className="body-2 text-base">{COPY.exitTitle}</p>
        {exit ? (
          <>
            <p className="body-3 text-muted">
              {COPY.exitReason}: {exit.reason}
            </p>
            <p className="body-3 text-muted">
              {COPY.exitModel}: {exit.deviceModelId}
            </p>
            <p className="body-3 text-muted">
              {COPY.exitSession}: {exit.sessionId}
            </p>
          </>
        ) : (
          <p className="body-3 text-muted">{COPY.exitNone}</p>
        )}
      </section>
    </div>
  );
}
