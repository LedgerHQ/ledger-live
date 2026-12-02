import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { getDeviceModel } from "@ledgerhq/devices";
import { getDeviceAnimation } from "~/renderer/components/DeviceAction/animations";
import { COPY } from "./copy";
import {
  DEFAULT_LOTTIE_ANIMATION_KEY,
  DEFAULT_LOTTIE_DEVICE_MODEL_ID,
  LOTTIE_ANIMATION_KEYS,
  LOTTIE_DEVICE_MODEL_IDS,
  type LottieAnimationKey,
  type LottieDeviceModelId,
} from "./const";

export function useLottieDebuggerViewModel() {
  const navigate = useNavigate();
  const [modelId, setModelId] = useState<LottieDeviceModelId>(DEFAULT_LOTTIE_DEVICE_MODEL_ID);
  const [animationKey, setAnimationKey] = useState<LottieAnimationKey>(
    DEFAULT_LOTTIE_ANIMATION_KEY,
  );

  const onBack = useCallback(() => navigate(-1), [navigate]);

  const onSelectModel = useCallback((value: string | null) => {
    const selected = LOTTIE_DEVICE_MODEL_IDS.find(id => id === value);
    if (selected) setModelId(selected);
  }, []);

  const onSelectAnimationKey = useCallback((value: string | null) => {
    const selected = LOTTIE_ANIMATION_KEYS.find(key => key === value);
    if (selected) setAnimationKey(selected);
  }, []);

  const modelItems = useMemo(
    () => LOTTIE_DEVICE_MODEL_IDS.map(id => ({ value: id, label: getDeviceModel(id).productName })),
    [],
  );

  const animationItems = useMemo(
    () =>
      LOTTIE_ANIMATION_KEYS.map(key => {
        const animation = getDeviceAnimation(modelId, "light", key);
        const firstWithSameAnimation = LOTTIE_ANIMATION_KEYS.find(
          other => getDeviceAnimation(modelId, "light", other) === animation,
        );
        return {
          value: key,
          label: key,
          description:
            firstWithSameAnimation && firstWithSameAnimation !== key
              ? COPY.sameAnimationAs(firstWithSameAnimation)
              : undefined,
        };
      }),
    [modelId],
  );

  const lightAnimation = useMemo(
    () => getDeviceAnimation(modelId, "light", animationKey),
    [modelId, animationKey],
  );
  const darkAnimation = useMemo(
    () => getDeviceAnimation(modelId, "dark", animationKey),
    [modelId, animationKey],
  );

  return {
    summary: COPY.summary(animationKey, getDeviceModel(modelId).productName),
    modelItems,
    animationItems,
    modelId,
    animationKey,
    lightAnimation,
    darkAnimation,
    onSelectModel,
    onSelectAnimationKey,
    onBack,
  };
}

export type LottieDebuggerViewProps = ReturnType<typeof useLottieDebuggerViewModel>;
