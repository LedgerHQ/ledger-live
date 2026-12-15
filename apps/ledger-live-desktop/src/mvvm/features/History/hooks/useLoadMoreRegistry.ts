import { useMemo, useState } from "react";
import type { AccountUUID } from "@domain/entity-account";

type LoadMore = () => Promise<void>;

export type LoadMoreRegistry = {
  register: (accountUUID: AccountUUID, loadMore: LoadMore) => () => void;
  loadMore: (accountUUIDs: readonly AccountUUID[]) => Promise<void>;
};

export function useLoadMoreRegistry(): LoadMoreRegistry {
  const [byAccount] = useState(() => new Map<AccountUUID, LoadMore>());

  return useMemo(
    () => ({
      register: (accountUUID, loadMore) => {
        byAccount.set(accountUUID, loadMore);
        return () => {
          if (byAccount.get(accountUUID) === loadMore) byAccount.delete(accountUUID);
        };
      },
      loadMore: async accountUUIDs => {
        await Promise.all(accountUUIDs.map(accountUUID => byAccount.get(accountUUID)?.()));
      },
    }),
    [byAccount],
  );
}
