/**
 * Broadcast guard parity: the api broadcast receives only the signed hex, so it reads the
 * transparent outpoints from the bytes. It must refuse and submit in exactly the
 * cases where the bridge, which reads them off the signing's operation, does.
 */
import { InvalidTransactionError } from "@ledgerhq/ledger-wallet-framework/errors";
import { createApi } from "../index";
import { submitTransaction as legacyBroadcast } from "../../logic/broadcast";
import { getZCashClient } from "../../logic/utils/engineClient";
import { transparentOutpoints } from "../../logic/utils/transparentInputs";
import { testContext } from "../../test/coinConfig";
import fixtures from "./fixtures/mainnet-v5-txs.json";

jest.mock("@ledgerhq/live-network/network");
jest.mock("../../logic/utils/engineClient");
jest.mock("@ledgerhq/logs", () => ({ log: jest.fn() }));

const mockNetwork: jest.Mock = jest.requireMock("@ledgerhq/live-network/network").default;
const mockGetZCashClient = getZCashClient as jest.MockedFunction<typeof getZCashClient>;
const broadcastTransaction = jest.fn();

const [spending, coinbase] = fixtures;
const api = createApi("zcash");

beforeEach(() => {
  jest.clearAllMocks();
  broadcastTransaction.mockResolvedValue(spending.txid);
  mockGetZCashClient.mockResolvedValue({ broadcastTransaction } as never);
});

describe("transparentOutpoints", () => {
  it("reads the outpoints the explorer reports for a real mainnet V5 transaction", () => {
    expect(transparentOutpoints(spending.hex)).toEqual(spending.inputs);
  });

  // No V6 transaction with a transparent input was found on mainnet or testnet. librustzcash
  // writes the V6 header exactly as the V5 one (write_v6_header) and the transparent bundle
  // right after it, so the V5 body under a V6 header is the layout a V6 send has.
  it("reads the same outpoints under a V6 header", () => {
    const v6 = "0600008098b684d8" + spending.hex.slice(16);
    expect(transparentOutpoints(v6)).toEqual(spending.inputs);
  });

  it("reads none from a coinbase", () => {
    expect(transparentOutpoints(coinbase.hex)).toEqual([]);
  });

  it.each([
    ["a V4 transaction", "0400008085202f89" + "00".repeat(20)],
    ["a truncated transaction", spending.hex.slice(0, 100)],
    ["non-hex", "zz"],
  ])("refuses %s", (_label, hex) => {
    expect(() => transparentOutpoints(hex)).toThrow();
  });
});

describe("broadcast guard, api against bridge", () => {
  // What the bridge passes: the outpoints the signing recorded, and the account's explorer.
  const legacyFetch = jest.fn();
  const runLegacy = () =>
    legacyBroadcast(testContext, "zcash", spending.hex, {
      inputRefs: spending.inputs as { hash: string; outputIndex: number }[],
      fetchUtxoTx: legacyFetch,
    });

  const explorerAnswers = (answer: () => Promise<unknown>) => {
    legacyFetch.mockImplementation(async () => (await answer()) as never);
    mockNetwork.mockImplementation(async () => ({ data: await answer() }));
  };

  const outcome = (promise: Promise<string>) =>
    promise.then(
      txid => ({ submitted: txid }),
      (error: Error) => ({
        refused: error.message,
        invalid: error instanceof InvalidTransactionError,
      }),
    );

  it.each([
    ["unspent", async () => ({ outputs: [{ output_index: 0, spent_at_height: null }] })],
    ["already spent", async () => ({ outputs: [{ output_index: 0, spent_at_height: 3_600_000 }] })],
    [
      "lookup failure",
      async () => {
        throw new Error("timeout");
      },
    ],
  ])("same outcome when the input is %s", async (_label, answer) => {
    explorerAnswers(answer);
    const legacy = await outcome(runLegacy());
    const submittedByLegacy = broadcastTransaction.mock.calls.length;
    const viaApi = await outcome(api.broadcast(testContext, spending.hex));

    expect(viaApi).toEqual(legacy);
    expect(broadcastTransaction.mock.calls.length).toBe(submittedByLegacy * 2);
  });

  it("asks the explorer for the spent transaction by its hash", async () => {
    explorerAnswers(async () => ({ outputs: [{ output_index: 0, spent_at_height: null }] }));
    await api.broadcast(testContext, spending.hex);
    expect(mockNetwork.mock.calls[0][0].url).toContain(`/tx/${spending.inputs[0].hash}`);
  });
});
