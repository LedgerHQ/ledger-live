import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { AccountDataNotServedError } from "@domain/api-account-data";
import { genAccount } from "../../mock/account";
import type { TronAccount } from "../../families/tron/types";
import { toAccountTronResources } from "./tronResources";

const tronAccount = (resources: {
  energy: BigNumber;
  bandwidth: Partial<TronAccount["tronResources"]["bandwidth"]>;
  tronPower?: number;
  votes?: TronAccount["tronResources"]["votes"];
  unwithdrawnReward?: BigNumber;
  lastVotedDate?: Date | null;
  lastWithdrawnRewardDate?: Date | null;
  operations?: TronAccount["operations"];
}): TronAccount => {
  const base = genAccount("tron-resources", { currency: getCryptoCurrencyById("tron") });
  return {
    ...base,
    operations: resources.operations ?? [],
    tronResources: {
      frozen: { bandwidth: undefined, energy: undefined },
      unFrozen: { bandwidth: undefined, energy: undefined },
      delegatedFrozen: { bandwidth: undefined, energy: undefined },
      legacyFrozen: { bandwidth: undefined, energy: undefined },
      votes: resources.votes ?? [],
      tronPower: resources.tronPower ?? 0,
      energy: resources.energy,
      bandwidth: {
        freeUsed: new BigNumber(0),
        freeLimit: new BigNumber(0),
        gainedUsed: new BigNumber(0),
        gainedLimit: new BigNumber(0),
        ...resources.bandwidth,
      },
      unwithdrawnReward: resources.unwithdrawnReward ?? new BigNumber(0),
      lastWithdrawnRewardDate: resources.lastWithdrawnRewardDate,
      lastVotedDate: resources.lastVotedDate,
    },
  };
};

const voteOperation = (date: Date): TronAccount["operations"][number] => ({
  id: `vote-${date.toISOString()}`,
  hash: "hash",
  type: "VOTE",
  value: new BigNumber(0),
  fee: new BigNumber(0),
  senders: [],
  recipients: [],
  blockHeight: 1,
  blockHash: "block",
  accountId: "tron-resources",
  date,
  extra: {},
});

describe("toAccountTronResources", () => {
  it("maps energy and the bandwidth left after free and gained usage", () => {
    const account = tronAccount({
      energy: new BigNumber(1200),
      bandwidth: {
        freeLimit: new BigNumber(600),
        gainedLimit: new BigNumber(400),
        freeUsed: new BigNumber(100),
        gainedUsed: new BigNumber(50),
      },
    });

    expect(toAccountTronResources(account)).toMatchObject({ energy: "1200", bandwidth: "850" });
  });

  it("clamps negative energy and bandwidth to 0", () => {
    const account = tronAccount({
      energy: new BigNumber(-5),
      bandwidth: { freeLimit: new BigNumber(10), freeUsed: new BigNumber(30) },
    });

    expect(toAccountTronResources(account)).toMatchObject({ energy: "0", bandwidth: "0" });
  });

  it("drops fractional units", () => {
    const account = tronAccount({ energy: new BigNumber("12.9"), bandwidth: {} });

    expect(toAccountTronResources(account).energy).toBe("12");
  });

  it("maps the Tron power, the votes with their names when known and the pending reward", () => {
    const account = tronAccount({
      energy: new BigNumber(0),
      bandwidth: {},
      tronPower: 5,
      votes: [
        { address: "TA", voteCount: 2, name: "SR A" },
        { address: "TB", voteCount: 3, name: undefined },
      ],
      unwithdrawnReward: new BigNumber("1500000.7"),
    });

    expect(toAccountTronResources(account)).toMatchObject({
      tronPower: 5,
      votes: [
        { address: "TA", voteCount: 2, name: "SR A" },
        { address: "TB", voteCount: 3 },
      ],
      unwithdrawnReward: "1500000",
    });
  });

  it("clamps a negative pending reward to 0", () => {
    const account = tronAccount({
      energy: new BigNumber(0),
      bandwidth: {},
      unwithdrawnReward: new BigNumber(-3),
    });

    expect(toAccountTronResources(account).unwithdrawnReward).toBe("0");
  });

  describe("dates", () => {
    it("maps the dates of the last vote and of the last reward claim to ISO strings", () => {
      const account = tronAccount({
        energy: new BigNumber(0),
        bandwidth: {},
        lastVotedDate: new Date("2026-03-01T10:00:00.000Z"),
        lastWithdrawnRewardDate: new Date("2026-03-02T10:00:00.000Z"),
      });

      expect(toAccountTronResources(account)).toMatchObject({
        lastVotedDate: "2026-03-01T10:00:00.000Z",
        lastWithdrawnRewardDate: "2026-03-02T10:00:00.000Z",
      });
    });

    it("omits a date that is missing or invalid", () => {
      const account = tronAccount({
        energy: new BigNumber(0),
        bandwidth: {},
        lastVotedDate: null,
        lastWithdrawnRewardDate: new Date("not a date"),
      });

      const resources = toAccountTronResources(account);

      expect(resources.lastVotedDate).toBeUndefined();
      expect(resources.lastWithdrawnRewardDate).toBeUndefined();
    });

    it("falls back to the latest VOTE operation when the account has no last vote date", () => {
      const account = tronAccount({
        energy: new BigNumber(0),
        bandwidth: {},
        operations: [
          voteOperation(new Date("2026-02-01T00:00:00.000Z")),
          voteOperation(new Date("2026-02-05T00:00:00.000Z")),
        ],
      });

      expect(toAccountTronResources(account).lastVotedDate).toBe("2026-02-05T00:00:00.000Z");
    });
  });

  it("throws AccountDataNotServedError when the account has no tronResources", () => {
    const account = genAccount("not-tron", { currency: getCryptoCurrencyById("ethereum") });

    expect(() => toAccountTronResources(account)).toThrow(AccountDataNotServedError);
  });
});
