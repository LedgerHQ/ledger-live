import { useCallback, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { ThunkDispatch, UnknownAction } from "@reduxjs/toolkit";
import type { DevToolsConfig } from "@devtools/registry";
import { fetchAccountData } from "@domain/api-account-data";
import { accountsSlice, type AccountsState } from "@domain/entity-account";
import {
  accountDataQueryKey,
  type AccountDataRootState,
  type AccountDataStatus,
} from "@domain/entity-account-data";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import {
  accountExistenceSlice,
  type AccountExistenceState,
} from "@domain/entity-account-existence";
import {
  accountGateSlice,
  receiveGate,
  sendGate,
  type AccountGate,
  type AccountGateState,
  type AssetGate,
} from "@domain/entity-account-gate";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";

type AccountStatusToolProps = Extract<DevToolsConfig[number], { id: "account-status" }>["config"];

/** Both apps mount the accounts slice at `accountEntries`. */
type State = AccountDataRootState & {
  accountExistence: AccountExistenceState;
  accountGate: AccountGateState;
  accountEntries: AccountsState;
};

type Dispatch = ThunkDispatch<State, unknown, UnknownAction>;

const { selectAccountEntries } = accountsSlice.getSelectors((state: State) => state.accountEntries);

function describeGate(gate: AccountGate | AssetGate | null): string {
  return gate === null ? "none" : gate.type;
}

const describeRead = (...statuses: readonly (AccountDataStatus | undefined)[]) => {
  const failed = statuses.find(status => status?.error);
  const answered = statuses.find(status => status?.sourceId);
  return {
    reading: statuses.some(status => status?.request !== undefined),
    error: failed?.error && `${failed.error.name}: ${failed.error.message}`,
    sourceId: answered?.sourceId,
    readAt: answered?.readAt,
  };
};

export function useAccountStatusToolProps(): AccountStatusToolProps {
  const dispatch = useDispatch<Dispatch>();
  const entries = useSelector(selectAccountEntries);
  const existences = useSelector(accountExistenceSlice.selectSlice);
  const gates = useSelector(accountGateSlice.selectSlice);
  const existenceReads = useSelector((state: State) => state.accountData.accountExistence);
  const gateReads = useSelector((state: State) => state.accountData.accountGate);
  const assetReads = useSelector((state: State) => state.accountData.assetGate);
  // The assets asked per account, so a read that failed or is pending still shows.
  const [asked, setAsked] = useState<Record<string, readonly string[]>>({});

  const descriptors = useMemo(
    () => new Map<string, AccountDescriptor>(entries.map(e => [e.accountUUID, e.descriptor])),
    [entries],
  );
  const descriptorsJson = useMemo(
    () => new Map(entries.map(e => [e.accountUUID, JSON.stringify(e.descriptor, null, 2)])),
    [entries],
  );

  const read = useCallback(
    (descriptor: AccountDescriptor) => {
      dispatch(fetchAccountData("accountExistence", descriptor, { maxAge: 0 }));
      dispatch(fetchAccountData("accountGate", descriptor, { maxAge: 0 }));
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

  const onReadAsset = useCallback(
    (accountUUID: string, assetId: string) => {
      const descriptor = descriptors.get(accountUUID);
      const parsed = CryptoOrTokenCurrencyIdSchema.safeParse(assetId);
      if (!descriptor || !parsed.success) return;
      setAsked(previous => {
        const assets = previous[accountUUID] ?? [];
        return assets.includes(assetId)
          ? previous
          : { ...previous, [accountUUID]: [...assets, assetId] };
      });
      dispatch(
        fetchAccountData("assetGate", descriptor, {
          query: { assetId: parsed.data },
          maxAge: 0,
        }),
      );
    },
    [descriptors, dispatch],
  );

  const accounts = useMemo(
    () =>
      entries.map(({ accountUUID }) => {
        const stored = gates[accountUUID];
        const existence = existences[accountUUID]?.existence;
        const account = stored?.account && { gate: stored.account.gate };
        const storedAssets = new Map(Object.entries(stored?.assets ?? {}));
        const assetIds = [...new Set([...storedAssets.keys(), ...(asked[accountUUID] ?? [])])];
        return {
          accountUUID,
          descriptor: descriptorsJson.get(accountUUID),
          ...describeRead(
            existenceReads?.[accountUUID]?.[accountDataQueryKey(undefined)],
            gateReads?.[accountUUID]?.[accountDataQueryKey(undefined)],
          ),
          used: existence?.used,
          gate: account && describeGate(account.gate),
          sendGate: account && describeGate(sendGate(account)),
          assets: assetIds.map(assetId => {
            const asset = storedAssets.get(assetId);
            return {
              assetId,
              ...describeRead(assetReads?.[accountUUID]?.[accountDataQueryKey({ assetId })]),
              gate: asset && describeGate(asset.gate),
              receiveGate: asset && account && describeGate(receiveGate(account, asset)),
            };
          }),
        };
      }),
    [entries, descriptorsJson, existences, gates, existenceReads, gateReads, assetReads, asked],
  );

  return { accounts, onRead, onReadAll, onReadAsset };
}
