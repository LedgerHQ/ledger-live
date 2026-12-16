import { getAccountCurrency } from "@ledgerhq/live-common/account/index";
import React, { memo, useCallback } from "react";
import { LegacyRectButton, Gesture, GestureDetector } from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import { TokenAccount, Account } from "@ledgerhq/types-live";
import { useSelector } from "~/context/hooks";
import { createStructuredSelector } from "~/context/selectors";
import { connect } from "react-redux";
import { Box, Flex, Text } from "@ledgerhq/native-ui";
import CurrencyUnitValue from "./CurrencyUnitValue";
import CounterValue from "./CounterValue";
import CurrencyIcon from "./CurrencyIcon";
import { accountSelector } from "~/reducers/accounts";
import { selectedTimeRangeSelector } from "~/reducers/settings";
import { useBalanceHistoryWithCountervalue } from "~/hooks/portfolio";
import Delta from "./Delta";
import { useAccountName } from "~/reducers/wallet";
import { useAccountUnit } from "LLM/hooks/useAccountUnit";
import { Box as LumenBox, Tag } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "~/context/Locale";
import { getAssetTagI18nKey } from "LLM/utils/familyAccountSlots";

type Props = {
  account: TokenAccount;
  parentAccount?: Account;
  onSubAccountPress: (subAccount: TokenAccount) => void;
  onSubAccountLongPress: (tokenAccount: TokenAccount, account?: Account) => void;
  useCounterValue?: boolean;
  testID: string;
};

const placeholderProps = {
  width: 40,
  containerHeight: 20,
};

function SubAccountRow({
  account,
  parentAccount,
  onSubAccountPress,
  onSubAccountLongPress,
  useCounterValue,
  testID,
}: Props) {
  const { t } = useTranslation();
  const currency = getAccountCurrency(account);
  const name = useAccountName(account);
  const tagKey = getAssetTagI18nKey(account, parentAccount);
  const unit = useAccountUnit(account);
  const range = useSelector(selectedTimeRangeSelector);
  const { countervalueChange, cryptoChange } = useBalanceHistoryWithCountervalue({
    account,
    range,
  });
  const valueChange = useCounterValue ? countervalueChange : cryptoChange;

  const handleLongPress = useCallback(() => {
    if (account.type === "TokenAccount") {
      onSubAccountLongPress(account, parentAccount);
    }
  }, [account, parentAccount, onSubAccountLongPress]);

  const longPressGesture = Gesture.LongPress()
    .minDuration(600)
    .onStart(() => {
      "worklet";
      scheduleOnRN(handleLongPress);
    });

  return (
    <GestureDetector gesture={longPressGesture}>
      <LegacyRectButton
        onPress={() => onSubAccountPress(account)}
        style={{ alignItems: "center" }}
        testID={testID}
      >
        <Flex flexDirection={"row"} alignItems={"center"} py={6}>
          <Box justifyContent={"center"}>
            <CurrencyIcon size={32} currency={currency} />
          </Box>
          <Box ml={6} flex={1}>
            <LumenBox lx={{ flexDirection: "row", alignItems: "center", gap: "s8" }}>
              <Text variant={"large"} fontWeight={"semiBold"} color={"neutral.c100"} flexShrink={1}>
                {name}
              </Text>
              {tagKey ? (
                <Tag appearance="gray" size="sm" label={t(tagKey)} testID={`${testID}-tag`} />
              ) : null}
            </LumenBox>
            <Text variant={"body"} fontWeight={"medium"} color={"neutral.c80"}>
              <CurrencyUnitValue showCode unit={unit} value={account.balance} />
            </Text>
          </Box>
          <Box flexDirection={"column"} alignItems={"flex-end"} justifyContent={"center"} ml={6}>
            <CounterValue
              showCode
              currency={currency}
              value={account.balance}
              withPlaceholder
              placeholderProps={placeholderProps}
              Wrapper={AccountCv}
            />
            {valueChange.percentage ? <Delta percent valueChange={valueChange} /> : null}
          </Box>
        </Flex>
      </LegacyRectButton>
    </GestureDetector>
  );
}

const AccountCv = ({ children }: { children?: React.ReactNode }) => (
  <Text variant={"large"} fontWeight={"semiBold"} color={"neutral.c100"}>
    {children}
  </Text>
);

const mapStateToProps = createStructuredSelector({
  parentAccount: accountSelector,
});

const SubAccountRowComponent = connect(mapStateToProps)(SubAccountRow);

export default memo(SubAccountRowComponent);
