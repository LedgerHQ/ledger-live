import type { Logger } from "@ledgerhq/coin-module-framework/config";
import type { TronCoinConfig } from "../../config";
import { getTransactionById, getTransactionInfoById, type ChainState } from "../../network";
import type { BlockTransactionAPI, TransactionInfoTronAPI } from "../../network/types";
import { TronBroadcastError, TronTransactionExpired } from "../../types/errors";
import { combine } from "../combine";
import { describeSentTransfer, isTransferRefused, readSentTransfer } from "../sentTransfer";

jest.mock("../../network", () => ({
  getTransactionById: jest.fn(),
  getTransactionInfoById: jest.fn(),
}));

const logger: Logger = jest.fn();
const config = {} as TronCoinConfig;

// A USDT transfer broadcast on mainnet on 2026-06-05.
const TX_ID = "26eea5f6072fdd5024596e2cbf9ea60653b996b813ab314eb8b66b44402caf80";
const EXPIRES_AT = 1_780_703_550_000;
const RAW_DATA_HEX =
  "0a028ed022087280df3dd121c50c40b0b4cfd1e9335aae01081f12a9010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412740a1541f71b647cb5b87f7393217111d80a909c2f7e1650121541a614f803b6fd780986a42c78ec9c7f77e6ded13c2244a9059cbb00000000000000000000000029228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe000000000000000000000000000000000000000000000000000000000032c56270b092bac0e933900180c2d72f";

type Results = { contractRet?: string; receipt?: string; included?: boolean };

function givenChain(chain: Partial<Record<ChainState, Results>>): void {
  jest
    .mocked(getTransactionById)
    .mockImplementation(async (_logger, _config, txID, state = "head") => {
      const found = chain[state];
      return (
        found &&
        ({ txID, ret: [{ contractRet: found.contractRet }] } as unknown as BlockTransactionAPI)
      );
    });
  jest
    .mocked(getTransactionInfoById)
    .mockImplementation(async (_logger, _config, id, state = "head") => {
      const found = chain[state];
      return found && found.included !== false
        ? ({
            id,
            blockNumber: 1,
            blockTimeStamp: 1,
            receipt: { result: found.receipt },
          } as TransactionInfoTronAPI)
        : undefined;
    });
}

describe("describeSentTransfer", () => {
  it("reads the signed bytes, their id and their expiration", async () => {
    expect(describeSentTransfer(await combine(RAW_DATA_HEX, ["ab".repeat(65)]))).toEqual({
      txId: TX_ID,
      rawDataHex: RAW_DATA_HEX,
      expiresAt: EXPIRES_AT,
    });
  });
});

describe("readSentTransfer", () => {
  const SUCCESS = { contractRet: "SUCCESS", receipt: "SUCCESS" };
  const REVERTED = { contractRet: "REVERT", receipt: "REVERT" };

  it.each([
    ["succeeded", "both results say so", { head: SUCCESS }],
    ["unknown", "the receipt gives no result", { head: { contractRet: "SUCCESS" } }],
    ["unknown", "the transaction gives no result", { head: { receipt: "SUCCESS" } }],
    ["unknown", "the node has it outside a block", { head: { ...SUCCESS, included: false } }],
    ["unknown", "its failure isn't finalized", { head: REVERTED }],
    ["unknown", "finalized data disagrees with the head", { head: REVERTED, finalized: SUCCESS }],
    ["failed", "its failure is finalized", { head: REVERTED, finalized: REVERTED }],
    ["absent", "the node doesn't have it", {}],
  ])("is %s when %s", async (outcome, _label, chain) => {
    givenChain(chain);

    await expect(readSentTransfer(logger, config, TX_ID)).resolves.toBe(outcome);
  });

  it("rejects when the node can't be read, rather than call it absent", async () => {
    givenChain({});
    jest.mocked(getTransactionById).mockRejectedValue(new Error("node down"));

    await expect(readSentTransfer(logger, config, TX_ID)).rejects.toThrow("node down");
  });
});

describe("isTransferRefused", () => {
  it.each(["SIGERROR", "TOO_BIG_TRANSACTION_ERROR"])("trusts %s", code => {
    expect(isTransferRefused(new TronBroadcastError("", { code }))).toBe(true);
  });

  it.each([
    new TronBroadcastError("", { code: "DUP_TRANSACTION_ERROR" }),
    new TronBroadcastError("", { code: "SERVER_BUSY" }),
    new TronBroadcastError("", { code: "BANDWITH_ERROR" }),
    new TronBroadcastError(""),
    new TronTransactionExpired(),
    new Error("Broadcast failed due to SIGERROR"),
    undefined,
  ])("doesn't trust %p", error => {
    expect(isTransferRefused(error)).toBe(false);
  });
});
