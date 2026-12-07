import { useCallback, useState } from "react";
import { nextDeveloperUnlockTapState } from "../../logic/developerUnlockTaps";

type SettingsHomeTitleViewModelInput = Readonly<{ onUnlockDeveloperTools: () => void }>;

export type SettingsHomeTitleViewModel = Readonly<{ onPress: () => void }>;

export function useSettingsHomeTitleViewModel({
  onUnlockDeveloperTools,
}: SettingsHomeTitleViewModelInput): SettingsHomeTitleViewModel {
  const [taps, setTaps] = useState(0);

  const onPress = useCallback(() => {
    const next = nextDeveloperUnlockTapState(taps);
    setTaps(next.count);
    if (next.unlocked) onUnlockDeveloperTools();
  }, [taps, onUnlockDeveloperTools]);

  return { onPress };
}
