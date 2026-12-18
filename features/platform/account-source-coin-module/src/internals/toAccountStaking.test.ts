import type { Stake } from "@ledgerhq/coin-module-framework/api/types";
import { toAccountStaking } from "./toAccountStaking";

const stake = (overrides: Partial<Stake>): Stake => ({
  uid: "stake-1",
  address: "0xabc",
  state: "active",
  actions: [],
  asset: { type: "native" },
  amount: 1_000n,
  ...overrides,
});

const positionOf = (overrides: Partial<Stake>) =>
  toAccountStaking("ethereum", [stake(overrides)]).positions[0];

describe("toAccountStaking", () => {
  it("maps a delegation with its validator and rewards", () => {
    expect(
      toAccountStaking("ethereum", [
        stake({ delegate: "0xval", actions: ["undelegate"], amountRewarded: 25n }),
      ]),
    ).toEqual({
      positions: [
        {
          id: "stake-1",
          assetId: "ethereum",
          validatorAddress: "0xval",
          state: "active",
          actions: ["undelegate"],
          amount: "1000",
          pendingRewards: "25",
        },
      ],
      redelegations: [],
    });
  });

  it("reads a finalizable inactive position as withdrawable, completed at its last state change", () => {
    expect(
      positionOf({
        uid: "finalizable-1",
        state: "inactive",
        actions: ["withdraw"],
        stateUpdatedAt: new Date("2026-12-31T00:00:00.000Z"),
      }),
    ).toMatchObject({ state: "withdrawable", completionDate: "2026-12-31T00:00:00.000Z" });
  });

  it("keeps an inactive position that is not finalizable, with no completion date", () => {
    const position = positionOf({
      state: "inactive",
      stateUpdatedAt: new Date("2026-12-31T00:00:00.000Z"),
    });
    expect(position?.state).toBe("inactive");
    expect(position?.completionDate).toBeUndefined();
  });

  it.each([
    ["Unix seconds", 1_798_761_600],
    ["milliseconds", 1_798_761_600_000],
    ["an ISO string", "2027-01-01T00:00:00.000Z"],
    ["a Date", new Date("2027-01-01T00:00:00.000Z")],
  ])("reads the completion date from availableAt given as %s", (_label, availableAt) => {
    expect(positionOf({ state: "deactivating", details: { availableAt } })?.completionDate).toBe(
      "2027-01-01T00:00:00.000Z",
    );
  });

  it("prefers completionDate over availableAt and ignores unparseable dates", () => {
    expect(
      positionOf({
        details: {
          completionDate: "2027-02-01T00:00:00.000Z",
          availableAt: "2027-01-01T00:00:00.000Z",
        },
      })?.completionDate,
    ).toBe("2027-02-01T00:00:00.000Z");
    expect(
      positionOf({ details: { completionDate: "not a date", availableAt: 0 } })?.completionDate,
    ).toBeUndefined();
  });

  it("removes the actions the details say the account has no authority for", () => {
    expect(
      positionOf({
        actions: ["delegate", "undelegate", "redelegate", "withdraw"],
        details: { canStake: false },
      })?.actions,
    ).toEqual(["withdraw"]);
    expect(
      positionOf({ actions: ["undelegate", "withdraw"], details: { canWithdraw: false } })?.actions,
    ).toEqual(["undelegate"]);
  });

  it("copies the validator and the amount breakdown the details carry, and drops invalid amounts", () => {
    expect(
      positionOf({
        details: {
          validatorId: "42",
          validatorName: "Validator",
          activeAmount: 600n,
          inactiveAmount: 400.9,
          withdrawableAmount: "100",
          lockedReserve: -1,
        },
      }),
    ).toMatchObject({
      validatorId: "42",
      validatorName: "Validator",
      activeAmount: "600",
      inactiveAmount: "400",
      withdrawableAmount: "100",
    });
    expect(positionOf({ details: { lockedReserve: "1.5", validatorId: "" } })).not.toHaveProperty(
      "lockedReserve",
    );
    expect(positionOf({ details: { validatorId: "" } })).not.toHaveProperty("validatorId");
  });
});
