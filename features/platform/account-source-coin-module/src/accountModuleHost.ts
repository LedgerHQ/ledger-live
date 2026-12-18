import type { SigningDevice } from "@domain/api-account-transaction";
import type { AccountUUID } from "@domain/entity-account";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import type { AccountReceive } from "@domain/entity-account-receive";
import type { AccountLock, AccountStoresOf } from "@features/platform-coin-modules";
import type {
  AccountContext,
  AccountData,
  AccountModuleApi,
  AccountTypes,
  CraftedAccountTransaction,
  DerivedAddress,
} from "@ledgerhq/account-module-framework";
import type { AssetInfo } from "@ledgerhq/coin-module-framework/api/types";

export type AccountDataWithSecrets<S extends AccountTypes["state"] = AccountTypes["state"]> =
  AccountData<S> & {
    /** In-memory per-account secrets (a viewing key), never written to the stores. */
    readonly secrets?: Record<string, unknown>;
  };

export type AccountModuleAccountStatus = {
  readonly activated?: boolean;
  readonly used?: boolean;
};

export type AccountModuleBinding<T extends AccountTypes = AccountTypes> = {
  readonly module: AccountModuleApi<T>;
  readonly context: AccountContext;
  /** Rejects with `AccountDataNotServedError` when the descriptor is not one the module reads. */
  accountDataOf(
    accountUUID: AccountUUID,
    descriptor: AccountDescriptor,
  ): Promise<AccountDataWithSecrets<T["state"]>>;
  /** A balance or staking read with a module and an account state no other read shares, so it takes no account lock; absent, the read refreshes the shared account under the lock. */
  readAlone?(
    accountUUID: AccountUUID,
    descriptor: AccountDescriptor,
  ): Promise<{ module: AccountModuleApi<T>; account: AccountDataWithSecrets<T["state"]> }>;
  /** The shielded receive address of a dual-pool chain. */
  getShieldedAddress?(
    context: AccountContext,
    account: AccountDataWithSecrets<T["state"]>,
  ): Promise<DerivedAddress | undefined>;
  getAccountStatus?(key: string, signal?: AbortSignal): Promise<AccountModuleAccountStatus>;
  resolveTokenId?(asset: AssetInfo): Promise<string | undefined>;
  /** The native entries are disjoint parts of the account, to be summed. */
  readonly partitionsNativeBalance?: boolean;
  /** False when the balance read is left to the next source: no balance read in the coin module, or funds held in staking positions only FullSync totals. */
  readonly servesBalance?: boolean;
  /** Absent or false, the staking read is left to the next source. */
  readonly servesStaking?: boolean;
  /** Signs a crafted transaction on the session the Device Intent opened; absent, the source does not send from the account. */
  signTransaction?(
    device: SigningDevice,
    account: AccountData<T["state"]>,
    crafted: CraftedAccountTransaction,
  ): Promise<{ signatures: string[]; pubkey?: string }>;
  /** Frees what a crafted transaction holds (the inputs of a UTXO send) when it is never broadcast. */
  releaseReservation?(
    account: AccountData<T["state"]>,
    crafted: CraftedAccountTransaction,
  ): Promise<void>;
};

export type AccountModuleHost = {
  /** Synchronous check from the currency id derived from `AccountDescriptor.network`. */
  isCurrencySupported(currencyId: string): boolean;
  supportsUtxo?(currencyId: string): boolean;
  /** Absent, no operations are served. */
  servesOperations?(descriptor: AccountDescriptor): boolean;
  /** Absent, no receive is served. */
  servesReceive?(descriptor: AccountDescriptor): boolean;
  /** The receive of an account read from its descriptor, with no network and no account module; `undefined` when the account module answers it. */
  receiveFromDescriptor?(descriptor: AccountDescriptor): AccountReceive | undefined;
  /** The memo a sender can attach to the receive address, when the currency has one. */
  withReceiveMemo?(currencyId: string, receive: AccountReceive): AccountReceive;
  /** `undefined` to fall through. */
  getAccountModule(currencyId: string): Promise<AccountModuleBinding | undefined>;
  blacklistedTokenIds?(): readonly string[];
  /** Shared by every source and writer of the same stores; the source uses its own when absent. */
  readonly lock?: AccountLock;
  /** The only copy of each account's state and history: every writer goes through it. */
  readonly storesOf?: AccountStoresOf;
};
