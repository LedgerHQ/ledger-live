import BigNumber from "bignumber.js";
import { APITransaction, HashType } from "./api/api-types";
import {
  canStake,
  computeAdaBalance,
  findOwnedStakeDelegation,
  findVoteDelegation,
  getOutputIndex,
  isAlreadyStaking,
  isValidNumString,
} from "./logic";
import { CardanoAccount } from "./types";

describe("getOutputIndex", () => {
  const txWithOutputIndex = (index: unknown, status?: boolean): APITransaction =>
    ({
      status,
      outputs: [{ address: "addr", value: "1", tokens: [], paymentKey: "key", index }],
    }) as unknown as APITransaction;

  it.each([0, 2, 0xffff])("takes the explorer index %s of a failed tx's output", index => {
    expect(getOutputIndex(txWithOutputIndex(index, false), 0)).toBe(index);
  });

  it.each([null, "2", -1, 1.5, 0x10000, Number.NaN])(
    "treats the explorer index %s as missing",
    index => {
      expect({
        failed: getOutputIndex(txWithOutputIndex(index, false), 0),
        successful: getOutputIndex(txWithOutputIndex(index), 0),
      }).toEqual({ failed: undefined, successful: 0 });
    },
  );
});

describe("canStake", () => {
  it("should return false when acc has no funds", () => {
    const accWithNoFunds = {
      balance: new BigNumber(0),
    } as CardanoAccount;
    expect(canStake(accWithNoFunds)).toEqual(false);
  });

  it("should return true when acc has funds", () => {
    const accWithFunds = {
      balance: new BigNumber(1),
    } as CardanoAccount;
    expect(canStake(accWithFunds)).toEqual(true);
  });
});

describe("isAlreadyStaking", () => {
  it("should return false when acc isn't delegating", () => {
    const noResourcesAcc = {} as CardanoAccount;
    expect(isAlreadyStaking(noResourcesAcc)).toEqual(false);
    const noDelegationAcc = {
      cardanoResources: {},
    } as CardanoAccount;
    expect(isAlreadyStaking(noDelegationAcc)).toEqual(false);
    const noPoolIdAcc = { cardanoResources: { delegation: {} } } as CardanoAccount;
    expect(isAlreadyStaking(noPoolIdAcc)).toEqual(false);
  });

  it("should return true when acc is delegating", () => {
    const noResourcesAcc = {
      cardanoResources: { delegation: { poolId: "itspoolid" } },
    } as CardanoAccount;
    expect(isAlreadyStaking(noResourcesAcc)).toEqual(true);
  });
});

describe("isValidNumString", () => {
  it("should return false for invalid number", () => {
    expect(isValidNumString("")).toEqual(false);
    expect(isValidNumString(undefined)).toEqual(false);
    expect(isValidNumString(null)).toEqual(false);
    expect(isValidNumString({})).toEqual(false);
    expect(isValidNumString([])).toEqual(false);
  });

  it("should return true for valid number", () => {
    expect(isValidNumString(123)).toEqual(true);
    expect(isValidNumString(123.321)).toEqual(true);
    expect(isValidNumString("123")).toEqual(true);
    expect(isValidNumString("123.321")).toEqual(true);
  });
});

describe("computeAdaBalance", () => {
  const bn = (n: number | string) => new BigNumber(n);

  it("totals UTXO ADA plus rewards; spends everything when nothing is locked", () => {
    const { total, spendable } = computeAdaBalance({
      utxosSum: bn(5_000_000),
      minAdaForTokens: bn(0),
      rewards: bn(0),
    });
    expect(total.toFixed()).toBe("5000000");
    expect(spendable.toFixed()).toBe("5000000");
  });

  it("locks the min-ADA backing held tokens", () => {
    const { total, spendable } = computeAdaBalance({
      utxosSum: bn(5_000_000),
      minAdaForTokens: bn(1_500_000),
      rewards: bn(0),
    });
    expect(total.toFixed()).toBe("5000000");
    expect(spendable.toFixed()).toBe("3500000"); // locked = 1,500,000
  });

  it("counts rewards in the total but never as spendable", () => {
    const { total, spendable } = computeAdaBalance({
      utxosSum: bn(5_000_000),
      minAdaForTokens: bn(0),
      rewards: bn(1_500_000),
    });
    expect(total.toFixed()).toBe("6500000");
    expect(spendable.toFixed()).toBe("5000000");
  });

  it("never reports negative spendable when min-ADA exceeds the UTXO ADA", () => {
    const { total, spendable } = computeAdaBalance({
      utxosSum: bn(1_000_000),
      minAdaForTokens: bn(1_500_000),
      rewards: bn(800_000),
    });
    expect(total.toFixed()).toBe("1800000");
    expect(spendable.toFixed()).toBe("0");
  });
});

