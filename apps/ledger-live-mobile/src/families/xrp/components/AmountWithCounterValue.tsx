import React from "react";
import { Text as RNText } from "react-native";
import type BigNumber from "bignumber.js";
import { Text } from "@ledgerhq/lumen-ui-rnative";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import CounterValue from "~/components/CounterValue";
import CurrencyUnitValue from "~/components/CurrencyUnitValue";

export type Typography = "body2" | "body3";

function WithSeparator(props: Readonly<{ children: React.ReactNode }>) {
  const { theme } = useTheme();

  return (
    <>
      <RNText style={{ color: theme.colors.text.muted }}>{` · `}</RNText>
      {props.children}
    </>
  );
}

export function AmountWithCounterValue(
  props: Readonly<{ currency: CryptoCurrency; value: BigNumber; typography: Typography }>,
) {
  return (
    <>
      <Text typography={props.typography} lx={{ color: "muted" }}>
        <CurrencyUnitValue
          unit={props.currency.units[0]}
          value={props.value}
          showCode
          showAllDigits
        />
      </Text>
      <CounterValue currency={props.currency} value={props.value} Wrapper={WithSeparator} />
    </>
  );
}
