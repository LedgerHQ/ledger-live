import { DateTimeIsoSchema } from "@shared/schema-primitives";
import { z } from "zod";

/** Fields this package reads. A response may carry more; those stay on the payload, unchecked. */

/** The service's own account id, neither an `AccountId` nor an `AccountUUID`. */
export const PortfolioAccountIdSchema = z.string().brand<"PortfolioAccountId">();

/** The id a portfolio lists a registration under. */
export const PortfolioRegistrationIdSchema = z.string().brand<"PortfolioRegistrationId">();

export const PortfolioAccountStatusSchema = z.enum([
  "not_registered",
  "registration_failure",
  "synchronized",
  "uninitialized",
]);

export const PortfolioAccountSchema = z.object({
  id: PortfolioAccountIdSchema,
  network: z.string(),
  status: PortfolioAccountStatusSchema,
});

export const PortfolioRegistrationEntrySchema = z.object({
  id: PortfolioRegistrationIdSchema,
  type: z.string(),
  address: z.string().optional(),
  addresses: z.array(z.string()).optional(),
  network: z.string().optional(),
  xpub: z.string().optional(),
});

export const PortfolioSchema = z.object({
  id: z.string(),
  registrations: z.array(PortfolioRegistrationEntrySchema).optional(),
  accounts: z.array(PortfolioAccountSchema).optional(),
});

export const AssetChangeSchema = z.object({
  asset: z.string(),
  cal_id: z.string().nullish(),
  name: z.string().nullish(),
  ticker: z.string().nullish(),
  decimals: z.number().int().nullish(),
  amount: z.string(),
  currency_value: z.number().nullish(),
});

export const OperationBlockSchema = z.object({
  hash: z.string(),
  height: z.number().int().nonnegative(),
  time: DateTimeIsoSchema,
});

export const UpdateViewSchema = z.object({
  network: z.string(),
  account_id: PortfolioAccountIdSchema,
  time: DateTimeIsoSchema,
  /** Null while pending. */
  block: OperationBlockSchema.nullish(),
  tx: z.object({ hash: z.string() }),
  failed: z.boolean(),
  senders: z.array(z.string()).optional(),
  recipients: z.array(z.string()).optional(),
  deltas: z.array(AssetChangeSchema).optional(),
  fee: AssetChangeSchema,
});

export const BalanceEntrySchema = z.object({
  network: z.string(),
  account_id: PortfolioAccountIdSchema,
  asset: z.string(),
  cal_id: z.string().nullish(),
  name: z.string(),
  ticker: z.string(),
  decimals: z.number().int(),
  amount: z.string(),
  currency_value: z.number().nullish(),
  estimated: z.boolean(),
  status: z.enum(["confirmed", "pending"]),
  locked: z.boolean(),
});

function pageSchema<ItemSchema extends z.ZodType>(itemSchema: ItemSchema) {
  return z.object({ items: z.array(itemSchema), nextToken: z.string().nullish() });
}

export const UpdatesPageSchema = pageSchema(UpdateViewSchema);

export const BalanceGroupSchema = z.union([
  z.object({
    type: z.literal("success"),
    network: z.string(),
    account_id: PortfolioAccountIdSchema,
    items: z.array(BalanceEntrySchema),
  }),
  z.object({
    type: z.string(),
    network: z.string(),
    account_id: PortfolioAccountIdSchema,
    error: z.string(),
  }),
]);

export const BalancePageSchema = pageSchema(BalanceGroupSchema);

export const BALANCE_RANGES = ["all", "day", "hour", "month", "week", "year"] as const;

export const BalanceHistoryPointSchema = z.object({
  network: z.string(),
  account_id: PortfolioAccountIdSchema,
  asset: z.string(),
  cal_id: z.string().nullish(),
  name: z.string().nullish(),
  ticker: z.string().nullish(),
  decimals: z.number().int().nullish(),
  time: DateTimeIsoSchema,
  value: z.string(),
  currency_value: z.number().nullish(),
});

export const BalanceHistoryGroupSchema = z.union([
  z.object({
    type: z.literal("success"),
    network: z.string(),
    account_id: PortfolioAccountIdSchema,
    items: z.array(BalanceHistoryPointSchema),
  }),
  z.object({
    type: z.string(),
    network: z.string(),
    account_id: PortfolioAccountIdSchema,
    error: z.string(),
  }),
]);

export const BalanceHistoryPageSchema = pageSchema(BalanceHistoryGroupSchema);
