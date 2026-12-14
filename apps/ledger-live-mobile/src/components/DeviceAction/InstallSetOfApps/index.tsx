import { track } from "@shared/analytics";
import { TrackScreen } from "@shared/analytics-react";
import React, { useCallback, useState, useMemo } from "react";
import { useTranslation } from "~/context/Locale";
import { useSelector } from "~/context/hooks";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { SkipReason } from "@ledgerhq/live-common/apps/types";
import type { AppState } from "@ledgerhq/live-common/hw/actions/app";
import withRemountableWrapper from "@ledgerhq/live-common/hoc/withRemountableWrapper";
import { Alert, Flex, ProgressLoader, VerticalTimeline } from "@ledgerhq/native-ui";
import { getDeviceModel } from "@ledgerhq/devices";
import { DeviceModelInfo, SeedOriginType } from "@ledgerhq/types-live";

import { DeviceModelId } from "@ledgerhq/types-devices";
import { DeviceActionDefaultRendering } from "..";
import QueuedDrawer from "../../QueuedDrawer";

import Item, { ItemState } from "./Item";
import Confirmation from "./Confirmation";
import Restore from "./Restore";
import { lastSeenDeviceSelector } from "~/reducers/settings";
import { useAppDeviceAction } from "~/hooks/deviceActions";
import {
  toAppRestoreItems,
  type AppRestoreProgress,
  type AppRestoreState,
} from "@features/flow-device-onboarding";

const toItemState = (state: AppRestoreState): ItemState => {
  switch (state) {
    case "installing":
      return ItemState.Active;
    case "done":
      return ItemState.Installed;
    case "skipped":
      return ItemState.Skipped;
    case "waiting":
      return ItemState.Idle;
  }
};

const toSkippedReason = (
  reason: SkipReason,
): AppRestoreProgress["skipped"][number]["reason"] | null => {
  switch (reason) {
    case SkipReason.NoSuchAppOnProvider:
      return "noSuchAppOnProvider";
    case SkipReason.AppAlreadyInstalled:
      return "alreadyInstalled";
    case SkipReason.NotEnoughSpace:
      return "notEnoughSpace";
    default:
      return null;
  }
};

const toRestoreProgress = ({
  opened,
  listedApps,
  currentAppOp,
  skippedAppOps,
  installQueue,
}: Pick<
  AppState,
  "opened" | "listedApps" | "currentAppOp" | "skippedAppOps" | "installQueue"
>): AppRestoreProgress => ({
  opened,
  listed: listedApps ?? false,
  installing: currentAppOp?.name ?? null,
  installQueue: installQueue ?? null,
  skipped: skippedAppOps.flatMap(({ appOp, reason }) => {
    const skippedReason = toSkippedReason(reason);
    return skippedReason ? [{ name: appOp.name, reason: skippedReason }] : [];
  }),
});

type Props = {
  restore?: boolean;
  dependencies?: string[];
  device: Device;
  onResult: (done: boolean) => void;
  onError?: (error: Error) => void;
  debugLastSeenDeviceModelId?: DeviceModelId;
  seedConfiguration?: SeedOriginType;
};

/**
 * This component overrides the default rendering for device actions in some
 * cases, falling back to the default one for the rest. Actions such as user blocking
 * requests, errors and such will be rendered in a QueuedDrawer whereas installation
 * progress and loading states will be handled inline as part of the screen where this
 * this is rendered.
 */