describe("certificate ownership", () => {
  const MAINNET = 1;
  const STAKE_KEY = "22".repeat(28);
  const FOREIGN_STAKE_KEY = "99".repeat(28);
  const rewardHex = (stakeKey: string) => `e1${stakeKey}`;
  const DREP_HEX = `22${"11".repeat(28)}`;

  const txWith = (certificate: Partial<APITransaction["certificate"]>): APITransaction =>
    ({
      certificate: {
        stakeRegistrations: [],
        stakeDeRegistrations: [],
        stakeDelegations: [],
        ...certificate,
      },
    }) as unknown as APITransaction;

  describe("findOwnedStakeDelegation", () => {
    const delegation = (key: string) => ({
      index: 0,
      poolKeyHash: "pool",
      stakeCredential: { key, type: HashType.ADDRESS },
    });

    it("returns the delegation of the account's stake key among several", () => {
      const own = delegation(STAKE_KEY);
      const tx = txWith({ stakeDelegations: [delegation(FOREIGN_STAKE_KEY), own] });

      expect(findOwnedStakeDelegation(tx, STAKE_KEY)).toBe(own);
    });

    it("ignores a delegation of another stake key", () => {
      const tx = txWith({ stakeDelegations: [delegation(FOREIGN_STAKE_KEY)] });

      expect(findOwnedStakeDelegation(tx, STAKE_KEY)).toBeUndefined();
    });

    it("ignores a delegation of a script stake credential with the same hash", () => {
      const tx = txWith({
        stakeDelegations: [
          {
            index: 0,
            poolKeyHash: "pool",
            stakeCredential: { key: STAKE_KEY, type: HashType.SCRIPT },
          },
        ],
      });

      expect(findOwnedStakeDelegation(tx, STAKE_KEY)).toBeUndefined();
    });
  });

  describe("findVoteDelegation", () => {
    it("returns the target of the account's vote delegation", () => {
      const tx = txWith({
        voteDelegations: [{ index: 0, stakeHex: rewardHex(STAKE_KEY), dRepHex: "2" }],
      });

      expect(findVoteDelegation(tx, STAKE_KEY, MAINNET)).toEqual({
        voteTarget: { type: "abstain" },
      });
    });

    it("ignores the vote delegation of another stake key", () => {
      const tx = txWith({
        voteDelegations: [{ index: 0, stakeHex: rewardHex(FOREIGN_STAKE_KEY), dRepHex: "2" }],
      });

      expect(findVoteDelegation(tx, STAKE_KEY, MAINNET)).toBeUndefined();
    });

    it("ignores the vote delegation of the same stake key on another network", () => {
      const tx = txWith({
        voteDelegations: [{ index: 0, stakeHex: rewardHex(STAKE_KEY), dRepHex: "2" }],
      });

      expect(findVoteDelegation(tx, STAKE_KEY, 0)).toBeUndefined();
    });

    it("returns the last of several vote delegations of the account", () => {
      const tx = txWith({
        voteDelegations: [
          { index: 0, stakeHex: rewardHex(STAKE_KEY), dRepHex: "2" },
          { index: 1, stakeHex: rewardHex(FOREIGN_STAKE_KEY), dRepHex: "2" },
          { index: 2, stakeHex: rewardHex(STAKE_KEY), dRepHex: "3" },
        ],
      });

      expect(findVoteDelegation(tx, STAKE_KEY, MAINNET)).toEqual({
        voteTarget: { type: "noConfidence" },
      });
    });

    it("returns the vote delegation with the highest certificate index whatever the array order", () => {
      const tx = txWith({
        voteDelegations: [
          { index: 2, stakeHex: rewardHex(STAKE_KEY), dRepHex: "3" },
          { index: 0, stakeHex: rewardHex(STAKE_KEY), dRepHex: "2" },
        ],
      });

      expect(findVoteDelegation(tx, STAKE_KEY, MAINNET)).toEqual({
        voteTarget: { type: "noConfidence" },
      });
    });

    it("returns undefined when the transaction has no vote delegation", () => {
      expect(findVoteDelegation(txWith({}), STAKE_KEY, MAINNET)).toBeUndefined();
    });

    it("finds the vote delegation without a target when the DRep code is not one the backend is known to send", () => {
      const tx = txWith({
        voteDelegations: [{ index: 0, stakeHex: rewardHex(STAKE_KEY), dRepHex: "zz" }],
      });

      expect(findVoteDelegation(tx, STAKE_KEY, MAINNET)).toEqual({ voteTarget: undefined });
    });

    it("matches the stake address regardless of letter case", () => {
      const tx = txWith({
        voteDelegations: [{ index: 0, stakeHex: rewardHex(STAKE_KEY).toUpperCase(), dRepHex: "3" }],
      });

      expect(findVoteDelegation(tx, STAKE_KEY, MAINNET)).toEqual({
        voteTarget: { type: "noConfidence" },
      });
    });

    it("returns a DRep target in CIP-129 form", () => {
      const tx = txWith({
        voteDelegations: [{ index: 0, stakeHex: rewardHex(STAKE_KEY), dRepHex: DREP_HEX }],
      });

      expect(findVoteDelegation(tx, STAKE_KEY, MAINNET)).toEqual({
        voteTarget: {
          type: "drep",
          dRepId: "drep1ygg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg42v5vz",
        },
      });
    });
  });
});
