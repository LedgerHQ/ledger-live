import { testContext } from "../fixtures/coinConfig";
import BigNumber from "bignumber.js";
import { firstValueFrom, toArray } from "rxjs";
import buildSignOperation from "../../signOperation";
import { buildTransaction } from "../../buildTransaction";
import { getFeesFromBuiltTransaction } from "../../getFeesForTransaction";
import type { Account, Operation } from "@ledgerhq/types-live";
import { findCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import type { Transaction } from "../../types";

// ---- Mocks ---------------------------------------------------------------

jest.mock("../../getFeesForTransaction", () => ({
  getFeesFromBuiltTransaction: jest.fn().mockReturnValue({
    fees: new BigNumber(1000), // 1000 sats
    txInputs: [
      { address: "bc1qsender1..." },
      { address: "bc1qsender2..." },
      { address: "bc1qsender1..." }, // duplicate to test Set behavior
    ],
    txOutputs: [
      { address: "bc1qrecipient...", isChange: false, value: new BigNumber(5000) },
      { address: "bc1qchange...", isChange: true, value: new BigNumber(15000) },
      { address: null, isChange: false, value: new BigNumber(0) },
    ],
  }),
}));

jest.mock("../../buildTransaction", () => ({
  buildTransaction: jest.fn().mockResolvedValue({
    inputs: [],
  }),
}));

jest.mock("../../networks", () => ({
  getNetworkParameters: jest.fn().mockReturnValue({ sigHash: 1 }),
}));

// getWalletAccount mock to capture parameters and simulate device callbacks
jest.mock("../../getWalletAccount", () => ({
  getWalletAccount: jest.fn().mockReturnValue({
    params: { path: "m/84'/0'/0'", index: 0 },
    xpub: {},
  }),
}));

// signAccountTx now lives in coin-bitcoin's buildAndSign; it is inspected/controlled via requireMock.
jest.mock("../../buildAndSign", () => ({
  ...jest.requireActual("../../buildAndSign"),
  signAccountTx: jest.fn(),
}));

// ---- Helpers -------------------------------------------------------------

const makeAccount = (over: Partial<Account> = {}): Account => ({
  id: "js:2:bitcoin:dummy",
  type: "Account",
  used: true,
  operationsCount: 0,
  balanceHistoryCache: {
    HOUR: {
      latestDate: null,
      balances: [],
    },
    DAY: {
      latestDate: null,
      balances: [],
    },
    WEEK: {
      latestDate: null,
      balances: [],
    },
  },
  swapHistory: [],
  freshAddress: "bc1q...",
  freshAddressPath: "m/84'/0'/0'/0/0",
  currency: findCryptoCurrencyById("bitcoin")!,
  derivationMode: "native_segwit",
  seedIdentifier: "seed",
  xpub: "xpub...",
  index: 0,
  balance: new BigNumber(0),
  spendableBalance: new BigNumber(0),
  blockHeight: 0,
  operations: [],
  pendingOperations: [],
  lastSyncDate: new Date(0),
  creationDate: new Date(0),
  ...over,
});

import type { BitcoinSigner, SignerContext } from "../../signer";

type GetWalletAccountMock = {
  getWalletAccount: jest.Mock;
};

type BuildAndSignMock = {
  // narrow to the shape we exercise in these tests
  signAccountTx: jest.Mock<
    Promise<string>,
    [
      unknown,
      {
        onDeviceSignatureRequested?: () => void;
        onDeviceSignatureGranted?: () => void;
        onDeviceStreaming?: (arg: { progress: number; total: number; index: number }) => void;
      },
    ]
  >;
};

const getWalletAccountMock: GetWalletAccountMock = jest.requireMock("../../getWalletAccount");
const buildAndSignMock: BuildAndSignMock = jest.requireMock("../../buildAndSign");

const signAccountTx = buildAndSignMock.signAccountTx;
const getWalletAccount = getWalletAccountMock.getWalletAccount;

const dummySigner: BitcoinSigner = {
  getWalletXpub: jest.fn(),
  getWalletPublicKey: jest.fn(),
  signMessage: jest.fn(),
  splitTransaction: jest.fn(),
  createPaymentTransaction: jest.fn(),
  signPsbtBuffer: jest.fn(),
};

// SignerContext: (deviceId, currency, fn) => Promise<ReturnType<fn>>
const makeSignerContext = (): SignerContext => (_deviceId, _currency, fn) => fn(dummySigner);

// -------------------------------------------------------------------------

describe("signOperation (bitcoin)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("emits device events and builds optimistic operation from fee data", async () => {
    const signerContext = makeSignerContext();
    const signOperation = buildSignOperation(signerContext, testContext);

    // Minimal transaction shape for this test
    const transaction: Transaction = {
      family: "bitcoin",
      amount: new BigNumber(20000),
      recipient: "bc1qrecipient...",
      useAllAmount: false,
      feePerByte: new BigNumber(1),
      networkInfo: null,
      utxoStrategy: { strategy: 0, excludeUTXOs: [] },
      rbf: false,
    };

    // signAccountTx should simulate device callbacks and return a tx hex
    signAccountTx.mockImplementation(
      (
        _logger: unknown,
        params: {
          onDeviceSignatureRequested?: () => void;
          onDeviceSignatureGranted?: () => void;
          onDeviceStreaming?: (arg: { progress: number; index: number; total: number }) => void;
        },
      ) => {
        const { onDeviceSignatureRequested, onDeviceSignatureGranted, onDeviceStreaming } = params;
        if (onDeviceSignatureRequested) {
          onDeviceSignatureRequested();
        }
        if (onDeviceStreaming) {
          onDeviceStreaming({ progress: 50, index: 0, total: 1 });
        }
        if (onDeviceSignatureGranted) {
          onDeviceSignatureGranted();
        }
        return Promise.resolve("01020304");
      },
    );

    const account = makeAccount();

    const events = await firstValueFrom(
      signOperation({ account, deviceId: "mock", transaction }).pipe(toArray()),
    );

    // Events should include requested, streaming and granted
    const types = events.map(e => e.type);
    expect(types).toContain("device-signature-requested");
    expect(types).toContain("device-signature-granted");
    expect(types).toContain("device-streaming");

    const streamingEvt = events.find(e => e.type === "device-streaming");
    expect(streamingEvt).toMatchObject({
      type: "device-streaming",
      progress: 50,
      index: 0,
      total: 1,
    });

    const signedEvt = events.find(e => e.type === "signed");
    if (!signedEvt || signedEvt.type !== "signed") {
      throw new Error("No signed event");
    }
    const { signedOperation } = signedEvt;

    // raw signature checks
    expect(signedOperation.signature).toBe("01020304");

    const op: Operation = signedOperation.operation;
    // fee/value taken from the transaction that was signed
    expect(op.fee.toNumber()).toBe(1000);
    expect(op.value.toNumber()).toBe(21000); // amount + fee
    expect(op.senders).toEqual(["bc1qsender1...", "bc1qsender2..."]);
    expect(op.recipients).toEqual(["bc1qrecipient..."]);
    expect(op.accountId).toBe(account.id);
    expect(op.type).toBe("OUT");
    expect(op.date).toBeInstanceOf(Date);

    // Wallet helpers and additionals wiring
    expect(getWalletAccount).toHaveBeenCalledWith(account);
    expect(buildTransaction).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      account,
      transaction,
      { freshDescendants: true },
    );
    const builtTx = await (buildTransaction as jest.Mock).mock.results[0].value;
    expect(getFeesFromBuiltTransaction).toHaveBeenCalledWith(account, transaction, builtTx);
    expect(signAccountTx).toHaveBeenCalledTimes(1);
    const [, params] = signAccountTx.mock.calls[0];
    expect(params).toMatchObject({
      sigHashType: 1,
      segwit: true,
      additionals: ["bitcoin", "bech32"], // For bitcoin + native_segwit we expect bech32 flag
    });
  });

  it.each([
    ["44'/0'", false, ["bitcoin"]],
    ["49'/0'", true, ["bitcoin"]],
    ["86'/0'", true, ["bitcoin", "bech32m"]],
  ])(
    "signs with the format of the wallet account path %s, not the derivation mode",
    async (path, segwit, additionals) => {
      getWalletAccount.mockReturnValueOnce({ params: { path, index: 0 }, xpub: {} });
      signAccountTx.mockResolvedValue("01020304");
      const transaction: Transaction = {
        family: "bitcoin",
        amount: new BigNumber(20000),
        recipient: "bc1qrecipient...",
        useAllAmount: false,
        feePerByte: new BigNumber(1),
        networkInfo: null,
        utxoStrategy: { strategy: 0, excludeUTXOs: [] },
        rbf: false,
      };

      await firstValueFrom(
        buildSignOperation(
          makeSignerContext(),
          testContext,
        )({ account: makeAccount(), deviceId: "mock", transaction }).pipe(toArray()),
      );

      expect(signAccountTx.mock.calls[0][1]).toMatchObject({ segwit, additionals });
    },
  );
});
