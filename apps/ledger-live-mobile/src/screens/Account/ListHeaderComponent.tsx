import React, { ReactNode, useMemo } from "react";
import { LayoutChangeEvent, Linking } from "react-native";
import { getMainAccount } from "@ledgerhq/live-common/account/index";
import { useAccountBridgeOrNull } from "@ledgerhq/live-common/bridge/useAccountBridge";
import {
  AccountLike,
  Account,
  ValueChange,
  PortfolioRange,
  BalanceHistoryWithCountervalue,
} from "@ledgerhq/types-live";
import { Currency } from "@domain/entity-currency";
import { CryptoCurrency } from "@domain/entity-currency-crypto";
import { Box, ColorPalette } from "@ledgerhq/native-ui";
import type { TFunction } from "i18next";
import { AptosAccount } from "@ledgerhq/live-common/families/aptos/types";
import { CeloAccount } from "@ledgerhq/live-common/families/celo/types";
import { CosmosAccount } from "@ledgerhq/live-common/families/cosmos/types";
import { PolkadotAccount } from "@ledgerhq/live-common/families/polkadot/types";
import { MultiversXAccount } from "@ledgerhq/live-common/families/multiversx/types";
import { NearAccount } from "@ledgerhq/live-common/families/near/types";
import { HederaAccount } from "@ledgerhq/live-common/families/hedera/types";
import AccountGraphCard from "~/components/AccountGraphCard";
import SubAccountsList from "./SubAccountsList";
import perFamilyAccountHeader from "../../generated/AccountHeader";
import perFamilyAccountSubHeader from "../../generated/AccountSubHeader";
import perFamilyAccountBalanceHeader from "../../generated/AccountBalanceHeader";
import perFamilyAccountBodyHeader from "../../generated/AccountBodyHeader";
import perFamilyAccountBalanceSummaryFooter from "../../generated/AccountBalanceSummaryFooter";
import SectionTitle from "../WalletCentricSections/SectionTitle";
import SectionContainer from "../WalletCentricSections/SectionContainer";
import {
  FabAccountActions,
  FabAccountMainActions,
} from "~/components/FabActions/actionsList/account";
import { ActionButtonEvent } from "~/components/FabActions";
import { EditOperationCard } from "~/components/EditOperationCard";
import { CurrencyConfig } from "@ledgerhq/coin-module-framework/config";
import WarningBannerStatus from "~/components/WarningBannerStatus";
import WarningCustomBanner from "~/components/WarningCustomBanner";
import {
  AccountGeoRestrictionBanner,
  isGeoRestricted,
} from "@features/flow-account-detail-notices";
import { urls } from "~/utils/urls";
import ErrorWarning from "./ErrorWarning";
import perFamilyPendingTransferProposals from "../../generated/PendingTransferProposals";
import { PerpsAccountBanner } from "LLM/features/Accounts/components/PerpsAccountBanner";

type Props = {
  account?: AccountLike;
  parentAccount?: Account;
  currency: CryptoCurrency;
  currencyConfig?: (CurrencyConfig & Record<string, unknown>) | undefined;
  countervalueAvailable: boolean;
  useCounterValue: boolean;
  range: PortfolioRange;
  history: BalanceHistoryWithCountervalue;
  countervalueChange: ValueChange;
  cryptoChange: ValueChange;
  counterValueCurrency: Currency;
  onAccountPress: () => void;
  onSwitchAccountCurrency: () => void;
  onAccountCardLayout: (event: LayoutChangeEvent) => void;
  colors: ColorPalette;
  mainActions: ActionButtonEvent[];
  secondaryActions: ActionButtonEvent[];
  t: TFunction;
};

/** Sync-only component type; family components never return a Promise (avoids React 19 FC return type). */
type SyncComponent<P = object> = (props: P) => ReactNode;

const openLink = (link: string) => {
  void Linking.openURL(link);
};

type MaybeComponent =
  | SyncComponent<
      Partial<{
        account?: AccountLike;
        parentAccount?: Account;
      }>
    >
  | undefined;

