import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { LegacyRectButton } from "react-native-gesture-handler";
import LText from "~/components/LText";

type Props = FieldWrapperProps & {
  title: string;
  value?: string | React.ReactNode;
  headerRight?: React.ReactNode;
  testID?: string;
};
export default function Section({
  title,
  value,
  testID,
  children = (
    <LText style={styles.value} semiBold selectable testID={testID}>
      {value}
    </LText>
  ),
  headerRight,
  onPress,
  style,
}: Props) {
  return (
    <SectionWrapper onPress={onPress} style={style}>
      <View style={styles.titleWrapper}>
        <LText style={styles.title} color="grey">
          {title}
        </LText>
        {headerRight}
      </View>

      {children}
    </SectionWrapper>
  );
}
type FieldWrapperProps = {
  onPress?: () => void;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

function SectionWrapper({ onPress, children, style }: FieldWrapperProps) {
  if (!onPress) {
    return <View style={[styles.wrapper, style]}>{children}</View>;
  }

  return (
    <LegacyRectButton style={styles.wrapper} onPress={onPress}>
      {children}
    </LegacyRectButton>
  );
}

export const styles = StyleSheet.create({
  wrapper: {
    padding: 16,
  },
  titleWrapper: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  title: {
    fontSize: 14,
    marginRight: 8,
  },
  value: {},
});
