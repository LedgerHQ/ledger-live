import { useCallback, useMemo } from "react";
import { useNavigation } from "@react-navigation/native";
import type {
  SettingsDeveloperPort,
  SettingsDeveloperUpdate,
  SettingsDeveloperValues,
} from "@features/flow-settings-developer";
import useEnv from "@features/platform-env";
import { setTestProviderInfo } from "@ledgerhq/live-common/exchange/providers/index";
import api from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/api/index";
import { useRemoteLiveAppContext } from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { setEnv } from "@shared/env";
import { ScreenName } from "~/const";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import type { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";
import { isReadOnly } from "~/experimental";

const DEVELOPER_MODE_ENV = "MANAGER_DEV_MODE";

type DeveloperNavigation = StackNavigatorNavigation<
  SettingsNavigatorStackParamList,
  ScreenName.SettingsSection
>;

async function checkCatalogProvider(url: string): Promise<boolean> {
  try {
    const manifests = await api.fetchLiveAppManifests(url);
    return manifests.length > 0;
  } catch {
    return false;
  }
}

/** The Developer section port on mobile: env values, catalog provider and the screens it opens. */
export function useMobileDeveloperSettingsPort(): SettingsDeveloperPort {
  const navigation = useNavigation<DeveloperNavigation>();
  const developerMode = useEnv(DEVELOPER_MODE_ENV);
  const allowDebugApps = useEnv("PLATFORM_DEBUG");
  const allowExperimentalApps = useEnv("PLATFORM_EXPERIMENTAL_APPS");
  const mockAppUpdate = useEnv("MOCK_APP_UPDATE");
  const exchangeDevMode = useEnv("MOCK_EXCHANGE_TEST_CONFIG");
  const exchangeTestPartnerMode = useEnv("MOCK_EXCHANGE_TEST_PARTNER");
  const { provider: catalogProvider, setProvider: setCatalogProvider } = useRemoteLiveAppContext();

  const values = useMemo<SettingsDeveloperValues>(
    () => ({
      developerMode,
      developerModeReadOnly: isReadOnly(DEVELOPER_MODE_ENV),
      allowDebugApps,
      allowExperimentalApps,
      mockAppUpdate,
      catalogProvider,
      exchangeDevMode,
      exchangeTestPartnerMode,
    }),
    [
      developerMode,
      allowDebugApps,
      allowExperimentalApps,
      mockAppUpdate,
      catalogProvider,
      exchangeDevMode,
      exchangeTestPartnerMode,
    ],
  );

  const setValue = useCallback(
    (update: SettingsDeveloperUpdate) => {
      switch (update.key) {
        case "developerMode":
          setEnv(DEVELOPER_MODE_ENV, update.value);
          return;
        case "allowDebugApps":
          setEnv("PLATFORM_DEBUG", update.value);
          return;
        case "allowExperimentalApps":
          setEnv("PLATFORM_EXPERIMENTAL_APPS", update.value);
          return;
        case "mockAppUpdate":
          setEnv("MOCK_APP_UPDATE", update.value);
          return;
        case "catalogProvider":
          setCatalogProvider(update.value);
          return;
        case "exchangeDevMode":
          setEnv("MOCK_EXCHANGE_TEST_CONFIG", update.value);
          return;
        case "exchangeTestPartnerMode":
          setEnv("MOCK_EXCHANGE_TEST_PARTNER", update.value);
          return;
        case "enablePlatformDevTools":
          return;
      }
    },
    [setCatalogProvider],
  );

  const openLocalApps = useCallback(
    () => navigation.navigate(ScreenName.DeveloperCustomManifest),
    [navigation],
  );
  const openCalReference = useCallback(
    () => navigation.navigate(ScreenName.CustomCALRefInput),
    [navigation],
  );

  return useMemo(
    () => ({
      values,
      setValue,
      applyExchangeProviderInfo: setTestProviderInfo,
      checkCatalogProvider,
      openLocalApps,
      openCalReference,
    }),
    [values, setValue, openLocalApps, openCalReference],
  );
}
