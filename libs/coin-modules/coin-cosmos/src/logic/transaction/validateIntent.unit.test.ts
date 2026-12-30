import BigNumber from "bignumber.js";
import { Balance, TransactionIntent } from "@ledgerhq/coin-module-framework/api/index";

jest.mock("../validateAddress", () => ({
  validateAddress: jest.fn(),
}));
const mockGetRedelegationsWithQueued = jest.fn();
jest.mock("../../network/Cosmos", () => ({
  CosmosAPI: jest.fn().mockImplementation(() => ({
    getRedelegationsWithQueued: mockGetRedelegationsWithQueued,
  })),
}));
import { CosmosCoinConfig } from "../../config";
import { COSMOS_MAX_REDELEGATIONS, COSMOS_MAX_UNBONDINGS } from "../../logic";
import { validateAddress } from "../validateAddress";
import { validateIntent } from "./validateIntent";
const mockedValidateAddress = validateAddress as jest.Mock;

const zeroGasConfig = { minGasPrice: 0 } as unknown as CosmosCoinConfig;

const balances: Balance[] = [{ value: 10_000_000n, asset: { type: "native" } }];
const fees = { value: 5000n };
const base = {
  intentType: "transaction",
  type: "send",
  sender: "cosmos1sender",
  recipient: "cosmos1recipient",
  amount: 1_000_000n,
  asset: { type: "native" },
} as unknown as TransactionIntent;

const delegationBalance = (state: "active" | "activating" | "deactivating"): Balance => ({
  value: 1_000n,
  asset: { type: "native" },
  stake: {
    uid: `cosmosvaloper1v-${state}`,
    address: "cosmos1sender",
    delegate: "cosmosvaloper1v",
    state,
    actions: [],
    asset: { type: "native" },
    amount: 1_000n,
  },
});

const withOverrides = (o: Record<string, unknown>) =>
  ({ ...base, ...o }) as unknown as TransactionIntent;

