import type { Stake } from "@ledgerhq/coin-module-framework/api/types";
import { toAccountStaking } from "./toAccountStaking";

const stake = (overrides: Partial<Stake> = {}): Stake => ({
  uid: "stake-1",
  address: "0.0.1234",
  delegate: "0.0.3",
  state: "active",
  asset: { type: "native" },
  amount: 1050n,
  actions: [],
  ...overrides,
});

describe("toAccountStaking", () => {
  it("excludes the rewards from the position amount when the stake splits deposits and rewards", () => {
    const { positions } = toAccountStaking("hedera", [
      stake({ amountDeposited: 1000n, amountRewarded: 50n }),
    ]);

    expect(positions).toEqual([expect.objectContaining({ amount: "1000", pendingRewards: "50" })]);
  });

  it("keeps the stake amount when the stake reports no deposited part", () => {
    const { positions } = toAccountStaking("aleo", [stake({ amount: 1000n })]);

    expect(positions).toEqual([expect.objectContaining({ amount: "1000" })]);
    expect(positions[0]).not.toHaveProperty("pendingRewards");
  });
});
