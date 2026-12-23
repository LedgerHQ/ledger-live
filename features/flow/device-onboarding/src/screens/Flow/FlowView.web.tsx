import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { DeviceOnboardingCloseBar } from "../../components/CloseBar/CloseBar";
import { ReconnectSheet } from "../../components/ReconnectSheet/ReconnectSheet";
import { ChecksScreen } from "../Checks/Checks";
import { RecoverNewSeedScreen } from "../RecoverNewSeed/RecoverNewSeed";
import { RecoverRestoreScreen } from "../RecoverRestore/RecoverRestore";
import { SetupScreen } from "../Setup/Setup";
import { SuccessScreen } from "../Success/Success";
import { UnseededIntroScreen } from "../UnseededIntro/UnseededIntro";
import { UnseededSuccessScreen } from "../UnseededSuccess/UnseededSuccess";
import type { FlowModel } from "./types";
import type { FlowViewProps } from "./useFlowViewModel";

type Sheets = Pick<FlowViewProps, "renderDeviceUnlockSheet" | "renderPowerOnSheet">;

function UnlockSheet({
  model,
  renderDeviceUnlockSheet,
}: Readonly<{ model: FlowModel } & Pick<Sheets, "renderDeviceUnlockSheet">>) {
  const unlockSheet = "unlockSheet" in model ? model.unlockSheet : null;
  return unlockSheet ? <>{renderDeviceUnlockSheet(unlockSheet)}</> : null;
}

function OverScreenSheets({
  model,
  renderDeviceUnlockSheet,
  renderPowerOnSheet,
}: Readonly<{ model: FlowModel } & Sheets>) {
  const powerOnSheet = "powerOnSheet" in model ? model.powerOnSheet : null;
  const reconnectSheet = "reconnectSheet" in model ? model.reconnectSheet : null;

  return (
    <>
      {powerOnSheet ? renderPowerOnSheet(powerOnSheet) : null}
      {reconnectSheet ? <ReconnectSheet {...reconnectSheet} /> : null}
      <UnlockSheet model={model} renderDeviceUnlockSheet={renderDeviceUnlockSheet} />
    </>
  );
}

function Connection({ model }: Readonly<{ model: FlowModel }>) {
  if (model.status !== "connecting" && model.status !== "failed") return null;
  const background = model.title === null ? "bg-black" : "bg-canvas";

  return (
    <div className={`relative isolate flex size-full flex-col ${background}`}>
      {model.onQuit ? (
        <DeviceOnboardingCloseBar
          label={model.closeLabel}
          testID="device-onboarding-flow-close"
          onPress={model.onQuit}
        />
      ) : null}
      <div className="flex flex-1 flex-col items-center justify-center gap-16 p-16">
        {model.title ? (
          <h2 className="text-center heading-3-semi-bold text-base">{model.title}</h2>
        ) : null}
        {model.status === "failed" ? (
          <Button appearance="base" size="lg" onClick={model.onRetry}>
            {model.retryLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function Body({
  model,
  counterfeitWarningEnabled,
  hasExperimentalHeader,
  onOpenExperimentalSettings,
  renderDeviceUnlockSheet,
  renderPowerOnSheet,
}: Readonly<Omit<FlowViewProps, "renderQuitConfirmation" | "transitionKey">>) {
  const sheets = { renderDeviceUnlockSheet, renderPowerOnSheet };

  switch (model.status) {
    case "unseededIntroKaraoke":
      return (
        <>
          <UnseededIntroScreen
            {...model.unseededIntroKaraoke}
            counterfeitWarningEnabled={counterfeitWarningEnabled}
          />
          <UnlockSheet model={model} renderDeviceUnlockSheet={renderDeviceUnlockSheet} />
        </>
      );
    case "checks":
      return (
        <>
          <ChecksScreen
            {...model.checks}
            hasExperimentalHeader={hasExperimentalHeader}
            onOpenExperimentalSettings={onOpenExperimentalSettings}
          />
          <OverScreenSheets model={model} {...sheets} />
        </>
      );
    case "setup":
      return (
        <>
          <SetupScreen
            {...model.setup}
            hasExperimentalHeader={hasExperimentalHeader}
            onOpenExperimentalSettings={onOpenExperimentalSettings}
          />
          <OverScreenSheets model={model} {...sheets} />
        </>
      );
    case "recoverNewSeed":
      return <RecoverNewSeedScreen {...model.recoverNewSeed} />;
    case "success":
      return <SuccessScreen {...model.success} />;
    case "unseededSuccessKaraoke":
      return <UnseededSuccessScreen {...model.unseededSuccessKaraoke} />;
    case "recoverRestore":
      return (
        <>
          <RecoverRestoreScreen
            deviceType={model.recoverRestore.deviceType}
            deviceVersions={model.recoverRestore.deviceVersions}
            onClose={model.recoverRestore.onClose}
            onContinue={model.recoverRestore.onContinue}
          />
          <UnlockSheet model={model} renderDeviceUnlockSheet={renderDeviceUnlockSheet} />
        </>
      );
    case "connecting":
      return (
        <>
          <Connection model={model} />
          <OverScreenSheets model={model} {...sheets} />
        </>
      );
    case "failed":
      return <Connection model={model} />;
    default:
      return null;
  }
}

export function FlowView({
  renderQuitConfirmation,
  transitionKey,
  ...props
}: Readonly<FlowViewProps>) {
  const { quitConfirmation } = props.model;

  return (
    <div className="size-full bg-canvas">
      <style>
        {`@keyframes deviceOnboardingFlowFadeIn { from { opacity: 0; } to { opacity: 1; } }`}
      </style>
      <div
        key={transitionKey}
        className="size-full motion-safe:[animation:deviceOnboardingFlowFadeIn_150ms_ease-out]"
      >
        <Body {...props} />
      </div>
      {quitConfirmation ? renderQuitConfirmation(quitConfirmation) : null}
    </div>
  );
}