describe("logic/transaction/validateIntent", () => {
  beforeEach(() => mockedValidateAddress.mockResolvedValue(true));

  it("accepts a valid send within balance", async () => {
    const res = await validateIntent("cosmos", base, balances, fees);
    expect(res.errors).toEqual({});
    expect(res.amount).toBe(1_000_000n);
    expect(res.estimatedFees).toBe(5000n);
    expect(res.totalSpent).toBe(1_005_000n);
  });

  it("flags a missing recipient", async () => {
    const res = await validateIntent("cosmos", withOverrides({ recipient: "" }), balances, fees);
    expect(res.errors.recipient?.name).toBe("RecipientRequired");
  });

  it("flags recipient equal to sender", async () => {
    const res = await validateIntent(
      "cosmos",
      withOverrides({ recipient: base.sender }),
      balances,
      fees,
    );
    expect(res.errors.recipient?.name).toBe("InvalidAddressBecauseDestinationIsAlsoSource");
  });

  it("flags an invalid recipient address", async () => {
    mockedValidateAddress.mockResolvedValue(false);
    const res = await validateIntent("cosmos", base, balances, fees);
    expect(res.errors.recipient?.name).toBe("InvalidAddress");
  });

  it("flags a zero amount", async () => {
    const res = await validateIntent("cosmos", withOverrides({ amount: 0n }), balances, fees);
    expect(res.errors.amount?.name).toBe("AmountRequired");
  });

  it("flags insufficient balance", async () => {
    const res = await validateIntent(
      "cosmos",
      withOverrides({ amount: 20_000_000n }),
      balances,
      fees,
    );
    expect(res.errors.amount?.name).toBe("NotEnoughBalance");
  });

  describe("send-max undelegation recommendation", () => {
    it.each(["active", "activating"] as const)(
      "recommends undelegating when sending max from an account with an %s delegation",
      async state => {
        const res = await validateIntent(
          "cosmos",
          withOverrides({ useAllAmount: true }),
          [...balances, delegationBalance(state)],
          fees,
        );
        expect(res.warnings.amount?.name).toBe("RecommendUndelegation");
      },
    );

    it("does not recommend undelegating when the account has no delegation", async () => {
      const res = await validateIntent(
        "cosmos",
        withOverrides({ useAllAmount: true }),
        balances,
        fees,
      );
      expect(res.warnings.amount).toBeUndefined();
    });

    it("does not recommend undelegating for a delegation that is already unbonding", async () => {
      const res = await validateIntent(
        "cosmos",
        withOverrides({ useAllAmount: true }),
        [...balances, delegationBalance("deactivating")],
        fees,
      );
      expect(res.warnings.amount).toBeUndefined();
    });

    it("does not recommend undelegating when the amount is not the whole balance", async () => {
      const res = await validateIntent(
        "cosmos",
        base,
        [...balances, delegationBalance("active")],
        fees,
      );
      expect(res.warnings.amount).toBeUndefined();
    });
  });

  it("warns that the fees are too high when they exceed a tenth of the amount", async () => {
    const res = await validateIntent("cosmos", withOverrides({ amount: 1_000n }), balances, fees);
    expect(res.warnings.feeTooHigh?.name).toBe("FeeTooHigh");
  });

  it("does not warn about the fees when they stay under a tenth of the amount", async () => {
    const res = await validateIntent("cosmos", withOverrides({ amount: 100_000n }), balances, fees);
    expect(res.warnings.feeTooHigh).toBeUndefined();
  });

  it("flags fees that have not been loaded", async () => {
    const res = await validateIntent("cosmos", base, balances);
    expect(res.errors.fees?.name).toBe("FeeNotLoaded");
  });

  it("flags the zero fee the framework sends before estimation has run", async () => {
    const res = await validateIntent("cosmos", base, balances, { value: 0n });
    expect(res.errors.fees?.name).toBe("FeeNotLoaded");
  });

  it("accepts a zero fee on a chain with a zero gas price", async () => {
    const res = await validateIntent("cosmos", base, balances, { value: 0n }, zeroGasConfig);
    expect(res.errors.fees).toBeUndefined();
  });

  it("accepts a memo within the length limit", async () => {
    const res = await validateIntent(
      "cosmos",
      withOverrides({ memo: { type: "string", kind: "text", value: "a".repeat(256) } }),
      balances,
      fees,
    );
    expect(res.errors.transaction).toBeUndefined();
  });

  it("flags a memo exceeding the length limit, before any signing step is reached", async () => {
    const res = await validateIntent(
      "cosmos",
      withOverrides({ memo: { type: "string", kind: "text", value: "a".repeat(257) } }),
      balances,
      fees,
    );
    expect(res.errors.transaction?.name).toBe("CosmosMemoTooLong");
  });

  it("does not flag a MemoNotSupported intent", async () => {
    const res = await validateIntent(
      "cosmos",
      withOverrides({ memo: { type: "none" } }),
      balances,
      fees,
    );
    expect(res.errors.transaction).toBeUndefined();
  });

  it("measures the memo limit in UTF-8 bytes, not UTF-16 code units", async () => {
    const emojiMemo = "🌍".repeat(128); // 128 code units, but 512 UTF-8 bytes
    const res = await validateIntent(
      "cosmos",
      withOverrides({ memo: { type: "string", kind: "text", value: emojiMemo } }),
      balances,
      fees,
    );
    expect(res.errors.transaction?.name).toBe("CosmosMemoTooLong");
  });

  it("flags a memo exceeding the length limit on a staking intent", async () => {
    const intent = {
      intentType: "staking",
      type: "delegate",
      mode: "delegate",
      sender: "cosmos1sender",
      recipient: "",
      amount: 1_000_000n,
      valAddress: "cosmosvaloper1v",
      asset: { type: "native" },
      memo: { type: "string", kind: "text", value: "a".repeat(257) },
    } as unknown as TransactionIntent;

    const res = await validateIntent("cosmos", intent, balances, fees);
    expect(res.errors.transaction?.name).toBe("CosmosMemoTooLong");
  });

  it("accepts a delegate staking intent within balance", async () => {
    const intent = {
      intentType: "staking",
      type: "delegate",
      mode: "delegate",
      sender: "cosmos1sender",
      recipient: "",
      amount: 1_000_000n,
      valAddress: "cosmosvaloper1v",
      asset: { type: "native" },
    } as unknown as TransactionIntent;

    const res = await validateIntent("cosmos", intent, balances, fees);
    expect(res.errors).toEqual({});
    expect(res.amount).toBe(1_000_000n);
    expect(res.totalSpent).toBe(1_005_000n);
  });

  it("warns when delegating all available funds", async () => {
    const intent = {
      intentType: "staking",
      type: "delegate",
      mode: "delegate",
      sender: "cosmos1sender",
      recipient: "",
      amount: 9_995_000n,
      useAllAmount: true,
      valAddress: "cosmosvaloper1v",
      asset: { type: "native" },
    } as unknown as TransactionIntent;

    const res = await validateIntent("cosmos", intent, balances, fees);
    expect(res.warnings.amount?.name).toBe("CosmosDelegateAllFundsWarning");
  });

  it("flags a zero staking fee as not loaded", async () => {
    const intent = {
      intentType: "staking",
      type: "delegate",
      mode: "delegate",
      sender: "cosmos1sender",
      recipient: "",
      amount: 1_000_000n,
      valAddress: "cosmosvaloper1v",
      asset: { type: "native" },
    } as unknown as TransactionIntent;

    const res = await validateIntent("cosmos", intent, balances, { value: 0n });
    expect(res.errors.fees?.name).toBe("FeeNotLoaded");
  });

  it("accepts a zero staking fee on a chain with a zero gas price", async () => {
    const intent = {
      intentType: "staking",
      type: "delegate",
      mode: "delegate",
      sender: "cosmos1sender",
      recipient: "",
      amount: 1_000_000n,
      valAddress: "cosmosvaloper1v",
      asset: { type: "native" },
    } as unknown as TransactionIntent;

    const res = await validateIntent("cosmos", intent, balances, { value: 0n }, zeroGasConfig);
    expect(res.errors.fees).toBeUndefined();
  });

  it("flags a delegate staking intent with zero amount", async () => {
    const intent = {
      intentType: "staking",
      type: "delegate",
      mode: "delegate",
      sender: "cosmos1sender",
      recipient: "",
      amount: 0n,
      valAddress: "cosmosvaloper1v",
      asset: { type: "native" },
    } as unknown as TransactionIntent;

    const res = await validateIntent("cosmos", intent, balances, fees);
    expect(res.errors.amount?.name).toBe("AmountRequired");
  });

  it("flags a compoundReward staking intent with zero amount", async () => {
    const intent = {
      intentType: "staking",
      type: "compoundReward",
      mode: "compoundReward",
      sender: "cosmos1sender",
      recipient: "",
      amount: 0n,
      valAddress: "cosmosvaloper1v",
      asset: { type: "native" },
    } as unknown as TransactionIntent;

    const res = await validateIntent("cosmos", intent, balances, fees);
    expect(res.errors.amount?.name).toBe("AmountRequired");
  });

  it("flags a staking intent missing the validator address", async () => {
    const intent = {
      intentType: "staking",
      type: "delegate",
      mode: "delegate",
      sender: "cosmos1sender",
      recipient: "",
      amount: 1_000_000n,
      valAddress: "",
      asset: { type: "native" },
    } as unknown as TransactionIntent;

    const res = await validateIntent("cosmos", intent, balances, fees);
    expect(res.errors.valAddress?.name).toBe("ValAddressRequired");
  });

  it("flags a redelegate staking intent missing the destination validator", async () => {
    const intent = {
      intentType: "staking",
      type: "redelegate",
      mode: "redelegate",
      sender: "cosmos1sender",
      recipient: "",
      amount: 1_000_000n,
      valAddress: "cosmosvaloper1src",
      dstValAddress: "",
      asset: { type: "native" },
    } as unknown as TransactionIntent;

    const res = await validateIntent("cosmos", intent, balances, fees);
    expect(res.errors.dstValAddress?.name).toBe("RedelegateDstValAddressRequired");
  });

  it("flags a staking intent whose validator address lacks the valoper prefix", async () => {
    const intent = {
      intentType: "staking",
      type: "delegate",
      mode: "delegate",
      sender: "cosmos1sender",
      recipient: "",
      amount: 1_000_000n,
      valAddress: "cosmos1notavaloper",
      asset: { type: "native" },
    } as unknown as TransactionIntent;

    const res = await validateIntent("cosmos", intent, balances, fees);
    expect(res.errors.valAddress?.name).toBe("InvalidAddress");
  });

  it("flags a validator address that merely contains the valoper prefix but doesn't start with it", async () => {
    const intent = {
      intentType: "staking",
      type: "delegate",
      mode: "delegate",
      sender: "cosmos1sender",
      recipient: "",
      amount: 1_000_000n,
      valAddress: "xcosmosvaloper1v",
      asset: { type: "native" },
    } as unknown as TransactionIntent;

    const res = await validateIntent("cosmos", intent, balances, fees);
    expect(res.errors.valAddress?.name).toBe("InvalidAddress");
  });

  it("flags a redelegate whose destination validator lacks the valoper prefix", async () => {
    const intent = {
      intentType: "staking",
      type: "redelegate",
      mode: "redelegate",
      sender: "cosmos1sender",
      recipient: "",
      amount: 1_000_000n,
      valAddress: "cosmosvaloper1src",
      dstValAddress: "cosmos1notavaloper",
      asset: { type: "native" },
    } as unknown as TransactionIntent;

    const res = await validateIntent("cosmos", intent, balances, fees);
    expect(res.errors.dstValAddress?.name).toBe("InvalidAddress");
  });

  it("flags a redelegate whose source and destination validators are identical", async () => {
    const intent = {
      intentType: "staking",
      type: "redelegate",
      mode: "redelegate",
      sender: "cosmos1sender",
      recipient: "",
      amount: 1_000_000n,
      valAddress: "cosmosvaloper1same",
      dstValAddress: "cosmosvaloper1same",
      asset: { type: "native" },
    } as unknown as TransactionIntent;

    const res = await validateIntent("cosmos", intent, balances, fees);
    expect(res.errors.dstValAddress?.name).toBe("InvalidAddressBecauseDestinationIsAlsoSource");
  });

  it("warns when a compoundReward fee exceeds the reward being claimed", async () => {
    const intent = {
      intentType: "staking",
      type: "compoundReward",
      mode: "compoundReward",
      sender: "cosmos1sender",
      recipient: "",
      amount: 1_000n,
      valAddress: "cosmosvaloper1v",
      asset: { type: "native" },
    } as unknown as TransactionIntent;

    const res = await validateIntent("cosmos", intent, balances, fees);
    expect(res.errors).toEqual({});
    expect(res.warnings.claimRewardsFee?.name).toBe("ClaimRewardsFeesWarning");
  });

  it("does not warn on a claimReward whose reward exceeds the fee", async () => {
    const intent = {
      intentType: "staking",
      type: "claimReward",
      mode: "claimReward",
      sender: "cosmos1sender",
      recipient: "",
      amount: 1_000_000n,
      valAddress: "cosmosvaloper1v",
      asset: { type: "native" },
    } as unknown as TransactionIntent;

    const res = await validateIntent("cosmos", intent, balances, fees);
    expect(res.errors).toEqual({});
    expect(res.warnings.claimRewardsFee).toBeUndefined();
  });

  describe("account staking rules", () => {
    const stakeBalance = (
      delegate: string,
      state: "active" | "deactivating",
      amount: bigint,
      index = 0,
    ): Balance => ({
      value: amount,
      asset: { type: "native" },
      stake: {
        uid: `${delegate}-${state}-${index}`,
        address: "cosmos1sender",
        delegate,
        state,
        actions: [],
        asset: { type: "native" },
        amount,
      },
    });
    const pendingUnbondings = (delegate: string) =>
      Array.from({ length: COSMOS_MAX_UNBONDINGS }, (_, i) =>
        stakeBalance(delegate, "deactivating", 1n, i),
      );
    const undelegate = (valAddress: string, amount = 1_000n) =>
      ({
        intentType: "staking",
        type: "undelegate",
        mode: "undelegate",
        sender: "cosmos1sender",
        recipient: "",
        amount,
        valAddress,
        asset: { type: "native" },
      }) as unknown as TransactionIntent;

    it("flags an undelegate exceeding the amount delegated to the validator", async () => {
      const res = await validateIntent(
        "cosmos",
        undelegate("cosmosvaloper1a", 2_000n),
        [...balances, stakeBalance("cosmosvaloper1a", "active", 1_000n)],
        fees,
      );
      expect(res.errors.unbonding?.name).toBe("NotEnoughDelegationBalance");
    });

    it("flags an undelegate once the validator reaches the unbonding entry limit", async () => {
      const res = await validateIntent(
        "cosmos",
        undelegate("cosmosvaloper1a"),
        [
          ...balances,
          stakeBalance("cosmosvaloper1a", "active", 1_000n),
          ...pendingUnbondings("cosmosvaloper1a"),
        ],
        fees,
      );
      expect(res.errors.unbonding?.name).toBe("CosmosTooManyUnbondings");
    });

    it("does not count unbondings pending on another validator", async () => {
      const res = await validateIntent(
        "cosmos",
        undelegate("cosmosvaloper1b"),
        [
          ...balances,
          stakeBalance("cosmosvaloper1b", "active", 1_000n),
          ...pendingUnbondings("cosmosvaloper1a"),
        ],
        fees,
      );
      expect(res.errors.unbonding).toBeUndefined();
    });
  });
});

