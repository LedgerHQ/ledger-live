import { validateIntent } from "./validateIntent";
import type {
  Balance,
  TransactionIntent,
  StakingTransactionIntent,
} from "@ledgerhq/coin-module-framework/api/index";
import {
  AmountRequired,
  FeeTooHigh,
  NotEnoughBalance,
} from "@ledgerhq/ledger-wallet-framework/errors";
import type { MultiversXNetworkApi } from "../network/api";
import {
  GasLessThanEstimate,
  MultiversXDelegationBelowMinimumError,
  MultiversXMinDelegatedAmountError,
  MultiversXMinUndelegatedAmountError,
  NotEnoughEGLDForFees,
} from "../errors";

const SENDER = "erd1spyavw0956vq68xj8y4tenjpq2wd5a9p2c6j8gsz7ztyrnpxrruqzu66jx";
const RECIPIENT = "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqplllst77y4l";

function makeApi(delegations: unknown[] = []): MultiversXNetworkApi {
  return {
    getAccountDelegations: jest.fn().mockResolvedValue(delegations),
  } as unknown as MultiversXNetworkApi;
}

const api = makeApi();

const NATIVE_BALANCES: Balance[] = [{ value: 5000000000000000000n, asset: { type: "native" } }];

function makeNativeIntent(amount = 1000000000000000000n): TransactionIntent {
  return {
    intentType: "transaction",
    type: "send",
    sender: SENDER,
    recipient: RECIPIENT,
    amount,
    asset: { type: "native" },
  };
}

function makeDelegateIntent(): StakingTransactionIntent {
  return {
    intentType: "staking",
    type: "delegate",
    sender: SENDER,
    recipient: RECIPIENT,
    amount: 1000000000000000000n,
    asset: { type: "native" },
  } as unknown as StakingTransactionIntent;
}

const FEES = { value: 50000000000000n };

const ONE_EGLD = 1000000000000000000n;
const HALF_EGLD = 500000000000000000n;
const NON_BREAKING_SPACE = "\u00a0";
const FORMATTED_MIN_DELEGATION = `1${NON_BREAKING_SPACE}EGLD`;

function makeStakingIntent(type: string, amount: bigint): StakingTransactionIntent {
  return {
    intentType: "staking",
    type,
    sender: SENDER,
    recipient: RECIPIENT,
    amount,
    asset: { type: "native" },
  } as unknown as StakingTransactionIntent;
}

function makeDelegationApi(userActiveStake: bigint): MultiversXNetworkApi {
  return makeApi([
    {
      address: SENDER,
      contract: RECIPIENT,
      userUnBondable: "0",
      userActiveStake: userActiveStake.toString(),
      claimableRewards: "0",
      userUndelegatedList: [],
    },
  ]);
}

function makeFailingDelegationApi(): MultiversXNetworkApi {
  return {
    getAccountDelegations: jest.fn().mockRejectedValue(new Error("delegation api down")),
  } as unknown as MultiversXNetworkApi;
}

