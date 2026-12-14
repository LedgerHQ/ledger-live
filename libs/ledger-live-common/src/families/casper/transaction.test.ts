import { CASPER_MINIMUM_VALID_AMOUNT_MOTES } from "@ledgerhq/coin-casper/constants";
import { getEstimatedFees } from "@ledgerhq/coin-casper/logic";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import BigNumber from "bignumber.js";
import type { Transaction, TransactionRaw } from "./types";
import transaction, { fromTransactionRaw, formatTransaction } from "./transaction";

const RECIPIENT_SECP256K1 = "0203A17118eC0e64c4e4FdbDbEe0eA14D118C9aAf08C6c81bbB776Cae607cEB84EcB";
const RECIPIENT_ED25519 = "01e28f293af356e7a15068e535c248ec07c887b2ab7a5d9557037a0e998e5d97bf";
const TRANSFER_ID = "123456";

const CASPER_ACCOUNT = genAccount("casper-1", { currency: getCryptoCurrencyById("casper") });

const createCasperTransaction = (fields: Partial<Transaction> = {}): Transaction => ({
  family: "casper",
  amount: new BigNumber(CASPER_MINIMUM_VALID_AMOUNT_MOTES),
  recipient: RECIPIENT_SECP256K1,
  fees: getEstimatedFees(),
  useAllAmount: false,
  ...fields,
});

