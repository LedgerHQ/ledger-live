import { accountsSlice, type AccountsState } from "@domain/entity-account";
import {
  selectAccountDisplayNameByUUID,
  type AccountNamesState,
} from "@domain/entity-account-name";
import { AddressSchema, NetworkIdSchema } from "@domain/entity-network";

export type SenderAccountState = {
  accountEntries: AccountsState;
  wallet: { accountNames: AccountNamesState };
};

const { selectAccountUUIDByAddress } = accountsSlice.getSelectors(
  (state: SenderAccountState) => state.accountEntries,
);

export function selectSenderAccountName(
  state: SenderAccountState,
  network: string,
  address: string,
): string | undefined {
  const networkId = NetworkIdSchema.safeParse(network);
  const senderAddress = AddressSchema.safeParse(address);
  if (!networkId.success || !senderAddress.success) return undefined;
  const accountUUID = selectAccountUUIDByAddress(state, networkId.data, senderAddress.data);
  return accountUUID
    ? selectAccountDisplayNameByUUID(state.wallet.accountNames, state.accountEntries, accountUUID)
    : undefined;
}
