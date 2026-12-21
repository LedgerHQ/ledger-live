import React from "react";
import { KeyboardAvoidingView, KeyboardAvoidingViewProps } from "react-native";
import Config from "react-native-config";
import { HeaderHeightContext } from "@react-navigation/elements";
import {
  HEIGHT as ExperimentalHeaderHeight,
  useIsExperimentalHeaderVisible,
} from "LLM/features/Settings/components/ExperimentalHeader";

type Props = {
  style?: KeyboardAvoidingViewProps["style"];
  children: React.ReactNode;
  behavior?: KeyboardAvoidingViewProps["behavior"];
};

const KeyboardView = React.memo<Props>(
  ({
    style = {
      flex: 1,
    },
    children,
    behavior,
  }: Props) => {
    const isExperimental = useIsExperimentalHeaderVisible();
    const headerHeight = React.useContext(HeaderHeightContext) ?? 0;
    const experimentalHeaderHeight = isExperimental || Config.DETOX ? ExperimentalHeaderHeight : 0;

    const behaviorProp = behavior ?? "height";

    return (
      <KeyboardAvoidingView
        style={[style]}
        keyboardVerticalOffset={headerHeight + experimentalHeaderHeight}
        behavior={behaviorProp}
        enabled
      >
        {children}
      </KeyboardAvoidingView>
    );
  },
);
export default KeyboardView;
