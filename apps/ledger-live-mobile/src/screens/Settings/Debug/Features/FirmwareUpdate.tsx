import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Subject } from "rxjs";
import { Box, Button, Switch, Text } from "@ledgerhq/lumen-ui-rnative";
import Slider from "@react-native-community/slider";
import { ScrollView } from "react-native-gesture-handler";
import {
  initialState,
  UpdateFirmwareActionState,
} from "@ledgerhq/live-common/deviceSDK/actions/updateFirmware";
import { UpdateFirmwareTaskError } from "@ledgerhq/live-common/deviceSDK/tasks/updateFirmware";
import { GetLatestFirmwareTaskError } from "@ledgerhq/live-common/deviceSDK/tasks/getLatestFirmware";
import { Device } from "@ledgerhq/live-common/hw/actions/types";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { DeviceInfo, FirmwareUpdateContext } from "@ledgerhq/types-live";

import { FirmwareUpdate } from "../../../FirmwareUpdate";

const mockFirmwareUpdateContext: FirmwareUpdateContext = {
  final: {
    application_versions: [],
    bytes: 227672,
    date_creation: "2022-06-27T08:53:35.663668Z",
    date_last_modified: "2022-06-27T08:53:35.663668Z",
    description: null,
    device_versions: [17],
    display_name: null,
    firmware: "",
    firmware_key: "",
    hash: "",
    id: 220,
    mcu_versions: [91],
    name: "2.0.2-il3",
    notes: null,
    osu_versions: [],
    perso: "perso_11",
    providers: [13],
    se_firmware: 10,
    version: "2.0.2",
  },
  osu: {
    date_creation: "2022-06-27T08:53:37.277793Z",
    date_last_modified: "2022-09-09T13:11:26.861355Z",
    description: null,
    device_versions: [17],
    display_name: null,
    firmware: "nanox/2.0.2-il3/fw_2.0.2-il0/upgrade_osu_2.0.2_il3",
    firmware_key: "nanox/2.0.2-il3/fw_2.0.2-il0/upgrade_osu_2.0.2_il3_key",
    hash: "",
    id: 277,
    name: "2.0.2-il3-osu",
    next_se_firmware_final_version: 220,
    notes: null,
    perso: "perso_11",
    previous_se_firmware_final_version: [200],
    providers: [13],
  },
  shouldFlashMCU: true,
};

const mockDeviceInfo: DeviceInfo = {
  bootloaderVersion: undefined,
  hardwareVersion: undefined,
  hasDevFirmware: true,
  isBootloader: false,
  isOSU: false,
  isRecoveryMode: false,
  languageId: undefined,
  majMin: "2.0",
  managerAllowed: true,
  mcuBlVersion: undefined,
  mcuTargetId: undefined,
  mcuVersion: "2.90",
  onboarded: true,
  pinValidated: true,
  providerName: null,
  seTargetId: 857735172,
  seVersion: "2.0.2-il0",
  targetId: 857735172,
  version: "2.0.2-il0",
  seFlags: Buffer.alloc(0),
};

const mockDevice: Device = {
  deviceId: "it doesn't matter",
  modelId: DeviceModelId.stax,
  wired: false,
};

type ErrorType = "SharedError" | "UpdateFirmwareError";

function ChangeStepButton({
  step,
  onChangeStep,
}: Readonly<{
  step: UpdateFirmwareActionState["step"];
  onChangeStep: (step: UpdateFirmwareActionState["step"]) => void;
}>) {
  return (
    <Button size="sm" lx={{ margin: "s4", width: "s128" }} onPress={() => onChangeStep(step)}>
      {step}
    </Button>
  );
}

function ChangeErrorButton({
  errorType,
  error,
  onChangeError,
}: Readonly<{
  errorType: ErrorType;
  error: UpdateFirmwareTaskError | GetLatestFirmwareTaskError;
  onChangeError: (
    errorType: ErrorType,
    error: UpdateFirmwareTaskError | GetLatestFirmwareTaskError,
  ) => void;
}>) {
  return (
    <Button
      size="sm"
      lx={{ margin: "s4", width: "s128" }}
      onPress={() => onChangeError(errorType, error)}
    >
      {error}
    </Button>
  );
}