describe("transaction", () => {
  describe("formatTransaction", () => {
    test("should format a transaction with amount", () => {
      const tx = createCasperTransaction({
        recipient: RECIPIENT_SECP256K1,
        useAllAmount: false,
        amount: new BigNumber(50000000),
        fees: new BigNumber(1000000),
        transferId: "1",
      });

      const result = formatTransaction(tx, CASPER_ACCOUNT);
      expect(result).toContain("SEND");
      expect(result).toContain("0.05");
      expect(result).toContain("CSPR");
      expect(result).toContain(`TO ${RECIPIENT_SECP256K1}`);
    });

    test("should format a transaction with useAllAmount", () => {
      const tx = createCasperTransaction({
        recipient: RECIPIENT_SECP256K1,
        useAllAmount: true,
        amount: new BigNumber(0),
        fees: new BigNumber(1000000),
        transferId: "1",
      });

      const result = formatTransaction(tx, CASPER_ACCOUNT);
      expect(result).toContain("SEND MAX");
      expect(result).toContain(`TO ${RECIPIENT_SECP256K1}`);
    });

    test("should format a transaction with zero amount", () => {
      const tx = createCasperTransaction({
        recipient: RECIPIENT_SECP256K1,
        useAllAmount: false,
        amount: new BigNumber(0),
        fees: new BigNumber(1000000),
        transferId: "1",
      });

      const result = formatTransaction(tx, CASPER_ACCOUNT);
      expect(result).toContain("SEND");
      expect(result).not.toContain("MAX");
      expect(result).not.toContain("CSPR");
      expect(result).toContain(`TO ${RECIPIENT_SECP256K1}`);
    });

    test("should format a transaction with different address formats", () => {
      // Test with ED25519 address format
      const tx = createCasperTransaction({
        recipient: RECIPIENT_ED25519,
        amount: new BigNumber(50000000),
      });

      const result = formatTransaction(tx, CASPER_ACCOUNT);
      expect(result).toContain(`TO ${RECIPIENT_ED25519}`);
    });

    test("should format a transaction with transfer ID", () => {
      const tx = createCasperTransaction({
        recipient: RECIPIENT_SECP256K1,
        amount: new BigNumber(50000000),
        transferId: TRANSFER_ID,
      });

      const result = formatTransaction(tx, CASPER_ACCOUNT);
      expect(result).toContain("0.05");
      expect(result).toContain("CSPR");
      expect(result).toContain(`TO ${RECIPIENT_SECP256K1}`);
    });
  });

  describe("fromTransactionRaw", () => {
    test("should convert a transaction raw to a transaction", () => {
      const raw: TransactionRaw = {
        family: "casper",
        recipient: RECIPIENT_SECP256K1,
        useAllAmount: false,
        amount: "50000000",
        fees: "1000000",
        transferId: TRANSFER_ID,
      };

      const result = fromTransactionRaw(raw);
      expect(result.family).toBe("casper");
      expect(result.recipient).toBe(RECIPIENT_SECP256K1);
      expect(result.useAllAmount).toBe(false);
      expect(result.amount).toEqual(new BigNumber(50000000));
      expect(result.fees).toEqual(new BigNumber(1000000));
      expect(result.transferId).toBe(TRANSFER_ID);
    });

    test("should handle transaction raw without optional fields", () => {
      const raw: TransactionRaw = {
        family: "casper",
        recipient: RECIPIENT_SECP256K1,
        useAllAmount: false,
        amount: "50000000",
        fees: "1000000",
      };

      const result = fromTransactionRaw(raw);
      expect(result.family).toBe("casper");
      expect(result.transferId).toBeUndefined();
    });

    test("should include memoType and memoValue when present as strings", () => {
      const raw: TransactionRaw = {
        family: "casper",
        recipient: RECIPIENT_SECP256K1,
        useAllAmount: false,
        amount: "50000000",
        fees: "1000000",
        transferId: TRANSFER_ID,
        memoType: "transferId",
        memoValue: TRANSFER_ID,
      };

      const result = fromTransactionRaw(raw);
      expect(result.memoType).toBe("transferId");
      expect(result.memoValue).toBe(TRANSFER_ID);
    });

    test("should derive transferId from memoValue when memoType is 'transferId' and transferId is absent", () => {
      const raw: TransactionRaw = {
        family: "casper",
        recipient: RECIPIENT_SECP256K1,
        useAllAmount: false,
        amount: "50000000",
        fees: "1000000",
        memoType: "transferId",
        memoValue: TRANSFER_ID,
      };

      const result = fromTransactionRaw(raw);
      expect(result.transferId).toBe(TRANSFER_ID);
      expect(result.memoType).toBe("transferId");
      expect(result.memoValue).toBe(TRANSFER_ID);
    });

    test("should preserve null memoType and memoValue from raw", () => {
      const raw: TransactionRaw = {
        family: "casper",
        recipient: RECIPIENT_SECP256K1,
        useAllAmount: false,
        amount: "50000000",
        fees: "1000000",
        memoType: null,
        memoValue: null,
      };

      const result = fromTransactionRaw(raw);
      expect(result.memoType).toBeNull();
      expect(result.memoValue).toBeNull();
    });

    test("should handle null fees from raw (generic bridge default)", () => {
      const raw: TransactionRaw = {
        family: "casper",
        recipient: RECIPIENT_SECP256K1,
        useAllAmount: false,
        amount: "50000000",
        fees: null,
      };

      const result = fromTransactionRaw(raw);
      expect(result.fees).toBeNull();
    });

    test("should include mode and nonce when present", () => {
      const raw: TransactionRaw = {
        family: "casper",
        recipient: RECIPIENT_SECP256K1,
        useAllAmount: false,
        amount: "50000000",
        fees: "1000000",
        mode: "send",
        nonce: "42",
      };

      const result = fromTransactionRaw(raw);
      expect(result.mode).toBe("send");
      expect(result.nonce?.toFixed()).toBe("42");
    });
  });

  describe("toTransactionRaw", () => {
    test("should convert a transaction to a transaction raw", () => {
      const tx = createCasperTransaction({
        recipient: RECIPIENT_SECP256K1,
        useAllAmount: false,
        amount: new BigNumber(50000000),
        fees: new BigNumber(1000000),
        transferId: TRANSFER_ID,
      });

      const result = transaction.toTransactionRaw(tx);
      expect(result.family).toBe("casper");
      expect(result.recipient).toBe(RECIPIENT_SECP256K1);
      expect(result.useAllAmount).toBe(false);
      expect(result.amount).toBe("50000000");
      expect(result.fees).toBe("1000000");
      expect(result.transferId).toBe(TRANSFER_ID);
    });

    test("should handle transaction without optional fields", () => {
      const tx = createCasperTransaction({
        recipient: RECIPIENT_SECP256K1,
        useAllAmount: false,
        amount: new BigNumber(50000000),
        fees: new BigNumber(1000000),
      });

      const result = transaction.toTransactionRaw(tx);
      expect(result.transferId).toBeUndefined();
    });

    test("should handle null fees (generic bridge createTransaction default)", () => {
      const tx = { ...createCasperTransaction(), fees: null };
      const result = transaction.toTransactionRaw(tx);
      expect(result.fees).toBeNull();
    });

    test("should include memoType and memoValue when present as strings", () => {
      const tx = createCasperTransaction({
        transferId: TRANSFER_ID,
        memoType: "transferId",
        memoValue: TRANSFER_ID,
      });

      const result = transaction.toTransactionRaw(tx);
      expect(result.memoType).toBe("transferId");
      expect(result.memoValue).toBe(TRANSFER_ID);
    });

    test("should preserve null memoType and memoValue in raw", () => {
      const tx = {
        ...createCasperTransaction(),
        memoType: null,
        memoValue: null,
      };

      const result = transaction.toTransactionRaw(tx);
      expect(result.memoType).toBeNull();
      expect(result.memoValue).toBeNull();
    });

    test("should handle different transaction scenarios", () => {
      // Test with useAllAmount = true
      const maxTx = createCasperTransaction({
        useAllAmount: true,
        amount: new BigNumber(0),
      });

      const maxResult = transaction.toTransactionRaw(maxTx);
      expect(maxResult.useAllAmount).toBe(true);
      expect(maxResult.amount).toBe("0");

      // Test with very large amount
      const largeTx = createCasperTransaction({
        amount: new BigNumber("9999000000000"), // 9,999 CSPR
      });

      const largeResult = transaction.toTransactionRaw(largeTx);
      expect(largeResult.amount).toBe("9999000000000");
    });

    test("should include mode and nonce when present", () => {
      const tx = {
        ...createCasperTransaction(),
        mode: "send",
        nonce: new BigNumber(42),
      };

      const result = transaction.toTransactionRaw(tx);
      expect(result.mode).toBe("send");
      expect(result.nonce).toBe("42");
    });
  });
});
