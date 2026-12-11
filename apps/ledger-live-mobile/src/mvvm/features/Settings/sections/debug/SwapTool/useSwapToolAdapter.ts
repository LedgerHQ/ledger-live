import { useCallback, useEffect, useState } from "react";
import Config from "react-native-config";
import type { SwapToolProps } from "@features/flow-settings-debug/native";

function parseProviders(value: string | undefined): readonly string[] {
  return (value ?? "").split(",").filter(Boolean);
}

export function useSwapToolAdapter(): SwapToolProps {
  const [disabledProviders, setDisabledProviders] = useState(() =>
    parseProviders(Config.SWAP_DISABLED_PROVIDERS),
  );

  useEffect(() => {
    Config.SWAP_DISABLED_PROVIDERS = disabledProviders.join(",");
  }, [disabledProviders]);

  const onDisabledProvidersChange = useCallback(
    (providers: readonly string[]) => setDisabledProviders(providers),
    [],
  );

  return { disabledProviders, onDisabledProvidersChange };
}
