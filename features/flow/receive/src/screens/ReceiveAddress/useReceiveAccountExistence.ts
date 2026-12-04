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
import type { ReceiveFamilyConfigPort } from "../../types";

type ReceiveExistenceRootState = { accountExistence: AccountExistenceState };

const { selectAccountExistence } = accountExistenceSlice.selectors;

type Params = Readonly<{
  accountUUID: AccountUUID;
  getFamilyConfig: ReceiveFamilyConfigPort | undefined;
  asset: Pick<CryptoOrTokenCurrency, "id" | "type"> | undefined;
}>;

export type UseReceiveAccountExistenceResult = Readonly<{
  accountExistence: AccountExistence | undefined;
  /** Reads it again, only for a family that reads it. */
  refreshAccountExistence: () => void;
}>;

/** The account's existence, read only for a family that asks for it: it needs a sync. */
export function useReceiveAccountExistence({
  accountUUID,
  getFamilyConfig,
  asset,
}: Params): UseReceiveAccountExistenceResult {
  const readsAccountExistence = useMemo(
    () =>
      !!asset && getFamilyConfig?.({ asset, receive: undefined })?.readsAccountExistence === true,
    [asset, getFamilyConfig],
  );
  const { refresh } = useAccountData(
    "accountExistence",
    readsAccountExistence ? accountUUID : undefined,
  );
  const accountExistence = useSelector((state: ReceiveExistenceRootState) =>
    selectAccountExistence(state, accountUUID),
  );
  const refreshAccountExistence = useCallback(() => {
    if (readsAccountExistence) void refresh();
  }, [readsAccountExistence, refresh]);
  return { accountExistence, refreshAccountExistence };
}
