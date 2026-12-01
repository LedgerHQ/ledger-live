import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import {
  AccountStakingPositionSchema,
  AccountStakingSchema,
  AccountStakingStateSchema,
  initialAccountStakingState,
} from "./schema";
import {
  mockAccountRedelegation,
  mockAccountStaking,
  mockAccountStakingPosition,
} from "./schema.mock";

describe("AccountStakingSchema", () => {
  it("accepts a valid staking snapshot with positions and redelegations", () => {
    const staking = mockAccountStaking({
      positions: [
        mockAccountStakingPosition(),
        mockAccountStakingPosition({
          id: "pos-2",
          state: "deactivating",
          actions: ["withdraw"],
          amount: "250000",
          completionDate: "2026-12-31T00:00:00.000Z",
          withdrawableAmount: "250000",
        }),
      ],
      redelegations: [mockAccountRedelegation()],
      actionFeeReserve: "5000",
    });

    expect(AccountStakingSchema.parse(staking)).toEqual(staking);
  });

  it("rejects a position with a negative or fractional amount", () => {
    expect(
      AccountStakingPositionSchema.safeParse({
        ...mockAccountStakingPosition(),
        amount: "-1",
      }).success,
    ).toBe(false);
    expect(
      AccountStakingPositionSchema.safeParse({
        ...mockAccountStakingPosition(),
        amount: "1.5",
      }).success,
    ).toBe(false);
  });

  it("rejects an unknown position state", () => {
    expect(
      AccountStakingPositionSchema.safeParse({
        ...mockAccountStakingPosition(),
        state: "unknown",
      }).success,
    ).toBe(false);
  });
});

describe("AccountStakingStateSchema", () => {
  const accountUUID = computeAccountUUID(mockAddressAccountDescriptor());

  it("accepts the empty initial state", () => {
    expect(AccountStakingStateSchema.parse(initialAccountStakingState)).toEqual({});
  });

  it("accepts entries keyed by AccountUUID", () => {
    const stored = { [accountUUID]: mockAccountStaking() };
    expect(AccountStakingStateSchema.parse(stored)).toEqual(stored);
  });

  it("rejects a key that is not an AccountUUID", () => {
    expect(AccountStakingStateSchema.safeParse({ nope: mockAccountStaking() }).success).toBe(false);
  });
});
