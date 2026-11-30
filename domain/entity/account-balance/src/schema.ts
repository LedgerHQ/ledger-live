import { z } from "zod";
import { BigNumberStrSchema } from "@shared/schema-primitives";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { AccountUUIDSchema } from "@domain/entity-account";

/** A non-negative integer, in the asset's smallest unit. */
export const AmountStrSchema = BigNumberStrSchema.refine(value => /^\d+$/.test(value), {
  message: "Expected a non-negative integer amount in the asset's smallest unit",
});

export type AmountStr = z.infer<typeof AmountStrSchema>;

/** One pool of an asset inside an account (e.g. Zcash transparent/ironwood, Aleo public/private). */
export const AccountBalancePoolSchema = z.object({
  value: AmountStrSchema,
  locked: AmountStrSchema.optional(),
  pool: z.string().min(1).optional(),
  private: z.boolean().optional(),
});

export type AccountBalancePool = z.infer<typeof AccountBalancePoolSchema>;

/** What one asset of an account amounts to, in crypto only. */
export const AccountAssetBalanceSchema = z.object({
  /** The account's native coin, or one of its tokens. */
  assetId: CryptoOrTokenCurrencyIdSchema,
  balance: AmountStrSchema,
  spendableBalance: AmountStrSchema,
  /** Per-pool breakdown partitioning `balance`, when the family splits funds across pools. */
  pools: z.array(AccountBalancePoolSchema).optional(),
});

export type AccountAssetBalance = z.infer<typeof AccountAssetBalanceSchema>;

export const AccountBalancesStateSchema = z.partialRecord(
  AccountUUIDSchema,
  z.array(AccountAssetBalanceSchema),
);

export type AccountBalancesState = z.infer<typeof AccountBalancesStateSchema>;

export const initialAccountBalancesState: AccountBalancesState = {};

declare module "@domain/entity-account-data" {
  interface AccountDataRegistry {
    /** One row per asset. The source puts the account's native coin first. */
    balance: { query: undefined; result: AccountAssetBalance[] };
  }
}