export function useListHeaderComponents({
  account,
  parentAccount,
  currency,
  currencyConfig,
  countervalueAvailable,
  useCounterValue,
  range,
  history,
  countervalueChange,
  cryptoChange,
  counterValueCurrency,
  onAccountPress,
  onSwitchAccountCurrency,
  onAccountCardLayout,
  colors,
  mainActions,
  secondaryActions,
  t,
}: Props): {
  listHeaderComponents: ReactNode[];
} {
  const mainAccount = useMemo(
    () => (account ? getMainAccount(account, parentAccount) : undefined),
    [account, parentAccount],
  );
  const bridge = useAccountBridgeOrNull(account ?? null, parentAccount);
  const oldestEditableOperation = useMemo(() => {
    if (!account || !mainAccount || !bridge) return undefined;

    const editablePendingOperations = account.pendingOperations.filter(pendingOperation =>
      bridge.isEditableOperation(mainAccount, pendingOperation),
    );

    return mainAccount.currency.family === "bitcoin"
      ? editablePendingOperations.sort(
          (a, b) =>
            (a.date instanceof Date ? a.date : new Date(a.date)).getTime() -
            (b.date instanceof Date ? b.date : new Date(b.date)).getTime(),
        )[0]
      : editablePendingOperations.sort((a, b) => {
          const aSeq = a.transactionSequenceNumber;
          const bSeq = b.transactionSequenceNumber;
          if (aSeq != null && bSeq != null) {
            if (aSeq.isLessThan(bSeq)) return -1;
            if (aSeq.isGreaterThan(bSeq)) return 1;
            return 0;
          }
          return 0;
        })[0];
  }, [account, mainAccount, bridge]);

  if (!account || !mainAccount || !bridge) return { listHeaderComponents: [] };

  const family: string = mainAccount.currency.family;

  const empty = bridge.isAccountEmpty(account);
  const shouldUseCounterValue = countervalueAvailable && useCounterValue;

  const AccountHeader = (perFamilyAccountHeader as Record<string, MaybeComponent>)[family];
  const AccountHeaderRendered = AccountHeader && AccountHeader({ account, parentAccount });

  const AccountBodyHeader = (perFamilyAccountBodyHeader as Record<string, MaybeComponent>)[family];
  // Pre-render component, cause we need to know if it return null so we don't render an empty border container (Tezos was doing it)
  const AccountBodyHeaderRendered =
    AccountBodyHeader && AccountBodyHeader({ account, parentAccount });

  const AccountSubHeader = (perFamilyAccountSubHeader as Record<string, MaybeComponent>)[family];
  const AccountBalanceHeader = (perFamilyAccountBalanceHeader as Record<string, MaybeComponent>)[
    family
  ];
  const PendingTransferProposals = (
    perFamilyPendingTransferProposals as Record<string, MaybeComponent>
  )[family];

  const AccountBalanceSummaryFooter =
    perFamilyAccountBalanceSummaryFooter[
      family as keyof typeof perFamilyAccountBalanceSummaryFooter
    ];

  const AccountBalanceSummaryFooterRendered =
    AccountBalanceSummaryFooter &&
    AccountBalanceSummaryFooter({
      account: account as Account &
        AptosAccount &
        CeloAccount &
        CosmosAccount &
        PolkadotAccount &
        MultiversXAccount &
        HederaAccount &
        NearAccount,
    });

  const isOperationStuck = Boolean(
    oldestEditableOperation && bridge.isStuckOperation(oldestEditableOperation),
  );

  const disableDelegation =
    currencyConfig &&
    "disableDelegation" in currencyConfig &&
    currencyConfig.disableDelegation === true;

  return {
    listHeaderComponents: [
      <Box mt={6} onLayout={onAccountCardLayout} key="AccountGraphCard">
        <AccountGraphCard
          belowHeader={<PerpsAccountBanner currency={currency} />}
          account={account}
          range={range}
          history={history}
          useCounterValue={shouldUseCounterValue}
          valueChange={shouldUseCounterValue ? countervalueChange : cryptoChange}
          countervalueAvailable={countervalueAvailable}
          counterValueCurrency={counterValueCurrency}
          onSwitchAccountCurrency={onSwitchAccountCurrency}
          parentAccount={parentAccount}
        />
      </Box>,
      <WarningBannerStatus
        currencyConfig={currencyConfig}
        currency={currency}
        key="WarningBannerStatus"
      />,
      <WarningCustomBanner currencyConfig={currencyConfig} key="WarningCustomBanner" />,
      ...(isGeoRestricted(mainAccount.readiness)
        ? [
            <AccountGeoRestrictionBanner
              key="AccountGeoRestrictionBanner"
              link={urls.adiGeoRestriction}
              onOpenLink={openLink}
              testID="account-geo-restriction"
            />,
          ]
        : []),
      <ErrorWarning key="Header" />,
      !!AccountSubHeader && (
        <Box bg={colors.background.main} key="AccountSubHeader">
          <AccountSubHeader account={account} parentAccount={parentAccount} />
        </Box>
      ),
      oldestEditableOperation ? (
        <EditOperationCard
          oldestEditableOperation={oldestEditableOperation}
          isOperationStuck={isOperationStuck}
          account={account}
          parentAccount={parentAccount}
          key="EditOperationCard"
        />
      ) : null,
      mainActions.length > 0 ? (
        <SectionContainer px={6} bg={colors.background.main} key="FabAccountMainActions" isFirst>
          <SectionTitle title={t("account.quickActions")} containerProps={{ mb: 6 }} />
          <FabAccountMainActions account={account} parentAccount={parentAccount} />
        </SectionContainer>
      ) : null,
      !!AccountBalanceHeader && (
        <AccountBalanceHeader
          key="AccountBalanceHeader"
          account={account}
          parentAccount={parentAccount}
        />
      ),
      ...(!empty &&
      !disableDelegation &&
      (AccountHeaderRendered || AccountBalanceSummaryFooterRendered || secondaryActions.length > 0)
        ? [
            <SectionContainer key="AccountHeader">
              <SectionTitle title={t("account.earn")} containerProps={{ mx: 6, mb: 6 }} />
              <Box>
                {AccountHeaderRendered && (
                  <Box mx={6} mb={6}>
                    {AccountHeaderRendered}
                  </Box>
                )}
                {AccountBalanceSummaryFooterRendered && (
                  <Box mb={6}>{AccountBalanceSummaryFooterRendered}</Box>
                )}
                <FabAccountActions account={account} parentAccount={parentAccount} />
              </Box>
            </SectionContainer>,
          ]
        : []),
      ...(!empty && AccountBodyHeaderRendered
        ? [
            <SectionContainer key="AccountBody">
              <React.Suspense fallback={null}>{AccountBodyHeaderRendered}</React.Suspense>
            </SectionContainer>,
          ]
        : []),
      ...(!empty && account.type === "Account" && account.subAccounts
        ? [
            <SectionContainer px={6} key="SubAccountsList">
              <SubAccountsList
                accountId={account.id}
                onAccountPress={onAccountPress}
                parentAccount={account}
                useCounterValue={shouldUseCounterValue}
              />
            </SectionContainer>,
          ]
        : []),
      ...(PendingTransferProposals
        ? [
            <SectionContainer px={2} key="PendingTransferProposals">
              <PendingTransferProposals account={account} parentAccount={mainAccount} />
            </SectionContainer>,
          ]
        : []),
    ],
  };
}
