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

/** What the account must do first to transact, whatever the asset. */
export const AccountGateResultSchema = z.object({
  /** Null when there is no gate. */
  gate: AccountGateSchema.nullable(),
});

export type AccountGateResult = z.infer<typeof AccountGateResultSchema>;

/** The account must activate the asset before it holds it (Hedera, Algorand, Stellar, XRP); how is the family's. */
export const AssetGateSchema = z.object({ type: z.literal("activation") });

export type AssetGate = z.infer<typeof AssetGateSchema>;

/** Whether the account can hold one asset. */
export const AssetGateResultSchema = z.object({
  /** Null only when there is no gate: always for the native coin. */
  gate: AssetGateSchema.nullable(),
});

export type AssetGateResult = z.infer<typeof AssetGateResultSchema>;

/** The asset to read: a token of the account's network or its native coin. */
export type AssetGateQuery = { assetId: CryptoOrTokenCurrencyId };

/** The gate of one asset, which the slice keys it by. */
export const AccountAssetGateSchema = z.object({
  assetId: CryptoOrTokenCurrencyIdSchema,
  gate: AssetGateSchema.nullable(),
});

export type AccountAssetGate = z.infer<typeof AccountAssetGateSchema>;

export const AccountGateEntrySchema = z.object({
  revision: z.number(),
  gate: AccountGateSchema.nullable(),
});

export type AccountGateEntry = z.infer<typeof AccountGateEntrySchema>;

export const AssetGateEntrySchema = z.object({
  revision: z.number(),
  gate: AssetGateSchema.nullable(),
});

export type AssetGateEntry = z.infer<typeof AssetGateEntrySchema>;

/** Each answer with the `revision` it comes from: the account read, then one entry per asset read. */
export const AccountGatesSchema = z.object({
  account: AccountGateEntrySchema.optional(),
  assets: z.partialRecord(CryptoOrTokenCurrencyIdSchema, AssetGateEntrySchema),
});

export type AccountGates = z.infer<typeof AccountGatesSchema>;

export const AccountGateStateSchema = z.partialRecord(AccountUUIDSchema, AccountGatesSchema);

export type AccountGateState = z.infer<typeof AccountGateStateSchema>;

export const initialAccountGateState: AccountGateState = {};

declare module "@domain/entity-account-data" {
  interface AccountDataRegistry {
    accountGate: { query: undefined; result: AccountGateResult };
    /** The result names its asset, which the slice keys the gate by. */
    assetGate: { query: AssetGateQuery; result: AccountAssetGate };
  }
}
