import { useCallback, useEffect, useMemo } from "react";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useIsNewSettingsEnabled } from "@features/flow-settings";
import { unlockDeveloperTools } from "~/actions/settings";
import { useDispatch } from "~/context/hooks";
import { enabledExperimentalFeatures } from "~/experimental";
import { useExperimentalHeaderState } from "./useExperimentalHeaderState";
import { getExperimentalSection } from "./experimentalSection";
import { rejections } from "~/logic/debugReject";
import { NavigatorName, ScreenName } from "~/const";
import type { BaseNavigation } from "~/components/RootNavigator/types/helpers";

export const HEIGHT = 30;
const PADDING = 8;
const ROW_HEIGHT = HEIGHT + PADDING;
const ANIMATION_CONFIG = { duration: 200 };
const CLOSED_STATE = 0;
const OPENED_STATE = 1;

export function useExperimentalHeaderViewModel() {
  const dispatch = useDispatch();
  const navigation = useNavigation<BaseNavigation>();
  const { top } = useSafeAreaInsets();
  const isNewSettingsEnabled = useIsNewSettingsEnabled();
  const { isExperimental, areFeatureFlagsOverridden, isMock, isVisible } =
    useExperimentalHeaderState();

  const openState = useSharedValue(isVisible ? OPENED_STATE : CLOSED_STATE);

  useEffect(() => {
    openState.value = withTiming(isVisible ? OPENED_STATE : CLOSED_STATE, ANIMATION_CONFIG);
  }, [isVisible, openState]);

  const opacityStyle = useAnimatedStyle(() => ({ opacity: openState.value }), [openState]);
  const heightStyle = useAnimatedStyle(
    () => ({
      height: interpolate(
        openState.value,
        [CLOSED_STATE, OPENED_STATE],
        [0, ROW_HEIGHT + top],
        Extrapolation.CLAMP,
      ),
    }),
    [openState, top],
  );

  const onPressMock = useCallback(() => rejections.next(), []);
  const onPressExperimental = useCallback(() => {
    if (isNewSettingsEnabled) {
      dispatch(unlockDeveloperTools());
    }
    navigation.navigate(NavigatorName.Base, {
      screen: NavigatorName.Settings,
      params: isNewSettingsEnabled
        ? {
            screen: ScreenName.SettingsSection,
            params: { section: getExperimentalSection(enabledExperimentalFeatures()) },
          }
        : { screen: ScreenName.ExperimentalSettings },
    });
  }, [dispatch, navigation, isNewSettingsEnabled]);
  const onPressFlags = useCallback(() => {
    navigation.navigate(NavigatorName.Base, {
      screen: NavigatorName.Settings,
      params: { screen: ScreenName.DebugFeatureFlags },
    });
  }, [navigation]);

  const containerHeight = useMemo(() => ROW_HEIGHT + top, [top]);

  return {
    isMock,
    isExperimental,
    areFeatureFlagsOverridden,
    isVisible,
    top,
    rowHeight: ROW_HEIGHT,
    containerHeight,
    opacityStyle,
    heightStyle,
    onPressMock,
    onPressExperimental,
    onPressFlags,
  };
}
