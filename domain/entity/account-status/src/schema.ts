import { z } from "zod";
import {
  CryptoOrTokenCurrencyIdSchema,
  type CryptoOrTokenCurrencyId,
} from "@domain/entity-currency";
import { AccountUUIDSchema } from "@domain/entity-account";

/** An on-chain step the account must take before it transacts, whatever the asset. */
export const AccountGateSchema = z.discriminatedUnion("type", [
  /** Not registered on the network yet (Canton party, Concordium credential): it can neither receive nor send. */
  z.object({ type: z.literal("onboarding") }),
]);

export type AccountGate = z.infer<typeof AccountGateSchema>;

/** What the account must do first to transact, whatever the asset, read without `used`, which may take a sync. */
export const AccountGateStatusSchema = z.object({ gate: AccountGateSchema.nullable() });

export type AccountGateStatus = z.infer<typeof AccountGateStatusSchema>;

/** Whether the account was ever used, and what it must do first to transact, whatever the asset. */
export const AccountStatusSchema = AccountGateStatusSchema.extend({
  /** Ever used: it has a transaction, or a balance of any asset, as the legacy scan's `Account.used`. */
  used: z.boolean(),
});

export type AccountStatus = z.infer<typeof AccountStatusSchema>;

/** The account must activate the asset before it holds it (Hedera, Algorand, Stellar, XRP); how is the family's. */
export const AssetGateSchema = z.object({ type: z.literal("activation") });

export type AssetGate = z.infer<typeof AssetGateSchema>;

/** Whether the account can hold one asset. */
export const AssetStatusSchema = z.object({
  /** Null only when there is no gate: always for the native coin. */
  gate: AssetGateSchema.nullable(),
});

export type AssetStatus = z.infer<typeof AssetStatusSchema>;

/** The asset to read: a token of the account's network or its native coin. */
export type AssetStatusQuery = { assetId: CryptoOrTokenCurrencyId };

/** The status of one asset, which the slice keys it by. */
export const AccountAssetStatusSchema = z.object({
  assetId: CryptoOrTokenCurrencyIdSchema,
  status: AssetStatusSchema,
});

export type AccountAssetStatus = z.infer<typeof AccountAssetStatusSchema>;

export const AccountStatusEntrySchema = z.object({
  revision: z.number(),
  status: AccountStatusSchema,
});

export type AccountStatusEntry = z.infer<typeof AccountStatusEntrySchema>;

export const AccountGateEntrySchema = z.object({
  revision: z.number(),
  status: AccountGateStatusSchema,
});

export type AccountGateEntry = z.infer<typeof AccountGateEntrySchema>;

export const AssetStatusEntrySchema = z.object({
  revision: z.number(),
  status: AssetStatusSchema,
});

export type AssetStatusEntry = z.infer<typeof AssetStatusEntrySchema>;

/** Each answer with the `revision` it comes from: the account read, its gate read, then one entry per asset read. */
export const AccountStatusesSchema = z.object({
  account: AccountStatusEntrySchema.optional(),
  gate: AccountGateEntrySchema.optional(),
  assets: z.partialRecord(CryptoOrTokenCurrencyIdSchema, AssetStatusEntrySchema),
});

export type AccountStatuses = z.infer<typeof AccountStatusesSchema>;

export const AccountStatusStateSchema = z.partialRecord(AccountUUIDSchema, AccountStatusesSchema);

export type AccountStatusState = z.infer<typeof AccountStatusStateSchema>;

export const initialAccountStatusState: AccountStatusState = {};

declare module "@domain/entity-account-data" {
  interface AccountDataRegistry {
    accountStatus: { query: undefined; result: AccountStatus };
    accountGate: { query: undefined; result: AccountGateStatus };
    /** The result names its asset, which the slice keys the status by. */
    assetStatus: { query: AssetStatusQuery; result: AccountAssetStatus };
  }
}
