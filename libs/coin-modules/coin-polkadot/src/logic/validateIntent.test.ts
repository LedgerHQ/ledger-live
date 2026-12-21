import type {
  Balance,
  MemoNotSupported,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/types";
import BigNumber from "bignumber.js";
import { createMockPolkadotContext, polkadotMainnetConfigValue } from "../test/config.fixture";
import type { PolkadotTxData } from "../types";
import { getFeesSafetyBuffer } from "../constants";
import { maxStakingAmount, resolvePolkadotMode, validateIntent } from "./validateIntent";

const mockIsNewAccount = jest.fn();
const mockGetStakingProgress = jest.fn();
const mockGetMinimumBondBalance = jest.fn();
const mockGetAccount = jest.fn();
const mockVerifyValidatorAddresses = jest.fn();

jest.mock("../network", () => ({
  __esModule: true,
  default: {
    isNewAccount: (...args: unknown[]) => mockIsNewAccount(...args),
    getStakingProgress: (...args: unknown[]) => mockGetStakingProgress(...args),
    getMinimumBondBalance: (...args: unknown[]) => mockGetMinimumBondBalance(...args),
    getAccount: (...args: unknown[]) => mockGetAccount(...args),
    verifyValidatorAddresses: (...args: unknown[]) => mockVerifyValidatorAddresses(...args),
  },
}));

const SENDER = "15oF4uVJwmo4TdGW7VfQxNLavjCXviqxT9S1MgbjMNHr6Sp5";
const RECIPIENT = "14E5nqKAp3oAJcmzgZhUD2RcptBeUBScxKHgJKU4HPNcKVf3";
const context = createMockPolkadotContext(polkadotMainnetConfigValue);
const richBalances: Balance[] = [
  { value: 100_000_000_000_000n, locked: 0n, asset: { type: "native" } },
];

const baseIntent = (
  overrides: Partial<TransactionIntent<MemoNotSupported, PolkadotTxData>> = {},
): TransactionIntent<MemoNotSupported, PolkadotTxData> => ({
  intentType: "transaction",
  type: "send",
  sender: SENDER,
  recipient: RECIPIENT,
  amount: 20_000_000_000n,
  asset: { type: "native" },
  data: { type: "polkadot" },
  ...overrides,
});

describe("resolvePolkadotMode", () => {
  it("prefers data.mode over intent.type", () => {
    expect(
      resolvePolkadotMode(baseIntent({ type: "send", data: { type: "polkadot", mode: "rebond" } })),
    ).toBe("rebond");
  });

  it("falls back to intent.type when valid", () => {
    expect(resolvePolkadotMode(baseIntent({ type: "nominate" }))).toBe("nominate");
  });

  it("defaults to send for unknown intent types", () => {
    expect(resolvePolkadotMode(baseIntent({ type: "Payment" }))).toBe("send");
  });
});

describe("maxStakingAmount", () => {
  const balances = { spendable: 100n, bonded: 50n, unlocking: 20n };

  it.each([
    ["bond", 100n - 3n - 10n],
    ["unbond", 30n],
    ["rebond", 20n],
    ["nominate", 97n],
  ] as const)("resolves the maximum of a %s like the legacy calculateAmount", (mode, expected) => {
    expect(maxStakingAmount(mode, balances, 3n, 10n)).toBe(expected);
  });

  it("never resolves a negative maximum", () => {
    expect(maxStakingAmount("bond", { ...balances, spendable: 5n }, 3n, 10n)).toBe(0n);
  });
});

describe("validateIntent", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsNewAccount.mockResolvedValue(false);
    mockGetStakingProgress.mockResolvedValue({
      activeEra: 10,
      electionClosed: true,
      maxNominatorRewardedPerValidator: 512,
      bondingDuration: 28,
    });
    mockGetMinimumBondBalance.mockResolvedValue(new BigNumber("10000000000"));
    mockVerifyValidatorAddresses.mockResolvedValue([]);
    mockGetAccount.mockResolvedValue({
      controller: SENDER,
      stash: SENDER,
      lockedBalance: new BigNumber("5000000000000"),
      unlockingBalance: new BigNumber("1000000000000"),
      unlockedBalance: new BigNumber("500000000000"),
      unlockings: [],
      nominations: [{ address: RECIPIENT, value: new BigNumber(0), status: "waiting" }],
      numSlashingSpans: 0,
    });
  });

  it("accepts a valid send intent", async () => {
    const result = await validateIntent(context, "polkadot", baseIntent(), richBalances, 100n);

    expect(result.errors).toEqual({});
    expect(result.estimatedFees).toBe(100n);
    expect(result.amount).toBe(20_000_000_000n);
    expect(result.totalSpent).toBe(20_000_000_100n);
  });

  it("rejects a missing recipient, a self-send and an invalid address", async () => {
    const missingRecipient = await validateIntent(
      context,
      "polkadot",
      baseIntent({ recipient: "" }),
      richBalances,
      100n,
    );
    expect(missingRecipient.errors.recipient?.name).toBe("RecipientRequired");

    const selfSend = await validateIntent(
      context,
      "polkadot",
      baseIntent({ recipient: SENDER }),
      richBalances,
      100n,
    );
    expect(selfSend.errors.recipient?.name).toBe("InvalidAddressBecauseDestinationIsAlsoSource");

    const invalid = await validateIntent(
      context,
      "polkadot",
      baseIntent({ recipient: "not-an-address" }),
      richBalances,
      100n,
    );
    expect(invalid.errors.recipient?.name).toBe("InvalidAddress");
  });

  it("requires an amount unless sending the maximum", async () => {
    const noAmount = await validateIntent(
      context,
      "polkadot",
      baseIntent({ amount: 0n }),
      richBalances,
      100n,
    );
    expect(noAmount.errors.amount?.name).toBe("AmountRequired");

    const max = await validateIntent(
      context,
      "polkadot",
      baseIntent({ amount: 0n, useAllAmount: true }),
      richBalances,
      100n,
    );
    expect(max.errors.amount).toBeUndefined();
  });

  it("rejects an amount above the spendable balance, locked funds excluded", async () => {
    const tooMuch = await validateIntent(
      context,
      "polkadot",
      baseIntent({ amount: 999_999_999_999_999n }),
      richBalances,
      100n,
    );
    expect(tooMuch.errors.amount?.name).toBe("NotEnoughBalance");

    const bonded = await validateIntent(
      context,
      "polkadot",
      baseIntent({ amount: 20_000_000_000n }),
      [{ value: 100_000_000_000n, locked: 90_000_000_000n, asset: { type: "native" } }],
      100n,
    );
    expect(bonded.errors.amount?.name).toBe("NotEnoughBalance");
  });

  it("rejects an amount under the existential deposit to a destination not created", async () => {
    mockIsNewAccount.mockResolvedValue(true);

    const result = await validateIntent(
      context,
      "polkadot",
      baseIntent({ amount: 1_000n }),
      richBalances,
      100n,
    );

    expect(result.errors.amount?.name).toBe("NotEnoughBalanceBecauseDestinationNotCreated");
  });

  it("validates first bond, unbond, rebond, nominate, chill, withdrawUnbonded, and claimReward", async () => {
    mockGetAccount.mockResolvedValueOnce({
      controller: null,
      stash: null,
      lockedBalance: new BigNumber(0),
      unlockingBalance: new BigNumber(0),
      unlockedBalance: new BigNumber(0),
      unlockings: [],
      nominations: [],
      numSlashingSpans: 0,
    });
    const bond = await validateIntent(
      context,
      "assethub_polkadot",
      baseIntent({
        type: "bond",
        amount: 500_000_000_000n,
        data: { type: "polkadot", mode: "bond" },
      }),
      richBalances,
      100n,
    );
    expect(bond.errors).toEqual({});

    const unbond = await validateIntent(
      context,
      "assethub_polkadot",
      baseIntent({
        type: "unbond",
        amount: 100_000_000_000n,
        data: { type: "polkadot", mode: "unbond" },
      }),
      richBalances,
      100n,
    );
    expect(unbond.errors).toEqual({});

    const rebond = await validateIntent(
      context,
      "assethub_polkadot",
      baseIntent({
        type: "rebond",
        amount: 50_000_000_000n,
        data: { type: "polkadot", mode: "rebond" },
      }),
      richBalances,
      100n,
    );
    expect(rebond.errors).toEqual({});

    const nominate = await validateIntent(
      context,
      "assethub_polkadot",
      baseIntent({
        type: "nominate",
        amount: 0n,
        data: { type: "polkadot", mode: "nominate", validators: [RECIPIENT] },
      }),
      richBalances,
      100n,
    );
    expect(nominate.errors).toEqual({});

    const chill = await validateIntent(
      context,
      "assethub_polkadot",
      baseIntent({
        type: "chill",
        amount: 0n,
        data: { type: "polkadot", mode: "chill" },
      }),
      richBalances,
      100n,
    );
    expect(chill.errors).toEqual({});

    const withdraw = await validateIntent(
      context,
      "assethub_polkadot",
      baseIntent({
        type: "withdrawUnbonded",
        amount: 50_000_000_000n,
        data: { type: "polkadot", mode: "withdrawUnbonded" },
      }),
      richBalances,
      100n,
    );
    expect(withdraw.errors).toEqual({});

    const claim = await validateIntent(
      context,
      "assethub_polkadot",
      baseIntent({
        type: "claimReward",
        amount: 0n,
        data: { type: "polkadot", mode: "claimReward", era: "5", validators: [RECIPIENT] },
      }),
      richBalances,
      100n,
    );
    expect(claim.errors).toEqual({});
  });

  it("rejects staking while the election is open", async () => {
    mockGetStakingProgress.mockResolvedValueOnce({
      activeEra: 10,
      electionClosed: false,
      maxNominatorRewardedPerValidator: 512,
      bondingDuration: 28,
    });

    const result = await validateIntent(
      context,
      "assethub_polkadot",
      baseIntent({
        type: "chill",
        amount: 0n,
        data: { type: "polkadot", mode: "chill" },
      }),
      richBalances,
      100n,
    );
    expect(result.errors.staking?.name).toBe("PolkadotElectionClosed");
  });

  it("falls back to a closed election and no minimum bond when the node cannot tell", async () => {
    mockGetStakingProgress.mockRejectedValueOnce(new Error("staking progress unavailable"));
    mockGetMinimumBondBalance.mockRejectedValueOnce(new Error("minimum bond unavailable"));

    const result = await validateIntent(
      context,
      "assethub_polkadot",
      baseIntent({
        type: "bond",
        amount: 1n,
        data: { type: "polkadot", mode: "bond", isFirstBond: false },
      }),
      richBalances,
      100n,
    );

    expect(result.errors).toEqual({});
  });

  it("sends everything spendable minus fees when sending the maximum", async () => {
    const result = await validateIntent(
      context,
      "polkadot",
      baseIntent({ amount: 0n, useAllAmount: true }),
      [{ value: 100_000_000_000n, locked: 0n, asset: { type: "native" } }],
      100n,
    );

    expect(result.amount).toBe(99_999_999_900n);
    expect(result.totalSpent).toBe(100_000_000_000n);
    expect(result.errors).toEqual({});
  });

  it("warns that funds stay locked when sending the maximum from a bonded account", async () => {
    const result = await validateIntent(
      context,
      "polkadot",
      baseIntent({ amount: 0n, useAllAmount: true }),
      [{ value: 200_000_000_000n, locked: 100_000_000_000n, asset: { type: "native" } }],
      100n,
    );

    expect(result.warnings.amount?.name).toBe("PolkadotAllFundsWarning");
  });

  it("does not warn when nothing is locked", async () => {
    const result = await validateIntent(
      context,
      "polkadot",
      baseIntent({ amount: 0n, useAllAmount: true }),
      richBalances,
      100n,
    );

    expect(result.warnings).toEqual({});
  });

  it("flags a fully bonded account as unable to pay", async () => {
    const result = await validateIntent(
      context,
      "polkadot",
      baseIntent(),
      [{ value: 100_000_000_000n, locked: 100_000_000_000n, asset: { type: "native" } }],
      100n,
    );

    expect(result.errors.amount?.name).toBe("NotEnoughBalance");
  });

  describe("staking verdicts, as the legacy getTransactionStatus apart from the first-bond recipient", () => {
    const errorNames = (record: Record<string, Error>) =>
      Object.fromEntries(Object.entries(record).map(([field, error]) => [field, error.name]));
    const staking = (
      mode: NonNullable<PolkadotTxData["mode"]>,
      overrides: Partial<TransactionIntent<MemoNotSupported, PolkadotTxData>> = {},
      data: Partial<PolkadotTxData> = {},
    ) => baseIntent({ type: mode, ...overrides, data: { type: "polkadot", mode, ...data } });
    const firstBond = {
      controller: null,
      stash: null,
      lockedBalance: new BigNumber(0),
      unlockingBalance: new BigNumber(0),
    };

    it.each<
      [
        string,
        TransactionIntent<MemoNotSupported, PolkadotTxData>,
        Record<string, unknown>,
        Record<string, string>,
        Record<string, string>,
      ]
    >([
      [
        "a bond below the minimum",
        staking("bond", { amount: 1_000_000_000n }),
        firstBond,
        { amount: "PolkadotBondMinimumAmount" },
        {},
      ],
      [
        "a first bond without a recipient, as staking.bond encodes none",
        staking("bond", { recipient: "" }),
        firstBond,
        {},
        {},
      ],
      [
        "a first bond from the controller of another stash",
        staking("bond"),
        { ...firstBond, stash: RECIPIENT },
        { staking: "PolkadotUnauthorizedOperation" },
        {},
      ],
      [
        "a bond extra flagged on an account that is not a stash yet",
        staking("bond", {}, { isFirstBond: false }),
        firstBond,
        { staking: "PolkadotUnauthorizedOperation" },
        {},
      ],
      [
        "a first bond flagged on an account that is not a stash yet",
        staking("bond", {}, { isFirstBond: true }),
        firstBond,
        {},
        {},
      ],
      [
        "a bond extra flagged by the controller of another stash",
        staking("bond", {}, { isFirstBond: false }),
        { ...firstBond, stash: RECIPIENT },
        { staking: "PolkadotUnauthorizedOperation" },
        {},
      ],
      [
        "a first bond flagged on an account that is already a stash",
        staking("bond", {}, { isFirstBond: true }),
        { stash: null },
        { staking: "PolkadotUnauthorizedOperation" },
        {},
      ],
      [
        "an unbond by a non-controller",
        staking("unbond"),
        { stash: null },
        { staking: "PolkadotUnauthorizedOperation" },
        {},
      ],
      [
        "an unbond at the unlocking limit",
        staking("unbond"),
        { unlockings: Array(32).fill({}) },
        { unbondings: "PolkadotMaxUnbonding" },
        {},
      ],
      [
        "an unbond above the bonded amount",
        staking("unbond", { amount: 5_000_000_000_000n }),
        {},
        { amount: "NotEnoughBalance" },
        {},
      ],
      [
        "an unbond leaving less than the minimum bond",
        staking("unbond", { amount: 3_990_000_000_001n }),
        {},
        {},
        { amount: "PolkadotBondMinimumAmountWarning" },
      ],
      [
        "a rebond above the unlocking amount",
        staking("rebond", { amount: 2_000_000_000_000n }),
        {},
        { amount: "NotEnoughBalance" },
        {},
      ],
      [
        "a withdrawal with nothing unlocked",
        staking("withdrawUnbonded"),
        { unlockedBalance: new BigNumber(0) },
        { amount: "PolkadotNoUnlockedBalance" },
        {},
      ],
      [
        "a nomination with no validator",
        staking("nominate", {}, { validators: [] }),
        {},
        { staking: "PolkadotValidatorsRequired" },
        {},
      ],
      [
        "a chill with no nomination",
        staking("chill"),
        { nominations: undefined },
        { staking: "PolkadotNoNominations" },
        {},
      ],
      ["a zero bond", staking("bond", { amount: 0n }), {}, { amount: "AmountRequired" }, {}],
      ["a zero unbond", staking("unbond", { amount: 0n }), {}, { amount: "AmountRequired" }, {}],
      ["a zero rebond", staking("rebond", { amount: 0n }), {}, { amount: "AmountRequired" }, {}],
      ["a bond extra, which needs no recipient", staking("bond", { recipient: "" }), {}, {}, {}],
      [
        "an unbond with nothing bonded",
        staking("unbond", { amount: 7n }),
        { lockedBalance: new BigNumber(0), unlockingBalance: new BigNumber(0) },
        { staking: "PolkadotUnauthorizedOperation", amount: "NotEnoughBalance" },
        {},
      ],
      [
        "a rebond by a non-controller",
        staking("rebond"),
        { stash: null },
        { staking: "PolkadotUnauthorizedOperation" },
        {},
      ],
      [
        "a rebond leaving less than the minimum bond",
        staking("rebond", { amount: 1_000_000_000n }),
        {
          lockedBalance: new BigNumber(15_000_000_000),
          unlockingBalance: new BigNumber(10_000_000_000),
        },
        {},
        { amount: "PolkadotBondMinimumAmountWarning" },
      ],
      [
        "a withdrawal by a non-controller",
        staking("withdrawUnbonded"),
        { stash: null },
        { staking: "PolkadotUnauthorizedOperation" },
        {},
      ],
      [
        "a nomination by a non-controller",
        staking("nominate", {}, { validators: [RECIPIENT] }),
        { stash: null },
        { staking: "PolkadotUnauthorizedOperation" },
        {},
      ],
      [
        "a chill by a non-controller",
        staking("chill"),
        { stash: null },
        { staking: "PolkadotUnauthorizedOperation" },
        {},
      ],
      [
        "a set controller by a non-stash",
        staking("setController"),
        { controller: null },
        { staking: "PolkadotUnauthorizedOperation" },
        {},
      ],
    ])("reports %s", async (_name, intent, account, errors, warnings) => {
      mockGetAccount.mockResolvedValue({ ...(await mockGetAccount()), ...account });

      const result = await validateIntent(context, "polkadot", intent, richBalances, 100n);

      expect(errorNames(result.errors)).toEqual(errors);
      expect(errorNames(result.warnings)).toEqual(warnings);
    });

    it.each([
      ["leaves less than the safety buffer", 1n],
      ["exceeds the spendable balance", 1_000_000_000_000n],
    ])("rejects a bond that %s", async (_name, over) => {
      const spendable = 1_000_000_000_000n;
      const buffer = BigInt(getFeesSafetyBuffer(polkadotMainnetConfigValue).toFixed());
      const result = await validateIntent(
        context,
        "polkadot",
        staking("bond", { amount: spendable - 100n - buffer + over }),
        [{ value: spendable, locked: 0n, asset: { type: "native" } }],
        100n,
      );

      expect(errorNames(result.errors)).toEqual({ amount: "NotEnoughBalance" });
    });

    it("rejects a nomination of an address that is not a validator", async () => {
      mockVerifyValidatorAddresses.mockResolvedValue([RECIPIENT]);

      const result = await validateIntent(
        context,
        "polkadot",
        staking("nominate", {}, { validators: [RECIPIENT] }),
        richBalances,
        100n,
      );

      expect(errorNames(result.errors)).toEqual({ staking: "PolkadotNotValidator" });
    });

    it.each([
      ["unbond", 4_000_000_000_000n],
      ["rebond", 1_000_000_000_000n],
      [
        "bond",
        100_000_000_000_000n -
          100n -
          BigInt(getFeesSafetyBuffer(polkadotMainnetConfigValue).toFixed()),
      ],
    ] as const)(
      "resolves the maximum of a %s from the account, not from the spendable balance",
      async (mode, expected) => {
        const result = await validateIntent(
          context,
          "polkadot",
          staking(mode, { amount: 0n, useAllAmount: true }),
          richBalances,
          100n,
        );

        expect(result.amount).toBe(expected);
        expect(result.errors).toEqual({});
      },
    );
  });
});