describe("validateIntent", () => {
  it("passes for valid native send", async () => {
    const result = await validateIntent(api, makeNativeIntent(), NATIVE_BALANCES, FEES);
    expect(result.errors).toMatchObject({});
  });

  it("errors when recipient is missing for send", async () => {
    const intent = { ...makeNativeIntent(), recipient: "" };
    const result = await validateIntent(api, intent, NATIVE_BALANCES, FEES);
    expect(Object.keys(result.errors)).toContain("recipient");
  });

  it("errors when recipient equals sender for a native send", async () => {
    const intent = { ...makeNativeIntent(), recipient: SENDER };
    const result = await validateIntent(api, intent, NATIVE_BALANCES, FEES);
    expect(result.errors.recipient?.name).toBe("InvalidAddressBecauseDestinationIsAlsoSource");
  });

  it("errors when the recipient is not a valid address", async () => {
    const intent = { ...makeNativeIntent(), recipient: "not-a-valid-erd-address" };
    const result = await validateIntent(api, intent, NATIVE_BALANCES, FEES);
    expect(result.errors.recipient?.name).toBe("InvalidAddress");
  });

  it.each(["claimRewards", "reDelegateRewards", "withdraw", "stake.withdraw"])(
    "requires a recipient for %s",
    async type => {
      const intent = { ...makeStakingIntent(type, 0n), recipient: "" };
      const result = await validateIntent(api, intent, NATIVE_BALANCES, FEES);
      expect(result.errors.recipient?.name).toBe("RecipientRequired");
    },
  );

  it("errors when amount is zero for native send", async () => {
    const result = await validateIntent(api, makeNativeIntent(0n), NATIVE_BALANCES, FEES);
    expect(Object.keys(result.errors)).toContain("amount");
  });

  it("errors when balance insufficient", async () => {
    const lowBalances: Balance[] = [{ value: 100n, asset: { type: "native" } }];
    const result = await validateIntent(api, makeNativeIntent(10000n), lowBalances, FEES);
    expect(Object.keys(result.errors)).toContain("amount");
  });

  it("claimRewards with amount 0 is valid", async () => {
    const intent = {
      intentType: "staking",
      type: "claimRewards",
      sender: SENDER,
      recipient: RECIPIENT,
      amount: 0n,
      asset: { type: "native" },
    } as unknown as StakingTransactionIntent;
    const result = await validateIntent(api, intent, NATIVE_BALANCES, FEES);
    expect(Object.keys(result.errors)).not.toContain("amount");
  });

  it("errors when delegate amount + fees exceeds native balance", async () => {
    // delegate moves `amount` EGLD to the staking contract, so it must be
    // validated as amount + fees against the native balance (not fees only).
    const balances: Balance[] = [{ value: 1000000000000000000n, asset: { type: "native" } }];
    const intent = {
      intentType: "staking",
      type: "delegate",
      sender: SENDER,
      recipient: RECIPIENT,
      amount: 1000000000000000000n, // equal to balance, leaves nothing for fees
      asset: { type: "native" },
    } as unknown as StakingTransactionIntent;
    const result = await validateIntent(api, intent, balances, FEES);
    expect(Object.keys(result.errors)).toContain("amount");
  });

  it("enforces the min delegation amount for stake.undelegate (same as unDelegate)", async () => {
    const belowMin = { value: 500000000000000000n }; // 0.5 EGLD < 1 EGLD min
    for (const type of ["unDelegate", "stake.undelegate"]) {
      const intent = {
        intentType: "staking",
        type,
        sender: SENDER,
        recipient: RECIPIENT,
        amount: belowMin.value,
        asset: { type: "native" },
      } as unknown as StakingTransactionIntent;
      const result = await validateIntent(api, intent, NATIVE_BALANCES, FEES);
      expect(Object.keys(result.errors)).toContain("amount");
    }
  });

  it("estimates fees when none are provided (does not treat them as 0)", async () => {
    // full-balance native send with no customFees: must fail because amount+fees
    // exceeds the balance once fees are estimated (rather than passing with fee 0).
    const intent = makeNativeIntent(5000000000000000000n); // == full balance
    const result = await validateIntent(api, intent, NATIVE_BALANCES); // no customFees
    expect(result.estimatedFees).toBeGreaterThan(0n);
    expect(Object.keys(result.errors)).toContain("amount");
  });

  it("lets a delegate go through when the balance covers the amount plus a sub-cent fee", async () => {
    const balances: Balance[] = [{ value: 1001000000000000000n, asset: { type: "native" } }];
    const result = await validateIntent(api, makeDelegateIntent(), balances);
    expect(result.errors).toEqual({});
    expect(result.estimatedFees).toBe(811380000000000n);
  });

  it.each([
    { name: "without a fee", value: 0n },
    { name: "with a fee", value: 811380000000000n },
  ])("flags a custom gasLimit below the gas needed for the data ($name)", async feeCase => {
    const result = await validateIntent(api, makeDelegateIntent(), NATIVE_BALANCES, {
      value: feeCase.value,
      parameters: { gasLimit: 61999 },
    });

    expect(result.errors).toEqual({ gasLimit: new GasLessThanEstimate() });
  });

  it("flags a custom gasLimit given as a string below the gas needed for the data", async () => {
    const result = await validateIntent(api, makeDelegateIntent(), NATIVE_BALANCES, {
      value: 0n,
      parameters: { gasLimit: "61999" },
    });

    expect(result.errors).toEqual({ gasLimit: new GasLessThanEstimate() });
  });

  it("flags a customGasLimit below the gas needed for the data even when the estimated gasLimit covers it", async () => {
    const result = await validateIntent(api, makeDelegateIntent(), NATIVE_BALANCES, {
      value: 811380000000000n,
      parameters: { gasLimit: 75000000n, customGasLimit: 61999n },
    });

    expect(result.errors).toEqual({ gasLimit: new GasLessThanEstimate() });
  });

  it("prices the customGasLimit instead of the estimated gasLimit", async () => {
    const result = await validateIntent(api, makeDelegateIntent(), NATIVE_BALANCES, {
      value: 0n,
      parameters: { gasLimit: 75000000n, customGasLimit: 62000n },
    });

    expect(result.errors).toEqual({});
    expect(result.estimatedFees).toBe(62000000000000n);
  });

  it("accepts a custom gasLimit equal to the gas needed for the data", async () => {
    const result = await validateIntent(api, makeDelegateIntent(), NATIVE_BALANCES, {
      value: 0n,
      parameters: { gasLimit: 62000 },
    });

    expect(result.errors).toEqual({});
    expect(result.estimatedFees).toBe(62000000000000n);
  });

  it("useAllAmount (native) resolves amount to spendable minus fees", async () => {
    const intent = { ...makeNativeIntent(0n), useAllAmount: true };
    const result = await validateIntent(api, intent, NATIVE_BALANCES, FEES);
    expect(result.errors).toMatchObject({});
    expect(result.amount).toBe(5000000000000000000n - FEES.value);
  });

  it("useAllAmount (ESDT) resolves amount to the full token balance", async () => {
    const esdtBalances: Balance[] = [
      { value: 5000000000000000000n, asset: { type: "native" } },
      { value: 4200n, asset: { type: "esdt", assetReference: "USDC-c76f1f" } },
    ];
    const intent: TransactionIntent = {
      intentType: "transaction",
      type: "send",
      sender: SENDER,
      recipient: RECIPIENT,
      amount: 0n,
      useAllAmount: true,
      asset: { type: "esdt", assetReference: "USDC-c76f1f" },
    };
    const result = await validateIntent(api, intent, esdtBalances, FEES);
    expect(result.errors).toMatchObject({});
    expect(result.amount).toBe(4200n);
  });

  it("useAllAmount (ESDT) estimates the fee with the full token balance in the data field", async () => {
    const esdtBalances: Balance[] = [
      { value: 5000000000000000000n, asset: { type: "native" } },
      { value: 1000000000000n, asset: { type: "esdt", assetReference: "USDC-c76f1f" } },
    ];

    const intent: TransactionIntent = {
      intentType: "transaction",
      type: "send",
      sender: SENDER,
      recipient: RECIPIENT,
      amount: 0n,
      useAllAmount: true,
      asset: { type: "esdt", assetReference: "USDC-c76f1f" },
    };

    const result = await validateIntent(api, intent, esdtBalances);
    expect(result.estimatedFees).toBe(122810000000000n);
  });

  it("flags NotEnoughEGLDForFees for an ESDT transfer when native EGLD can't cover fees", async () => {
    const esdtBalances: Balance[] = [
      { value: 10n, asset: { type: "native" } }, // not enough for the fee
      { value: 5000n, asset: { type: "esdt", assetReference: "USDC-c76f1f" } },
    ];
    const intent: TransactionIntent = {
      intentType: "transaction",
      type: "send",
      sender: SENDER,
      recipient: RECIPIENT,
      amount: 100n, // token amount is covered
      asset: { type: "esdt", assetReference: "USDC-c76f1f" },
    };
    const result = await validateIntent(api, intent, esdtBalances, FEES);
    expect(result.errors).toEqual({ amount: expect.any(NotEnoughEGLDForFees) });
  });

  it("errors for ESDT when token balance insufficient", async () => {
    const esdtBalances: Balance[] = [
      { value: 5000000000000000000n, asset: { type: "native" } },
      { value: 50n, asset: { type: "esdt", assetReference: "USDC-c76f1f" } },
    ];
    const intent: TransactionIntent = {
      intentType: "transaction",
      type: "send",
      sender: SENDER,
      recipient: RECIPIENT,
      amount: 100n,
      asset: { type: "esdt", assetReference: "USDC-c76f1f" },
    };
    const result = await validateIntent(api, intent, esdtBalances, FEES);
    expect(Object.keys(result.errors)).toContain("amount");
  });

  describe("staking amounts and fee rules", () => {
    it("requires an amount for a delegation", async () => {
      const result = await validateIntent(
        api,
        makeStakingIntent("delegate", 0n),
        NATIVE_BALANCES,
        FEES,
      );

      expect(result.errors).toEqual({ amount: expect.any(AmountRequired) });
    });

    it.each(["delegate", "stake.createAccount"])(
      "reports the minimum delegation amount for %s below 1 EGLD",
      async type => {
        const result = await validateIntent(
          api,
          makeStakingIntent(type, HALF_EGLD),
          NATIVE_BALANCES,
          FEES,
        );

        expect(result.errors).toEqual({ amount: expect.any(MultiversXMinDelegatedAmountError) });
        expect(result.errors.amount).toMatchObject({ formattedAmount: FORMATTED_MIN_DELEGATION });
      },
    );

    it.each([
      { type: "unDelegate", amount: HALF_EGLD },
      { type: "stake.undelegate", amount: HALF_EGLD },
      { type: "unDelegate", amount: 0n },
      { type: "stake.undelegate", amount: 0n },
    ])("reports the minimum undelegation amount for $type of $amount", async ({ type, amount }) => {
      const result = await validateIntent(
        api,
        makeStakingIntent(type, amount),
        NATIVE_BALANCES,
        FEES,
      );

      expect(result.errors).toEqual({ amount: expect.any(MultiversXMinUndelegatedAmountError) });
      expect(result.errors.amount).toMatchObject({ formattedAmount: FORMATTED_MIN_DELEGATION });
    });

    it.each(["unDelegate", "stake.undelegate"])(
      "blocks a %s that leaves less than 1 EGLD delegated",
      async type => {
        const result = await validateIntent(
          makeDelegationApi(ONE_EGLD + HALF_EGLD),
          makeStakingIntent(type, ONE_EGLD),
          NATIVE_BALANCES,
          FEES,
        );

        expect(result.errors).toEqual({
          amount: expect.any(MultiversXDelegationBelowMinimumError),
        });
        expect(result.errors.amount).toMatchObject({ formattedAmount: FORMATTED_MIN_DELEGATION });
      },
    );

    it.each([
      { name: "the whole delegation", delegated: ONE_EGLD },
      { name: "at least 1 EGLD delegated", delegated: 2n * ONE_EGLD },
    ])("lets an unDelegate through when it leaves $name", async ({ delegated }) => {
      const result = await validateIntent(
        makeDelegationApi(delegated),
        makeStakingIntent("unDelegate", ONE_EGLD),
        NATIVE_BALANCES,
        FEES,
      );

      expect(result.errors).toEqual({});
    });

    it("reads the remaining delegation from the sender's stakes", async () => {
      const delegationApi = makeDelegationApi(2n * ONE_EGLD);

      await validateIntent(
        delegationApi,
        makeStakingIntent("unDelegate", ONE_EGLD),
        NATIVE_BALANCES,
        FEES,
      );

      expect(delegationApi.getAccountDelegations).toHaveBeenCalledTimes(1);
      expect(delegationApi.getAccountDelegations).toHaveBeenCalledWith(SENDER);
    });

    it("resolves without the remaining-delegation error when the stakes cannot be read", async () => {
      const result = await validateIntent(
        makeFailingDelegationApi(),
        makeStakingIntent("unDelegate", ONE_EGLD),
        NATIVE_BALANCES,
        FEES,
      );

      expect(result.errors).toEqual({});
    });

    it("still checks the fees when the stakes cannot be read", async () => {
      const result = await validateIntent(
        makeFailingDelegationApi(),
        makeStakingIntent("unDelegate", ONE_EGLD),
        [{ value: 10n, asset: { type: "native" } }],
        FEES,
      );

      expect(result.errors).toEqual({ amount: expect.any(NotEnoughEGLDForFees) });
    });

    it.each([
      { intent: makeNativeIntent(ONE_EGLD), error: NotEnoughBalance },
      { intent: makeStakingIntent("delegate", ONE_EGLD), error: NotEnoughBalance },
      { intent: makeStakingIntent("unDelegate", ONE_EGLD), error: NotEnoughEGLDForFees },
      { intent: makeStakingIntent("claimRewards", 0n), error: NotEnoughEGLDForFees },
      { intent: makeStakingIntent("reDelegateRewards", 0n), error: NotEnoughEGLDForFees },
      { intent: makeStakingIntent("withdraw", 0n), error: NotEnoughEGLDForFees },
      { intent: makeStakingIntent("stake.withdraw", 0n), error: NotEnoughEGLDForFees },
    ])(
      "reports a $intent.type the balance cannot pay for on the amount key",
      async ({ intent, error }) => {
        const lowBalances: Balance[] = [{ value: 10n, asset: { type: "native" } }];

        const result = await validateIntent(makeDelegationApi(ONE_EGLD), intent, lowBalances, FEES);

        expect(result.errors).toEqual({ amount: expect.any(error) });
      },
    );

    it("reports a send-max the balance cannot pay fees for as not enough balance", async () => {
      const lowBalances: Balance[] = [{ value: 10n, asset: { type: "native" } }];
      const intent = { ...makeNativeIntent(0n), useAllAmount: true };

      const result = await validateIntent(api, intent, lowBalances, FEES);

      expect(result.errors).toEqual({ amount: expect.any(NotEnoughBalance) });
    });

    it("warns when the fee is more than a tenth of a native send", async () => {
      const result = await validateIntent(
        api,
        makeNativeIntent(10n * FEES.value - 1n),
        NATIVE_BALANCES,
        FEES,
      );

      expect(result.warnings).toEqual({ feeTooHigh: expect.any(FeeTooHigh) });
    });

    it("does not warn when the fee is at most a tenth of a native send", async () => {
      const result = await validateIntent(
        api,
        makeNativeIntent(10n * FEES.value),
        NATIVE_BALANCES,
        FEES,
      );

      expect(result.warnings).toEqual({});
    });

    it.each([
      {
        name: "an ESDT send",
        intent: { ...makeNativeIntent(1n), asset: { type: "esdt", assetReference: "USDC-c76f1f" } },
      },
      { name: "a delegation", intent: makeStakingIntent("delegate", ONE_EGLD) },
      { name: "a claim", intent: makeStakingIntent("claimRewards", 0n) },
    ])("does not warn about the fee for $name", async ({ intent }) => {
      const balances: Balance[] = [
        ...NATIVE_BALANCES,
        { value: 5000n, asset: { type: "esdt", assetReference: "USDC-c76f1f" } },
      ];

      const result = await validateIntent(api, intent as TransactionIntent, balances, FEES);

      expect(result.warnings).toEqual({});
    });
  });
});
