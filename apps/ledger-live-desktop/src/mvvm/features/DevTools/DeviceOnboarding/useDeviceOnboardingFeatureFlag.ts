import { useCallback, useMemo } from "react";
import { useFeature } from "@features/platform-feature-flags";
import { featureFlagsOverridesSelector, flagRegistry, setOverride } from "@shared/feature-flags";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import type { DevToolsConfig } from "@devtools/shell";

type DeviceOnboardingToolProps = Extract<
  DevToolsConfig[number],
  { id: "device-onboarding" }
>["config"];

type FeatureFlag = NonNullable<DeviceOnboardingToolProps["featureFlag"]>;

// `atom` has no default: this one lets QA turn it on when Remote Config has none.
const defaultParams = {
  atom: { enabled: false, url: "" },
  ...flagRegistry.deviceOnboarding.parse(undefined).params,
};

export function useDeviceOnboardingFeatureFlag(): Pick<
  DeviceOnboardingToolProps,
  "featureFlag" | "setFeatureFlag" | "isFeatureFlagOverridden" | "resetFeatureFlag"
> {
  const feature = useFeature("deviceOnboarding");
  const isFeatureFlagOverridden = useSelector(
    state => featureFlagsOverridesSelector(state).deviceOnboarding !== undefined,
  );
  const dispatch = useDispatch();

  const featureFlag = useMemo<FeatureFlag | undefined>(
    () =>
      feature
        ? { enabled: feature.enabled, params: { ...defaultParams, ...feature.params } }
        : undefined,
    [feature],
  );

  const setFeatureFlag = useCallback(
    ({ enabled, params }: FeatureFlag) => {
      dispatch(
        setOverride({
          key: "deviceOnboarding",
          value: {
            enabled,
            params: { ...defaultParams, ...feature?.params, ...params },
          },
        }),
      );
    },
    [dispatch, feature?.params],
  );

  const resetFeatureFlag = useCallback(() => {
    dispatch(setOverride({ key: "deviceOnboarding", value: undefined }));
  }, [dispatch]);

  return useMemo(
    () => ({ featureFlag, setFeatureFlag, isFeatureFlagOverridden, resetFeatureFlag }),
    [featureFlag, isFeatureFlagOverridden, resetFeatureFlag, setFeatureFlag],
  );
}
