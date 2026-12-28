import type { NonAccountString } from "@ledgerhq/types-live";
import { TrackScreen } from "@shared/analytics-react";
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
import { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { useLocalLiveAppManifest } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import { Flex } from "@ledgerhq/native-ui";
import InfiniteLoader from "~/components/InfiniteLoader";
import React, { Fragment, memo, useMemo } from "react";
import { Platform, View } from "react-native";
import { useSelector } from "~/context/hooks";
import { useTheme } from "styled-components/native";
import GenericErrorView from "~/components/GenericErrorView";
import { EarnLiveAppNavigatorParamList } from "~/components/RootNavigator/types/EarnLiveAppNavigator";
import { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import TabBarSafeAreaView from "~/components/TabBar/TabBarSafeAreaView";
import { ScreenName } from "~/const";
import { getCountryLocale } from "~/helpers/getStakeLabelLocaleBased";
import { useSettings } from "~/hooks";
import useEnv from "@features/platform-env";
import { counterValueCurrencySelector, discreetModeSelector } from "~/reducers/settings";
import { EarnWebview } from "./EarnWebview";
import { useVersionedStakePrograms } from "LLM/hooks/useStake/useVersionedStakePrograms";
import { EarnV2Webview } from "./EarnV2Webview";
import { shouldDisplayEarnBackgroundCanvas } from "~/components/RootNavigator/getEarnScreenOptions";
import { buildEarnGoToURL } from "./buildEarnGoToURL";
import { useEarnAppLifecycleMonitoring } from "~/analytics/useEarnAppLifecycleMonitoring";

export type Props = StackNavigatorProps<EarnLiveAppNavigatorParamList, ScreenName.Earn>;

const appManifestNotFoundError = new Error("Earn App not found");

const DEFAULT_MANIFEST_ID =
  process.env.DEFAULT_EARN_MANIFEST_ID || FEATURE_FLAGS_DEFAULTS.ptxEarnLiveApp.params?.manifest_id;

/** Persists across remounts (e.g. Strict Mode in dev) to avoid loader flicker when provider rehydrates. */
let lastKnownManifest: LiveAppManifest | undefined;

/**
 * Tells the live app this host opens stake positions. Only the flag grants it: a value from the
 * route or a deeplink is dropped, whether it claims the capability or denies it.
 */
function withNativeStakePositionInput(
  params: Record<string, NonAccountString | undefined>,
  isEnabled: boolean,
): Record<string, NonAccountString | undefined> {
  const granted = Object.fromEntries(
    Object.entries(params).filter(([key]) => key !== NATIVE_STAKE_POSITION_INPUT_KEY),
  );
  return isEnabled
    ? { ...granted, [NATIVE_STAKE_POSITION_INPUT_KEY]: NATIVE_STAKE_POSITION_INPUT_VALUE }
    : granted;
}

export const EarnScreen = memo(Earn);

function Earn({ route }: Props) {
  const { theme } = useTheme();
  const { language } = useSettings();
  const { ticker: currencyTicker } = useSelector(counterValueCurrencySelector);
  const discreet = useSelector(discreetModeSelector);
  const devMode = useEnv("MANAGER_DEV_MODE").toString();
  const { platform: appId, ...params } = route.params || {};
  const searchParams = useMemo(
    () => (route.path ? new URL("ledgerlive://" + route.path).searchParams : new URLSearchParams()),
    [route.path],
  );
  const hideMainNavigator = useMemo(
    () => ["deposit", "withdraw", "simulate"].includes(params?.intent ?? ""),
    [params],
  );

  const earnFlag = useFeature("ptxEarnLiveApp");
  const earnManifestId = earnFlag?.enabled ? earnFlag.params?.manifest_id : DEFAULT_MANIFEST_ID;
  const { isEnabled: isLwm40Enabled } = useWalletFeaturesConfig("mobile");
  const localManifest: LiveAppManifest | undefined = useLocalLiveAppManifest(earnManifestId);
  const remoteManifest: LiveAppManifest | undefined = useRemoteLiveAppManifest(earnManifestId);
  const { state: remoteLiveAppState } = useRemoteLiveAppContext();

  const manifest: LiveAppManifest | undefined = !localManifest ? remoteManifest : localManifest;

  if (manifest) {
    lastKnownManifest = manifest;
  }
  const webviewManifest = isLwm40Enabled ? (manifest ?? lastKnownManifest) : manifest;
  useEarnAppLifecycleMonitoring(webviewManifest?.id);

  const countryLocale = getCountryLocale();

  const stakePrograms = useVersionedStakePrograms();
  const { stakeProgramsParam } = useMemo(
    () => stakeProgramsToEarnParam(stakePrograms),
    [stakePrograms],
  );
  const stakeCurrenciesParam = useMemo(() => stakePrograms?.params?.list, [stakePrograms]);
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
  const deviceIntentSignEnabled = useFeature("llmWalletApiDeviceIntentSign")?.enabled ?? false;
  const nativeStakePositionEnabled = useFeature("ptxEarnSolStaking")?.enabled ?? false;

  const shouldDisplayBackgroundCanvas = useMemo(
    () => shouldDisplayEarnBackgroundCanvas(params?.intent, swapToEarnFlag?.enabled ?? false),
    [swapToEarnFlag, params?.intent],
  );

  if (!remoteLiveAppState.isLoading && !manifest) {
    console.error(appManifestNotFoundError);
  }
  const Container = hideMainNavigator ? Fragment : TabBarSafeAreaView;

  const webviewInputs = useMemo(() => {
    const { customDappURL, customDappUrl, ...restParams } = params;
    const dappUrl = customDappURL ?? customDappUrl;

    // @ts-expect-error FIXME LIVE-44810 string types harness
    const baseInitParams: Record<string, NonAccountString | undefined> = {
      theme,
      lang: language,
      locale: language,
      countryLocale,
      currencyTicker,
      devMode,
      discreetMode: discreet ? "true" : "false",
      stakeProgramsParam: stakeProgramsParam ? JSON.stringify(stakeProgramsParam) : undefined,
      stakeCurrenciesParam: stakeCurrenciesParam?.length
        ? JSON.stringify(stakeCurrenciesParam)
        : undefined,
      swapToEarn: swapToEarnParam,
      stableSavings: stableSavingsParam,
      OS: Platform.OS,
      ethDepositCohort,
      uiVersion: "v1",
      ...restParams,
      ...Object.fromEntries(searchParams.entries()),
      llmWalletApiDeviceIntentSignEnabled: deviceIntentSignEnabled ? "true" : "false",
    };
    const earnInitParams = withNativeStakePositionInput(baseInitParams, nativeStakePositionEnabled);

    return {
      ...earnInitParams,
      goToURL: dappUrl ? buildEarnGoToURL(dappUrl, earnInitParams) : undefined,
    };
  }, [
    theme,
    language,
    countryLocale,
    currencyTicker,
    devMode,
    discreet,
    stakeProgramsParam,
    stakeCurrenciesParam,
    ethDepositCohort,
    swapToEarnParam,
    stableSavingsParam,
    deviceIntentSignEnabled,
    nativeStakePositionEnabled,
    params,
    searchParams,
  ]);

  /** V2: single shell (background + content). Use lastKnownManifest whenever manifest is missing so remount (e.g. dev Strict Mode) keeps showing webview instead of loader. */
  if (isLwm40Enabled) {
    if (!webviewManifest && !remoteLiveAppState.isLoading && remoteLiveAppState.error) {
      lastKnownManifest = undefined;
    }
    return (
      <EarnV2Webview
        manifest={webviewManifest}
        inputs={webviewInputs}
        isLwm40Enabled={isLwm40Enabled}
        hideMainNavigator={hideMainNavigator}
        appManifestNotFoundError={appManifestNotFoundError}
        shouldDisplayBackgroundCanvas={shouldDisplayBackgroundCanvas}
      />
    );
  }
  /** V1: no background */
  if (manifest) {
    return (
      <View testID="earn-screen" style={{ flex: 1 }}>
        <Container>
          <TrackScreen category="EarnDashboard" name="Earn" />
          <EarnWebview manifest={manifest} inputs={webviewInputs} />
        </Container>
      </View>
    );
  }

  /** V1: no manifest yet, loader or error without background */
  return (
    <Flex flex={1} p={10} justifyContent="center" alignItems="center">
      {remoteLiveAppState.isLoading ? (
        <InfiniteLoader />
      ) : (
        <GenericErrorView error={appManifestNotFoundError} />
      )}
    </Flex>
  );
}
