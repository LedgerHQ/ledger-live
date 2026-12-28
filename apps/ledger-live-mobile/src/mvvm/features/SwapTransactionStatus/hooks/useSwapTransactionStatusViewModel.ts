import { useMemo } from "react";
import {
  type SwapTransactionStatusParams,
  getPerpsWithdrawStatusNoticeKey,
  useSwapTransactionStatusDisplayViewModel,
  type SwapTransactionStatusTransactionExplorerBuilder,
} from "@ledgerhq/live-common/exchange/swapTransactionStatus/index";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { useFeature } from "@features/platform-feature-flags";
import { useSelector } from "~/context/hooks";
import { useTranslation } from "~/context/Locale";
import byFamiliesOperationDetails from "~/generated/operationDetails";
import { flattenAccountsSelector } from "~/reducers/accounts";
import { localeSelector } from "~/reducers/settings";
import { useMaybeAccountName } from "~/reducers/wallet";
import { useSwapTransactionStatus } from "./useSwapTransactionStatus";

export function useSwapTransactionStatusViewModel({
  params,
  onClose,
}: {
  params: SwapTransactionStatusParams;
  onClose: () => void;
}) {
  const transactionStatus = useSwapTransactionStatus({ params, onClose });
  const accounts = useSelector(flattenAccountsSelector);
  const locale = useSelector(localeSelector);
  const estimatedReceivedAmountFeature = useFeature("ptxSwapEstimatedReceivedAmount");
  const { t } = useTranslation();

  const viewModel = useSwapTransactionStatusDisplayViewModel({
    params,
    transactionStatus,
    accounts,
    locale,
    useReceiveAccountName: useMaybeAccountName,
    useTransactionExplorerBuilder: useMobileTransactionExplorerBuilder,
  });

  const showReceivedAmountEstimated =
    estimatedReceivedAmountFeature?.enabled === true &&
    viewModel.receiveStatus === "finished" &&
    (viewModel.provider
      ? estimatedReceivedAmountFeature.params?.providers?.[viewModel.provider] === true
      : false);

  // A withdraw is titled as such wherever it is opened from, Swap History included.
  const title = viewModel.isPerpsWithdraw ? t("perpsTransactionStatus.withdrawTitle") : undefined;
  const statusNoticeKey = getPerpsWithdrawStatusNoticeKey(viewModel, "perpsTransactionStatus");
  const statusNotice = statusNoticeKey ? t(statusNoticeKey) : undefined;

  return { ...viewModel, title, statusNotice, showReceivedAmountEstimated };
}

export type SwapTransactionStatusViewModel = ReturnType<typeof useSwapTransactionStatusViewModel>;

function useMobileTransactionExplorerBuilder(
  currency: CryptoCurrency | undefined,
): SwapTransactionStatusTransactionExplorerBuilder | undefined {
  return useMemo(() => {
    if (!currency) return undefined;
    const familyDetails =
      byFamiliesOperationDetails[currency.family as keyof typeof byFamiliesOperationDetails];

    return familyDetails && "getTransactionExplorer" in familyDetails
      ? (familyDetails.getTransactionExplorer as SwapTransactionStatusTransactionExplorerBuilder)
      : undefined;
  }, [currency]);
}
