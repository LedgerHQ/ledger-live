import BigNumber from "bignumber.js";
import { createMockContext, icpConfig } from "../fixtures/config";
import { DEFAULT_TRANSFER_FEE } from "../tuning";
import { Transaction } from "../types";
import { createTransaction } from "./createTransaction";
import { buildEstimateMaxSpendable } from "./estimateMaxSpendable";

const estimateMaxSpendable = buildEstimateMaxSpendable(createMockContext());

const account = { balance: new BigNumber(1_000_000_000) } as any;
const tx = (over: Partial<Transaction>): Transaction =>
  ({ fees: new BigNumber(DEFAULT_TRANSFER_FEE), ...over }) as Transaction;

describe("estimateMaxSpendable", () => {
  it("subtracts the fee for a transfer", async () => {
    const max = await estimateMaxSpendable({ account, transaction: tx({ type: "send" }) });
    expect(max.toString()).toBe(new BigNumber(1_000_000_000 - DEFAULT_TRANSFER_FEE).toString());
  });

  it("subtracts no fee for a governance operation", async () => {
    const max = await estimateMaxSpendable({
      account,
      transaction: tx({ type: "start_dissolving" }),
    });
    expect(max.toString()).toBe("1000000000");
  });

  it("never returns a negative value", async () => {
    const max = await estimateMaxSpendable({
      account: { balance: new BigNumber(1) } as any,
      transaction: tx({ type: "send" }),
    });
    expect(max.toString()).toBe("0");
  });
});

describe("estimateMaxSpendable without a transaction", () => {
  it("assumes the fee of the config", async () => {
    const estimate = buildEstimateMaxSpendable(
      createMockContext({ ...icpConfig, fees: { transferFee: 5_000 } }),
    );

    expect((await estimate({ account })).toString()).toBe(String(1_000_000_000 - 5_000));
  });

  it("assumes the default fee when the config sets none", async () => {
    expect((await estimateMaxSpendable({ account })).toString()).toBe(
      String(1_000_000_000 - DEFAULT_TRANSFER_FEE),
    );
  });
});

describe("estimateMaxSpendable with a transaction", () => {
  it("subtracts the config fee from a fresh transaction", async () => {
    const max = await estimateMaxSpendable({
      account,
      transaction: createTransaction({} as never),
    });

    expect(max.toString()).toBe(String(1_000_000_000 - DEFAULT_TRANSFER_FEE));
  });

  it("subtracts the config fee, not the fee the transaction carries", async () => {
    const max = await estimateMaxSpendable({
      account,
      transaction: tx({ type: "send", fees: new BigNumber(7_000) }),
    });

    expect(max.toString()).toBe(String(1_000_000_000 - DEFAULT_TRANSFER_FEE));
  });

  it("follows a config with a non-default fee", async () => {
    const estimate = buildEstimateMaxSpendable(
      createMockContext({ ...icpConfig, fees: { transferFee: 20_000 } }),
    );

    const max = await estimate({ account, transaction: createTransaction({} as never) });

    expect(max.toString()).toBe(String(1_000_000_000 - 20_000));
  });

  it("subtracts no fee for a governance transaction", async () => {
    const max = await estimateMaxSpendable({
      account,
      transaction: { ...createTransaction({} as never), type: "start_dissolving" },
    });

    expect(max.toString()).toBe("1000000000");
  });
});
