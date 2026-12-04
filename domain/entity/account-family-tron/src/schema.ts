import { z } from "zod";
import type { AccountUUID } from "@domain/entity-account";
import { AmountStrSchema } from "@domain/entity-account-balance";
import { DateTimeIsoSchema } from "@shared/schema-primitives";

/** Non-negative integer count of resource units (energy or bandwidth), not a currency amount. */
export const ResourceUnitsSchema = z
  .string()
  .regex(/^\d+$/, "Expected a non-negative integer string")
  .brand<"ResourceUnits">();

/** A vote of a Tron account for a Super Representative. */
export const AccountTronVoteSchema = z.object({
  address: z.string().min(1),
  voteCount: z.number().int().nonnegative(),
  /** The Super Representative name, when the sync knows it. */
  name: z.string().min(1).optional(),
});

/** Available (not used) resources, Tron power, votes, pending reward and their dates for a Tron account. */
export const AccountTronResourcesSchema = z.object({
  energy: ResourceUnitsSchema,
  bandwidth: ResourceUnitsSchema,
  tronPower: z.number().int().nonnegative(),
  votes: z.array(AccountTronVoteSchema),
  unwithdrawnReward: AmountStrSchema,
  /** When the account last voted; absent when it never did. */
  lastVotedDate: DateTimeIsoSchema.optional(),
  /** When the account last claimed its rewards; absent when it never did. */
  lastWithdrawnRewardDate: DateTimeIsoSchema.optional(),
});

export type ResourceUnits = z.infer<typeof ResourceUnitsSchema>;
export type AccountTronVote = z.infer<typeof AccountTronVoteSchema>;
export type AccountTronResources = z.infer<typeof AccountTronResourcesSchema>;
export type AccountFamilyTronState = Partial<Record<AccountUUID, AccountTronResources>>;

export const initialAccountFamilyTronState: AccountFamilyTronState = {};

declare module "@domain/entity-account-data" {
  interface AccountDataRegistry {
    /** Energy, bandwidth, Tron power, votes and pending reward (in sun) of a Tron account. */
    "tron:resources": { query: undefined; result: AccountTronResources };
  }
}
