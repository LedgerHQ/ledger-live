import { z } from "zod";
import { DateTimeIsoSchema } from "@shared/schema-primitives";
import { FiatCurrencyTickerSchema, type FiatCurrencyTicker } from "@domain/entity-currency-fiat";
import { AmountStrSchema } from "@domain/entity-account-balance";
import {
  CryptoOrTokenCurrencyIdSchema,
  type CryptoOrTokenCurrencyId,
} from "@domain/entity-currency";
import { AccountUUIDSchema } from "@domain/entity-account";
import { AddressSchema } from "@domain/entity-network";

export const OperationIdSchema = z.string().min(1).brand<"OperationId">();
export const TransactionHashSchema = z.string().min(1).brand<"TransactionHash">();

/** Mirrors the operation types of `@ledgerhq/types-live`, for backward compatibility. */
export const OPERATION_TYPES = [
  "IN",
  "OUT",
  "NONE",
  "CREATE",
  "REVEAL",
  "UNKNOWN",
  "DELEGATE",
  "UNDELEGATE",
  "REDELEGATE",
  "REWARD",
  "FEES",
  "FREEZE",
  "UNFREEZE",
  "WITHDRAW_EXPIRE_UNFREEZE",
  "UNDELEGATE_RESOURCE",
  "LEGACY_UNFREEZE",
  "VOTE",
  "REWARD_PAYOUT",
  "BOND",
  "UNBOND",
  "WITHDRAW_UNBONDED",
  "SET_CONTROLLER",
  "SLASH",
  "NOMINATE",
  "CHILL",
  "APPROVE",
  "OPT_IN",
  "OPT_OUT",
  "OPT_EDIT",
  "LOCK",
  "UNLOCK",
  "WITHDRAW",
  "REVOKE",
  "ACTIVATE",
  "REGISTER",
  "NFT_IN",
  "NFT_OUT",
  "STAKE",
  "UNSTAKE",
  "WITHDRAW_UNSTAKED",
  "FINALIZE_UNSTAKE",
  "BURN",
  "ASSOCIATE_TOKEN",
  "CONTRACT_CALL",
  "UPDATE_ACCOUNT",
  "PRE_APPROVAL",
  "TRANSFER_PROPOSAL",
  "TRANSFER_REJECTED",
  "TRANSFER_WITHDRAWN",
  "SHIELDED_TX_SAPLING_IN",
  "SHIELDED_TX_SAPLING_OUT",
  "SHIELDED_TX_ORCHARD_IN",
  "SHIELDED_TX_ORCHARD_OUT",
  "SHIELDED_TX_IRONWOOD_IN",
  "SHIELDED_TX_IRONWOOD_OUT",
  "SHIELDED_TX_INTERNAL",
  "STAKE_NEURON",
  "TOP_UP_NEURON",
] as const;

export const OperationTypeSchema = z.enum(OPERATION_TYPES);

export const OperationCountervaluesSchema = z.partialRecord(
  FiatCurrencyTickerSchema,
  AmountStrSchema,
);

/** One operation of an account. A token, sub or internal operation is its own row, pointing at its parent. */
export const AccountOperationSchema = z.object({
  id: OperationIdSchema,
  hash: TransactionHashSchema,
  type: OperationTypeSchema,
  /** The asset `value` and `fee` are expressed in. */
  assetId: CryptoOrTokenCurrencyIdSchema,
  value: AmountStrSchema,
  fee: AmountStrSchema,
  senders: z.array(AddressSchema),
  recipients: z.array(AddressSchema),
  /** Whether the operation is confirmed according to its source at read time (`false` while pending or unconfirmed). */
  confirmed: z.boolean(),
  date: DateTimeIsoSchema,
  hasFailed: z.boolean().optional(),
  parentId: OperationIdSchema.optional(),
  /** What `value` was worth at `date`, in the fiat's smallest unit, for the fiat the read asked for. */
  countervalues: OperationCountervaluesSchema.optional(),
});

/** A row as stored once for every query: what it is worth depends on the query, so it lives with the window. */
export const StoredAccountOperationSchema = AccountOperationSchema.omit({ countervalues: true });

export type OperationId = z.infer<typeof OperationIdSchema>;
export type TransactionHash = z.infer<typeof TransactionHashSchema>;
export type OperationType = z.infer<typeof OperationTypeSchema>;
export type AccountOperation = z.infer<typeof AccountOperationSchema>;
export type StoredAccountOperation = z.infer<typeof StoredAccountOperationSchema>;
export type OperationCountervalues = z.infer<typeof OperationCountervaluesSchema>;

/** What a read asks for; the cursor is not part of it, the framework carries it. Each query has its own window. */
export type AccountOperationsQuery = {
  /** The fiat each operation is valued in, at its date, into `countervalues`. */
  countervalue?: FiatCurrencyTicker;
  /** Rows wished per page; a source may return more or fewer, only `nextCursor` says more exist. */
  limit?: number;
  /** Only the operations of this asset of the account, e.g. one of its tokens. */
  filterAsset?: CryptoOrTokenCurrencyId;
};

export type AccountOperationsPage = {
  operations: AccountOperation[];
  /** Absent at the end of the list. */
  nextCursor?: string;
  /** How many operations the account has in the scope of the query, loaded or not; absent when the source does not know. */
  total?: number;
};

/** The operations of one account: each row once, and the loaded window of each query. */
export const AccountOperationsEntrySchema = z.object({
  /** Every row a window lists, whatever query read it. */
  byId: z.partialRecord(OperationIdSchema, StoredAccountOperationSchema),
  /** By query, as `accountDataQueryKey` writes it: its loaded window, newest first. */
  windows: z.partialRecord(z.string(), z.array(OperationIdSchema)),
  /** By query, the countervalues its read returned for each row of its window. */
  countervalues: z.partialRecord(
    z.string(),
    z.partialRecord(OperationIdSchema, OperationCountervaluesSchema),
  ),
  /** The `revision` of the answer each row of `byId` comes from: an older answer of another query never overwrites it. */
  revisionById: z.partialRecord(OperationIdSchema, z.number()),
  totals: z.partialRecord(z.string(), z.number().int().nonnegative()),
});

export const AccountOperationsStateSchema = z.partialRecord(
  AccountUUIDSchema,
  AccountOperationsEntrySchema,
);

export type AccountOperationsEntry = z.infer<typeof AccountOperationsEntrySchema>;

export type AccountOperationsState = z.infer<typeof AccountOperationsStateSchema>;

export const initialAccountOperationsState: AccountOperationsState = {};

declare module "@domain/entity-account-data" {
  interface AccountDataRegistry {
    /** Newest first, pending first; token operations are rows of their own. */
    operations: { query: AccountOperationsQuery | undefined; result: AccountOperationsPage };
  }
}