const delegationTo = (validator: string, amount: bigint, state = "active"): Balance =>
  ({
    value: amount,
    asset: { type: "native" },
    stake: {
      uid: validator,
      address: validator,
      state,
      asset: { type: "native" },
      amount,
      delegate: validator,
      actions: [],
    },
  }) as unknown as Balance;

const unbondingFrom = (validator: string, state = "deactivating"): Balance =>
  delegationTo(`${validator}`, 1_000n, state);

const stakingIntent = (overrides: Record<string, unknown>) =>
  ({
    intentType: "staking",
    sender: "cosmos1sender",
    recipient: "",
    amount: 500_000n,
    valAddress: "cosmosvaloper1source",
    asset: { type: "native" },
    ...overrides,
  }) as unknown as TransactionIntent;

describe("logic/transaction/validateIntent account staking rules", () => {
  const withStakes = (...stakes: Balance[]): Balance[] => [...balances, ...stakes];

  it.each([
    ["undelegate", "unbonding"],
    ["redelegate", "redelegation"],
  ])("flags a %s above what is delegated, under errors.%s", async (mode, field) => {
    const intent = stakingIntent({
      type: mode,
      mode,
      amount: 600_000n,
      dstValAddress: "cosmosvaloper1destination",
    });

    const res = await validateIntent(
      "cosmos",
      intent,
      withStakes(delegationTo("cosmosvaloper1source", 500_000n)),
      fees,
    );

    expect(res.errors[field]?.name).toBe("NotEnoughDelegationBalance");
  });

  it.each([
    ["undelegate", "unbonding"],
    ["redelegate", "redelegation"],
  ])("flags a %s that only the pending rewards would cover", async (mode, field) => {
    const intent = stakingIntent({
      type: mode,
      mode,
      amount: 501_000n,
      dstValAddress: "cosmosvaloper1destination",
    });
    const rewardBearing = delegationTo("cosmosvaloper1source", 502_500n);
    Object.assign(rewardBearing.stake!, { amountDeposited: 500_000n, amountRewarded: 2_500n });

    const res = await validateIntent("cosmos", intent, withStakes(rewardBearing), fees);

    expect(res.errors[field]?.name).toBe("NotEnoughDelegationBalance");
  });

  it.each(["undelegate", "redelegate"])(
    "accepts a %s of exactly the delegated amount",
    async mode => {
      const intent = stakingIntent({
        type: mode,
        mode,
        dstValAddress: "cosmosvaloper1destination",
      });

      const res = await validateIntent(
        "cosmos",
        intent,
        withStakes(delegationTo("cosmosvaloper1source", 500_000n)),
        fees,
      );

      expect(res.errors).toEqual({});
    },
  );

  it("measures against the delegation to the source validator, not another one", async () => {
    const intent = stakingIntent({ type: "undelegate", mode: "undelegate", amount: 600_000n });

    const res = await validateIntent(
      "cosmos",
      intent,
      withStakes(
        delegationTo("cosmosvaloper1other", 10_000_000n),
        delegationTo("cosmosvaloper1source", 500_000n),
      ),
      fees,
    );

    expect(res.errors.unbonding?.name).toBe("NotEnoughDelegationBalance");
  });

  it("does not flag a validator the account has no delegation to, as the bridge did not", async () => {
    const intent = stakingIntent({ type: "undelegate", mode: "undelegate" });

    const res = await validateIntent("cosmos", intent, balances, fees);

    expect(res.errors.unbonding).toBeUndefined();
  });

  it("ignores an unbonding position when looking for the delegation", async () => {
    const intent = stakingIntent({ type: "undelegate", mode: "undelegate", amount: 600_000n });

    const res = await validateIntent(
      "cosmos",
      intent,
      withStakes(unbondingFrom("cosmosvaloper1source")),
      fees,
    );

    expect(res.errors.unbonding).toBeUndefined();
  });

  it("refuses an undelegate once the validator holds the maximum number of unbondings", async () => {
    const intent = stakingIntent({ type: "undelegate", mode: "undelegate" });
    const unbondings = Array.from({ length: COSMOS_MAX_UNBONDINGS }, (_, i) =>
      unbondingFrom("cosmosvaloper1source", i % 2 ? "withdrawable" : "deactivating"),
    );

    const res = await validateIntent(
      "cosmos",
      intent,
      withStakes(delegationTo("cosmosvaloper1source", 500_000n), ...unbondings),
      fees,
    );

    expect(res.errors.unbonding?.name).toBe("CosmosTooManyUnbondings");
  });

  it("allows an undelegate while a free unbonding slot remains", async () => {
    const intent = stakingIntent({ type: "undelegate", mode: "undelegate" });
    const unbondings = Array.from({ length: COSMOS_MAX_UNBONDINGS - 1 }, (_, i) =>
      unbondingFrom(`cosmosvaloper1unbonding${i}`),
    );

    const res = await validateIntent(
      "cosmos",
      intent,
      withStakes(delegationTo("cosmosvaloper1source", 500_000n), ...unbondings),
      fees,
    );

    expect(res.errors).toEqual({});
  });

  it("does not apply the unbonding limit to a redelegate, delegate or claim", async () => {
    const unbondings = Array.from({ length: COSMOS_MAX_UNBONDINGS }, (_, i) =>
      unbondingFrom(`cosmosvaloper1unbonding${i}`),
    );

    for (const mode of ["redelegate", "delegate", "claimReward"]) {
      const res = await validateIntent(
        "cosmos",
        stakingIntent({
          type: mode,
          mode,
          dstValAddress: "cosmosvaloper1destination",
        }),
        withStakes(delegationTo("cosmosvaloper1source", 500_000n), ...unbondings),
        fees,
      );

      expect(res.errors.unbonding).toBeUndefined();
    }
  });
});

