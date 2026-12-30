import { TrackScreen } from "@shared/analytics-react";
import { useFeature } from "@features/platform-feature-flags";
import { useIsFocused, useTheme } from "@react-navigation/native";
import BigNumber from "bignumber.js";
import invariant from "invariant";
import React, { ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { Trans, useTranslation } from "~/context/Locale";
import { StyleSheet, View } from "react-native";
import SafeAreaView from "~/components/SafeAreaView";
import { getAccountCurrency, getMainAccount } from "@ledgerhq/live-common/account/index";
import {
  getDeregistrationKind,
  getVoteDelegationEffect,
} from "@ledgerhq/live-common/families/cardano/drep";
import useBridgeTransaction from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import { formatCurrencyUnit, getCurrencyColor } from "@ledgerhq/live-common/currencies/index";
import type {
  CardanoAccount,
  CardanoDelegation,
  TransactionStatus,
  Transaction as CardanoTransaction,
} from "@ledgerhq/live-common/families/cardano/types";
import { Text, Box } from "@ledgerhq/native-ui";
import { AccountLike } from "@ledgerhq/types-live";
import Button from "~/components/Button";
import Circle from "~/components/Circle";
import CurrencyIcon from "~/components/CurrencyIcon";
import CurrencyUnitValue from "~/components/CurrencyUnitValue";
import LText from "~/components/LText";
import { ScreenName } from "~/const";
import { rgba } from "../../../colors";
import { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { CLAIM_PROPERTIES } from "../claimAnalytics";
import {
  COPY,
  getDeviceTrackingParams,
  getScreenTrackingProperties,
  getTrackingCategory,
} from "./deregistration";
import { CardanoUndelegationFlowParamList, type FlowKind } from "./types";
import TranslatedError from "~/components/TranslatedError";
import { useAccountUnit } from "LLM/hooks/useAccountUnit";
import GenericErrorBottomModal from "~/components/GenericErrorBottomModal";
import RetryButton from "~/components/RetryButton";
import CancelButton from "~/components/CancelButton";
import NotEnoughFundFeesAlert from "../../shared/StakingErrors/NotEnoughFundFeesAlert";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";
import { ErrorBanner } from "~/families/xrp/components/ErrorBanner";

type Props = StackNavigatorProps<
  CardanoUndelegationFlowParamList,
  ScreenName.CardanoUndelegationSummary
>;

const VOTE_DISCLOSURE_KEYS = {
  effective: "cardano.undelegation.voteEnds",
  unknown: "cardano.undelegation.voteMayEnd",
  notEffective: undefined,
} as const;

export default function UndelegationSummary({ navigation, route }: Props) {
  const { colors } = useTheme();
  const { account, parentAccount } = useAccountScreen(route);
  invariant(account, "account must be defined");
  const { kind = "undelegate", replaceUnknownVote } = route.params;
  const isClaim = kind === "claimRewards";

  const { cardanoResources } = account as CardanoAccount;
  const currentDelegation = cardanoResources.delegation;
  const mainAccount = getMainAccount(account, parentAccount);
  const bridge = useAccountBridge<CardanoTransaction>(account, undefined);

  const {
    transaction,
    status,
    bridgePending,
    bridgeError,
    setTransaction,
    account: checkedAccount,
    updateAccount,
    updateTransaction,
  } = useBridgeTransaction<CardanoTransaction>(bridge, () => {
    const tx = route.params.transaction;

    if (!tx) {
      const t = bridge.createTransaction(mainAccount);

      return {
        account,
        transaction: bridge.updateTransaction(t, {
          mode: isClaim ? "claimReward" : "undelegate",
        }),
      };
    }

    return { account, transaction: tx };
  });

  const isFocused = useIsFocused();
  useEffect(() => {
    if (!isFocused || checkedAccount === account) return;
    updateAccount(account);
    updateTransaction(tx => ({ ...tx, protocolParams: undefined }));
  }, [account, checkedAccount, isFocused, updateAccount, updateTransaction]);

  const hasNotEnoughtBalanceError =
    (bridgeError ?? status.errors.amount)?.name === "CardanoNotEnoughFunds";
  const displayError = bridgeError || hasNotEnoughtBalanceError ? undefined : status.errors.amount;
  const claimError = Object.values(status.errors)[0];
  const displayWarning = useMemo(() => {
    return status.warnings.feeTooHigh ? status.warnings.feeTooHigh : "";
  }, [status]);

  const currency = getAccountCurrency(account);
  const color = getCurrencyColor(currency);

  const onContinue = useCallback(async () => {
    if (!currentDelegation) return;
    navigation.navigate(ScreenName.CardanoUndelegationSelectDevice, {
      accountId: account.id,
      parentId: parentAccount?.id || undefined,
      kind,
      replaceUnknownVote,
      reviewed: {
        rewards: currentDelegation.rewards.toFixed(),
        poolId: currentDelegation.poolId,
        isVoteUnknown: !!status.warnings.voteDelegation,
      },
      transaction: transaction ?? undefined,
      status,
      ...getDeviceTrackingParams(kind),
    });
  }, [
    status,
    account,
    currentDelegation,
    kind,
    parentAccount,
    navigation,
    replaceUnknownVote,
    transaction,
  ]);

  const [bridgeErr, setBridgeErr] = useState(bridgeError);
  useEffect(() => setBridgeErr(bridgeError), [bridgeError]);

  const onBridgeErrorCancel = useCallback(() => {
    setBridgeErr(null);
    const parent = navigation.getParent();
    if (parent) parent.goBack();
  }, [navigation]);
  const onBridgeErrorRetry = useCallback(() => {
    setBridgeErr(null);
    if (!transaction) return;
    setTransaction(bridge.updateTransaction(transaction, {}));
  }, [setTransaction, bridge, transaction]);

  return (
    <SafeAreaView
      edges={["left", "right", "bottom"]}
      style={[styles.root, { backgroundColor: colors.background }]}
      testID="Cardano-Undelegation-Summary"
    >
      <TrackScreen
        category={isClaim ? getTrackingCategory(kind, false) : "DelegationFlow"}
        name="Summary"
        {...getScreenTrackingProperties(kind)}
      />

      <View style={styles.body}>
        <View style={styles.delegatingAccount}>
          <Circle size={64} bg={rgba(color, 0.2)}>
            <CurrencyIcon size={32} currency={currency} />
          </Circle>
          <AccountBalanceTag account={account} />
        </View>

        <View style={styles.summary}>
          <SummaryWords
            currentDelegation={currentDelegation}
            account={account as CardanoAccount}
            status={status}
            kind={kind}
          />
        </View>
      </View>
      <View style={styles.footer}>
        {isClaim && !bridgePending ? (
          <Box alignSelf="stretch">
            {claimError ? <ErrorBanner error={claimError} /> : null}
            {status.warnings.voteDelegation ? (
              <ErrorBanner appearance="warning" error={status.warnings.voteDelegation} />
            ) : null}
          </Box>
        ) : null}
        {!isClaim && displayError ? (
          <Box>
            <Text fontSize={13} color="red">
              <TranslatedError error={displayError} field="title" />
            </Text>
          </Box>
        ) : (
          <></>
        )}
        {displayWarning ? (
          <Box>
            <Text fontSize={13} color="orange">
              <TranslatedError error={displayWarning} field="title" />
            </Text>
          </Box>
        ) : (
          <></>
        )}
        {!isClaim && hasNotEnoughtBalanceError && <NotEnoughFundFeesAlert account={account} />}
        <Button
          event="SummaryContinue"
          eventProperties={isClaim ? CLAIM_PROPERTIES : undefined}
          type="primary"
          title={<Trans i18nKey="common.continue" />}
          containerStyle={styles.continueButton}
          onPress={onContinue}
          disabled={
            !currentDelegation ||
            bridgePending ||
            !!bridgeError ||
            Object.keys(status.errors).length > 0
          }
          pending={bridgePending}
          testID="delegation-undelegate-continue"
        />
      </View>
      {!hasNotEnoughtBalanceError && bridgeErr && (
        <GenericErrorBottomModal
          error={bridgeErr}
          onClose={onBridgeErrorRetry}
          footerButtons={
            <>
              <CancelButton containerStyle={styles.button} onPress={onBridgeErrorCancel} />
              <RetryButton
                containerStyle={[styles.button, styles.buttonRight]}
                onPress={onBridgeErrorRetry}
              />
            </>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: "column",
  },
  body: {
    flex: 1,
    paddingHorizontal: 16,
    justifyContent: "space-around",
  },
  poolCircle: {
    borderWidth: 1,
    borderStyle: "dashed",
  },
  delegatingAccount: {
    paddingTop: 26,
    alignItems: "center",
  },
  accountBalanceTag: {
    marginTop: 8,
    borderRadius: 4,
    padding: 4,
    alignItems: "center",
  },
  accountBalanceTagText: {
    fontSize: 11,
  },
  accountName: {
    maxWidth: 180,
  },
  summary: {
    alignItems: "center",
    marginVertical: 30,
  },
  footer: {
    flexDirection: "column",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 16,
  },
  continueButton: {
    alignSelf: "stretch",
    marginTop: 12,
  },
  // DataField
  summarySection: {
    flexDirection: "column",
    alignItems: "flex-start",
    width: "100%",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 5,
    width: "100%",
  },
  labelText: {
    paddingRight: 8,
    fontSize: 14,
    fontWeight: "500",
  },
  valueWrapper: {
    alignItems: "flex-end",
  },
  valueText: {
    fontSize: 14,
  },
  button: {
    flex: 1,
    marginHorizontal: 8,
  },
  buttonRight: {
    marginLeft: 8,
  },
});

function SummaryWords({
  account,
  currentDelegation,
  status,
  kind,
}: {
  account: CardanoAccount;
  currentDelegation?: CardanoDelegation;
  status: TransactionStatus;
  kind: FlowKind;
}) {
  const unit = useAccountUnit(account);
  const { t } = useTranslation();
  const { colors } = useTheme();
  const isVoteDelegationEnabled = useFeature("cardanoVoteDelegation")?.enabled === true;

  if (!currentDelegation) return null;
  const { rewards } = currentDelegation;
  // A claim deregisters nothing: it has no message and no deposit.
  const messageKey =
    kind === "claimRewards" ? undefined : COPY[getDeregistrationKind(account) ?? kind].messageKey;
  const depositRefundAmount = new BigNumber(currentDelegation.deposit);
  const voteDisclosureKey = isVoteDelegationEnabled
    ? VOTE_DISCLOSURE_KEYS[getVoteDelegationEffect(account)]
    : undefined;

  const formatConfig = {
    disableRounding: true,
    alwaysShowSign: false,
    showCode: true,
  };

  return (
    <>
      <View style={styles.summarySection}>
        {messageKey ? (
          <>
            <LText style={styles.labelText} color="smoke" testID="undelegation-message">
              {t(messageKey)}
            </LText>
            {voteDisclosureKey ? (
              <LText style={styles.labelText} color="smoke">
                {t(voteDisclosureKey)}
              </LText>
            ) : null}
            <View
              style={[
                {
                  borderBottomWidth: 1,
                  borderBottomColor: colors.lightFog,
                  width: "100%",
                  marginVertical: 10,
                },
              ]}
            />
          </>
        ) : null}
        <DataField
          label={t("cardano.delegation.networkFees")}
          Component={
            <LText numberOfLines={1} semiBold ellipsizeMode="middle" style={[styles.valueText]}>
              {formatCurrencyUnit(unit, new BigNumber(status.estimatedFees), formatConfig)}
            </LText>
          }
        />

        {messageKey ? (
          <DataField
            label={t("cardano.delegation.stakeKeyRegistrationDepositRefund")}
            Component={
              <LText numberOfLines={1} semiBold ellipsizeMode="middle" style={[styles.valueText]}>
                {formatCurrencyUnit(unit, depositRefundAmount, formatConfig)}
              </LText>
            }
          />
        ) : null}

        {rewards.gt(0) ? (
          <DataField
            label={t("cardano.undelegation.withdrawnRewards")}
            Component={
              <LText numberOfLines={1} semiBold ellipsizeMode="middle" style={[styles.valueText]}>
                {formatCurrencyUnit(unit, rewards, formatConfig)}
              </LText>
            }
          />
        ) : null}
      </View>
    </>
  );
}

const AccountBalanceTag = ({ account }: { account: AccountLike }) => {
  const unit = useAccountUnit(account);
  const { colors } = useTheme();
  return (
    <View style={[styles.accountBalanceTag, { backgroundColor: colors.border }]}>
      <Text
        fontWeight="semiBold"
        numberOfLines={1}
        style={styles.accountBalanceTagText}
        color="smoke"
      >
        <CurrencyUnitValue showCode unit={unit} value={account.balance} />
      </Text>
    </View>
  );
};

type FieldType = {
  label: ReactNode;
  Component: ReactNode;
};

function DataField({ label, Component }: FieldType) {
  return (
    <View style={styles.row}>
      <View>
        <LText numberOfLines={1} style={styles.labelText} color="smoke">
          {label}
        </LText>
      </View>

      <View style={styles.valueWrapper}>{Component}</View>
    </View>
  );
}
