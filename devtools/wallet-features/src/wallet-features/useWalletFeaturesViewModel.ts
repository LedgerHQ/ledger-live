import { useCallback, useMemo, useState } from "react";
import type { WalletFeaturesParamRow, WalletFeaturesToolProps } from "../types";

export function useWalletFeaturesViewModel({ flag, params }: WalletFeaturesToolProps) {
  const [isJsonShown, setIsJsonShown] = useState(false);
  const toggleJson = useCallback(() => setIsJsonShown(shown => !shown), []);

  const isAllEnabled = flag.enabled && params.every(param => param.enabled);
  const json = useMemo(() => JSON.stringify(flag.value, null, 2), [flag.value]);

  const rows = useMemo<WalletFeaturesParamRow[]>(
    () =>
      params.map(param => ({
        key: param.key,
        label: param.label,
        isOn: flag.enabled && param.enabled,
        isLocked: !flag.enabled,
      })),
    [flag.enabled, params],
  );

  return {
    rows,
    canEnableAll: !isAllEnabled,
    canDisableAll: flag.enabled,
    isJsonShown,
    toggleJson,
    json,
  };
}
