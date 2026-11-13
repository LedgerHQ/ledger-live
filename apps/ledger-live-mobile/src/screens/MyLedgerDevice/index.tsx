import { TrackScreen } from "@shared/analytics-react";
import React, { useState, useCallback, useEffect, memo, useMemo } from "react";
import { useSelector, useDispatch } from "~/context/hooks";
import { firstValueFrom, from } from "rxjs";
import { predictOptimisticState } from "@ledgerhq/live-common/apps/index";
import { SyncSkipUnderPriority } from "@ledgerhq/live-common/bridge/react/index";
import { useNavigation } from "@react-navigation/native";
import getDeviceInfo from "@ledgerhq/live-common/hw/getDeviceInfo";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import { useApps } from "./shared";
import AppsScreen from "./AppsScreen";
import GenericErrorBottomModal from "~/components/GenericErrorBottomModal";
import QuitManagerModal from "./Modals/QuitManagerModal";
import StorageWarningModal from "./Modals/StorageWarningModal";
import InstallAppDependenciesModal from "./Modals/InstallAppDependenciesModal";
import CommunityAppInstallDrawer from "./Modals/CommunityAppInstallDrawer";
import { isCommunityApp } from "@ledgerhq/live-common/apps/developer";
import type { App } from "@ledgerhq/types-live";
import UninstallAppDependenciesModal from "./Modals/UninstallAppDependenciesModal";
import { useLockNavigation } from "~/components/RootNavigator/CustomBlockRouterNavigator";
import { setHasInstalledAnyApp, setLastSeenDeviceInfo } from "~/actions/settings";
import { NavigatorName, ScreenName } from "~/const";
import { MyLedgerNavigatorStackParamList } from "~/components/RootNavigator/types/MyLedgerNavigator";
import {
  BaseComposite,
  BaseNavigation,
  StackNavigatorProps,
} from "~/components/RootNavigator/types/helpers";
import { lastConnectedDeviceSelector } from "~/reducers/settings";
import { useFeature } from "@features/platform-feature-flags";
import { rnBleTransportIdentifier, rnHidTransportIdentifier } from "@ledgerhq/live-dmk-mobile";
import { selectHasOsUpdates } from "@domain/entity-device-os-update";
import { isOsUpdateTransportSupported } from "LLM/features/OsUpdate/utils/isOsUpdateTransportSupported";
import { UpdateStep } from "../FirmwareUpdate";
import {
  AppWithDependencies,
  AppWithDependents,
  AppsInstallUninstallWithDependenciesContextProvider,
} from "./AppsInstallUninstallWithDependenciesContext";

type NavigationProps = BaseComposite<
  StackNavigatorProps<MyLedgerNavigatorStackParamList, ScreenName.MyLedgerDevice>
>;

