import { TrackScreen } from "@shared/analytics-react";
import React from "react";
import { StyleSheet } from "react-native";
import { Flex, Icons, rgba, Text } from "@ledgerhq/native-ui";
import { useTranslation } from "~/context/Locale";
import SafeAreaView from "~/components/SafeAreaView";
import Circle from "~/components/Circle";
import CloseWithConfirmation from "LLM/components/CloseWithConfirmation";
import VerticalGradientBackground from "../../components/VerticalGradientBackground";
import AddFundsButton from "../../components/AddFundsButton";
import useAddAccountWarningViewModel, { type Props } from "./useAddAccountWarningViewModel";
import AnimatedAccountItem from "../../components/AccountsListView/components/AnimatedAccountItem";
import { AnalyticPages } from "LLM/hooks/useAnalytics/enums";

type ViewProps = ReturnType<typeof useAddAccountWarningViewModel>;

const View = ({
  space,
  statusColor,
  emptyAccount,
  emptyAccountName,
  cannotAddMessage,
  cannotAddReason,
  currency,
  goToAccounts,
  handleOnCloseWarningScreen,
  addAccountFlow,
}: ViewProps) => {
  const { t } = useTranslation();

  return (
    <SafeAreaView edges={["left", "right", "bottom", "top"]} isFlex>
      {emptyAccount || cannotAddReason ? (
        <TrackScreen
          category="Cant add a new account"
          reason={cannotAddReason}
          addAccountFlow={addAccountFlow}
        />
      ) : null}
      <VerticalGradientBackground stopColor={statusColor} />
      <Flex alignItems="center" pt={space[10]}>
        <Circle size={24} bg={rgba(statusColor, 0.05)} style={styles.iconWrapper}>
          <Icons.WarningFill size="L" color={statusColor} />
        </Circle>
        <Text style={styles.title} testID="add-account-warning">
          {emptyAccount
            ? t("addAccounts.addAccountsWarning.cantCreateAccount.title", {
                accountName: emptyAccountName,
              })
            : t("addAccounts.addAccountsWarning.noAccountToCreate.title", {
                currency: currency?.name,
              })}
        </Text>
        <Text style={styles.desc} variant="bodyLineHeight" color="neutral.c70">
          {emptyAccount
            ? t("addAccounts.addAccountsWarning.cantCreateAccount.body", {
                accountName: emptyAccountName,
              })
            : cannotAddMessage}
        </Text>
      </Flex>
      <Flex flex={1} px={space[6]} flexDirection="row" justifyContent="center">
        {emptyAccount ? (
          <AnimatedAccountItem item={emptyAccount} onPress={goToAccounts(emptyAccount.id)}>
            <Icons.ChevronRight color="neutral.c100" />
          </AnimatedAccountItem>
        ) : null}
      </Flex>
      <Flex px={6} rowGap={6}>
        {emptyAccount ? (
          <AddFundsButton
            accounts={[emptyAccount]}
            currency={currency}
            sourceScreenName={AnalyticPages.AddAccountWarning}
            addAccountFlow={addAccountFlow}
          />
        ) : null}
        <CloseWithConfirmation
          showButton
          buttonText={t("addAccounts.addAccountsSuccess.ctaClose")}
          onClose={handleOnCloseWarningScreen}
        />
      </Flex>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  title: {
    marginTop: 16,
    marginHorizontal: 32,
    fontSize: 24,
    textAlign: "center",
    fontWeight: 600,
    fontStyle: "normal",
    lineHeight: 32.4,
    letterSpacing: 0.75,
  },
  desc: {
    marginTop: 16,
    marginBottom: 32,
    marginHorizontal: 32,
    textAlign: "center",
    fontSize: 14,
    lineHeight: 24,
  },
  iconWrapper: {
    height: 72,
    width: 72,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
  },
});

const AddAccountsWarning: React.FC<Props> = props => (
  <View {...useAddAccountWarningViewModel(props)} />
);

export default AddAccountsWarning;
