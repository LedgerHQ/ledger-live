import { z } from "zod";
import { DateTimeIsoSchema } from "@shared/schema-primitives";
import { AccountUUIDSchema } from "@domain/entity-account";
import { AmountStrSchema } from "@domain/entity-account-balance";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { AddressSchema } from "@domain/entity-network";

export const StakingPositionIdSchema = z.string().min(1).brand<"StakingPositionId">();

export const STAKING_POSITION_STATES = [
  "inactive",
  "activating",
  "active",
  "deactivating",
  "withdrawable",
] as const;

export const StakingPositionStateSchema = z.enum(STAKING_POSITION_STATES);

export const STAKING_ACTIONS = [
  "delegate",
  "redelegate",
  "undelegate",
  "claim_reward",
  "withdraw",
] as const;

export const StakingActionSchema = z.enum(STAKING_ACTIONS);

/** One staking position of an account, aligned with `CoinModuleApi.Stake` and `StakingResources`. */
export const AccountStakingPositionSchema = z.object({
  id: StakingPositionIdSchema,
  assetId: CryptoOrTokenCurrencyIdSchema,
  validatorAddress: AddressSchema.optional(),
  validatorId: z.string().min(1).optional(),
  validatorName: z.string().min(1).optional(),
  state: StakingPositionStateSchema,
  actions: z.array(StakingActionSchema),
  amount: AmountStrSchema,
  pendingRewards: AmountStrSchema.optional(),
  completionDate: DateTimeIsoSchema.optional(),
  withdrawId: z.number().int().nonnegative().optional(),
  activeAmount: AmountStrSchema.optional(),
  inactiveAmount: AmountStrSchema.optional(),
  withdrawableAmount: AmountStrSchema.optional(),
  lockedReserve: AmountStrSchema.optional(),
});

export const AccountRedelegationSchema = z.object({
  validatorSrcAddress: AddressSchema,
  validatorDstAddress: AddressSchema,
  amount: AmountStrSchema,
  completionDate: DateTimeIsoSchema,
});

export const AccountStakingSchema = z.object({
  positions: z.array(AccountStakingPositionSchema),
  redelegations: z.array(AccountRedelegationSchema),
  /** Balance held back to cover staking action fees (e.g. Solana unstake fee reserve). */
  actionFeeReserve: AmountStrSchema.optional(),
});

export const AccountStakingStateSchema = z.partialRecord(AccountUUIDSchema, AccountStakingSchema);

export type StakingPositionId = z.infer<typeof StakingPositionIdSchema>;
export type StakingPositionState = z.infer<typeof StakingPositionStateSchema>;
export type StakingAction = z.infer<typeof StakingActionSchema>;
export type AccountStakingPosition = z.infer<typeof AccountStakingPositionSchema>;
export type AccountRedelegation = z.infer<typeof AccountRedelegationSchema>;
export type AccountStaking = z.infer<typeof AccountStakingSchema>;
export type AccountStakingState = z.infer<typeof AccountStakingStateSchema>;

export const initialAccountStakingState: AccountStakingState = {};

declare module "@domain/entity-account-data" {
  interface AccountDataRegistry {
    /** Normalized staking positions and in-flight redelegations of an account. */
    staking: { query: undefined; result: AccountStaking };
  }
}
