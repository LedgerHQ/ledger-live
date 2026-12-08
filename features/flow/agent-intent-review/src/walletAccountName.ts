import { accountsSlice, type AccountsState } from "@domain/entity-account";
import {
  selectAccountDisplayNameByUUID,
  type AccountNamesState,
} from "@domain/entity-account-name";
import { AddressSchema, NetworkIdSchema } from "@domain/entity-network";

export type WalletAccountState = {
  accountEntries: AccountsState;
  wallet: { accountNames: AccountNamesState };
};

const { selectAccountUUIDByAddress } = accountsSlice.getSelectors(
  (state: WalletAccountState) => state.accountEntries,
);

export function selectWalletAccountName(
  state: WalletAccountState,
  network: string,
  address: string,
): string | undefined {
  const networkId = NetworkIdSchema.safeParse(network);
  const accountAddress = AddressSchema.safeParse(address);
  if (!networkId.success || !accountAddress.success) return undefined;
  const accountUUID = selectAccountUUIDByAddress(state, networkId.data, accountAddress.data);
  return accountUUID
    ? selectAccountDisplayNameByUUID(state.wallet.accountNames, state.accountEntries, accountUUID)
    : undefined;
}
