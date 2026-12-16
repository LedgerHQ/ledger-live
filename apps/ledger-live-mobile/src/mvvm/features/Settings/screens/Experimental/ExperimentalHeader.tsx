import React, { useMemo } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import Animated from "react-native-reanimated";
import { Trans } from "~/context/Locale";
import { useTheme } from "@react-navigation/native";
import LText from "~/components/LText";
import ExperimentalIcon from "~/icons/Experimental";
import { useIsNewSettingsEnabled } from "@features/flow-settings";
import {
  ExperimentalHeader as LumenExperimentalHeader,
  useExperimentalHeaderViewModel,
} from "LLM/features/Settings/components/ExperimentalHeader";

function ExperimentalHeader() {
  const isNewSettingsEnabled = useIsNewSettingsEnabled();
  return isNewSettingsEnabled ? <LumenExperimentalHeader /> : <LegacyExperimentalHeader />;
}

function LegacyExperimentalHeader() {
  const {
    isMock,
    isExperimental,
    areFeatureFlagsOverridden,
    top,
    containerHeight,
    opacityStyle,
    heightStyle,
    onPressMock,
    onPressExperimental,
    onPressFlags,
  } = useExperimentalHeaderViewModel();
  const { colors } = useTheme();

  const containerBaseStyle = useMemo(
    () => [styles.container, { backgroundColor: colors.lightLiveBg }],
    [colors.lightLiveBg],
  );
  const rootStyle = useMemo(
    () => [styles.root, { backgroundColor: colors.lightLiveBg }],
    [colors.lightLiveBg],
  );

  if (isMock) {
    return (
      <View style={[rootStyle, { height: containerHeight }]}>
        <View style={[containerBaseStyle, { top }]}>
          <TouchableOpacity onPress={onPressMock}>
            <LText bold style={styles.label}>
              MOCK
            </LText>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <Animated.View style={[rootStyle, heightStyle]}>
      <Animated.View style={[containerBaseStyle, { top }, opacityStyle]}>
        {isExperimental && (
          <>
            <ExperimentalIcon size={16} color={colors.live} />
            <TouchableOpacity onPress={onPressExperimental}>
              <LText bold style={styles.label} py={4}>
                <Trans i18nKey="settings.experimental.title" />
              </LText>
            </TouchableOpacity>
          </>
        )}

        {areFeatureFlagsOverridden && (
          <View style={styles.flags}>
            <TouchableOpacity onPress={onPressFlags}>
              <LText bold style={styles.label}>
                <Trans i18nKey="settings.debug.bannerTitle" />
              </LText>
            </TouchableOpacity>
          </View>
        )}
      </Animated.View>
    </Animated.View>
  );
}

export default ExperimentalHeader;

const styles = StyleSheet.create({
  root: { overflow: "visible" },
  container: {
    height: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  flags: { paddingHorizontal: 12 },
  label: { marginLeft: 8, fontSize: 12 },
});
