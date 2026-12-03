import { useCallback, useMemo } from "react";
import { useLocation, useNavigate } from "react-router";
import { getEnv } from "@shared/env";
import { selectFeature } from "@shared/feature-flags";
import { track } from "@shared/analytics";
import { useCurrenciesByIds } from "@features/platform-currencies";
import {
  ACCOUNT_DETAIL_BUTTONS,
  ACCOUNT_DETAIL_EVENTS,
  accountButtonClickedProps,
  accountTransactionClickedProps,
} from "@features/flow-account-detail";
import { useSelector } from "LLD/hooks/redux";
import {
  parseLastSeenMs,
  getAddressPoisoningFamiliesForFilter,
} from "LLD/features/History/utils/historyOperationItems";
import { buildNavigationBackState } from "LLD/utils/navigationBackPath";
import { OperationDetails } from "~/renderer/drawers/OperationDetails";
import { setDrawer } from "~/renderer/drawers/Provider";
import { lastSeenOperationDateSelector } from "~/renderer/reducers/history";
import { filterTokenOperationsZeroAmountSelector } from "~/renderer/reducers/settings";
import type { State } from "~/renderer/reducers";
import { useLegacyAccountIds, useLegacyAssetAccount } from "../../hooks/legacy/useLegacyAccount";
import { useAccountOperations, useAccountReceiveAddress } from "../../hooks/useAccountReads";
import type { AccountDetailTarget } from "../../types";
import { getAccountTrackingFacts } from "../../utils/accountTracking";
import { buildTransactionItems, type TransactionItem } from "./transactionItems";

const RECENT_TRANSACTIONS_COUNT = 3;

const envPoisoningFamilies = () =>
  getEnv("ADDRESS_POISONING_FAMILIES")
    .split(",")
    .map(family => family.trim());

export type TransactionsViewModel = Readonly<{
  items: readonly TransactionItem[];
  accountAddress: string | undefined;
  onRowClick: (item: TransactionItem) => void;
  onSeeAll: () => void;
}>;

export function useTransactionsViewModel(target: AccountDetailTarget): TransactionsViewModel {
  const { accountUUID } = target;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { operations } = useAccountOperations(accountUUID);
  const accountAddress = useAccountReceiveAddress(accountUUID);
  const legacyAssetAccount = useLegacyAssetAccount(accountUUID);
  const legacyAccountIds = useLegacyAccountIds(accountUUID);

  const lastSeenOperationDate = useSelector(lastSeenOperationDateSelector);
  const shouldFilterTokenOps = useSelector(filterTokenOperationsZeroAmountSelector);
  const poisoningFeature = useSelector((state: State) =>
    selectFeature(state, "addressPoisoningOperationsFilter"),
  );

  const assetIds = useMemo(
    () => [...new Set(operations?.map(({ assetId }) => assetId))],
    [operations],
  );
  const currencies = useCurrenciesByIds(assetIds);

  const items = useMemo(() => {
    const poisoningFamilies = shouldFilterTokenOps
      ? (getAddressPoisoningFamiliesForFilter(true, poisoningFeature) ?? envPoisoningFamilies())
      : null;
    return buildTransactionItems(operations ?? [], {
      currencies,
      lastSeenTs: parseLastSeenMs(lastSeenOperationDate),
      poisoningFamilies,
    }).slice(0, RECENT_TRANSACTIONS_COUNT);
  }, [operations, currencies, lastSeenOperationDate, shouldFilterTokenOps, poisoningFeature]);

  const onRowClick = useCallback(
    (item: TransactionItem) => {
      track(
        ACCOUNT_DETAIL_EVENTS.transactionClicked,
        accountTransactionClickedProps(getAccountTrackingFacts(target), item.type),
      );
      const legacy = legacyAssetAccount(item.assetId);
      if (!legacy) return;
      setDrawer(OperationDetails, {
        operationId: item.id,
        accountId: legacy.account.id,
        parentId: legacy.parentAccount?.id,
      });
    },
    [target, legacyAssetAccount],
  );

  const onSeeAll = useCallback(() => {
    track(
      ACCOUNT_DETAIL_EVENTS.buttonClicked,
      accountButtonClickedProps(
        getAccountTrackingFacts(target),
        ACCOUNT_DETAIL_BUTTONS.seeAllTransactions,
      ),
    );
    navigate(
      `/history?accountIds=${encodeURIComponent(legacyAccountIds.join(","))}`,
      buildNavigationBackState("historyBackPath", pathname),
    );
  }, [target, legacyAccountIds, navigate, pathname]);

  return { items, accountAddress, onRowClick, onSeeAll };
}
