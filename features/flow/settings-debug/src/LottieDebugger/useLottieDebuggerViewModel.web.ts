import { useCallback, useMemo, useState } from "react";
import { DEBUG_TEST_IDS } from "../components/DebugMenu/debugTestIds";
import { LOTTIE_ANIMATION_KEYS, type LottieAnimationKey } from "./lottieAnimationKeys";
import type {
  LottieDebuggerProps,
  LottieDebuggerViewProps,
  LottieTheme,
} from "./LottieDebugger.types";
import { useLottieDebuggerLabels } from "./useLottieDebuggerLabels";

const INITIAL_ANIMATION_KEY: LottieAnimationKey = "enterPinCode";
const PREVIEW_THEMES = ["light", "dark"] as const satisfies readonly LottieTheme[];

export function useLottieDebuggerViewModel<ModelId extends string, Animation>({
  deviceModels,
  initialDeviceModelId,
  getAnimation,
  AnimationPlayer,
  testID = DEBUG_TEST_IDS.lottie,
}: LottieDebuggerProps<ModelId, Animation>): LottieDebuggerViewProps<Animation> {
  const labels = useLottieDebuggerLabels();
  const [modelId, setModelId] = useState(initialDeviceModelId);
  const [animationKey, setAnimationKey] = useState(INITIAL_ANIMATION_KEY);

  const onSelectModel = useCallback(
    (value: string | null) => {
      const selected = deviceModels.find(({ id }) => id === value);
      if (selected) setModelId(selected.id);
    },
    [deviceModels],
  );

  const onSelectAnimation = useCallback((value: string | null) => {
    const selected = LOTTIE_ANIMATION_KEYS.find(key => key === value);
    if (selected) setAnimationKey(selected);
  }, []);

  const modelItems = useMemo(
    () => deviceModels.map(({ id, name }) => ({ value: id, label: name })),
    [deviceModels],
  );

  const animationItems = useMemo(
    () =>
      LOTTIE_ANIMATION_KEYS.map(key => {
        const animation = getAnimation(modelId, "light", key);
        const firstKeyWithSameAnimation = LOTTIE_ANIMATION_KEYS.find(
          other => getAnimation(modelId, "light", other) === animation,
        );
        const isDuplicate = firstKeyWithSameAnimation && firstKeyWithSameAnimation !== key;
        return {
          value: key,
          label: key,
          description: isDuplicate ? labels.sameAnimationAs(firstKeyWithSameAnimation) : undefined,
        };
      }),
    [getAnimation, modelId, labels],
  );

  const modelName = deviceModels.find(({ id }) => id === modelId)?.name ?? modelId;

  return {
    warning: labels.warning,
    modelSelect: {
      label: labels.deviceModel,
      items: modelItems,
      value: modelId,
      onSelect: onSelectModel,
      testID: `${testID}-model-select`,
    },
    animationSelect: {
      label: labels.animation,
      items: animationItems,
      value: animationKey,
      onSelect: onSelectAnimation,
      testID: `${testID}-animation-select`,
    },
    summary: labels.summary(animationKey, modelName),
    previews: PREVIEW_THEMES.map(theme => ({
      theme,
      title: labels.theme(theme),
      animation: getAnimation(modelId, theme, animationKey),
      testID: `${testID}-${theme}`,
    })),
    AnimationPlayer,
    testID,
  };
}