export default function DebugFirmwareUpdate() {
  const [actionState, setActionState] = useState<UpdateFirmwareActionState>(initialState);
  const updateFirmwareSubject = useMemo(() => new Subject<UpdateFirmwareActionState>(), []);
  const [isDebugBoardOpen, setIsDebugBoardOpen] = useState(false);

  useEffect(() => updateFirmwareSubject.next(actionState), [actionState, updateFirmwareSubject]);

  const updateFirmwareAction = useCallback(() => updateFirmwareSubject, [updateFirmwareSubject]);

  const updateStep = useCallback(
    (newStep: UpdateFirmwareActionState["step"]) =>
      setActionState((oldState: UpdateFirmwareActionState) => ({
        ...oldState,
        step: newStep,
      })),
    [],
  );

  const updateLockedDevice = useCallback(
    (newLockedDevice: boolean) =>
      setActionState((oldState: UpdateFirmwareActionState) => ({
        ...oldState,
        lockedDevice: newLockedDevice,
      })),
    [],
  );

  const updateProgress = useCallback(
    (newProgress: number) =>
      setActionState((oldState: UpdateFirmwareActionState) => ({
        ...oldState,
        progress: newProgress / 100,
      })),
    [],
  );

  const updateError = useCallback(
    (
      errorType: "SharedError" | "UpdateFirmwareError",
      error: UpdateFirmwareTaskError | GetLatestFirmwareTaskError,
    ) =>
      setActionState((oldState: UpdateFirmwareActionState) => ({
        ...oldState,
        error: { type: errorType, name: error, message: error, retrying: false },
      })),
    [],
  );

  return (
    <Box lx={{ flex: 1 }}>
      <FirmwareUpdate
        updateFirmwareAction={updateFirmwareAction}
        device={mockDevice}
        deviceInfo={mockDeviceInfo}
        firmwareUpdateContext={mockFirmwareUpdateContext}
      />
      {isDebugBoardOpen ? (
        <Box
          lx={{
            position: "absolute",
            bottom: "s8",
            marginHorizontal: "s32",
            padding: "s20",
            height: "s320",
            backgroundColor: "surface",
            borderRadius: "md",
          }}
        >
          <Button
            size="sm"
            lx={{ alignSelf: "flex-end" }}
            onPress={() => setIsDebugBoardOpen(false)}
          >
            -
          </Button>
          <ScrollView>
            <Text typography="heading4" lx={{ color: "base", marginBottom: "s8" }}>
              Step:
            </Text>
            <Box lx={{ flexDirection: "row", flexWrap: "wrap", rowGap: "s8" }}>
              <ChangeStepButton step="installingOsu" onChangeStep={updateStep} />
              <ChangeStepButton step="flashingBootloader" onChangeStep={updateStep} />
              <ChangeStepButton step="flashingMcu" onChangeStep={updateStep} />
              <ChangeStepButton
                step="installOsuDevicePermissionRequested"
                onChangeStep={updateStep}
              />
              <ChangeStepButton
                step="installOsuDevicePermissionGranted"
                onChangeStep={updateStep}
              />
              <ChangeStepButton step="installOsuDevicePermissionDenied" onChangeStep={updateStep} />
              <ChangeStepButton step="allowSecureChannelRequested" onChangeStep={updateStep} />
              <ChangeStepButton step="firmwareUpdateCompleted" onChangeStep={updateStep} />
              <ChangeStepButton step="preparingUpdate" onChangeStep={updateStep} />
            </Box>
            <Text
              typography="heading4"
              lx={{ color: "base", marginBottom: "s8", marginTop: "s16" }}
            >
              Locked Device:
            </Text>
            <Switch checked={actionState.lockedDevice} onCheckedChange={updateLockedDevice} />
            <Text
              typography="heading4"
              lx={{ color: "base", marginBottom: "s8", marginTop: "s16" }}
            >
              Progress:
            </Text>
            <Slider
              maximumValue={100}
              minimumValue={0}
              step={1}
              value={actionState.progress * 100}
              onValueChange={updateProgress}
            />
            <Text
              typography="heading4"
              lx={{ color: "base", marginBottom: "s8", marginTop: "s16" }}
            >
              Error:
            </Text>
            <Box lx={{ flexDirection: "row", flexWrap: "wrap", rowGap: "s8" }}>
              <ChangeErrorButton
                errorType="UpdateFirmwareError"
                error="DeviceOnBootloaderExpected"
                onChangeError={updateError}
              />
              <ChangeErrorButton
                errorType="UpdateFirmwareError"
                error="DeviceOnDashboardExpected"
                onChangeError={updateError}
              />
              <ChangeErrorButton
                errorType="UpdateFirmwareError"
                error="FailedToRetrieveFirmwareUpdateInfo"
                onChangeError={updateError}
              />
              <ChangeErrorButton
                errorType="UpdateFirmwareError"
                error="FirmwareUpToDate"
                onChangeError={updateError}
              />
              <ChangeErrorButton
                errorType="UpdateFirmwareError"
                error="McuVersionNotFound"
                onChangeError={updateError}
              />
              <ChangeErrorButton
                errorType="UpdateFirmwareError"
                error="TooManyMcuOrBootloaderFlashes"
                onChangeError={updateError}
              />
            </Box>
          </ScrollView>
        </Box>
      ) : (
        <Box lx={{ position: "absolute", bottom: "s8", marginHorizontal: "s32" }}>
          <Button size="sm" onPress={() => setIsDebugBoardOpen(true)}>
            +
          </Button>
        </Box>
      )}
    </Box>
  );
}
