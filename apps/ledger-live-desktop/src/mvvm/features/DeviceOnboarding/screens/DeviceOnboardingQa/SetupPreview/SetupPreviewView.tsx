import React from "react";
import { Button, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import {
  DeviceOnboardingFlowPortsProvider,
  SuccessScreen,
  UnseededSuccessScreen,
  type DeviceOnboardingFlowPorts,
} from "@features/flow-device-onboarding";
import CounterfeitWarningDialog from "LLD/features/Onboarding/components/CounterfeitWarningDialog";
import {
  SyncOfferScreen,
  RecoverNewSeedScreen,
  RecoverRestoreScreen,
  SetupScreen,
  UnseededIntroScreen,
} from "@features/flow-device-onboarding/web";
import { renderSkipLedgerSync } from "LLD/features/DeviceOnboarding/components/SkipLedgerSyncDialog";
import { PREVIEW_COPY } from "./copy";
import { previewPorts } from "./previewPorts";
import type { PreviewToggle, SetupPreviewOption, SetupPreviewViewProps } from "./types";

const ports: DeviceOnboardingFlowPorts = {
  ...previewPorts,
  renderCounterfeitWarning: ({ isOpen, deviceModelId, ...props }) => (
    <CounterfeitWarningDialog
      {...props}
      open={isOpen}
      deviceModelId={dmkToLedgerDeviceIdMap[deviceModelId]}
    />
  ),
};

const toggleOptions: readonly SetupPreviewOption<PreviewToggle>[] = [
  { value: "on", label: PREVIEW_COPY.on },
  { value: "off", label: PREVIEW_COPY.off },
];

const recoveryKeyOptions: readonly SetupPreviewOption<PreviewToggle>[] = [
  { value: "on", label: PREVIEW_COPY.recoveryKeyOn },
  { value: "off", label: PREVIEW_COPY.recoveryKeyOff },
];

function PreviewOptions<TValue extends string>({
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
    <fieldset className="min-w-0">
      <legend className="mb-8 body-2-semi-bold text-base">{label}</legend>
      <div className="flex flex-wrap gap-8">
        {options.map(option => (
          <Button
            key={option.value}
            size="sm"
            appearance={option.value === value ? "accent" : "base"}
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}

export function SetupPreviewView({
  screens,
  screen,
  onScreenChange,
  models,
  modelId,
  onModelChange,
  machineStates,
  machineState,
  onMachineStateChange,
  recoveryKeySupport,
  onRecoveryKeySupportChange,
  checkOptions,
  check,
  onCheckChange,
  dialogOnTop,
  onDialogOnTopChange,
  counterfeitWarning,
  onCounterfeitWarningChange,
  syncPhases,
  onSyncPhaseChange,
  syncDevices,
  onSyncDeviceChange,
  intro,
  recoverDetail,
  onRecoverDetailChange,
  recover,
  restore,
  recoverLastAction,
  onRecoverReplay,
  success,
  unseededSuccess,
  finishLastAction,
  onFinishReplay,
  setup,
  syncOffer,
}: SetupPreviewViewProps) {
  const setupScreen = setup ? <SetupScreen {...setup} /> : null;
  const syncOfferScreen = (
    <SyncOfferScreen
      phase={syncOffer.phase}
      showGlow={syncOffer.device === "unseeded"}
      isUnseeded={syncOffer.device === "unseeded"}
      onActivate={syncOffer.onActivate}
      onSkip={syncOffer.onSkip}
      onQuit={syncOffer.onQuit}
      onContinue={syncOffer.onContinue}
      renderSkipLedgerSync={renderSkipLedgerSync}
    />
  );
  const recoverResult =
    recoverLastAction === null ? null : (
      <div className="flex h-full flex-col items-center justify-center gap-16">
        <p className="body-1 text-base">{recoverLastAction}</p>
        <Button size="md" appearance="base" onClick={onRecoverReplay}>
          {screen === "restore" ? PREVIEW_COPY.restoreReplay : PREVIEW_COPY.recoverReplay}
        </Button>
      </div>
    );
  const finishReplay =
    finishLastAction !== null ? (
      <div className="flex h-full flex-col items-center justify-center gap-16">
        <p className="body-1 text-base" data-testid="device-onboarding-qa-finish-last-action">
          {finishLastAction}
        </p>
        <Button size="md" appearance="base" onClick={onFinishReplay}>
          {PREVIEW_COPY.finishReplay}
        </Button>
      </div>
    ) : null;
  const screenElements = {
    intro: <UnseededIntroScreen {...intro} />,
    setup: setupScreen,
    recover: recoverResult ?? <RecoverNewSeedScreen {...recover} />,
    restore: recoverResult ?? <RecoverRestoreScreen {...restore} />,
    syncOffer: syncOfferScreen,
    success: finishReplay ?? <SuccessScreen {...success} />,
    unseededSuccess: finishReplay ?? <UnseededSuccessScreen {...unseededSuccess} />,
  };

  return (
    <div className="flex h-full gap-16 p-16" data-testid="device-onboarding-qa-setup-preview">
      <aside className="flex w-320 shrink-0 flex-col gap-16 overflow-y-auto rounded-xl bg-surface p-16">
        <DialogHeader density="expanded" title={PREVIEW_COPY.title} />
        <PreviewOptions
          label={PREVIEW_COPY.screen}
          value={screen}
          options={screens}
          onChange={onScreenChange}
        />
        {screen === "syncOffer" ? (
          <>
            <PreviewOptions
              label={PREVIEW_COPY.syncPhase}
              value={syncOffer.phase}
              options={syncPhases}
              onChange={onSyncPhaseChange}
            />
            <PreviewOptions
              label={PREVIEW_COPY.syncDevice}
              value={syncOffer.device}
              options={syncDevices}
              onChange={onSyncDeviceChange}
            />
            <p className="body-2 text-base" data-testid="device-onboarding-qa-sync-last-action">
              {PREVIEW_COPY.lastAction}: {syncOffer.lastAction ?? PREVIEW_COPY.noAction}
            </p>
          </>
        ) : null}
        <PreviewOptions
          label={PREVIEW_COPY.model}
          value={modelId}
          options={models}
          onChange={onModelChange}
        />
        <PreviewOptions
          label={PREVIEW_COPY.machineState}
          value={machineState}
          options={machineStates}
          onChange={onMachineStateChange}
        />
        <PreviewOptions
          label={PREVIEW_COPY.recoveryKey}
          value={recoveryKeySupport}
          options={recoveryKeyOptions}
          onChange={onRecoveryKeySupportChange}
        />
        <PreviewOptions
          label={PREVIEW_COPY.genuineCheck}
          value={check}
          options={checkOptions}
          onChange={onCheckChange}
        />
        {screen === "recover" || screen === "restore" ? (
          <>
            {screen === "recover" ? (
              <PreviewOptions
                label={PREVIEW_COPY.recoverDetail}
                value={recoverDetail}
                options={toggleOptions}
                onChange={onRecoverDetailChange}
              />
            ) : null}
            <p className="body-2 text-base" data-testid="device-onboarding-qa-recover-last-action">
              {PREVIEW_COPY.recoverLastAction}: {recoverLastAction ?? PREVIEW_COPY.recoverNoAction}
            </p>
          </>
        ) : null}
        <PreviewOptions
          label={PREVIEW_COPY.dialogOnTop}
          value={dialogOnTop}
          options={toggleOptions}
          onChange={onDialogOnTopChange}
        />
        <PreviewOptions
          label={PREVIEW_COPY.counterfeitWarning}
          value={counterfeitWarning}
          options={toggleOptions}
          onChange={onCounterfeitWarningChange}
        />
      </aside>
      <div className="min-w-0 flex-1 overflow-hidden rounded-xl border border-muted">
        <DeviceOnboardingFlowPortsProvider ports={ports}>
          {screenElements[screen]}
        </DeviceOnboardingFlowPortsProvider>
      </div>
    </div>
  );
}
