import { TrackScreen } from "@shared/analytics-react";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import useBridgeTransaction from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import { getIcpMinNeuronStake } from "@ledgerhq/live-common/families/internet_computer/tuning";
import type {
  ICPAccount,
  Transaction,
} from "@ledgerhq/live-common/families/internet_computer/types";
import { Flex, Text } from "@ledgerhq/native-ui";
import BigNumber from "bignumber.js";
import invariant from "invariant";
import React, { useCallback, useContext } from "react";
import { KeyboardAvoidingView, ScrollView } from "react-native";
import { HeaderHeightContext } from "@react-navigation/elements";
import CurrencyUnitValue from "~/components/CurrencyUnitValue";
import SafeAreaView from "~/components/SafeAreaView";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import AmountInput from "~/screens/SendFunds/AmountInput";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";
import { useAccountUnit } from "LLM/hooks/useAccountUnit";
import { toBigNumber } from "../amounts";
import { ActionFooterButton, ActionFooterNotices } from "../components/ActionFooter";
import { useMaxSpendable } from "../useMaxSpendable";
import type { InternetComputerStakingFlowParamList } from "./types";

type Props = StackNavigatorProps<
  InternetComputerStakingFlowParamList,
  ScreenName.InternetComputerStakingAmount
>;

/**
 * How much to lock into the new neuron. There is no recipient step: prepareTransaction derives the
 * neuron's governance subaccount, and the nonce it stores there doubles as the transfer memo.
 */
export default function StakingAmount({ navigation, route }: Props) {
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const { t } = useTranslation();
  const { account } = useAccountScreen(route);
  invariant(account?.type === "Account", "internet_computer account required");

  const icpAccount = account as ICPAccount;
  const unit = useAccountUnit(icpAccount);
  const bridge = useAccountBridge<Transaction>(icpAccount);
  const minNeuronStake = getIcpMinNeuronStake(icpAccount.currency);

  const { transaction, updateTransaction, status, bridgePending } =
    useBridgeTransaction<Transaction>(bridge, () => ({
      account: icpAccount,
      transaction: route.params.transaction,
    }));

  const maxSpendable = useMaxSpendable(bridge, icpAccount, transaction);

  const onChange = useCallback(
    (amount: BigNumber) => updateTransaction(tx => ({ ...tx, amount })),
    [updateTransaction],
  );

  const onContinue = useCallback(
    () =>
      navigation.navigate(ScreenName.InternetComputerStakingSelectDevice, {
        ...route.params,
        accountId: icpAccount.id,
        transaction: transaction as Transaction,
        status,
      }),
    [icpAccount.id, navigation, route.params, status, transaction],
  );

  const amount = transaction?.amount ?? new BigNumber(0);
  const pristineField = amount.eq(0) ? "amount" : undefined;

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} isFlex>
      <TrackScreen
        category="Staking ICP Flow"
        name="Amount"
        flow="stake"
        action="create_neuron"
        currency={icpAccount.currency.id}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        keyboardVerticalOffset={headerHeight}
      >
        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          testID="icp-staking-amount-form"
        >
          <Flex p={6} style={{ gap: 16 }}>
            <AmountInput
              account={icpAccount}
              onChange={onChange}
              value={amount}
              error={amount.gt(0) ? status.errors.amount : null}
              testID="icp-staking-amount-input"
            />
            <Flex flexDirection="row" justifyContent="space-between">
              <Text variant="small" color="neutral.c70">
                {t("internetComputer.stakingFlow.amount.minimum")}
              </Text>
              <Text variant="small" fontWeight="semiBold" color="neutral.c70">
                <CurrencyUnitValue
                  disableRounding
                  showCode
                  unit={unit}
                  value={toBigNumber(minNeuronStake)}
                />
              </Text>
            </Flex>
            <Flex flexDirection="row" justifyContent="space-between">
              <Text variant="small" color="neutral.c70">
                {t("send.amount.available")}
              </Text>
              {maxSpendable ? (
                <Text variant="small" fontWeight="semiBold" color="neutral.c70">
                  {/* Unrounded, like every bound in these flows: at six significant digits a max of
                    12.34567891 ICP displays as 12.3457, and typing back the figure shown is then
                    rejected for exceeding the balance. */}
                  <CurrencyUnitValue disableRounding showCode unit={unit} value={maxSpendable} />
                </Text>
              ) : null}
            </Flex>
            <ActionFooterNotices
              status={status}
              bridgePending={bridgePending}
              pristineField={pristineField}
            />
          </Flex>
        </ScrollView>
        <Flex p={6}>
          <ActionFooterButton
            status={status}
            bridgePending={bridgePending}
            onContinue={onContinue}
            canContinue={amount.gt(0)}
          />
        </Flex>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
