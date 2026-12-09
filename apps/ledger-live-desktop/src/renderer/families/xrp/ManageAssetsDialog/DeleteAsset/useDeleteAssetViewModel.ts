import { useState } from "react";
import BigNumber from "bignumber.js";
import { useLocation, useNavigate } from "react-router";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import useBridgeTransaction from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { useGetNetworkReservesQuery } from "@ledgerhq/live-common/families/xrp/state-manager/api";
import { getMinimumAmount, makeOptOutTransaction } from "@ledgerhq/live-common/families/xrp/tokens";
import type { Transaction, XrpTokenAccount } from "@ledgerhq/live-common/families/xrp/types";
import type { Account } from "@ledgerhq/types-live";
import { buildSwapNavigationState } from "LLD/features/Market/utils/swapNavigation";
import { useSelector } from "LLD/hooks/redux";
import { useDiscreetMode } from "~/renderer/components/Discreet";
import { localeSelector } from "~/renderer/reducers/settings";
import { useSignatureSteps } from "../../components/Signature/useSignatureSteps";

export function useDeleteAssetViewModel(
  account: Account,
  tokenAccount: XrpTokenAccount,
  onClose: () => void,
) {
  const navigate = useNavigate();
  const location = useLocation();
  const [isFeeErrorShown, setIsFeeErrorShown] = useState(false);
  const locale = useSelector(localeSelector);
  const discreet = useDiscreetMode();
  const reserves = useGetNetworkReservesQuery(account.currency.id);

  const bridge = useAccountBridge<Transaction>(account, undefined);
  const bridgeTransaction = useBridgeTransaction<Transaction>(bridge, () => {
    return {
      account,
      parentAccount: undefined,
      transaction: makeOptOutTransaction(bridge, account, tokenAccount.token),
    };
  });
  const { transaction, status, bridgePending, bridgeError } = bridgeTransaction;

  const signature = useSignatureSteps({
    action: "delete",
    account,
    token: tokenAccount.token,
    transaction,
    status,
  });

  const feeMinimum = getMinimumAmount(status.errors.amount);
  const refusal = feeMinimum ? undefined : Object.values(status.errors)[0];
  const error = bridgeError ?? refusal;

  const unlockedAmount =
    reserves.data &&
    formatCurrencyUnit(account.currency.units[0], new BigNumber(reserves.data.increment), {
      showCode: true,
      discreet,
      locale,
    });

  const onContinue = () => {
    if (feeMinimum) {
      setIsFeeErrorShown(true);
      return;
    }

    signature.onStart();
  };

  const onSwap = () => {
    navigate("/swap", {
      state: buildSwapNavigationState({
        account,
        defaultCurrency: account.currency,
        fromPath: location.pathname,
      }),
    });
    onClose();
  };

  return {
    signature,
    error,
    feeMinimum,
    unlockedAmount,
    bridgePending,
    onSwap,
    onContinue,
    isFeeErrorShown,
    isContinueDisabled: Boolean(error) || bridgePending,
  };
}
