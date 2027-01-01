import type { NonAccountString } from "@ledgerhq/types-live";
import {
  stakeProgramsToEarnParam,
  getEthDepositScreenSetting,
} from "@ledgerhq/live-common/earn/stakePrograms/index";
import { useFeature, useWalletFeaturesConfig } from "@features/platform-feature-flags";
import {
  NATIVE_STAKE_POSITION_INPUT_KEY,
  NATIVE_STAKE_POSITION_INPUT_VALUE,
} from "@features/flow-stake-position";
import { FEATURE_FLAGS_DEFAULTS } from "@shared/feature-flags";
import {
  useRemoteLiveAppContext,
  useRemoteLiveAppManifest,
} from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { useLocalLiveAppManifest } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import React, { useMemo } from "react";
import { useSelector } from "LLD/hooks/redux";
import { getParsedSystemDeviceLocale } from "~/helpers/systemLocale";
import { useDiscreetMode } from "~/renderer/components/Discreet";
import WebPlatformPlayer from "~/renderer/components/WebPlatformPlayer";
import useTheme from "~/renderer/hooks/useTheme";
import {
  counterValueCurrencySelector,
  developerModeSelector,
  languageSelector,
  localeSelector,
} from "~/renderer/reducers/settings";
import { useDeepLinkListener } from "~/renderer/screens/earn/useDeepLinkListener";
import { useEarnAppLifecycleMonitoring } from "~/renderer/analytics/useEarnAppLifecycleMonitoring";
import { useLocation } from "react-router";
import { useVersionedStakePrograms } from "LLD/hooks/useVersionedStakePrograms";
import { useDeviceIntentSignEnabled } from "LLD/features/WalletApiSignature/hooks/useDeviceIntentSignEnabled";
import { NetworkErrorScreen } from "~/renderer/components/Web3AppWebview/NetworkError";
import Box from "~/renderer/components/Box";
import { computeEarnUiVersion } from "@ledgerhq/live-common/domain/computeEarnUiVersion";
import { buildEarnGoToURL } from "./buildEarnGoToURL";

const DEFAULT_MANIFEST_ID =
  process.env.DEFAULT_EARN_MANIFEST_ID || FEATURE_FLAGS_DEFAULTS.ptxEarnLiveApp.params?.manifest_id;

/**
 * Only the `ptxEarnSolStaking` flag tells Earn this host opens stake positions: a value in
 * the route state is dropped, whether it claims the capability or denies it.
 */
function withoutNativeStakePositionInput(
  routeState: Record<string, NonAccountString | undefined>,
): Record<string, NonAccountString | undefined> {
  return Object.fromEntries(
    Object.entries(routeState).filter(([key]) => key !== NATIVE_STAKE_POSITION_INPUT_KEY),
  );
}

