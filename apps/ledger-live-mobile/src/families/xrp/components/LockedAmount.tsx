import React from "react";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { useTranslation } from "~/context/Locale";
import { AmountWithCounterValue, type Typography } from "./AmountWithCounterValue";
import { useOwnerReserve } from "./useTokenNetworkData";
import { ValueSkeleton } from "./ValueSkeleton";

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
