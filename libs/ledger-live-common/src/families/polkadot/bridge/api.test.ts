import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import polkadotAPI from "@ledgerhq/coin-polkadot/network";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import type { Account, Operation } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import type { GenericTransaction } from "../../../bridge/generic-coin-framework/types";
import { buildOptimisticOperation } from "../../../bridge/generic-coin-framework/utils";
import polkadotBridge, {
  adaptOperations,
  buildAccountShape,
  buildIntentData,
  computeIntentType,
  describeOptimisticOperation,
} from "./api";

jest.mock("@ledgerhq/coin-polkadot/network", () => ({
  __esModule: true,
  default: {
    getAccount: jest.fn(),
  },
}));

const mockCurrency = { id: "assethub_polkadot" } as CryptoCurrency;

describe("polkadot generic bridge api", () => {
  beforeAll(() => {
    LiveConfig.setConfig({
      config_currency_assethub_polkadot: { type: "object", default: {} },
    } as never);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("computeIntentType", () => {
    it.each([
      [{}, "send"],
      [{ mode: "send" }, "send"],
      [{ mode: "stake" }, "bond"],
      [{ mode: "unstake" }, "unbond"],
      [{ mode: "delegate" }, "nominate"],
      [{ mode: "undelegate" }, "chill"],
      [{ mode: "withdraw" }, "withdrawUnbonded"],
      [{ mode: "finalize_unstake" }, "withdrawUnbonded"],
      [{ mode: "claimReward" }, "claimReward"],
      [{ mode: "stake", familySpecificData: { polkadotMode: "rebond" } }, "rebond"],
      [{ mode: "stake", familySpecificData: { polkadotMode: "setController" } }, "setController"],
    ])("maps %j to %s", (tx, expected) => {
      expect(computeIntentType(tx)).toBe(expected);
    });

    it("throws on unsupported transaction mode", () => {
      expect(() => computeIntentType({ mode: "unknownMode" })).toThrow(
        "Unsupported Polkadot transaction mode: unknownMode",
      );
    });
  });

  describe("buildIntentData", () => {
    it("maps familySpecificData fields onto PolkadotTxData", () => {
      const data = buildIntentData({
        mode: "delegate",
        familySpecificData: {
          polkadotMode: "nominate",
          validators: ["val1", "val2"],
          era: "12",
          rewardDestination: "Stash",
          numSlashingSpans: 1,
          isFirstBond: false,
        },
      });

      expect(data).toEqual({
        type: "polkadot",
        mode: "nominate",
        validators: ["val1", "val2"],
        era: "12",
        rewardDestination: "Stash",
        numSlashingSpans: 1,
        isFirstBond: false,
      });
    });

    it("omits absent optional fields for a plain send", () => {
      expect(buildIntentData({ mode: "send" })).toEqual({
        type: "polkadot",
        mode: "send",
      });
    });
  });

  describe("describeOptimisticOperation", () => {
    const stash = {
      id: "account",
      freshAddress: "stash",
      pendingOperations: [],
      polkadotResources: { controller: "stash", nonce: 3, unlockedBalance: new BigNumber(20) },
    } as unknown as Account;

    it("leaves the value of a send to the framework", () => {
      const described = describeOptimisticOperation("send", stash, {
        mode: "send",
        amount: new BigNumber(100),
        fees: new BigNumber(42),
      });
      expect(described).toMatchObject({ type: "OUT" });
      expect(described).not.toHaveProperty("value");
    });

    it.each([
      [{ mode: "stake", familySpecificData: { polkadotMode: "bond" } }, "BOND"],
      [{ mode: "stake", familySpecificData: { polkadotMode: "rebond" } }, "BOND"],
      [{ mode: "unstake" }, "UNBOND"],
      [{ mode: "withdraw" }, "WITHDRAW_UNBONDED"],
      [{ mode: "delegate" }, "NOMINATE"],
      [{ mode: "undelegate" }, "CHILL"],
      [{ mode: "stake", familySpecificData: { polkadotMode: "setController" } }, "SET_CONTROLLER"],
      [{ mode: "claimReward" }, "FEES"],
    ])("maps %j to %s valued at the fees", (tx, expectedType) => {
      expect(
        describeOptimisticOperation("stake", stash, { ...tx, fees: new BigNumber(42) }),
      ).toMatchObject({ type: expectedType, value: new BigNumber(42) });
    });

    it("values a staking operation at 0 before fees are estimated", () => {
      expect(
        describeOptimisticOperation("unstake", stash, {
          mode: "unstake",
          amount: new BigNumber(30),
        }),
      ).toMatchObject({
        type: "UNBOND",
        value: new BigNumber(0),
      });
    });

    it.each([
      [
        "a bond extra",
        stash,
        { mode: "stake", amount: new BigNumber(50) },
        { palletMethod: "staking.bondExtra", bondedAmount: new BigNumber(50) },
      ],
      [
        "a first bond",
        { ...stash, polkadotResources: { controller: null } },
        { mode: "stake", amount: new BigNumber(50) },
        { palletMethod: "staking.bond", bondedAmount: new BigNumber(50) },
      ],
      [
        "an unbond",
        stash,
        { mode: "unstake", amount: new BigNumber(30) },
        { palletMethod: "staking.unbond", unbondedAmount: new BigNumber(30) },
      ],
      [
        "a rebond",
        stash,
        {
          mode: "stake",
          amount: new BigNumber(10),
          familySpecificData: { polkadotMode: "rebond" },
        },
        { palletMethod: "staking.rebond", bondedAmount: new BigNumber(10) },
      ],
      [
        "a withdrawal of the unlocked balance",
        stash,
        { mode: "withdraw" },
        { palletMethod: "staking.withdrawUnbonded", withdrawUnbondedAmount: new BigNumber(20) },
      ],
      [
        "a nomination",
        stash,
        { mode: "delegate", familySpecificData: { validators: ["v1", "v2"] } },
        { palletMethod: "staking.nominate", validators: ["v1", "v2"] },
      ],
      ["a chill", stash, { mode: "undelegate" }, { palletMethod: "staking.chill" }],
      [
        "a controller change",
        stash,
        { mode: "stake", familySpecificData: { polkadotMode: "setController" } },
        { palletMethod: "staking.setController" },
      ],
      [
        "a send",
        stash,
        { mode: "send", amount: new BigNumber(100) },
        { palletMethod: "balances.transferKeepAlive", transferAmount: new BigNumber(100) },
      ],
      [
        "a send of the whole balance",
        stash,
        { mode: "send", amount: new BigNumber(100), useAllAmount: true },
        { palletMethod: "balances.transferAll", transferAmount: new BigNumber(100) },
      ],
      ["a reward claim", stash, { mode: "claimReward" }, { palletMethod: "staking.payoutStakers" }],
    ] as const)("gives %s the legacy pending extra", (_name, account, tx, extra) => {
      expect(
        describeOptimisticOperation("stake", account as Account, {
          ...tx,
          fees: new BigNumber(1),
        })?.extra,
      ).toEqual({ ...extra, index: 0 });
    });
  });

  describe("pending send built by the framework", () => {
    it.each([
      [false, "balances.transferKeepAlive"],
      [true, "balances.transferAll"],
    ])(
      "keeps the amount as value and the legacy extra (useAllAmount %s)",
      (useAllAmount, palletMethod) => {
        const account = {
          id: "account",
          freshAddress: "stash",
          pendingOperations: [],
          subAccounts: [],
          polkadotResources: { controller: "stash", nonce: 3 },
        } as unknown as Account;
        const transaction = {
          family: "polkadot",
          mode: "send",
          recipient: "dest",
          amount: new BigNumber(100),
          fees: new BigNumber(7),
          useAllAmount,
        } as unknown as GenericTransaction;

        const operation = buildOptimisticOperation(
          account,
          transaction,
          3n,
          describeOptimisticOperation,
        );

        expect(operation.type).toBe("OUT");
        expect(operation.value).toEqual(new BigNumber(100));
        expect(operation.extra).toMatchObject({
          palletMethod,
          transferAmount: new BigNumber(100),
          index: "0",
        });
      },
    );
  });

  describe("adaptOperations", () => {
    it("sets fee as value for zero-valued staking operations and preserves transfers", () => {
      const operations = [
        { type: "BOND", value: new BigNumber(0), fee: new BigNumber(15) },
        { type: "UNBOND", value: new BigNumber(0), fee: new BigNumber(16) },
        { type: "OUT", value: new BigNumber(100), fee: new BigNumber(10) },
      ] as Operation[];

      const adapted = adaptOperations("addr", operations);
      expect(adapted[0].value.toFixed()).toBe("15");
      expect(adapted[1].value.toFixed()).toBe("16");
      expect(adapted[2].value.toFixed()).toBe("100");
    });
  });

  describe("buildAccountShape", () => {
    it("loads polkadotResources from polkadotAPI.getAccount", async () => {
      (polkadotAPI.getAccount as jest.Mock).mockResolvedValueOnce({
        nonce: 4,
        controller: "ctrl",
        stash: "stash",
        lockedBalance: new BigNumber(500),
        unlockedBalance: new BigNumber(10),
        unlockingBalance: new BigNumber(50),
        unlockings: [],
        nominations: [],
        numSlashingSpans: 0,
      });

      const shape = await buildAccountShape(mockCurrency)("addr");
      expect(shape).toEqual({
        polkadotResources: {
          nonce: 4,
          controller: "ctrl",
          stash: "stash",
          lockedBalance: new BigNumber(500),
          unlockedBalance: new BigNumber(10),
          unlockingBalance: new BigNumber(50),
          unlockings: [],
          nominations: [],
          numSlashingSpans: 0,
        },
      });
    });
  });

  describe("polkadotBridge", () => {
    it("exposes expected BridgeApi hooks", () => {
      const bridge = polkadotBridge(mockCurrency);
      expect(bridge.accountSequenceSupported).toBe(true);
      expect(bridge.computeIntentType).toBe(computeIntentType);
      expect(bridge.buildIntentData).toBe(buildIntentData);
      expect(bridge.describeOptimisticOperation).toBe(describeOptimisticOperation);
      expect(bridge.adaptOperations).toBe(adaptOperations);
      expect(typeof bridge.buildAccountShape).toBe("function");
    });
  });
});
