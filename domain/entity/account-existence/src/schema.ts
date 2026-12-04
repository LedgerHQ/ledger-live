import { z } from "zod";
import { AccountUUIDSchema } from "@domain/entity-account";

/** Whether the account was ever used. */
export const AccountExistenceSchema = z.object({
  /** Ever used: it has a transaction, or a balance of any asset, as the legacy scan's `Account.used`. */
  used: z.boolean(),
});

export type AccountExistence = z.infer<typeof AccountExistenceSchema>;

export const AccountExistenceEntrySchema = z.object({
  revision: z.number(),
  existence: AccountExistenceSchema,
});

export type AccountExistenceEntry = z.infer<typeof AccountExistenceEntrySchema>;

export const AccountExistenceStateSchema = z.partialRecord(
  AccountUUIDSchema,
  AccountExistenceEntrySchema,
);

export type AccountExistenceState = z.infer<typeof AccountExistenceStateSchema>;

export const initialAccountExistenceState: AccountExistenceState = {};

declare module "@domain/entity-account-data" {
  interface AccountDataRegistry {
    accountExistence: { query: undefined; result: AccountExistence };
  }
}
