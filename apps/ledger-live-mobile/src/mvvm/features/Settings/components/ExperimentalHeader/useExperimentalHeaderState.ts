import Config from "react-native-config";
import { useIsNewSettingsEnabled } from "@features/flow-settings";
import { useHasLocallyOverriddenFeatureFlags } from "@features/platform-feature-flags";
import { featureFlagsBannerVisibleSelector } from "@shared/feature-flags";
import { useSelector } from "~/context/hooks";
import { useExperimental } from "~/experimental";
import { hideExperimentalHeaderSelector } from "~/reducers/settings";

export function useExperimentalHeaderState() {
  const isExperimental = useExperimental();
  const hasLocallyOverriddenFlags = useHasLocallyOverriddenFeatureFlags();
  const featureFlagsBannerVisible = useSelector(featureFlagsBannerVisibleSelector);
  const isNewSettingsEnabled = useIsNewSettingsEnabled();
  const isHidden = useSelector(hideExperimentalHeaderSelector) && isNewSettingsEnabled;
  const isMock = !!Config.MOCK;
  const areFeatureFlagsOverridden = featureFlagsBannerVisible && hasLocallyOverriddenFlags;
  const isVisible = !isHidden && (isMock || isExperimental || areFeatureFlagsOverridden);
  return { isExperimental, areFeatureFlagsOverridden, isMock: isMock && !isHidden, isVisible };
}

export function useIsExperimentalHeaderVisible(): boolean {
  return useExperimentalHeaderState().isVisible;
}
