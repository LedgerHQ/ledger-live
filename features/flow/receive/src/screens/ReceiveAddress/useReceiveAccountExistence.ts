import { useCallback, useMemo } from "react";
import { useSelector } from "react-redux";
import type { AccountUUID } from "@domain/entity-account";
import {
  accountExistenceSlice,
  type AccountExistence,
  type AccountExistenceState,
} from "@domain/entity-account-existence";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import { useAccountData } from "@features/platform-account-data";
import type { ReceiveKindRead } from "../../logic/toReceiveScreenState";
import type { ReceiveFamilyConfigPort } from "../../types";
import { useKindRead } from "./useKindRead";

type ReceiveExistenceRootState = { accountExistence: AccountExistenceState };

const { selectAccountExistence } = accountExistenceSlice.selectors;

type Params = Readonly<{
  accountUUID: AccountUUID;
  getFamilyConfig: ReceiveFamilyConfigPort | undefined;
  asset: Pick<CryptoOrTokenCurrency, "id" | "type"> | undefined;
  isAssetLoading: boolean;
}>;

export type UseReceiveAccountExistenceResult = Readonly<{
  accountExistence: AccountExistence | undefined;
  /** Its read, only for a family that reads it. */
  accountExistenceRead: ReceiveKindRead<AccountExistence> | undefined;
  /** Reads it again, only for a family that reads it. */
  refreshAccountExistence: () => void;
}>;

/** The account's existence, read only for a family that asks for it: it needs a sync. */
export function useReceiveAccountExistence({
  accountUUID,
  getFamilyConfig,
  asset,
  isAssetLoading,
}: Params): UseReceiveAccountExistenceResult {
  const readsAccountExistence = useMemo(
    () =>
      !!asset && getFamilyConfig?.({ asset, receive: undefined })?.readsAccountExistence === true,
    [asset, getFamilyConfig],
  );
  const read = useAccountData("accountExistence", readsAccountExistence ? accountUUID : undefined);
  const accountExistence = useSelector((state: ReceiveExistenceRootState) =>
    selectAccountExistence(state, accountUUID),
  );
  const { data, pending, error } = useKindRead(accountExistence, read, accountUUID);
  const { refresh } = read;
  const refreshAccountExistence = useCallback(() => {
    if (readsAccountExistence) void refresh();
  }, [readsAccountExistence, refresh]);
  const accountExistenceRead = useMemo(() => {
    // The apps resolve the family config from the asset: until it loads, whether it reads is unknown.
    if (isAssetLoading) return { data: undefined, pending: true, error: undefined };
    return readsAccountExistence ? { data, pending, error } : undefined;
  }, [isAssetLoading, readsAccountExistence, data, pending, error]);
  return { accountExistence, accountExistenceRead, refreshAccountExistence };
}
