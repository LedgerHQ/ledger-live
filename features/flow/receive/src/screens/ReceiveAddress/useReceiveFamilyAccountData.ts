import { useCallback, useMemo } from "react";
import { useSelector } from "react-redux";
import type { AccountUUID } from "@domain/entity-account";
import {
  accountExistenceSlice,
  type AccountExistence,
  type AccountExistenceState,
} from "@domain/entity-account-existence";
import {
  selectAccountReceiveNotices,
  type AccountReceiveNotices,
  type AccountReceiveNoticesState,
} from "@domain/entity-account-receive";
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

export type UseReceiveFamilyAccountDataResult = Readonly<{
  accountExistence: AccountExistence | undefined;
  receiveNotices: AccountReceiveNotices | undefined;
  /** Its read, only for a family that reads it. */
  accountExistenceRead: ReceiveKindRead<AccountExistence> | undefined;
  refreshFamilyData: () => void;
}>;

export function useReceiveFamilyAccountData({
  accountUUID,
  getFamilyConfig,
  asset,
  isAssetLoading,
}: Params): UseReceiveFamilyAccountDataResult {
  const config = useMemo(() => asset && getFamilyConfig?.({ asset }), [asset, getFamilyConfig]);
  const readsAccountExistence = config?.readsAccountExistence === true;
  const noticeUUID = config?.readsReceiveNotices ? accountUUID : undefined;
  const noticesRead = useAccountData("receiveNotices", noticeUUID, { maxAge: 0, watch: true });
  const receiveNotices = useSelector(
    (state: { accountReceiveNotices: AccountReceiveNoticesState }) =>
      noticeUUID ? selectAccountReceiveNotices(state, noticeUUID) : undefined,
  );
  const read = useAccountData("accountExistence", readsAccountExistence ? accountUUID : undefined);
  const accountExistence = useSelector((state: ReceiveExistenceRootState) =>
    selectAccountExistence(state, accountUUID),
  );
  const { data, pending, error } = useKindRead(accountExistence, read, accountUUID);
  const { refresh } = read;
  const { refresh: refreshNotices } = noticesRead;
  const refreshFamilyData = useCallback(() => {
    if (readsAccountExistence) void refresh();
    if (noticeUUID) void refreshNotices();
  }, [readsAccountExistence, refresh, noticeUUID, refreshNotices]);
  const accountExistenceRead = useMemo(() => {
    // The apps resolve the family config from the asset: until it loads, whether it reads is unknown.
    if (isAssetLoading) return { data: undefined, pending: true, error: undefined };
    return readsAccountExistence ? { data, pending, error } : undefined;
  }, [isAssetLoading, readsAccountExistence, data, pending, error]);
  return {
    accountExistence,
    accountExistenceRead,
    receiveNotices:
      noticesRead.accountUUID && !noticesRead.pending && !noticesRead.error
        ? receiveNotices
        : undefined,
    refreshFamilyData,
  };
}
