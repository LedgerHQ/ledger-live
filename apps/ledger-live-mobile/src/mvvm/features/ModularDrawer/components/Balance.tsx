import React from "react";
import { Box, Text } from "@ledgerhq/lumen-ui-rnative";
import { CryptoOrTokenCurrency } from "@domain/entity-currency";
import BigNumber from "bignumber.js";
import CurrencyUnitValue from "~/components/CurrencyUnitValue";
import { useCalculate } from "@features/platform-market-countervalues";
import { useSelector } from "~/context/hooks";
import { counterValueCurrencySelector } from "~/reducers/settings";
import { BalanceUI } from "@ledgerhq/live-common/modularDrawer/utils/type";

// Local component for fiat value display without styling
const FiatValue = ({
  currency,
  balance,
}: {
  currency: CryptoOrTokenCurrency;
  balance: BigNumber;
}) => {
  const counterValueCurrency = useSelector(counterValueCurrencySelector);
  const counterValue =
    useCalculate({
      from: currency,
      to: counterValueCurrency,
      value: balance.toNumber(),
    }) || 0;

  if (!counterValueCurrency) {
    return <>-</>;
  }

  return <CurrencyUnitValue unit={counterValueCurrency.units[0]} value={counterValue} showCode />;
};

export const balanceItem = (balanceUI: BalanceUI) => {
  const { currency, balance } = balanceUI;
  return (
    <Box lx={{ flexDirection: "column", alignItems: "flex-end", gap: "s4" }}>
      <Text typography="body2SemiBold" lx={{ color: "base" }}>
        <FiatValue currency={currency} balance={balance} />
      </Text>
      <Text typography="body3" lx={{ color: "muted" }}>
        <CurrencyUnitValue unit={currency.units[0]} value={balance} showCode />
      </Text>
    </Box>
  );
};
