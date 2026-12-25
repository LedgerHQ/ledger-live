import type { Account } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import {
  formatTransaction,
  fromTransactionRaw,
  fromTransactionStatusRaw,
  toTransactionRaw,
  toTransactionStatusRaw,
} from "./transaction";
import type { Transaction, TransactionStatus } from "./types";

const KEY_DREP_ID = "drep1ygg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg42v5vz";

describe("transaction serialization", () => {
  it("round-trips the vote target of a vote delegation", () => {
    const transaction: Transaction = {
      family: "cardano",
      recipient: "",
      amount: new BigNumber(0),
      fees: new BigNumber(180_000),
      mode: "voteDelegate",
      poolId: undefined,
      voteTarget: { type: "drep", dRepId: KEY_DREP_ID },
    };

    const raw = toTransactionRaw(transaction);

    expect(raw.voteTarget).toEqual({ type: "drep", dRepId: KEY_DREP_ID });
    expect(fromTransactionRaw(raw)).toEqual(transaction);
  });

  it("leaves the vote target out of a transaction that has none", () => {
    const raw = toTransactionRaw({
      family: "cardano",
      recipient: "addr",
      amount: new BigNumber(1),
      mode: "send",
      poolId: undefined,
    });

    expect(raw).not.toHaveProperty("voteTarget");
    expect(fromTransactionRaw(raw)).not.toHaveProperty("voteTarget");
  });

  it("round-trips the deposit of a transaction status", () => {
    const status: TransactionStatus = {
      errors: {},
      warnings: {},
      estimatedFees: new BigNumber(180_000),
      amount: new BigNumber(0),
      totalSpent: new BigNumber(2_180_000),
      deposit: new BigNumber(2_000_000),
    };

    const raw = toTransactionStatusRaw(status);

    expect(raw.deposit).toBe("2000000");
    expect(fromTransactionStatusRaw(raw).deposit).toEqual(new BigNumber(2_000_000));
  });

  it("leaves the deposit out of a transaction status that has none", () => {
    const raw = toTransactionStatusRaw({
      errors: {},
      warnings: {},
      estimatedFees: new BigNumber(180_000),
      amount: new BigNumber(0),
      totalSpent: new BigNumber(180_000),
    });

    expect(raw).not.toHaveProperty("deposit");
    expect(fromTransactionStatusRaw(raw)).not.toHaveProperty("deposit");
  });
});

describe("formatTransaction", () => {
  const voteTx = (dRepId: string): Transaction => ({
    family: "cardano",
    recipient: "",
    amount: new BigNumber(0),
    mode: "voteDelegate",
    poolId: undefined,
    voteTarget: { type: "drep", dRepId },
  });

  it("shows a DRep ID restored from raw in canonical form", () => {
    const restored = fromTransactionRaw(toTransactionRaw(voteTx(KEY_DREP_ID.toUpperCase())));

    expect(formatTransaction(restored, {} as Account)).toBe(`\n  VOTEDELEGATE ${KEY_DREP_ID}`);
  });

  it("shows a claim without the amount and recipient left from another mode", () => {
    const transaction: Transaction = {
      ...voteTx(KEY_DREP_ID),
      mode: "claimReward",
      amount: new BigNumber(5),
      useAllAmount: true,
      recipient: "addr",
    };

    expect(formatTransaction(transaction, {} as Account)).toBe("\n  CLAIMREWARD");
  });

  it("shows an invalid DRep ID as given", () => {
    expect(formatTransaction(voteTx("drep1invalid"), {} as Account)).toBe(
      "\n  VOTEDELEGATE drep1invalid",
    );
  });
});
