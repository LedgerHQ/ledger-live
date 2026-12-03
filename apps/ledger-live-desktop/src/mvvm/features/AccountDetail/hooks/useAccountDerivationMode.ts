import { accountsSlice, type AccountUUID } from "@domain/entity-account";
import { useSelector } from "LLD/hooks/redux";
import type { State } from "~/renderer/reducers";

const { selectAccountDerivationMode } = accountsSlice.getSelectors(
  (state: State) => state.accountEntries,
);

export function useAccountDerivationMode(accountUUID: AccountUUID) {
  return useSelector(state => selectAccountDerivationMode(state, accountUUID));
}
