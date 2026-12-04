import {
  AccountRedelegationSchema,
  AccountStakingPositionSchema,
  AccountStakingSchema,
  type AccountRedelegation,
  type AccountStaking,
  type AccountStakingPosition,
  type StakingAction,
  type StakingPositionState,
} from "./schema";

type AccountStakingPositionInput = {
  id: string;
  assetId: string;
  validatorAddress?: string;
  validatorId?: string;
  validatorName?: string;
  state: StakingPositionState;
  actions: StakingAction[];
  amount: string;
  pendingRewards?: string;
  completionDate?: string;
  withdrawId?: number;
  activeAmount?: string;
  inactiveAmount?: string;
  withdrawableAmount?: string;
  lockedReserve?: string;
};

type AccountRedelegationInput = {
  validatorSrcAddress: string;
  validatorDstAddress: string;
  amount: string;
  completionDate: string;
};

type AccountStakingInput = {
  positions: AccountStakingPositionInput[];
  redelegations: AccountRedelegationInput[];
  actionFeeReserve?: string;
};

export function mockAccountStakingPosition(
  overrides?: Partial<AccountStakingPositionInput>,
): AccountStakingPosition {
  return AccountStakingPositionSchema.parse({
    id: "pos-1",
    assetId: "solana",
    validatorAddress: "LedgerValidatorAddress111111111111111111111",
    validatorName: "Ledger by Figment",
    state: "active",
    actions: ["undelegate"],
    amount: "1000000000",
    pendingRewards: "50000",
    ...overrides,
  });
}

export function mockAccountRedelegation(
  overrides?: Partial<AccountRedelegationInput>,
): AccountRedelegation {
  return AccountRedelegationSchema.parse({
    validatorSrcAddress: "cosmosvaloper1src",
    validatorDstAddress: "cosmosvaloper1dst",
    amount: "500000",
    completionDate: "2026-12-20T00:00:00.000Z",
    ...overrides,
  });
}

export function mockAccountStaking(overrides?: Partial<AccountStakingInput>): AccountStaking {
  return AccountStakingSchema.parse({
    positions: [mockAccountStakingPosition()],
    redelegations: [],
    ...overrides,
  });
}
