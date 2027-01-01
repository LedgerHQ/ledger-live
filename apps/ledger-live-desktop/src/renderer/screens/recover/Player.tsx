import React, { useCallback, useEffect, useMemo } from "react";
import { returnToDeviceSetup } from "./returnToDeviceSetup";
import { useSelector } from "LLD/hooks/redux";
import { useNavigate, useLocation, useParams, type Location } from "react-router";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { UnseededFunnel } from "@features/flow-device-onboarding";
import type { FirmwareCheck } from "@features/platform-device-onboarding";
import { useRemoteLiveAppManifest } from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { useOnboardingStatePolling } from "@ledgerhq/live-common/onboarding/hooks/useOnboardingStatePolling";
import { OnboardingStep } from "@ledgerhq/live-common/hw/extractOnboardingState";
import {
  counterValueCurrencySelector,
  developerModeSelector,
  devicesModelListSelector,
  languageSelector,
  localeSelector,
} from "~/renderer/reducers/settings";
import WebRecoverPlayer from "~/renderer/components/WebRecoverPlayer";
import { Spinner } from "@ledgerhq/lumen-ui-react";
import useTheme from "~/renderer/hooks/useTheme";
import { getCurrentDevice } from "~/renderer/reducers/devices";
import styled from "styled-components";
import { useFeature } from "@features/platform-feature-flags";
import { useLocalLiveAppManifest } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import { SeedOriginType } from "@ledgerhq/types-live";
import { DeviceModelId } from "@ledgerhq/devices";
import { getCountryCodeFromLocale } from "@ledgerhq/live-common/locale/index";

const pollingPeriodMs = 1000;

export type RecoverComponentParams = {
  appId: string;
};

export type RecoverState = {
  fromOnboarding?: boolean;
  deviceOnboardingLocation?: Location;
  newSeedCompletion?: Readonly<{
    syncClosed?: boolean;
    wasReadOnlyAtEntry: boolean;
    funnel: UnseededFunnel | null;
    firmwareKind: FirmwareCheck["kind"] | null;
  }>;
  setupDevice?: Device;
  deviceId?: string;
  restoreDeviceModelId?: DeviceModelId;
  seedConfiguration?: SeedOriginType;
  /** Bumped on repeated same-URL Recover deeplinks so the webview remounts with a fresh load. */
  recoverDeeplinkAt?: string;
};

const FullscreenWrapper = styled.div`
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 20;
  background-color: ${p => p.theme.colors.background.default};
`;

const LoaderContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
`;

export default function RecoverPlayer() {
  const params = useParams<RecoverComponentParams>();
  const { search, state }: Location<RecoverState | null> = useLocation();
  const navigate = useNavigate();
  const queryParams = useMemo(() => Object.fromEntries(new URLSearchParams(search)), [search]);
  const locale = useSelector(languageSelector);
  const userLocale = useSelector(localeSelector);
  const devicesModelList = useSelector(devicesModelListSelector);
  const currencySettings = useSelector(counterValueCurrencySelector);
  const hasConnectedNanoS = useMemo(
    () => devicesModelList.includes(DeviceModelId.nanoS),
    [devicesModelList],
  );
  const countryCode = useMemo(() => getCountryCodeFromLocale(userLocale), [userLocale]);
  const localManifest = useLocalLiveAppManifest(params.appId || "");
  const remoteManifest = useRemoteLiveAppManifest(params.appId || "");
  const manifest = localManifest || remoteManifest;
  const theme = useTheme().theme;
  const onClose = useCallback(() => {
    if (!returnToDeviceSetup(navigate, state)) navigate(-1);
  }, [navigate, state]);
  const recoverConfig = useFeature("protectServicesDesktop");

  const availableOnDesktop = recoverConfig?.enabled && recoverConfig?.params?.availableOnDesktop;
  const currency = currencySettings.ticker;

  const currentDevice = useSelector(getCurrentDevice);
  const device = state?.setupDevice ?? currentDevice;
  const devModeEnabled = useSelector(developerModeSelector);

  const { onboardingState } = useOnboardingStatePolling({
    device: device || null,
    pollingPeriodMs,
    // stop polling if not coming from the onboarding
    stopPolling: !(state?.fromOnboarding || queryParams.fromOnboarding),
  });

  useEffect(() => {
    if (
      onboardingState &&
      onboardingState.currentOnboardingStep !== OnboardingStep.RecoverRestore
    ) {
      onClose();
    }
  }, [onClose, onboardingState]);

  const inputs = useMemo(
    () => ({
      theme,
      lang: locale,
      availableOnDesktop,
      deviceId: state?.deviceId,
      deviceModelId: device?.modelId,
      devModeEnabled,
      currency,
      hasConnectedNanoS,
      countryCode,
      ...params,
      ...queryParams,
      ...(state?.restoreDeviceModelId && {
        deviceId: state.deviceId,
        deviceModelId: state.restoreDeviceModelId,
      }),
    }),
    /**
     * deviceModelId is purposely ignored from dependencies.
     *
     * This is to ensure the WebRecoverPlayer is not reloaded given the user disconnects their cable.
     */
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [
      theme,
      locale,
      availableOnDesktop,
      state?.deviceId,
      state?.restoreDeviceModelId,
      currency,
      hasConnectedNanoS,
      countryCode,
      params,
      queryParams,
    ],
  );

  return (
    <FullscreenWrapper>
      {manifest ? (
        <WebRecoverPlayer
          key={`${manifest.id}-${search}-${state?.recoverDeeplinkAt ?? ""}`}
          manifest={manifest}
          inputs={inputs}
          onClose={onClose}
        />
      ) : (
        <LoaderContainer>
          <Spinner size={48} />
        </LoaderContainer>
      )}
    </FullscreenWrapper>
  );
}
