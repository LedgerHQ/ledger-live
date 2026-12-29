import type { GetTransactionStatusResponse as WireResponse } from "@ledgerhq/wallet-api-exchange-module";
import type { AnyAccountId, WalletApiAccountId } from "@ledgerhq/types-live";

export { TransactionStatus } from "@ledgerhq/wallet-api-exchange-module";

export type {
  TransactionStatusInput,
  TransactionStatusValue,
  GetTransactionStatusArgs,
  GetTransactionStatusWireArgs,
} from "@ledgerhq/wallet-api-exchange-module";

/** The status of a swap, with the ids of the accounts in the app. */
export type GetTransactionStatusResponse = Omit<WireResponse, "fromAccountId" | "toAccountId"> & {
  fromAccountId?: AnyAccountId;
  toAccountId?: AnyAccountId;
};

/** The status of a swap, as sent to a live app. */
export type GetTransactionStatusWireResponse = Omit<
  WireResponse,
  "fromAccountId" | "toAccountId"
> & {
  fromAccountId?: WalletApiAccountId;
  toAccountId?: WalletApiAccountId;
};
