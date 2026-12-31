import React, { useCallback } from "react";
import { compose } from "redux";
import styled from "styled-components";
import { connect } from "react-redux";
import { withTranslation } from "react-i18next";
import { TFunction } from "i18next";
import { Navigate, useParams } from "react-router";
import { SyncOneAccountOnMount } from "@ledgerhq/live-common/bridge/react/index";
import { isAddressPoisoningOperation } from "@ledgerhq/live-common/operation";
import { getCurrencyColor } from "~/renderer/getCurrencyColor";
import { accountsSelector } from "~/renderer/reducers/accounts";
import { findSubAccountById, getMainAccount } from "@ledgerhq/live-common/account/index";
import { useAccountBridgeOrNull } from "@ledgerhq/live-common/bridge/useAccountBridge";
import { findAccountById, findSubAccountByIdWithFallback } from "~/renderer/utils";
import {
  setCountervalueFirst,
  useFilterTokenOperationsZeroAmount,
} from "~/renderer/actions/settings";
import { countervalueFirstSelector } from "~/renderer/reducers/settings";
import { TrackScreen } from "@shared/analytics-react";
import {
  AccountGeoRestrictionBanner,
  isGeoRestricted,
} from "@features/flow-account-detail-notices";
import { urls } from "~/config/urls";
import { openURL } from "~/renderer/linking";
import Box from "~/renderer/components/Box";
import OperationsList from "~/renderer/components/OperationsList";
import useTheme from "~/renderer/hooks/useTheme";
import BalanceSummary from "./BalanceSummary";
import { AccountWarningBanner, AccountWarningCustomBanner } from "./AccountWarningBanner";
import AccountHeaderActions from "./AccountHeaderActions";
import AccountHeaderRow from "./AccountHeaderRow";
import { PerpsAccountBanner } from "LLD/features/Accounts/components/PerpsAccountBanner";
import EmptyStateAccount from "./EmptyStateAccount";
import TokensList from "./TokensList";
import { AccountStakeBanner } from "~/renderer/screens/account/AccountStakeBanner";
import { AccountLike, Account, Operation, AnyAccountId } from "@ledgerhq/types-live";
import { State } from "~/renderer/reducers";
import { useLLDCoinFamily } from "~/renderer/families";
import { useAddressPoisoningOperationsFamilies } from "@ledgerhq/live-common/hooks/useAddressPoisoningOperationsFamilies";
import { ACCOUNTS_SIDEBAR_PATH } from "LLD/components/SideBar/utils";
import { useAccountBackNavigation } from "./hooks/useAccountBackNavigation";
import { useAccountIdFromRoute } from "~/renderer/hooks/useAccountIdFromRoute";
import { getAccountRouteSegments } from "LLD/features/AccountDetail/utils/getAccountRouteSegments";

const AccountHeaderActionsRow = styled(Box)`
  &:empty {
    display: none;
  }
`;

type Params = {
  id?: AnyAccountId;
  parentId?: AnyAccountId;
};

const mapStateToProps = (
  state: State,
  ownProps: { id?: AnyAccountId; parentId?: AnyAccountId },
) => {
  const { id, parentId } = ownProps;
  const accounts = accountsSelector(state);
  const parentAccount: Account | undefined | null = parentId
    ? findAccountById(accounts, parentId) || undefined
    : undefined;
  let account: AccountLike | undefined | null;
  if (parentAccount && id) {
    account = findSubAccountByIdWithFallback(parentAccount, id, findSubAccountById) || undefined;
  } else if (id) {
    account = findAccountById(accounts, id) || undefined;
  }

  return {
    parentAccount,
    account,
    countervalueFirst: countervalueFirstSelector(state),
  };
};

const mapDispatchToProps = {
  setCountervalueFirst,
};

type Props = {
  t: TFunction;
  account?: AccountLike;
  parentAccount?: Account;
  countervalueFirst: boolean;
  setCountervalueFirst: (a: boolean) => void;
};

type OwnProps = {
  id?: AnyAccountId;
  parentId?: AnyAccountId;
};

