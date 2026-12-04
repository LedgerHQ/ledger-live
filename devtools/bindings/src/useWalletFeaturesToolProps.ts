import { useCallback, useMemo } from "react";
import { useDispatch } from "react-redux";
import type { DevToolsConfig } from "@devtools/registry";
import { useFeature } from "@features/platform-feature-flags";
import { setOverride } from "@shared/feature-flags";

type WalletFeaturesToolProps = Extract<DevToolsConfig[number], { id: "wallet-features" }>["config"];

export type WalletFeaturesToolActions = WalletFeaturesToolProps["actions"];

export type WalletFeaturesFlagId = "lwdWallet40" | "lwmWallet40";

type ParamKey = "lazyOnboarding" | "brazePlacement" | "earnUpselling" | "earnSimulator";

interface ParamDefinition {
  readonly key: ParamKey;
  readonly label: string;
}

const PARAMS_BY_FLAG: Record<WalletFeaturesFlagId, readonly ParamDefinition[]> = {
  lwdWallet40: [
    { key: "brazePlacement", label: "Braze Placement" },
    { key: "earnUpselling", label: "Earn Upselling" },
    { key: "earnSimulator", label: "Earn Simulator" },
  ],
  lwmWallet40: [
    { key: "lazyOnboarding", label: "Lazy Onboarding" },
    { key: "brazePlacement", label: "Braze Placement (ContentBanner)" },
    { key: "earnUpselling", label: "Earn Upselling" },
    { key: "earnSimulator", label: "Earn Simulator" },
  ],
};

const NO_ACTIONS: WalletFeaturesToolActions = [];

const isParamKey = (definitions: readonly ParamDefinition[], key: string): key is ParamKey =>
  definitions.some(definition => definition.key === key);

export function useWalletFeaturesToolProps(
  flagId: WalletFeaturesFlagId,
  actions: WalletFeaturesToolActions = NO_ACTIONS,
): WalletFeaturesToolProps {
  const dispatch = useDispatch();
  const feature = useFeature(flagId);
  const enabled = !!feature?.enabled;
  const paramValues = feature?.params;
  const definitions = PARAMS_BY_FLAG[flagId];

  const setEnabled = useCallback(
    (nextEnabled: boolean) =>
      dispatch(setOverride({ key: flagId, value: { ...feature, enabled: nextEnabled } })),
    [dispatch, flagId, feature],
  );

  const setParam = useCallback(
    (key: string, nextEnabled: boolean) => {
      if (!isParamKey(definitions, key)) return;
      dispatch(
        setOverride({
          key: flagId,
          value: { ...feature, enabled, params: { ...paramValues, [key]: nextEnabled } },
        }),
      );
    },
    [dispatch, flagId, feature, enabled, paramValues, definitions],
  );

  const setAll = useCallback(
    (nextEnabled: boolean) => {
      const params = Object.fromEntries(definitions.map(({ key }) => [key, nextEnabled] as const));
      dispatch(
        setOverride({
          key: flagId,
          value: { ...feature, enabled: nextEnabled, params: { ...paramValues, ...params } },
        }),
      );
    },
    [dispatch, flagId, feature, paramValues, definitions],
  );

  const params = useMemo(
    () =>
      definitions.map(({ key, label }) => ({
        key,
        label,
        enabled: paramValues?.[key] === true,
      })),
    [definitions, paramValues],
  );

  return useMemo(
    () => ({
      flag: { label: flagId, enabled, setEnabled, value: feature },
      params,
      setParam,
      setAll,
      actions,
    }),
    [flagId, enabled, setEnabled, feature, params, setParam, setAll, actions],
  );
}
