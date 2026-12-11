import React, { useCallback } from "react";
import { getDeviceModel } from "@ledgerhq/devices";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { LottieToolAnimation, LottieToolProps } from "@features/flow-settings-debug/native";
import Animation from "~/components/Animation";
import { getAnimationKeysForDeviceModelId, getDeviceAnimation } from "~/helpers/getDeviceAnimation";
import {
  getOnboardingDeviceAnimation,
  getAnimationKeysForDeviceModelId as getOnboardingAnimationKeys,
} from "../../../../../../screens/Onboarding/shared/infoPagesData";

const DEVICE_MODEL_IDS = [
  DeviceModelId.nanoS,
  DeviceModelId.nanoSP,
  DeviceModelId.nanoX,
  DeviceModelId.stax,
  DeviceModelId.europa,
  DeviceModelId.apex,
] as const;

const DEVICE_MODELS = DEVICE_MODEL_IDS.map(id => ({ id, name: getDeviceModel(id).productName }));

function toDeviceModelId(modelId: string) {
  return DEVICE_MODEL_IDS.find(id => id === modelId) ?? DEVICE_MODEL_IDS[0];
}

function getAnimationKeys(modelId: string): readonly string[] {
  const deviceModelId = toDeviceModelId(modelId);
  return [
    ...new Set([
      ...getAnimationKeysForDeviceModelId(deviceModelId),
      ...getOnboardingAnimationKeys(deviceModelId),
    ]),
  ];
}

function getSource({ modelId, animationKey, theme }: LottieToolAnimation) {
  const deviceModelId = toDeviceModelId(modelId);
  const deviceKey = getAnimationKeysForDeviceModelId(deviceModelId).find(
    key => key === animationKey,
  );
  if (deviceKey) return getDeviceAnimation({ modelId: deviceModelId, key: deviceKey, theme });
  const onboardingKey = getOnboardingAnimationKeys(deviceModelId).find(key => key === animationKey);
  return onboardingKey
    ? getOnboardingDeviceAnimation({ modelId: deviceModelId, key: onboardingKey, theme })
    : null;
}

export function useLottieToolAdapter(): LottieToolProps {
  const renderAnimation = useCallback((animation: LottieToolAnimation) => {
    const source = getSource(animation);
    const { modelId, animationKey, theme } = animation;
    return source ? (
      <Animation key={`${modelId}_${animationKey}_${theme}`} source={source} />
    ) : null;
  }, []);

  return {
    deviceModels: DEVICE_MODELS,
    initialDeviceModelId: DeviceModelId.nanoS,
    getAnimationKeys,
    renderAnimation,
  };
}
