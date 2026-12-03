import type { AccountUUID } from "@domain/entity-account";
import { selectAccountDisplayNameByUUID } from "@domain/entity-account-name";
import { useSelector } from "LLD/hooks/redux";

export function useAccountDisplayName(accountUUID: AccountUUID): string | undefined {
  return useSelector(state =>
    selectAccountDisplayNameByUUID(state.wallet.accountNames, state.accountEntries, accountUUID),
  );
}
