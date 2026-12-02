import { useCallback, useMemo } from "react";
import type {
  SettingsDeveloperPort,
  SettingsDeveloperUpdate,
} from "@features/flow-settings-developer";
import useEnv from "@features/platform-env";
import { setTestProviderInfo } from "@ledgerhq/live-common/exchange/providers/index";
import api from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/api/index";
import { useRemoteLiveAppContext } from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { setEnv } from "@shared/env";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { setEnvOnAllThreads } from "~/helpers/env";
import {
  setAllowDebugApps,
  setAllowExperimentalApps,
  setEnablePlatformDevTools,
} from "~/renderer/actions/settings";
import {
  allowDebugAppsSelector,
  allowExperimentalAppsSelector,
  enablePlatformDevToolsSelector,
} from "~/renderer/reducers/settings";

const DEVELOPER_MODE_ENV = "MANAGER_DEV_MODE";

export function useDesktopDeveloperPort(): SettingsDeveloperPort {
  const dispatch = useDispatch();
  const developerMode = useEnv(DEVELOPER_MODE_ENV);
  const allowDebugApps = useSelector(allowDebugAppsSelector);
  const allowExperimentalApps = useSelector(allowExperimentalAppsSelector);
  const mockAppUpdate = useEnv("MOCK_APP_UPDATE");
  const { provider: catalogProvider, setProvider: setCatalogProvider } = useRemoteLiveAppContext();
  const enablePlatformDevTools = useSelector(enablePlatformDevToolsSelector);
  const exchangeDevMode = useEnv("MOCK_EXCHANGE_TEST_CONFIG");
  const exchangeTestPartnerMode = useEnv("MOCK_EXCHANGE_TEST_PARTNER");

  const values = useMemo(
    () => ({
      developerMode,
      developerModeReadOnly: DEVELOPER_MODE_ENV in process.env,
      allowDebugApps,
      allowExperimentalApps,
      mockAppUpdate,
      catalogProvider,
      enablePlatformDevTools,
      exchangeDevMode,
      exchangeTestPartnerMode,
    }),
    [
      developerMode,
      allowDebugApps,
      allowExperimentalApps,
      mockAppUpdate,
      catalogProvider,
      enablePlatformDevTools,
      exchangeDevMode,
      exchangeTestPartnerMode,
    ],
  );

  const setValue = useCallback(
    (update: SettingsDeveloperUpdate) => {
      switch (update.key) {
        case "developerMode":
          setEnvOnAllThreads(DEVELOPER_MODE_ENV, update.value);
          return;
        case "allowDebugApps":
          dispatch(setAllowDebugApps(update.value));
          return;
        case "allowExperimentalApps":
          dispatch(setAllowExperimentalApps(update.value));
          return;
        case "mockAppUpdate":
          setEnv("MOCK_APP_UPDATE", update.value);
          return;
        case "catalogProvider":
          setCatalogProvider(update.value);
          return;
        case "enablePlatformDevTools":
          dispatch(setEnablePlatformDevTools(update.value));
          return;
        case "exchangeDevMode":
          setEnv("MOCK_EXCHANGE_TEST_CONFIG", update.value);
          return;
        case "exchangeTestPartnerMode":
          setEnv("MOCK_EXCHANGE_TEST_PARTNER", update.value);
          return;
      }
    },
    [dispatch, setCatalogProvider],
  );

  const checkCatalogProvider = useCallback(async (url: string) => {
    try {
      const manifests = await api.fetchLiveAppManifests(url);
      return manifests.length > 0;
    } catch {
      return false;
    }
  }, []);

  return useMemo(
    () => ({
      values,
      setValue,
      applyExchangeProviderInfo: setTestProviderInfo,
      checkCatalogProvider,
    }),
    [values, setValue, checkCatalogProvider],
  );
}
