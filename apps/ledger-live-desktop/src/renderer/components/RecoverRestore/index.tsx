import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useFeature } from "@features/platform-feature-flags";
import { useUnseededDeviceOnboardingEntryRoute } from "LLD/features/DeviceOnboarding/entry";
import { useSelector } from "LLD/hooks/redux";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, type Location } from "react-router";
import { Flex, Text } from "@ledgerhq/react-ui";
import { CantOpenDevice } from "@ledgerhq/hw-transport/errors";
import { DeviceManagementKitTransport } from "@ledgerhq/live-dmk-desktop";
import { DeviceAlreadySetup } from "@ledgerhq/live-common/errors";
import { withV3StyleProvider } from "~/renderer/styles/StyleProviderV3";
import { getCurrentDevice } from "~/renderer/reducers/devices";
import OnboardingNavHeader from "../Onboarding/OnboardingNavHeader";
import { DeviceModelId } from "@ledgerhq/devices";
import { OnboardingContext } from "../Onboarding";
import { OnboardingUseCase } from "../Onboarding/OnboardingUseCase";
import { ScreenId } from "../Onboarding/Screens/Tutorial";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import { getVersion } from "@ledgerhq/live-common/device/use-cases/getVersionUseCase";
import { first } from "rxjs/operators";
import { defer } from "rxjs";
import { extractOnboardingState } from "@ledgerhq/live-common/hw/extractOnboardingState";
import { renderError } from "../DeviceAction/rendering";
import { useLocalizedUrl } from "~/renderer/hooks/useLocalizedUrls";
import { urls } from "~/config/urls";
import { isDeviceNotOnboardedError } from "../DeviceAction/utils";
import connectDeviceImage from "~/renderer/images/connect-device.svg";
import Image from "../Image";

const RecoverRestore = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location: Location<{ deviceId?: string } | null> = useLocation();
  const restoreDeviceId = location.state?.deviceId;
  const recoverFF = useFeature("protectServicesDesktop");
  const unseededRoute = useUnseededDeviceOnboardingEntryRoute();
  const currentDevice = useSelector(state => {
    const current = getCurrentDevice(state);
    if (!restoreDeviceId || current?.deviceId === "" || current?.deviceId === restoreDeviceId) {
      return current;
    }
    return state.devices.devices.find(device => device.deviceId === restoreDeviceId) ?? current;
  });
  const [result, setResult] = useState<
    { device: Device; isOnboarded: boolean } | { device: Device; error: Error }
  >();
  const state = result?.device === currentDevice ? result : undefined;
  const { setDeviceModelId } = useContext(OnboardingContext);
  const buyNew = useLocalizedUrl(urls.buyNew);
  const recoverDiscoverPath = useMemo(() => {
    return `/recover/${recoverFF?.params?.protectId}?redirectTo=disclaimerRestore`;
  }, [recoverFF?.params?.protectId]);

  useEffect(() => {
    if (!currentDevice || state) return;
    const device = currentDevice;
    const deviceId = device.deviceId || restoreDeviceId || "";
    const request = withDevice(deviceId)(transport =>
      defer(async () => {
        if (restoreDeviceId && transport instanceof DeviceManagementKitTransport) {
          const connected = transport.dmk.getConnectedDevice({ sessionId: transport.sessionId });
          if (connected.id !== deviceId) throw new CantOpenDevice();
        }
        const firmware = await getVersion(transport);
        return extractOnboardingState(firmware.flags).isOnboarded;
      }),
    );
    const subscription = request.pipe(first()).subscribe({
      next: isOnboarded => setResult({ device, isOnboarded }),
      error: (error: Error) =>
        setResult(
          isDeviceNotOnboardedError(error) ? { device, isOnboarded: false } : { device, error },
        ),
    });
    return () => subscription.unsubscribe();
  }, [currentDevice, restoreDeviceId, state]);

  useEffect(() => {
    if (currentDevice && state && "isOnboarded" in state && !state.isOnboarded) {
      if (unseededRoute) {
        if (restoreDeviceId) navigate(-1);
        else navigate(unseededRoute, { replace: true });
        return;
      }
      switch (currentDevice.modelId) {
        case DeviceModelId.nanoX:
        case DeviceModelId.nanoSP:
          setDeviceModelId(currentDevice.modelId);
          navigate(`/onboarding/${OnboardingUseCase.recover}/${ScreenId.pairMyNano}`, {
            state: {
              fromRecover: true,
            },
          });
          break;
        case DeviceModelId.stax:
          navigate(`/onboarding/sync/${currentDevice.modelId}`, {
            state: { fromRecover: true },
          });
          break;
        default:
          break;
      }
    }
  }, [currentDevice, navigate, restoreDeviceId, setDeviceModelId, state, unseededRoute]);

  const onRetry = useCallback(() => setResult(undefined), []);

  if (state && "error" in state) {
    return renderError({
      t,
      error: state.error,
      device: currentDevice,
      onRetry,
    });
  }

  if (state?.isOnboarded) {
    return (
      <Flex width="100%" height="100%" position="relative">
        <Flex position="relative" height="100%" width="100%" flexDirection="column">
          <OnboardingNavHeader onClickPrevious={() => navigate(recoverDiscoverPath)} />
          {renderError({
            t,
            error: new DeviceAlreadySetup("", { device: currentDevice?.modelId ?? "device" }),
            buyLedger: buyNew,
          })}
        </Flex>
      </Flex>
    );
  }

  return (
    <Flex width="100%" height="100%" position="relative">
      <Flex position="relative" height="100%" width="100%" flexDirection="column">
        <OnboardingNavHeader onClickPrevious={() => navigate("/onboarding/select-device")} />
        <Flex flex={1} alignItems="center" justifyContent="center" flexDirection="column">
          <Image resource={connectDeviceImage} alt="connect your device" />
          <Text
            variant="h3Inter"
            color="neutral.c100"
            mt={16}
            data-testid="recover-restore-connect-text"
          >
            {t("recoverRestore.title")}
          </Text>
        </Flex>
      </Flex>
    </Flex>
  );
};

export default withV3StyleProvider(RecoverRestore);
