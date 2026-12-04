import { useCallback, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { accountsSlice, type AccountsState, type AccountUUID } from "@domain/entity-account";
import { selectAccountReceive, type WithAccountReceives } from "@domain/entity-account-receive";
import { accountGateSlice, type AccountGateState } from "@domain/entity-account-gate";
import type { CryptoOrTokenCurrencyId } from "@domain/entity-currency";
import { useAccountData, type UseAccountDataResult } from "@features/platform-account-data";
import { AccountNotFound } from "../../errors";
import {
  toReceiveScreenState,
  type ReceiveKindRead,
  type ReceiveScreenState,
} from "../../logic/toReceiveScreenState";

type ReceiveScreenRootState = WithAccountReceives & {
  accountEntries: AccountsState;
  accountGate: AccountGateState;
};

/** The screen state; on `error`, `retry` reads the failed kinds again. */
export type ReceiveScreenData =
  | Exclude<ReceiveScreenState, { type: "error" }>
  | Readonly<{ type: "error"; retry: () => void; error: unknown }>;

export type UseReceiveScreenDataResult = Readonly<{
  data: ReceiveScreenData;
  /**
   * Reads the account's receive and gates again, once the user may have onboarded or activated,
   * then again while the gate stays: the chain or the sync cache may not show it yet.
   */
  refreshGate: () => void;
}>;

const GATE_FOLLOW_UP_DELAY = 10_000;
const GATE_FOLLOW_UPS = 6;

const { selectAccountEntry } = accountsSlice.getSelectors(
  (state: ReceiveScreenRootState) => state.accountEntries,
);
const { selectAccountGate, selectAssetGate } = accountGateSlice.selectors;

function useKindRead<T>(
  data: T | undefined,
  read: UseAccountDataResult,
  readKey: string,
): ReceiveKindRead<T> {
  const [requestedKey, setRequestedKey] = useState<string>();
  const isRequestedByScreen = requestedKey === readKey;
  const nextRequestedKey = read.pending || isRequestedByScreen ? readKey : undefined;
  if (nextRequestedKey !== requestedKey) setRequestedKey(nextRequestedKey);
  const isMissing = data === undefined;
  return {
    data,
    pending: read.pending,
    error: isMissing && isRequestedByScreen ? read.error : undefined,
  };
}

/** Reads `assetGate` for any asset: the native coin answers no gate. */
export function useReceiveScreenData(
  accountUUID: AccountUUID,
  assetId: CryptoOrTokenCurrencyId,
): UseReceiveScreenDataResult {
  const hasAccount = useSelector(
    (state: ReceiveScreenRootState) => selectAccountEntry(state, accountUUID) !== undefined,
  );
  const assetQuery = useMemo(() => ({ assetId }), [assetId]);

  const receiveRead = useAccountData("receive", accountUUID);
  const accountGateRead = useAccountData("accountGate", accountUUID);
  const assetGateRead = useAccountData("assetGate", accountUUID, {
    query: assetQuery,
  });

  const receive = useSelector((state: ReceiveScreenRootState) =>
    selectAccountReceive(state, accountUUID),
  );
  const accountGate = useSelector((state: ReceiveScreenRootState) =>
    selectAccountGate(state, accountUUID),
  );
  const assetGate = useSelector((state: ReceiveScreenRootState) =>
    selectAssetGate(state, accountUUID, assetId),
  );

  const reads = {
    receive: useKindRead(receive, receiveRead, accountUUID),
    accountGate: useKindRead(accountGate, accountGateRead, accountUUID),
    assetGate: useKindRead(assetGate, assetGateRead, `${accountUUID}/${assetId}`),
  };
  const accountNotFound = useMemo(
    () => (hasAccount ? undefined : new AccountNotFound()),
    [hasAccount],
  );
  const state: ReceiveScreenState = accountNotFound
    ? { type: "error", error: accountNotFound }
    : toReceiveScreenState(reads);

  const isReceiveFailed = reads.receive.error !== undefined;
  const isAccountGateFailed = reads.accountGate.error !== undefined;
  const isAssetGateFailed = reads.assetGate.error !== undefined;
  const { refresh: refreshReceive } = receiveRead;
  const { refresh: refreshAccountGate } = accountGateRead;
  const { refresh: refreshAssetGate } = assetGateRead;
  const retry = useCallback(() => {
    if (isReceiveFailed) void refreshReceive();
    if (isAccountGateFailed) void refreshAccountGate();
    if (isAssetGateFailed) void refreshAssetGate();
  }, [
    isReceiveFailed,
    isAccountGateFailed,
    isAssetGateFailed,
    refreshReceive,
    refreshAccountGate,
    refreshAssetGate,
  ]);

  const readGateAgain = useCallback(() => {
    void refreshReceive();
    void refreshAccountGate();
    void refreshAssetGate();
  }, [refreshReceive, refreshAccountGate, refreshAssetGate]);

  const [followUps, setFollowUps] = useState(0);
  const refreshGate = useCallback(() => {
    readGateAgain();
    setFollowUps(GATE_FOLLOW_UPS);
  }, [readGateAgain]);
  const isGated = state.type === "onboardingRequired" || state.type === "activationRequired";
  useEffect(() => {
    if (!isGated || followUps === 0) return;
    const timer = setTimeout(() => {
      readGateAgain();
      setFollowUps(remaining => remaining - 1);
    }, GATE_FOLLOW_UP_DELAY);
    return () => clearTimeout(timer);
  }, [isGated, followUps, readGateAgain]);

  return {
    data: state.type === "error" ? { ...state, retry } : state,
    refreshGate,
  };
}
