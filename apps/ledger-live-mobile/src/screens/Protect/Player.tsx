import { TrackScreen } from "@shared/analytics-react";
import React, { useEffect, useMemo } from "react";
import { useLocalLiveAppManifest } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import {
  useRemoteLiveAppContext,
  useRemoteLiveAppManifest,
} from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { useTheme } from "styled-components/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Flex, InfiniteLoader } from "@ledgerhq/native-ui";
import { useOnboardingStatePolling } from "@ledgerhq/live-common/onboarding/hooks/useOnboardingStatePolling";
import { OnboardingStep } from "@ledgerhq/live-common/hw/extractOnboardingState";
import GenericErrorView from "~/components/GenericErrorView";
import { useLocale } from "~/context/Locale";
import WebRecoverPlayer from "~/components/WebRecoverPlayer";
import { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { RootComposite, StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { NavigatorName, ScreenName } from "~/const";
import { DeviceModelId } from "@ledgerhq/devices";
import { getCountryCodeFromLocale } from "@ledgerhq/live-common/locale/index";
import {
  counterValueCurrencySelector,
  knownDeviceModelIdsSelector,
  localeSelector,
} from "~/reducers/settings";
import { useSelector } from "~/context/hooks";
import useEnv from "@features/platform-env";

type RecoverPlayerScreen = ScreenName.Recover | ScreenName.DeviceOnboardingRecover;

export type Props = RootComposite<
  StackNavigatorProps<BaseNavigatorStackParamList, RecoverPlayerScreen>
>;

const appManifestNotFoundError = new Error("App not found"); // FIXME move this elsewhere.

const pollingPeriodMs = 1000;

export function RecoverPlayer({ navigation, route }: Props) {
  const { theme } = useTheme();
  const { platform: appId, device, fromOnboarding, ...params } = route.params || {};
  const localManifest = useLocalLiveAppManifest(appId);
  const remoteManifest = useRemoteLiveAppManifest(appId);
  const { state: remoteLiveAppState } = useRemoteLiveAppContext();
  const { locale } = useLocale();
  const devModeEnabled = useEnv("MANAGER_DEV_MODE").toString();

  const currencySettings = useSelector(counterValueCurrencySelector);
  const currency = currencySettings.ticker;
  const manifest = localManifest || remoteManifest;
  const knownDeviceModelIds = useSelector(knownDeviceModelIdsSelector);
  const hasConnectedNanoS = knownDeviceModelIds.nanoS;
  const userLocale = useSelector(localeSelector);
  const countryCode = useMemo(() => getCountryCodeFromLocale(userLocale), [userLocale]);
  const insets = useSafeAreaInsets();

  const { onboardingState } = useOnboardingStatePolling({
    device: device || null,
    pollingPeriodMs,
    // stop polling if not coming from the onboarding
    stopPolling: !fromOnboarding,
  });

  useEffect(() => {
    if (
      device &&
      fromOnboarding &&
      onboardingState &&
      onboardingState.currentOnboardingStep !== OnboardingStep.RecoverRestore
    ) {
      if (device.modelId === DeviceModelId.stax) {
        navigation.navigate(NavigatorName.BaseOnboarding, {
          screen: NavigatorName.SyncOnboarding,
          params: {
            screen: ScreenName.SyncOnboardingCompanion,
            params: {
              device,
            },
          },
        });
      } else {
        navigation.navigate(NavigatorName.BaseOnboarding, {
          screen: NavigatorName.Onboarding,
          params: {
            screen: ScreenName.OnboardingProtectFlow,
            params: {
              deviceModelId: device.modelId,
            },
          },
        });
      }
    }
  }, [device, fromOnboarding, navigation, onboardingState]);

  useEffect(() => {
    if (!manifest) navigation.setOptions({ headerShown: true });
  }, [manifest, navigation]);

  return manifest ? (
    <>
      <TrackScreen category="Platform" name="App" />
      <WebRecoverPlayer
        manifest={manifest}
        inputs={{
          devModeEnabled,
          theme,
          lang: locale,
          currency,
          deviceId: device?.deviceId,
          deviceModelId: device?.modelId,
          hasConnectedNanoS: hasConnectedNanoS.toString(),
          countryCode,
          ...params,
          safeAreaBottom: insets.bottom.toString(),
          safeAreaLeft: insets.left.toString(),
          safeAreaRight: insets.right.toString(),
        }}
      />
    </>
  ) : (
    <Flex testID="recover-player" flex={1} p={10} justifyContent="center" alignItems="center">
      {remoteLiveAppState.isLoading ? (
        <InfiniteLoader />
      ) : (
        <GenericErrorView error={appManifestNotFoundError} />
      )}
    </Flex>
  );
}
