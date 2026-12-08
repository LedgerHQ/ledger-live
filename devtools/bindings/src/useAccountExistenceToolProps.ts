import { useCallback, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { ThunkDispatch, UnknownAction } from "@reduxjs/toolkit";
import type { DevToolsConfig } from "@devtools/registry";
import { fetchAccountData } from "@domain/api-account-data";
import { accountsSlice, type AccountsState } from "@domain/entity-account";
import { accountDataQueryKey, type AccountDataRootState } from "@domain/entity-account-data";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import {
  accountExistenceSlice,
  type AccountExistenceState,
} from "@domain/entity-account-existence";

type AccountExistenceToolProps = Extract<
  DevToolsConfig[number],
  { id: "account-existence" }
>["config"];

/** Both apps mount the accounts slice at `accountEntries`. */
type State = AccountDataRootState & {
  accountExistence: AccountExistenceState;
  accountEntries: AccountsState;
};

type Dispatch = ThunkDispatch<State, unknown, UnknownAction>;

const { selectAccountEntries } = accountsSlice.getSelectors((state: State) => state.accountEntries);

export function useAccountExistenceToolProps(): AccountExistenceToolProps {
  const dispatch = useDispatch<Dispatch>();
  const entries = useSelector(selectAccountEntries);
  const existences = useSelector(accountExistenceSlice.selectSlice);
  const reads = useSelector((state: State) => state.accountData.accountExistence);

  const descriptors = useMemo(
    () => new Map<string, AccountDescriptor>(entries.map(e => [e.accountUUID, e.descriptor])),
    [entries],
  );

  const read = useCallback(
    (descriptor: AccountDescriptor) => {
      dispatch(fetchAccountData("accountExistence", descriptor, { maxAge: 0 }));
    },
    [dispatch],
  );

  const onRead = useCallback(
    (accountUUID: string) => {
      const descriptor = descriptors.get(accountUUID);
      if (descriptor) read(descriptor);
    },
    [descriptors, read],
  );

  const onReadAll = useCallback(() => descriptors.forEach(read), [descriptors, read]);

  const accounts = useMemo(
    () =>
      entries.map(({ accountUUID, descriptor }) => {
        const status = reads?.[accountUUID]?.[accountDataQueryKey(undefined)];
        return {
          accountUUID,
          descriptor: JSON.stringify(descriptor, null, 2),
          reading: status?.request !== undefined,
          error: status?.error && `${status.error.name}: ${status.error.message}`,
          sourceId: status?.sourceId,
          readAt: status?.readAt,
          used: existences[accountUUID]?.existence.used,
        };
      }),
    [entries, existences, reads],
  );

  return { accounts, onRead, onReadAll };
}
