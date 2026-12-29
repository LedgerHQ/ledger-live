import React, { useCallback, useEffect, useState } from "react";
import i18next from "~/i18n/instance";
import { Platform, StyleSheet, Keyboard } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector, useDispatch } from "~/context/hooks";
import { useTranslation } from "~/context/Locale";
import { Box } from "@ledgerhq/native-ui";
import TextInput from "~/components/TextInput";
import Button from "~/components/wrappedUi/Button";
import { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { ScreenName } from "~/const";
import { AddAccountsNavigatorParamList } from "~/components/RootNavigator/types/AddAccountsNavigator";
import { AccountSettingsNavigatorParamList } from "~/components/RootNavigator/types/AccountSettingsNavigator";
import {
  accountNameWithDefaultSelector,
  setAccountName as setAccountNameStore,
  walletSelector,
} from "~/reducers/wallet";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";
import invariant from "invariant";
import { updateAccount } from "~/actions/accounts";
import { useTheme } from "styled-components/native";
import { getFontStyle } from "~/components/LText";
import KeyboardView from "~/components/KeyboardView";

export const MAX_ACCOUNT_NAME_LENGHT = 50;

type NavigationProps =
  | StackNavigatorProps<AddAccountsNavigatorParamList, ScreenName.EditAccountName>
  | StackNavigatorProps<AccountSettingsNavigatorParamList, ScreenName.EditAccountName>;

const EditAccountName = ({ navigation, route }: NavigationProps) => {
  const { account } = useAccountScreen(route);

  const { colors } = useTheme();
  const { t } = useTranslation();
  const mainAccount = account?.type === "Account" ? account : undefined;
  const { draftName, onDraftNameChange } = route.params ?? {};
  invariant(mainAccount || onDraftNameChange, "account is required");

  const dispatch = useDispatch();
  const walletState = useSelector(walletSelector);

  const [accountName, setAccountName] = useState(
    () =>
      draftName ?? (mainAccount ? accountNameWithDefaultSelector(walletState, mainAccount) : ""),
  );

  const onChangeText = useCallback((name: string) => {
    setAccountName(name);
  }, []);

  const onNameEndEditing = useCallback(() => {
    const cleanAccountName = accountName.trim();
    if (!cleanAccountName.length) return;

    const { onAccountNameChange, account: accountFromAdd } = route.params ?? {};
    const isImportingAccounts = !!accountFromAdd;

    if (onDraftNameChange) {
      onDraftNameChange(cleanAccountName);
    } else if (isImportingAccounts) {
      onAccountNameChange?.(cleanAccountName, accountFromAdd);
    } else if (mainAccount) {
      dispatch(updateAccount(mainAccount));
      dispatch(setAccountNameStore(mainAccount.id, cleanAccountName));
    }

    navigation.goBack();
  }, [accountName, route.params, onDraftNameChange, navigation, dispatch, mainAccount]);

  useEffect(() => {
    if (Platform.OS !== "ios") return;

    const unsubscribe = navigation.addListener("beforeRemove", () => {
      Keyboard.dismiss();
    });

    return unsubscribe;
  }, [navigation]);

  const isApplyDisabled = !accountName.trim();

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background.main }]}>
      <KeyboardView behavior="height">
        <Box px={6} flex={1}>
          <TextInput
            autoFocus
            value={accountName}
            defaultValue={accountName}
            returnKeyType="done"
            maxLength={MAX_ACCOUNT_NAME_LENGHT}
            onChangeText={onChangeText}
            onSubmitEditing={onNameEndEditing}
            clearButtonMode="while-editing"
            placeholder={i18next.t("account.settings.accountName.placeholder")}
            testID="account-rename-text-input"
          />
        </Box>
        <Button
          event="EditAccountNameApply"
          type="main"
          onPress={onNameEndEditing}
          disabled={isApplyDisabled}
          m={6}
          testID="account-rename-apply"
        >
          {t("common.apply")}
        </Button>
      </KeyboardView>
    </SafeAreaView>
  );
};

export default EditAccountName;

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  body: {
    flexDirection: "column",
    flex: 1,
  },
  textInputAS: {
    padding: 16,
    fontSize: 20,
    ...getFontStyle({ semiBold: true }),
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