describe("logic/transaction/validateIntent redelegation rules", () => {
  const config = { denom: "uatom" } as CosmosCoinConfig;
  const balancesWithSource: Balance[] = [
    ...balances,
    delegationTo("cosmosvaloper1source", 500_000n),
  ];
  const redelegateIntent = stakingIntent({
    type: "redelegate",
    mode: "redelegate",
    dstValAddress: "cosmosvaloper1destination",
  });
  const redelegation = (validatorDstAddress: string, completionDate: Date) => ({
    validatorSrcAddress: "cosmosvaloper1other",
    validatorDstAddress,
    amount: new BigNumber(1),
    completionDate,
  });
  const tomorrow = () => new Date(Date.now() + 86_400_000);

  beforeEach(() => {
    mockedValidateAddress.mockResolvedValue(true);
    mockGetRedelegationsWithQueued.mockReset();
  });

  it("refuses a redelegation once the account holds the maximum number of redelegations", async () => {
    mockGetRedelegationsWithQueued.mockResolvedValue(
      Array.from({ length: COSMOS_MAX_REDELEGATIONS }, (_, i) =>
        redelegation(`cosmosvaloper1dst${i}`, tomorrow()),
      ),
    );

    const res = await validateIntent("cosmos", redelegateIntent, balancesWithSource, fees, config);

    expect(res.errors.redelegation?.name).toBe("CosmosTooManyRedelegations");
    expect(mockGetRedelegationsWithQueued).toHaveBeenCalledWith("cosmos1sender", "uatom");
  });

  it("refuses a redelegation away from a validator still receiving one", async () => {
    mockGetRedelegationsWithQueued.mockResolvedValue([
      redelegation("cosmosvaloper1source", tomorrow()),
    ]);

    const res = await validateIntent("cosmos", redelegateIntent, balancesWithSource, fees, config);

    expect(res.errors.redelegation?.name).toBe("CosmosRedelegationInProgress");
  });

  it("allows a redelegation away from a validator whose incoming redelegation completed", async () => {
    mockGetRedelegationsWithQueued.mockResolvedValue([
      redelegation("cosmosvaloper1source", new Date(Date.now() - 1000)),
    ]);

    const res = await validateIntent("cosmos", redelegateIntent, balancesWithSource, fees, config);

    expect(res.errors.redelegation).toBeUndefined();
  });

  it("does not block the redelegation when the lookup fails", async () => {
    mockGetRedelegationsWithQueued.mockRejectedValue(new Error("network down"));

    const res = await validateIntent("cosmos", redelegateIntent, balancesWithSource, fees, config);

    expect(res.errors.redelegation).toBeUndefined();
  });

  it("only looks redelegations up for a redelegate", async () => {
    await validateIntent(
      "cosmos",
      stakingIntent({ type: "delegate", mode: "delegate" }),
      balancesWithSource,
      fees,
      config,
    );

    expect(mockGetRedelegationsWithQueued).not.toHaveBeenCalled();
  });
});
