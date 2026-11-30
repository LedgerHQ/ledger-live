import React from "react";
import { AccountDetailLayout } from "@features/flow-account-detail";
import { AccountEmptyState } from "@features/flow-account-detail-hero/web";
import { AssetsSection } from "./components/AssetsSection";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { FamilySection } from "./components/FamilySection";
import { Transactions } from "./components/Transactions";
import { AnalyticsIntroduction } from "./components/AnalyticsIntroduction";
import { useAccountDetailContentViewModel } from "./hooks/useAccountDetailContentViewModel";
import type { AccountDetailTarget } from "./types";

type Props = Readonly<{ target: AccountDetailTarget }>;

export function AccountDetailView({ target }: Props) {
  const { hero, emptyState } = useAccountDetailContentViewModel(target);

  return (
    <div className="flex flex-col gap-24 pb-32">
      <Header target={target} />
      <AccountDetailLayout
        hero={<Hero {...hero} />}
        analyticsNotice={<AnalyticsIntroduction target={target} />}
        customPlace={<FamilySection target={target} />}
        assets={
          emptyState.isVisible ? (
            <AccountEmptyState
              fundingActions={emptyState.fundingActions}
              testID="account-detail-empty-state"
            />
          ) : (
            <AssetsSection target={target} />
          )
        }
        transactions={emptyState.isVisible ? null : <Transactions target={target} />}
      />
    </div>
  );
}