const Earn = () => {
  const location = useLocation();
  const language = useSelector(languageSelector);
  const locale = useSelector(localeSelector);
  const fiatCurrency = useSelector(counterValueCurrencySelector);
  const devMode = useSelector(developerModeSelector);
  const earnFlag = useFeature("ptxEarnLiveApp");
  const earnManifestId = earnFlag?.enabled ? earnFlag.params?.manifest_id : DEFAULT_MANIFEST_ID;
  const earnUiVersion = useFeature("ptxEarnUi")?.params?.value ?? "v2";
  const localManifest = useLocalLiveAppManifest(earnManifestId);
  const remoteManifest = useRemoteLiveAppManifest(earnManifestId);
  const manifest = localManifest || remoteManifest;
  useEarnAppLifecycleMonitoring(manifest?.id);
  const themeType = useTheme().theme;
  const discreetMode = useDiscreetMode();
  const countryLocale = getParsedSystemDeviceLocale().region;
  const { shouldDisplayEarnUpselling, shouldDisplayEarnSimulator } =
    useWalletFeaturesConfig("desktop");

  const computedUiVersion = computeEarnUiVersion({
    baseUiVersion: earnUiVersion,
    shouldDisplayEarnUpselling,
    shouldDisplayEarnSimulator,
  });

  useDeepLinkListener();

  const stakePrograms = useVersionedStakePrograms();
  const { stakeProgramsParam, stakeCurrenciesParam } = useMemo(
    () => stakeProgramsToEarnParam(stakePrograms),
    [stakePrograms],
  );
  const ethDepositCohort = useMemo(
    () => getEthDepositScreenSetting(stakePrograms),
    [stakePrograms],
  );

  const swapToEarnFlag = useFeature("swapToEarn");
  const swapToEarnParam = useMemo(
    () =>
      swapToEarnFlag
        ? JSON.stringify({ enabled: swapToEarnFlag.enabled, params: swapToEarnFlag.params })
        : undefined,
    [swapToEarnFlag],
  );
  const stableSavingsFlag = useFeature("stableSavings");
  const stableSavingsParam = useMemo(
    () =>
      stableSavingsFlag
        ? JSON.stringify({
            enabled: stableSavingsFlag.enabled,
            params: stableSavingsFlag.params,
          })
        : undefined,
    [stableSavingsFlag],
  );
  const nativeStakePositionEnabled = useFeature("ptxEarnSolStaking")?.enabled ?? false;
  const { updateManifests } = useRemoteLiveAppContext();
  const deviceIntentSignEnabled = useDeviceIntentSignEnabled(manifest?.id ?? earnManifestId ?? "");

  const inputs = useMemo(() => {
    const routeState = withoutNativeStakePositionInput(
      (location.state as Record<string, NonAccountString | undefined> | null) ?? {},
    );
    const { customDappUrl, ...earnRouteParams } = routeState;

    const earnInitParams = {
      theme: themeType,
      lang: language,
      locale,
      countryLocale,
      currencyTicker: fiatCurrency.ticker,
      discreetMode: discreetMode ? "true" : "false",
      OS: "web",
      uiVersion: computedUiVersion,
      lw40enabled: "true",
      lldWalletApiDeviceIntentSignEnabled: deviceIntentSignEnabled ? "true" : "false",
      stakeProgramsParam: stakeProgramsParam ? JSON.stringify(stakeProgramsParam) : undefined,
      stakeCurrenciesParam: stakeCurrenciesParam ? JSON.stringify(stakeCurrenciesParam) : undefined,
      ethDepositCohort,
      swapToEarn: swapToEarnParam,
      stableSavings: stableSavingsParam,
      ...(nativeStakePositionEnabled && {
        [NATIVE_STAKE_POSITION_INPUT_KEY]: NATIVE_STAKE_POSITION_INPUT_VALUE,
      }),
    };

    return {
      ...earnInitParams,
      ...earnRouteParams,
      devMode,
      routerState: JSON.stringify(routeState),
      goToURL: customDappUrl ? buildEarnGoToURL(customDappUrl, earnInitParams) : undefined,
    };
  }, [
    location.state,
    themeType,
    language,
    locale,
    countryLocale,
    fiatCurrency.ticker,
    discreetMode,
    devMode,
    computedUiVersion,
    deviceIntentSignEnabled,
    stakeProgramsParam,
    stakeCurrenciesParam,
    ethDepositCohort,
    swapToEarnParam,
    stableSavingsParam,
    nativeStakePositionEnabled,
  ]);

  if (!manifest) {
    return <NetworkErrorScreen refresh={updateManifests} type="warning" />;
  }

  return (
    <Box grow style={{ overflow: "hidden" }} data-testid="earn-app-container">
      <WebPlatformPlayer
        config={{
          topBarConfig: {
            shouldDisplayName: false,
            shouldDisplayInfo: false,
            shouldDisplayClose: false,
            shouldDisplayNavigation: false,
          },
        }}
        manifest={manifest}
        inputs={inputs}
      />
    </Box>
  );
};

export default Earn;