const AccountPage = ({
  account,
  parentAccount,
  t,
  countervalueFirst,
  setCountervalueFirst,
}: Props) => {
  const { showBackButton, navigateBack } = useAccountBackNavigation();
  const fallbackPath = ACCOUNTS_SIDEBAR_PATH;
  const mainAccount = account ? getMainAccount(account, parentAccount) : null;
  const bridge = useAccountBridgeOrNull(account ?? null, parentAccount);
  const specific = useLLDCoinFamily(mainAccount?.currency.family);
  const AccountBodyHeader = specific?.AccountBodyHeader;
  const AccountSubHeader = specific?.AccountSubHeader;
  const PendingTransferProposals = specific?.PendingTransferProposals;
  const bgColor = useTheme().colors.background.card;
  const [shouldFilterTokenOpsZeroAmount] = useFilterTokenOperationsZeroAmount();
  const addressPoisoningFamilies = useAddressPoisoningOperationsFamilies({
    shouldFilter: shouldFilterTokenOpsZeroAmount,
  });

  const filterOperations = useCallback(
    (operation: Operation, account: AccountLike) => {
      const isOperationPoisoned = isAddressPoisoningOperation(
        operation,
        account,
        addressPoisoningFamilies ? { families: addressPoisoningFamilies } : undefined,
      );

      const shouldFilterOperation = !(shouldFilterTokenOpsZeroAmount && isOperationPoisoned);

      return shouldFilterOperation;
    },
    [shouldFilterTokenOpsZeroAmount, addressPoisoningFamilies],
  );

  const currency = mainAccount?.currency;

  if (!account || !mainAccount || !currency) {
    return <Navigate to={fallbackPath} replace />;
  }

  const color = getCurrencyColor(currency, bgColor);

  return (
    <Box key={account.id}>
      <TrackScreen
        category="Account"
        currency={currency.id}
        operationsLength={account.operations.length}
      />
      <SyncOneAccountOnMount reason="view-account" priority={10} accountId={mainAccount.id} />
      <AccountHeaderRow
        account={account}
        parentAccount={parentAccount}
        showBackButton={showBackButton}
        onBack={navigateBack}
      />
      <AccountHeaderActionsRow
        horizontal
        pb={3}
        flow={4}
        style={{
          width: "100%",
          overflowX: "visible",
          marginBottom: "30px",
        }}
      >
        <AccountHeaderActions account={account} parentAccount={parentAccount} />
      </AccountHeaderActionsRow>
      <AccountWarningBanner currency={currency} />
      <AccountWarningCustomBanner currency={currency} />
      {isGeoRestricted(mainAccount.readiness) && (
        <AccountGeoRestrictionBanner
          link={urls.adiGeoRestriction}
          onOpenLink={openURL}
          testID="account-geo-restriction"
        />
      )}
      <PerpsAccountBanner currency={currency} />
      {AccountSubHeader ? (
        <AccountSubHeader account={account} parentAccount={parentAccount} />
      ) : null}
      {bridge?.isAccountEmpty(account) ? (
        <>
          <EmptyStateAccount account={account} parentAccount={parentAccount} />
          {PendingTransferProposals && (
            <PendingTransferProposals account={account as Account} parentAccount={mainAccount} />
          )}
        </>
      ) : (
        <>
          <Box mb={7}>
            <BalanceSummary
              mainAccount={mainAccount}
              account={account}
              parentAccount={parentAccount}
              chartColor={color}
              countervalueFirst={countervalueFirst}
              setCountervalueFirst={setCountervalueFirst}
            />
          </Box>
          {PendingTransferProposals && (
            <PendingTransferProposals account={account as Account} parentAccount={mainAccount} />
          )}
          <AccountStakeBanner account={account} />
          {AccountBodyHeader ? (
            <AccountBodyHeader account={account} parentAccount={parentAccount} />
          ) : null}

          {account.type === "Account" ? <TokensList account={account} /> : null}
          <OperationsList
            t={t}
            account={account}
            parentAccount={parentAccount}
            title={t("account.lastOperations")}
            filterOperation={filterOperations}
          />
        </>
      )}
    </Box>
  );
};

const ConnectedAccountPage = compose<React.ComponentType<OwnProps>>(
  connect(mapStateToProps, mapDispatchToProps),
  withTranslation(),
)(AccountPage);

// Wrapper component that resolves the aliased route params and passes them to the connected component
const AccountPageWrapper = () => {
  const { accountSegment, parentSegment } =
    getAccountRouteSegments(useParams<Params & { "*"?: string }>());
  const accountId = useAccountIdFromRoute(accountSegment);
  const parentAccountId = useAccountIdFromRoute(parentSegment);
  return <ConnectedAccountPage id={accountId} parentId={parentAccountId} />;
};

export default AccountPageWrapper;
