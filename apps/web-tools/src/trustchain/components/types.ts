import { Account } from "@ledgerhq/types-live";
import { type RemoteAccountEntry } from "@domain/entity-account";
import { type WSState } from "@domain/entity-wallet-sync";
import { type AccountNamesState } from "@domain/entity-account-name";
import { type Contact } from "@domain/entity-contact";
import { type RecentAddressesState } from "@domain/entity-recent-addresses";

export type WalletState = {
  accountNames: AccountNamesState;
  contacts: Contact[];
  walletSyncState: WSState;
  recentAddresses: RecentAddressesState;
};

export type State = {
  accounts: Account[];
  walletState: WalletState;
  remoteAccounts: RemoteAccountEntry[];
};
