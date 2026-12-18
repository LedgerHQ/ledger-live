import type { Balance, TransactionIntent } from "@ledgerhq/coin-module-framework/api/types";
import { createMockPolkadotContext, polkadotMainnetConfigValue } from "../test/config.fixture";
import { validateIntent } from "./validateIntent";

const mockIsNewAccount = jest.fn();

jest.mock("../network", () => ({
  __esModule: true,
  default: {
    isNewAccount: (...args: unknown[]) => mockIsNewAccount(...args),
  },
}));

const SENDER = "15oF4uVJwmo4TdGW7VfQxNLavjCXviqxT9S1MgbjMNHr6Sp5";
const RECIPIENT = "14E5nqKAp3oAJcmzgZhUD2RcptBeUBScxKHgJKU4HPNcKVf3";
const context = createMockPolkadotContext(polkadotMainnetConfigValue);
const richBalances: Balance[] = [
  { value: 100_000_000_000_000n, locked: 0n, asset: { type: "native" } },
];

const baseIntent = (overrides: Partial<TransactionIntent> = {}): TransactionIntent => ({
  intentType: "transaction",
  type: "send",
  sender: SENDER,
  recipient: RECIPIENT,
  amount: 20_000_000_000n,
  asset: { type: "native" },
  ...overrides,
});

describe("validateIntent", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsNewAccount.mockResolvedValue(false);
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
});
