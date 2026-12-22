import React from "react";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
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

  return (
    <Box lx={{ flex: 1, justifyContent: "center", gap: "s16", padding: "s16" }}>
      <Text typography="heading3SemiBold" lx={{ color: "base", textAlign: "center" }}>
        {model.title}
      </Text>
      {model.status === "failed" ? (
        <Button appearance="base" size="lg" isFull onPress={model.onRetry}>
          {model.retryLabel}
        </Button>
      ) : null}
      {model.onQuit ? (
        <Button appearance="transparent" size="lg" isFull onPress={model.onQuit}>
          {model.closeLabel}
        </Button>
      ) : null}
    </Box>
  );
}

function Body({
  model,
  hasExperimentalHeader,
  counterfeitWarningEnabled,
  onOpenExperimentalSettings,
  renderDeviceUnlockSheet,
  renderPowerOnSheet,
}: Readonly<Omit<FlowViewProps, "renderQuitConfirmation">>) {
  const sheets = { renderDeviceUnlockSheet, renderPowerOnSheet };

  switch (model.status) {
    case "unseededIntroKaraoke":
      return (
        <>
          <UnseededIntroScreen
            {...model.unseededIntroKaraoke}
            counterfeitWarningEnabled={counterfeitWarningEnabled}
            hasExperimentalHeader={hasExperimentalHeader}
          />
          <UnlockSheet model={model} renderDeviceUnlockSheet={renderDeviceUnlockSheet} />
        </>
      );
    case "unseededSuccessKaraoke":
      return <UnseededSuccessScreen {...model.unseededSuccessKaraoke} />;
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
    case "recoverRestore":
      return (
        <>
          <RecoverRestoreScreen
            {...model.recoverRestore}
            hasExperimentalHeader={hasExperimentalHeader}
          />
          <UnlockSheet model={model} renderDeviceUnlockSheet={renderDeviceUnlockSheet} />
        </>
      );
    case "recoverNewSeed":
      return (
        <RecoverNewSeedScreen
          {...model.recoverNewSeed}
          hasExperimentalHeader={hasExperimentalHeader}
        />
      );
    case "success":
      return <SuccessScreen {...model.success} />;
    case "connecting":
      return (
        <>
          <Connection model={model} />
          <OverScreenSheets model={model} {...sheets} />
        </>
      );
    default:
      return <Connection model={model} />;
  }
}

export function FlowView({ renderQuitConfirmation, ...props }: FlowViewProps) {
  const { quitConfirmation } = props.model;

  return (
    <>
      <Body {...props} />
      {quitConfirmation ? renderQuitConfirmation(quitConfirmation) : null}
    </>
  );
}
