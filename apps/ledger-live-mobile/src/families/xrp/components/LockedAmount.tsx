import React from "react";
import type BigNumber from "bignumber.js";
import { Skeleton, Text } from "@ledgerhq/lumen-ui-rnative";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import CounterValue from "~/components/CounterValue";
import CurrencyUnitValue from "~/components/CurrencyUnitValue";
import { useTranslation } from "~/context/Locale";
import { useOwnerReserve } from "./useTokenNetworkData";

type Typography = "body2" | "body3";

function WithSeparator(props: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      {` · `}
      {props.children}
    </>
  );
}

export function ValueSkeleton(props: Readonly<{ testID: string }>) {
  return (
    <Skeleton testID={props.testID} lx={{ height: "s16", width: "s80", borderRadius: "full" }} />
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

export function LockedAmount(
  props: Readonly<{ currency: CryptoCurrency; typography: Typography; loadingTestID: string }>,
) {
  const { t } = useTranslation();
  const ownerReserve = useOwnerReserve(props.currency.id);

  if (ownerReserve.isError) return t("xrp.manageAssets.lockedAmountUnavailable");
  if (!ownerReserve.value) return <ValueSkeleton testID={props.loadingTestID} />;

  return (
    <AmountWithCounterValue
      currency={props.currency}
      value={ownerReserve.value}
      typography={props.typography}
    />
  );
}
