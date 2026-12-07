import React from "react";
import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectList,
  SelectTrigger,
} from "@ledgerhq/lumen-ui-react";
import { DeviceOnboardingFlowPortsProvider } from "@features/flow-device-onboarding";
import { SetupScreen } from "@features/flow-device-onboarding/web";
import { PREVIEW_COPY } from "./copy";
import { previewPorts } from "./previewPorts";
import type { SetupPreviewOption, SetupPreviewViewProps } from "./types";

function SelectRow<TValue extends string>({
  label,
  value,
  options,
  onChange,
}: Readonly<{
  label: string;
  value: TValue;
  options: readonly SetupPreviewOption<TValue>[];
  onChange: (value: TValue) => void;
}>) {
  return (
    <Select
      items={[...options]}
      value={value}
      onValueChange={next => {
        const picked = options.find(option => option.value === next);
        if (picked) onChange(picked.value);
      }}
    >
      <SelectTrigger label={label} aria-label={label} />
      <SelectContent>
        <SelectList
          renderItem={item => (
            <SelectItem key={item.value} value={item.value}>
              <SelectItemText>{item.label}</SelectItemText>
            </SelectItem>
          )}
        />
      </SelectContent>
    </Select>
  );
}

export function SetupPreviewView({
  models,
  modelId,
  onModelChange,
  machineStates,
  machineState,
  onMachineStateChange,
  setup,
  onClose,
}: SetupPreviewViewProps) {
  return (
    <div className="flex h-full gap-16 p-16" data-testid="device-onboarding-qa-setup-preview">
      <aside className="flex w-320 shrink-0 flex-col gap-16 rounded-xl bg-surface p-16">
        <span className="heading-4-semi-bold text-base">{PREVIEW_COPY.title}</span>
        <SelectRow
          label={PREVIEW_COPY.model}
          value={modelId}
          options={models}
          onChange={onModelChange}
        />
        <SelectRow
          label={PREVIEW_COPY.machineState}
          value={machineState}
          options={machineStates}
          onChange={onMachineStateChange}
        />
        <Button size="sm" appearance="base" onClick={onClose}>
          {PREVIEW_COPY.close}
        </Button>
      </aside>
      <div className="min-w-0 flex-1 overflow-hidden rounded-xl border border-muted">
        {setup ? (
          <DeviceOnboardingFlowPortsProvider ports={previewPorts}>
            <SetupScreen {...setup} />
          </DeviceOnboardingFlowPortsProvider>
        ) : null}
      </div>
    </div>
  );
}
