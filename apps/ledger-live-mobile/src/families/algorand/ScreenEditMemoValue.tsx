import React, { useCallback, useState } from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import SafeAreaView from "~/components/SafeAreaView";
import { useTranslation } from "~/context/Locale";
import i18next from "~/i18n/instance";
import { algorandMemoPatch } from "@ledgerhq/live-common/bridge/descriptor/send/memo";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import type { Transaction as AlgorandTransaction } from "@ledgerhq/live-common/families/algorand/types";
import { useTheme } from "@react-navigation/native";
import KeyboardView from "~/components/KeyboardView";
import Button from "~/components/Button";
import { ScreenName } from "~/const";
import TextInput from "~/components/FocusedTextInput";
import type { BaseComposite, StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { SendFundsNavigatorStackParamList } from "~/components/RootNavigator/types/SendFundsNavigator";
import { popToScreen } from "~/helpers/navigationHelpers";

type Props = BaseComposite<
  StackNavigatorProps<SendFundsNavigatorStackParamList, ScreenName.AlgorandEditMemo>
>;

function AlgorandEditMemo({ navigation, route }: Props) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [memo, setMemo] = useState(route.params.transaction.memoValue ?? undefined);
  const account = route.params.account;
  const bridge = useAccountBridge<AlgorandTransaction>(account);
  const onValidateText = useCallback(() => {
    const { transaction } = route.params;
    popToScreen(navigation, ScreenName.SendSummary, {
      accountId: account.id,
      transaction: bridge.updateTransaction(transaction, algorandMemoPatch(memo)),
      currentNavigation: ScreenName.SendSummary,
      nextNavigation: ScreenName.SendSelectDevice,
    });
  }, [navigation, route.params, account, bridge, memo]);
  return (
    <SafeAreaView style={styles.root}>
      <KeyboardView
        style={[
          styles.body,
          {
            backgroundColor: colors.background,
          },
        ]}
      >
        <ScrollView contentContainerStyle={styles.root} keyboardShouldPersistTaps="always">
          <TextInput
            allowFontScaling={false}
            autoFocus
            style={[
              styles.textInputAS,
              {
                color: colors.darkBlue,
              },
            ]}
            defaultValue={memo}
            keyboardType="default"
            returnKeyType="done"
            onChangeText={setMemo}
            onSubmitEditing={onValidateText}
          />

          <View style={styles.flex}>
            <Button
              event="AlgorandEditMemoContinue"
              type="primary"
              title={t("send.summary.validateMemo")}
              onPress={onValidateText}
              containerStyle={styles.buttonContainer}
            />
          </View>
        </ScrollView>
      </KeyboardView>
    </SafeAreaView>
  );
}

const options = {
  title: i18next.t("send.summary.memo.title"),
  headerLeft: undefined,
  headerRight: () => null,
};
export { AlgorandEditMemo as component, options };
const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  body: {
    flexDirection: "column",
    flex: 1,
  },
  textInputAS: {
    padding: 16,
    fontSize: 30,
  },
  buttonContainer: {
    marginHorizontal: 16,
  },
  flex: {
    flex: 1,
    flexDirection: "column",
    justifyContent: "flex-end",
    paddingBottom: 16,
  },
});