const InstallSetOfApps = ({
  restore = false,
  dependencies = [],
  device: selectedDevice,
  onResult,
  onError,
  remountMe,
  debugLastSeenDeviceModelId,
  seedConfiguration,
}: Props & { remountMe: () => void }) => {
  const action = useAppDeviceAction();
  const { t } = useTranslation();

  const [userConfirmed, setUserConfirmed] = useState(false);
  const productName = getDeviceModel(selectedDevice.modelId).productName;
  const lastSeenDevice: DeviceModelInfo | null | undefined = useSelector(lastSeenDeviceSelector);
  const lastSeenDeviceModelId = debugLastSeenDeviceModelId || lastSeenDevice?.modelId;

  const shouldRestoreApps = restore && !!lastSeenDeviceModelId;

  const dependenciesToInstall = useMemo(() => {
    if (shouldRestoreApps && lastSeenDevice && lastSeenDevice.apps.length > 0) {
      return lastSeenDevice.apps.map(app => app.name);
    }

    if (shouldRestoreApps && !lastSeenDevice) {
      return [];
    }

    return dependencies;
  }, [shouldRestoreApps, dependencies, lastSeenDevice]);

  const commandRequest = useMemo(
    () => ({
      dependencies: dependenciesToInstall.map(appName => ({ appName })),
      appName: "BOLOS",
      withInlineInstallProgress: true,
      allowPartialDependencies: true,
    }),
    [dependenciesToInstall],
  );

  const status = action.useHook(userConfirmed ? selectedDevice : undefined, commandRequest);

  const {
    allowManagerRequested,
    skippedAppOps,
    installQueue,
    listedApps,
    error,
    currentAppOp,
    progress,
    opened,
  } = status;

  const onWrappedError = useCallback(() => {
    if (error) {
      if (onError) {
        onError(error);
      }
      // We force the component to remount for action.useHook to re-run from
      // scratch and reset the status value
      remountMe();
    }
  }, [remountMe, error, onError]);

  const installing = !opened && typeof progress === "number" && currentAppOp;
  const missingApps = skippedAppOps?.some(
    skippedAppOp => skippedAppOp.reason === SkipReason.NoSuchAppOnProvider,
  );
  const restoreItems = toAppRestoreItems(
    dependenciesToInstall,
    [],
    toRestoreProgress({ opened, listedApps, currentAppOp, skippedAppOps, installQueue }),
  );

  if (opened) {
    onResult(true);
    return error ? null : (
      <TrackScreen
        category="Step 5: Install apps - successful"
        flow="onboarding"
        seedConfiguration={seedConfiguration}
      />
    );
  }

  return userConfirmed ? (
    <Flex height="100%">
      <Flex flex={1} alignItems="flex-start">
        <Flex style={{ width: "100%" }} flexDirection="row" justifyContent="space-between" mb={6}>
          {installing ? (
            <VerticalTimeline.BodyText>
              {t("installSetOfApps.ongoing.progress")}
            </VerticalTimeline.BodyText>
          ) : (
            <>
              <VerticalTimeline.BodyText>
                {t("installSetOfApps.ongoing.resolving")}
              </VerticalTimeline.BodyText>
              <ProgressLoader infinite radius={10} strokeWidth={2} />
            </>
          )}
        </Flex>
        {missingApps ? (
          <Alert title={t("installSetOfApps.ongoing.skippedInfo", { productName })} />
        ) : null}
        {!!missingApps && <Flex mb={6} />}
        {restoreItems.map((restoreItem, i) => {
          const appName = restoreItem.name;

          return (
            <React.Fragment key={appName}>
              {!shouldRestoreApps && currentAppOp?.name === appName && (
                <TrackScreen
                  category={`Installing ${appName}`}
                  flow="onboarding"
                  seedConfiguration={seedConfiguration}
                />
              )}
              <Item
                i={i}
                appName={appName}
                state={toItemState(restoreItem.state)}
                productName={productName}
                progress={progress ?? 0}
              />
            </React.Fragment>
          );
        })}
      </Flex>
      <QueuedDrawer
        isRequestingToBeOpened={allowManagerRequested || !!error}
        onClose={onWrappedError}
        onModalHide={onWrappedError}
      >
        {error?.name === "UserRefusedAllowManager" ? (
          <TrackScreen
            category="App restoration cancelled on device"
            refreshSource={false}
            flow="onboarding"
            seedConfiguration={seedConfiguration}
          />
        ) : null}
        <Flex alignItems="center">
          <Flex flexDirection="row">
            <DeviceActionDefaultRendering status={status} device={selectedDevice} />
          </Flex>
        </Flex>
      </QueuedDrawer>
    </Flex>
  ) : shouldRestoreApps ? (
    <>
      <TrackScreen
        category="Restore Applications Start"
        flow="onboarding"
        seedConfiguration={seedConfiguration}
      />
      <Restore
        deviceName={productName}
        onConfirm={() => {
          track("button_clicked", {
            button: "Restore applications",
            flow: "onboarding",
            seedConfiguration,
          });
          setUserConfirmed(true);
        }}
        onReject={() => {
          track("button_clicked", {
            button: "I'll do this later",
            flow: "onboarding",
            seedConfiguration,
          });
          onResult(false);
        }}
      />
    </>
  ) : (
    <>
      <TrackScreen
        category="Install Applications Start"
        flow="onboarding"
        seedConfiguration={seedConfiguration}
      />
      <Confirmation
        productName={productName}
        onConfirm={() => {
          track("button_clicked", {
            button: "Install applications",
            flow: "onboarding",
            seedConfiguration,
          });
          setUserConfirmed(true);
        }}
        onReject={() => {
          track("button_clicked", {
            button: "I'll do this later",
            flow: "onboarding",
            seedConfiguration,
          });
          onResult(false);
        }}
      />
    </>
  );
};

export default withRemountableWrapper(InstallSetOfApps);