const MyLedgerDevice = ({ navigation, route }: NavigationProps) => {
  const {
    device,
    deviceInfo,
    result,
    searchQuery,
    appsToRestore,
    updateModalOpened,
    firmwareUpdate,
    tab = "CATALOG",
  } = route.params;

  const { deviceId, modelId } = device;
  const { deviceName } = result;
  const [state, dispatch] = useApps(result, device, appsToRestore);
  const reduxDispatch = useDispatch();
  const baseNavigation = useNavigation<BaseNavigation>();

  const lastConnectedDevice = useSelector(lastConnectedDeviceSelector);
  useEffect(() => {
    // refresh the manager if an USB device gets plugged while we're on a bluetooth connection
    if (lastConnectedDevice?.wired && !device.wired) {
      navigation.replace(ScreenName.MyLedgerChooseDevice, { device: lastConnectedDevice });
    }
  }, [device.wired, lastConnectedDevice, navigation]);

  const isOsUpdatesEnabled = useFeature("ldmkOsUpdates")?.enabled ?? false;
  const { enabled: isDeveloperInfoEnabled } = useFeature("myLedgerDisplayAppDeveloperName") ?? {};
  const hasOsUpdates = useSelector(selectHasOsUpdates);
  // Landing here with `firmwareUpdate` (e.g. from the portfolio banner) opens the OS update "What's new".
  useEffect(() => {
    if (!isOsUpdatesEnabled || !firmwareUpdate) return;
    // One-shot request: consumed on landing, whether or not there is an update to show.
    navigation.setParams({ firmwareUpdate: undefined });
    if (hasOsUpdates && isOsUpdateTransportSupported(device, deviceInfo?.version)) {
      baseNavigation.navigate(ScreenName.OsUpdate, {
        device: {
          id: device.deviceId,
          name: device.deviceName ?? null,
          deviceModelId: device.modelId,
          transport: device.wired ? rnHidTransportIdentifier : rnBleTransportIdentifier,
        },
      });
    }
  }, [
    isOsUpdatesEnabled,
    firmwareUpdate,
    hasOsUpdates,
    navigation,
    baseNavigation,
    device,
    deviceInfo?.version,
  ]);

  const refreshDeviceInfo = useCallback(() => {
    firstValueFrom(withDevice(deviceId)(transport => from(getDeviceInfo(transport)))).then(
      deviceInfo => {
        navigation.setParams({ deviceInfo });
      },
    );
  }, [deviceId, navigation]);

  const { currentError, installQueue, uninstallQueue } = state;
  const pendingInstalls = installQueue.length + uninstallQueue.length > 0;

  const optimisticState = useMemo(() => predictOptimisticState(state), [state]);
  const [quitManagerAction, setQuitManagerAction] = useState<{
    type: string;
    payload?: object;
    source?: string;
    target?: string;
  } | null>(null);

  const [error, setError] = useState<Error | null>(null);
  /** storage warning modal state */
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  /** install app with dependencies modal state */
  const [appWithDependenciesToInstall, setAppWithDependenciesToInstall] =
    useState<AppWithDependencies | null>(null);
  /** community app waiting for the user to accept the disclaimer before installing */
  const [communityAppToInstall, setCommunityAppToInstall] = useState<App | null>(null);
  /** uninstall app with dependents modal state */
  const [appWithDependentsToUninstall, setAppWithDependentsToUninstall] =
    useState<AppWithDependents | null>(null);

  /** open error modal each time a new error appears in state.currentError */
  useEffect(() => {
    if (currentError) {
      setError(currentError.error);
    }
  }, [setError, currentError]);

  // send informations to main router in order to lock navigation
  useLockNavigation(pendingInstalls, setQuitManagerAction, navigation);

  // Save last seen device
  useEffect(() => {
    const dmi = {
      modelId: device.modelId,
      deviceInfo,
      apps: state.installed.map(({ name, version }) => ({
        name,
        version,
      })),
    };
    reduxDispatch(setLastSeenDeviceInfo(dmi));
  }, [device, state.installed, deviceInfo, reduxDispatch]);

  /**
   * Resets the navigation params in order to unlock navigation
   * then trigger caught navigation action
   */
  const quitManager = useCallback(() => {
    if (quitManagerAction) {
      navigation.dispatch(quitManagerAction);
      setQuitManagerAction(null);
    }
  }, [quitManagerAction, setQuitManagerAction, navigation]);

  const closeErrorModal = useCallback(() => setError(null), [setError]);

  const closeQuitManagerModal = useCallback(
    () => setQuitManagerAction(null),
    [setQuitManagerAction],
  );

  const resetStorageWarning = useCallback(() => setStorageWarning(null), [setStorageWarning]);

  const onBackFromNewUpdateUx = useCallback(
    (updateState: UpdateStep) => {
      const myLedgerState = {
        routes: [
          {
            name: ScreenName.MyLedgerChooseDevice,
            params: ["start", "completed"].includes(updateState) ? { device } : {},
          },
        ],
      };

      baseNavigation.reset({
        index: 1,
        routes: [
          { name: NavigatorName.Main },
          { name: NavigatorName.MyLedger, state: myLedgerState },
        ],
      });
    },
    [device, baseNavigation],
  );

  const startInstall = useCallback(
    (app: App) => {
      reduxDispatch(setHasInstalledAnyApp(true));
      dispatch({ type: "install", name: app.name });
    },
    [reduxDispatch, dispatch],
  );

  /** Installs an app; a community app first shows the disclaimer, which is always the last step. */
  const installApp = useCallback(
    (app: App) => {
      if (isDeveloperInfoEnabled && isCommunityApp(app)) setCommunityAppToInstall(app);
      else startInstall(app);
    },
    [isDeveloperInfoEnabled, startInstall],
  );

  const onCloseCommunityAppInstallDrawer = useCallback(() => setCommunityAppToInstall(null), []);

  const installCommunityApp = useCallback(() => {
    if (communityAppToInstall) startInstall(communityAppToInstall);
    onCloseCommunityAppInstallDrawer();
  }, [communityAppToInstall, onCloseCommunityAppInstallDrawer, startInstall]);

  const appsInstallUninstallWithDependenciesContextValue = useMemo(
    () => ({
      setAppWithDependenciesToInstall,
      setAppWithDependentsToUninstall,
      installApp,
    }),
    [installApp],
  );

  const onCloseInstallAppDependenciesModal = useCallback(() => {
    setAppWithDependenciesToInstall(null);
  }, []);

  const installAppWithDependencies = useCallback(() => {
    onCloseInstallAppDependenciesModal();
    if (appWithDependenciesToInstall) installApp(appWithDependenciesToInstall.app);
  }, [appWithDependenciesToInstall, onCloseInstallAppDependenciesModal, installApp]);

  const onCloseUninstallAppDependenciesModal = useCallback(() => {
    setAppWithDependentsToUninstall(null);
  }, []);

  const uninstallAppsWithDependents = useCallback(() => {
    if (appWithDependentsToUninstall) {
      dispatch({ type: "uninstall", name: appWithDependentsToUninstall?.app.name });
    }
    onCloseUninstallAppDependenciesModal();
  }, [appWithDependentsToUninstall, dispatch, onCloseUninstallAppDependenciesModal]);

  return (
    <>
      <TrackScreen
        category="Manager"
        name="AppsList"
        deviceModelId={modelId}
        deviceVersion={deviceInfo.version}
        appLength={result ? result.installed.length : 0}
      />
      <SyncSkipUnderPriority priority={100} />
      <AppsInstallUninstallWithDependenciesContextProvider
        value={appsInstallUninstallWithDependenciesContextValue}
      >
        <AppsScreen
          state={state}
          dispatch={dispatch}
          device={device}
          setStorageWarning={setStorageWarning}
          deviceId={deviceId}
          initialDeviceName={deviceName}
          pendingInstalls={pendingInstalls}
          deviceInfo={deviceInfo}
          searchQuery={searchQuery}
          updateModalOpened={updateModalOpened}
          optimisticState={optimisticState}
          tab={tab}
          result={result}
          onLanguageChange={refreshDeviceInfo}
          onBackFromUpdate={onBackFromNewUpdateUx}
        />
      </AppsInstallUninstallWithDependenciesContextProvider>
      <GenericErrorBottomModal error={error} onClose={closeErrorModal} />
      <QuitManagerModal
        isOpened={!!quitManagerAction}
        onConfirm={quitManager}
        onClose={closeQuitManagerModal}
        installQueue={installQueue}
        uninstallQueue={uninstallQueue}
      />
      <StorageWarningModal warning={storageWarning} onClose={resetStorageWarning} />
      <InstallAppDependenciesModal
        appWithDependenciesToInstall={appWithDependenciesToInstall}
        onClose={onCloseInstallAppDependenciesModal}
        installAppWithDependencies={installAppWithDependencies}
      />
      <CommunityAppInstallDrawer
        app={communityAppToInstall}
        onInstall={installCommunityApp}
        onClose={onCloseCommunityAppInstallDrawer}
      />
      <UninstallAppDependenciesModal
        appWithDependentsToUninstall={appWithDependentsToUninstall}
        onClose={onCloseUninstallAppDependenciesModal}
        uninstallAppsWithDependents={uninstallAppsWithDependents}
      />
    </>
  );
};

export default memo<NavigationProps>(MyLedgerDevice);
