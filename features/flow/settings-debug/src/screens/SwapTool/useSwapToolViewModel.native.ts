import { useCallback, useMemo } from "react";
import { useSwapToolLabels } from "../../copy/useSwapToolLabels";
import type { SwapToolProps } from "./SwapTool.types";

const PROVIDERS = [
  { id: "changelly", name: "Changelly" },
  { id: "cic", name: "CIC" },
] as const;

export function useSwapToolViewModel({
  disabledProviders,
  onDisabledProvidersChange,
}: SwapToolProps) {
  const { disableProvider } = useSwapToolLabels();

  const providers = useMemo(
    () =>
      PROVIDERS.map(({ id, name }) => ({
        id,
        label: disableProvider(name),
        isDisabled: disabledProviders.includes(id),
      })),
    [disableProvider, disabledProviders],
  );

  const onToggleProvider = useCallback(
    (id: string) =>
      onDisabledProvidersChange(
        disabledProviders.includes(id)
          ? disabledProviders.filter(provider => provider !== id)
          : [...disabledProviders, id],
      ),
    [disabledProviders, onDisabledProvidersChange],
  );

  return { providers, onToggleProvider };
}
