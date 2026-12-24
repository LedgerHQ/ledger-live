import type { AnyAccountId } from "@ledgerhq/types-live";
import { TrackScreen } from "@shared/analytics-react";
import React, { useCallback } from "react";
import { StyleSheet } from "react-native";
import SafeAreaView from "~/components/SafeAreaView";
import { useTheme } from "@react-navigation/native";
import { Transaction } from "@ledgerhq/live-common/generated/types";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import ValidateError from "~/components/ValidateError";

type Props = {
  navigation: NativeStackNavigationProp<Record<string, object | undefined>>;
  route: {
    params: RouteParams;
  };
};
type RouteParams = {
  accountId: AnyAccountId;
  deviceId: string;
  transaction: Transaction;
  error: Error;
};
export default function ValidationError({ navigation, route }: Props) {
  const { colors } = useTheme();
  const onClose = useCallback(() => {
    navigation.getParent<NativeStackNavigationProp<Record<string, object | undefined>>>().pop();
  }, [navigation]);
  const retry = useCallback(() => {
    navigation.goBack();
  }, [navigation]);
  return (
    <SafeAreaView
      edges={["top", "left", "right", "bottom"]}
      style={[
        styles.root,
        {
          backgroundColor: colors.background,
        },
      ]}
    >
      <TrackScreen
        category="BondFlow"
        name="ValidationError"
        flow="stake"
        action="bond"
        currency="dot"
      />
      <ValidateError error={route.params.error} onRetry={retry} onClose={onClose} />
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
