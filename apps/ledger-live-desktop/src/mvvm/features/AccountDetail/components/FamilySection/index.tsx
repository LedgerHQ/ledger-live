import React, { Suspense } from "react";
import type { CurrencyConfig } from "@ledgerhq/coin-module-framework/config";
import { AccountNotices } from "@features/flow-account-detail-notices";
import { useLegacyAccount } from "../../hooks/legacy/useLegacyAccount";
import type { AccountDetailTarget } from "../../types";
import { FamilyBlocks } from "./FamilyBlocks";
import { useCurrencyConfig } from "./useCurrencyConfig";
import { useAccountNoticesViewModel } from "./useAccountNoticesViewModel";

type Props = Readonly<{ target: AccountDetailTarget }>;

type LegacyFamilyBlocksProps = Readonly<{
  target: AccountDetailTarget;
  currencyConfig: CurrencyConfig | undefined;
}>;

const LegacyFamilyBlocks = ({ target, currencyConfig }: LegacyFamilyBlocksProps) => {
  const legacyAccount = useLegacyAccount(target.accountUUID);
  return legacyAccount ? (
    <FamilyBlocks account={legacyAccount} currencyConfig={currencyConfig} />
  ) : null;
};

export const FamilySection = ({ target }: Props) => {
  const currencyConfig = useCurrencyConfig(target.currency.id);

  return (
    <section className="flex flex-col gap-16 empty:hidden" data-testid="account-detail-family">
      <AccountNotices
        {...useAccountNoticesViewModel(target, currencyConfig)}
        testID="account-detail-notices"
      />
      <Suspense fallback={null}>
        <LegacyFamilyBlocks target={target} currencyConfig={currencyConfig} />
      </Suspense>
    </section>
  );
};
