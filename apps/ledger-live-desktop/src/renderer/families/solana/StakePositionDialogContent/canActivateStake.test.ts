import type { SolanaStakingPosition } from "@ledgerhq/live-common/families/solana/types";
import { canActivateStake } from "./canActivateStake";

const position = (overrides: Partial<SolanaStakingPosition>) =>
  ({
    validatorAddress: "vote-1",
    canStake: true,
    canWithdraw: true,
    ...overrides,
  }) as SolanaStakingPosition;

describe("canActivateStake", () => {
  it.each([
    [{}, true],
    [{ canWithdraw: false }, true],
    [{ canStake: undefined, canWithdraw: undefined }, true],
    [{ canStake: false }, false],
    [{ canStake: false, canWithdraw: false }, false],
    [{ validatorAddress: "" }, false],
  ])("reads %p as %p", (overrides, expected) => {
    expect(canActivateStake(position(overrides))).toBe(expected);
  });
});
