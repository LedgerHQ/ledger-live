import { useCallback, useMemo } from "react";
import type {
  SettingsDeveloperPort,
  SettingsDeveloperUpdate,
} from "@features/flow-settings-developer";
import useEnv from "@features/platform-env";
import { setTestProviderInfo } from "@ledgerhq/live-common/exchange/providers/index";
import api from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/api/index";
import { useRemoteLiveAppContext } from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { useLocalLiveAppContext } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import { setEnv } from "@shared/env";
import { useNavigate } from "react-router";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { setEnvOnAllThreads } from "~/helpers/env";
import {
  setAllowDebugApps,
  setAllowExperimentalApps,
  setEnablePlatformDevTools,
} from "~/renderer/actions/settings";
import { openModal } from "~/renderer/actions/modals";
import { downloadJson } from "~/renderer/files";
import {
  allowDebugAppsSelector,
  allowExperimentalAppsSelector,
  enablePlatformDevToolsSelector,
} from "~/renderer/reducers/settings";
import { parseLocalManifests, toLocalApp } from "./parseLocalManifests";

const DEVELOPER_MODE_ENV = "MANAGER_DEV_MODE";
const LOCAL_MANIFEST_INPUT_TEST_ID = "settings-import-local-manifest-input";

export function useDesktopDeveloperPort(): SettingsDeveloperPort {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const developerMode = useEnv(DEVELOPER_MODE_ENV);
  const allowDebugApps = useSelector(allowDebugAppsSelector);
  const allowExperimentalApps = useSelector(allowExperimentalAppsSelector);
  const mockAppUpdate = useEnv("MOCK_APP_UPDATE");
  const { provider: catalogProvider, setProvider: setCatalogProvider } = useRemoteLiveAppContext();
  const enablePlatformDevTools = useSelector(enablePlatformDevToolsSelector);
  const exchangeDevMode = useEnv("MOCK_EXCHANGE_TEST_CONFIG");
  const exchangeTestPartnerMode = useEnv("MOCK_EXCHANGE_TEST_PARTNER");
  const {
    state: localManifests,
    addLocalManifest,
    removeLocalManifestById,
  } = useLocalLiveAppContext();
  const localApps = useMemo(() => localManifests.map(toLocalApp), [localManifests]);

  const values = useMemo(
    () => ({
      developerMode,
      developerModeReadOnly: DEVELOPER_MODE_ENV in process.env,
      allowDebugApps,
      allowExperimentalApps,
      mockAppUpdate,
      catalogProvider,
      enablePlatformDevTools,
      localApps,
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
      localApps,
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

  const addManifestsFromFile = useCallback(
    async (file: File) => {
      try {
        parseLocalManifests(await file.text()).forEach(manifest => addLocalManifest(manifest));
      } catch (error) {
        console.warn("The local manifest file is not valid JSON", error);
      }
    },
    [addLocalManifest],
  );

  const importLocalApps = useCallback(() => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.hidden = true;
    input.dataset.testid = LOCAL_MANIFEST_INPUT_TEST_ID;
    input.addEventListener("cancel", () => input.remove(), { once: true });
    input.addEventListener(
      "change",
      () => {
        const file = input.files?.[0];
        input.remove();
        if (file) void addManifestsFromFile(file);
      },
      { once: true },
    );
    document.body.append(input);
    input.click();
  }, [addManifestsFromFile]);

  const createLocalApp = useCallback(() => {
    dispatch(openModal("MODAL_CREATE_LOCAL_APP", { manifest: undefined }));
  }, [dispatch]);

  const openLocalApp = useCallback(
    (id: string) => {
      navigate(`/platform/${id}`);
    },
    [navigate],
  );

  const exportLocalApp = useCallback(
    (id: string) => {
      const manifest = localManifests.find(localManifest => localManifest.id === id);
      if (!manifest) return;
      downloadJson(`${manifest.name}-manifest.json`, JSON.stringify(manifest, null, 2));
    },
    [localManifests],
  );

  return useMemo(
    () => ({
      values,
      setValue,
      applyExchangeProviderInfo: setTestProviderInfo,
      checkCatalogProvider,
      importLocalApps,
      createLocalApp,
      openLocalApp,
      exportLocalApp,
      removeLocalApp: removeLocalManifestById,
    }),
    [
      values,
      setValue,
      checkCatalogProvider,
      importLocalApps,
      createLocalApp,
      openLocalApp,
      exportLocalApp,
      removeLocalManifestById,
    ],
  );
}
