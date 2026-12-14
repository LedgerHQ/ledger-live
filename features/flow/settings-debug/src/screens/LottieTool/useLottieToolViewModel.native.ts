import { useCallback, useMemo, useState } from "react";
import { useLottieToolLabels } from "../../copy/useLottieToolLabels";
import type { LottieToolProps, LottieToolTheme } from "./LottieTool.types";

const PREVIEW_THEMES = ["light", "dark"] as const satisfies readonly LottieToolTheme[];

export function useLottieToolViewModel({
  deviceModels,
  initialDeviceModelId,
  getAnimationKeys,
  renderAnimation,
}: LottieToolProps) {
  const { showing, ...labels } = useLottieToolLabels();
  const [modelId, setModelId] = useState(initialDeviceModelId);
  const [selectedKey, setSelectedKey] = useState(() => getAnimationKeys(initialDeviceModelId)[0]);

  const animationKeys = useMemo(() => getAnimationKeys(modelId), [getAnimationKeys, modelId]);
  const animationKey = selectedKey && animationKeys.includes(selectedKey) ? selectedKey : "";
  const selectedIndex = animationKeys.indexOf(animationKey);

  const onSelectModel = useCallback(
    (value: string) => {
      const nextKeys = getAnimationKeys(value);
      setModelId(value);
      setSelectedKey(previous =>
        previous && nextKeys.includes(previous) ? previous : nextKeys[0],
      );
    },
    [getAnimationKeys],
  );

  const onSelectAnimation = useCallback((value: string) => setSelectedKey(value), []);
  const onPrevious = useCallback(
    () => setSelectedKey(animationKeys[Math.max(selectedIndex - 1, 0)]),
    [animationKeys, selectedIndex],
  );
  const onNext = useCallback(
    () => setSelectedKey(animationKeys[Math.min(selectedIndex + 1, animationKeys.length - 1)]),
    [animationKeys, selectedIndex],
  );

  return {
    previous: labels.previous,
    next: labels.next,
    modelRow: {
      title: labels.deviceModel,
      trailing: {
        type: "select" as const,
        value: modelId,
        options: deviceModels.map(({ id, name }) => ({ value: id, label: name })),
        onSelectOption: onSelectModel,
      },
    },
    animationRow: {
      title: labels.animationKey,
      description: animationKey ? showing(animationKey) : undefined,
      trailing: {
        type: "select" as const,
        value: animationKey,
        options: animationKeys.map(key => ({ value: key, label: key })),
        onSelectOption: onSelectAnimation,
      },
    },
    previews: PREVIEW_THEMES.map(theme => ({
      theme,
      title: labels[theme],
      animation: animationKey ? renderAnimation({ modelId, animationKey, theme }) : null,
    })),
    isFirst: selectedIndex <= 0,
    isLast: selectedIndex >= animationKeys.length - 1,
    onPrevious,
    onNext,
  };
}
