import { useCallback, useEffect, useMemo } from "react";
import { DisabledTransactionBroadcastError } from "@ledgerhq/live-common/errors";
import {
  getExchangeMainAccounts,
  toExchangeError,
} from "@ledgerhq/live-common/exchange/intents/index";
import { addSellOperation } from "@ledgerhq/live-common/exchange/sell/sellOperations";
import { getUpdateAccountWithUpdaterParams } from "@ledgerhq/live-common/exchange/swap/getUpdateAccountWithUpdaterParams";
import { isExchangeSwap } from "@ledgerhq/live-common/exchange/types";
import { useBroadcast } from "@ledgerhq/live-common/hooks/useBroadcast";
import type { BroadcastConfig, Operation } from "@ledgerhq/types-live";
import { isBroadcastDisabled } from "LLD/features/Perps/utils/isBroadcastDisabled";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { broadcastLogger } from "~/datadog/logs";
import { updateAccountWithUpdater } from "~/renderer/actions/accounts";
import { useSyncAccountsById } from "~/renderer/hooks/useSyncAccountsById";
import logger from "~/renderer/logger";
import { mevProtectionSelector } from "~/renderer/reducers/settings";
import {
  DrawerClosedError,
  type ExchangeDeviceSession,
  type ExchangeSessionPhase,
} from "../session";
import { getExchangeMode } from "../utils/getExchangeMode";
import { isSponsoredExchange } from "../utils/isSponsoredExchange";

export function useExchangeBroadcast(
  phase: ExchangeSessionPhase,
  store: ExchangeDeviceSession,
): void {
  const dispatch = useDispatch();
  const syncAccountsById = useSyncAccountsById();
  const mevProtected = useSelector(mevProtectionSelector);
  const request = phase.step === "broadcast" ? phase.request.exchangeParams : undefined;
  const broadcastConfig = useMemo<BroadcastConfig | undefined>(
    () =>
      request && {
        mevProtected,
        sponsored: isSponsoredExchange(request),
        source: { type: "swap", name: request.provider },
      },
    [mevProtected, request],
  );
  const beforeBroadcast = useCallback(() => {
    if (phase.step !== "broadcast" || !store.startBroadcast(phase)) throw new DrawerClosedError();
  }, [phase, store]);
  const broadcast = useBroadcast({
    account: request?.exchange.fromAccount,
    parentAccount: request?.exchange.fromParentAccount,
    beforeBroadcast,
    broadcastConfig,
    logger: broadcastLogger,
  });

  useEffect(() => {
    if (phase.step !== "broadcast" || !store.prepareBroadcast(phase)) return;

    const { exchange, exchangeType, swapId, transaction, magnitudeAwareRate, provider } =
      phase.request.exchangeParams;
    const mode = getExchangeMode(exchangeType);
    const disabled = isBroadcastDisabled();
    if (disabled && !store.startBroadcast(phase)) return;
    if (disabled && mode !== "swap") {
      store.broadcastFailed(phase, new DisabledTransactionBroadcastError());
      return;
    }

    const onSuccess = (operation: Operation) => {
      try {
        const { mainFromAccount, mainToAccount } = getExchangeMainAccounts(exchange);
        if (
          !disabled &&
          mode === "swap" &&
          isExchangeSwap(exchange) &&
          swapId &&
          magnitudeAwareRate
        ) {
          const params = getUpdateAccountWithUpdaterParams({
            result: { operation, swapId },
            exchange,
            transaction,
            magnitudeAwareRate,
            provider,
          });
          if (params.length) dispatch(updateAccountWithUpdater(...params));
        } else if (mode === "sell" && mainFromAccount) {
          dispatch(
            updateAccountWithUpdater(mainFromAccount.id, account =>
              addSellOperation(account, operation),
            ),
          );
        }
        const ids = new Set(
          [mainFromAccount, mainToAccount].flatMap(account => (account ? [account.id] : [])),
        );
        syncAccountsById([...ids]);
      } catch (error) {
        logger.error("Could not refresh accounts after exchange broadcast", error);
      }
      store.broadcastSucceeded(phase, operation);
    };

    if (disabled) {
      onSuccess(phase.signedOperation.operation);
      return;
    }
    broadcast(phase.signedOperation).then(onSuccess, error =>
      store.broadcastFailed(phase, toExchangeError(error)),
    );
  }, [broadcast, dispatch, phase, store, syncAccountsById]);
}
