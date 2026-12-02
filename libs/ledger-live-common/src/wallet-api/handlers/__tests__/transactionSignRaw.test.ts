import type { Account, Operation, SignedOperation } from "@ledgerhq/types-live";
import { createTransactionSignRawHandler } from "../transactionSignRaw";
import * as signRawTransaction from "../../logic/signRawTransaction";
import * as broadcastTransaction from "../../logic/broadcastTransaction";
import * as bridge from "../../../bridge";
import * as converters from "../../converters";
import { BridgeSessionClosed } from "../../../errors";
import { makeHandlerDeps, getDepsFrom, createTrackingSpies } from "./testHelpers";
import { createFixtureAccount, createSignedOperation } from "../../logic/__tests__/testHelpers";
import type { UiHook } from "../types";

jest.mock("../../logic/signRawTransaction");
jest.mock("../../logic/broadcastTransaction");
jest.mock("../../../bridge");
jest.mock("../../converters", () => ({
  ...jest.requireActual("../../converters"),
  getAccountIdFromWalletAccountId: jest.fn(),
}));

const mockedSignRawTransactionLogic = jest.mocked(signRawTransaction.signRawTransactionLogic);
const mockedBroadcastTransactionLogic = jest.mocked(broadcastTransaction.broadcastTransactionLogic);
const mockedGetAccountBridge = jest.mocked(bridge.getAccountBridge);

const walletAccountId = "806ea21d-f5f0-425a-add3-39d4b78209f1";
const rawTransaction = "0xrawtx";

function runSignNavigation(account: Account) {
  mockedSignRawTransactionLogic.mockImplementationOnce(
    async (_ctx, _walletAccountId, transaction, uiNavigation) =>
      uiNavigation(account, undefined, transaction),
  );
}

function runBroadcastNavigation(account: Account, signedOperation: SignedOperation) {
  mockedBroadcastTransactionLogic.mockImplementationOnce(
    async (_ctx, _walletAccountId, _signedOperation, uiNavigation) =>
      uiNavigation(account, undefined, signedOperation),
  );
}

describe("createTransactionSignRawHandler", () => {
  const options = undefined;

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("signs without broadcasting and returns the signature hex (no broadcast)", async () => {
    const account = createFixtureAccount();
    const signedOperation = createSignedOperation();
    const tracking = createTrackingSpies();
    const uiTxSignRaw: jest.MockedFunction<UiHook["transaction.signRaw"]> = jest.fn(
      ({ onSuccess }) => {
        onSuccess(signedOperation);
      },
    );

    runSignNavigation(account);

    const deps = makeHandlerDeps({
      uiTxSignRaw,
      accounts: [account],
      tracking,
    });
    const handler = createTransactionSignRawHandler(getDepsFrom(deps));

    const result = await handler({
      accountId: walletAccountId,
      transaction: rawTransaction,
      broadcast: false,
      options,
      meta: undefined,
    });

    expect(tracking.signRawTransactionSuccess).toHaveBeenCalledTimes(1);
    expect(mockedBroadcastTransactionLogic).not.toHaveBeenCalled();
    expect(result).toEqual({
      signedTransactionHex: signedOperation.signature,
      transactionHash: undefined,
    });
  });

  it("returns the base64 signature of a solana account as hex", async () => {
    const account = createFixtureAccount();
    const solanaAccount = {
      ...account,
      currency: { ...account.currency, id: "solana", family: "solana" },
    } as Account;
    const signedOperation: SignedOperation = { ...createSignedOperation(), signature: "AP8=" };
    const uiTxSignRaw: jest.MockedFunction<UiHook["transaction.signRaw"]> = jest.fn(
      ({ onSuccess }) => {
        onSuccess(signedOperation);
      },
    );

    runSignNavigation(solanaAccount);

    const deps = makeHandlerDeps({ uiTxSignRaw, accounts: [solanaAccount] });
    const handler = createTransactionSignRawHandler(getDepsFrom(deps));

    const result = await handler({
      accountId: walletAccountId,
      transaction: rawTransaction,
      broadcast: false,
      options,
      meta: undefined,
    });

    expect(result).toEqual({ signedTransactionHex: "00ff", transactionHash: undefined });
  });

  it("signs and broadcasts when broadcast is true, calling the broadcast UI", async () => {
    const account = createFixtureAccount();
    const signedOperation = createSignedOperation();
    const optimisticOperation: Operation = {
      ...signedOperation.operation,
      hash: "broadcasted",
    };
    const tracking = createTrackingSpies();
    const uiTxSignRaw: jest.MockedFunction<UiHook["transaction.signRaw"]> = jest.fn(
      ({ onSuccess }) => {
        onSuccess(signedOperation);
      },
    );
    const uiTxBroadcast = jest.fn();
    const broadcast = jest.fn().mockResolvedValue(optimisticOperation);
    mockedGetAccountBridge.mockReturnValue({ broadcast } as never);

    runSignNavigation(account);
    runBroadcastNavigation(account, signedOperation);

    const deps = makeHandlerDeps({
      uiTxSignRaw,
      uiTxBroadcast,
      accounts: [account],
      tracking,
      config: { mevProtected: false } as never,
    });
    const handler = createTransactionSignRawHandler(getDepsFrom(deps));

    const result = await handler({
      accountId: walletAccountId,
      transaction: rawTransaction,
      broadcast: true,
      options,
      meta: undefined,
    });

    expect(broadcast).toHaveBeenCalledTimes(1);
    expect(tracking.broadcastSuccess).toHaveBeenCalledTimes(1);
    expect(uiTxBroadcast).toHaveBeenCalledWith(account, undefined, account, optimisticOperation);
    expect(result).toEqual({
      signedTransactionHex: signedOperation.signature,
      transactionHash: "broadcasted",
    });
  });

  it("broadcasts fine without a broadcast UI configured", async () => {
    const account = createFixtureAccount();
    const signedOperation = createSignedOperation();
    const optimisticOperation: Operation = {
      ...signedOperation.operation,
      hash: "broadcasted",
    };
    const tracking = createTrackingSpies();
    const uiTxSignRaw: jest.MockedFunction<UiHook["transaction.signRaw"]> = jest.fn(
      ({ onSuccess }) => {
        onSuccess(signedOperation);
      },
    );
    const broadcast = jest.fn().mockResolvedValue(optimisticOperation);
    mockedGetAccountBridge.mockReturnValue({ broadcast } as never);

    runSignNavigation(account);
    runBroadcastNavigation(account, signedOperation);

    const deps = makeHandlerDeps({
      uiTxSignRaw,
      uiTxBroadcast: undefined,
      accounts: [account],
      tracking,
      config: { mevProtected: false } as never,
    });
    const handler = createTransactionSignRawHandler(getDepsFrom(deps));

    const result = await handler({
      accountId: walletAccountId,
      transaction: rawTransaction,
      broadcast: true,
      options,
      meta: undefined,
    });

    expect(result.transactionHash).toBe("broadcasted");
  });

  it("rejects and tracks failure when the sign UI errors", async () => {
    const account = createFixtureAccount();
    const tracking = createTrackingSpies();
    const uiTxSignRaw: jest.MockedFunction<UiHook["transaction.signRaw"]> = jest.fn(
      ({ onError }) => {
        onError(new Error("sign raw failed"));
      },
    );

    runSignNavigation(account);

    const deps = makeHandlerDeps({
      uiTxSignRaw,
      accounts: [account],
      tracking,
    });
    const handler = createTransactionSignRawHandler(getDepsFrom(deps));

    await expect(
      handler({
        accountId: walletAccountId,
        transaction: rawTransaction,
        broadcast: false,
        options,
        meta: undefined,
      }),
    ).rejects.toThrow("sign raw failed");
    expect(tracking.signRawTransactionFail).toHaveBeenCalledTimes(1);
  });

  it("throws when the UI handler is not configured", async () => {
    const deps = makeHandlerDeps({ uiTxSignRaw: undefined });
    const handler = createTransactionSignRawHandler(getDepsFrom(deps));

    await expect(
      handler({
        accountId: walletAccountId,
        transaction: rawTransaction,
        broadcast: false,
        options,
        meta: undefined,
      }),
    ).rejects.toThrow("transaction.signRaw UI handler not configured");
    expect(mockedSignRawTransactionLogic).not.toHaveBeenCalled();
  });
});

describe("createTransactionSignRawHandler bridge session", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it.each([
    [{ requestGroupId: "wc-topic" }, "wc-topic"],
    [undefined, undefined],
  ])("hands the requestGroupId of meta %p to the raw signing UI", async (meta, expected) => {
    const account = createFixtureAccount("01");
    const uiTxSignRaw = jest.fn();
    runSignNavigation(account);
    const handler = createTransactionSignRawHandler(
      getDepsFrom(makeHandlerDeps({ uiTxSignRaw, accounts: [account] })),
    );

    void Promise.resolve(
      handler({ accountId: walletAccountId, transaction: rawTransaction, meta } as never),
    ).catch(() => {});

    expect(uiTxSignRaw).toHaveBeenCalledTimes(1);
    expect(uiTxSignRaw.mock.calls[0][0].requestGroupId).toBe(expected);
  });

  it("does not broadcast a signed transaction when the session closes while the bridge is prepared", async () => {
    const account = createFixtureAccount("01");
    jest.mocked(converters.getAccountIdFromWalletAccountId).mockReturnValue(account.id);
    mockedSignRawTransactionLogic.mockResolvedValue({
      operation: { hash: "hash" },
      signature: "signature",
    } as never);
    mockedBroadcastTransactionLogic.mockImplementation(
      jest.requireActual("../../logic/broadcastTransaction").broadcastTransactionLogic,
    );
    const broadcast = jest.fn();
    let prepareBridge: (bridge: { broadcast: typeof broadcast }) => void = () => {};
    mockedGetAccountBridge.mockReturnValue(
      new Promise(resolve => {
        prepareBridge = resolve;
      }) as never,
    );
    const deps = makeHandlerDeps({ uiTxSignRaw: jest.fn(), accounts: [account] });
    const handler = createTransactionSignRawHandler(getDepsFrom(deps));

    const request = handler({
      accountId: "wallet-account-id",
      transaction: rawTransaction,
      broadcast: true,
    } as never);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockedGetAccountBridge).toHaveBeenCalled();
    deps.bridgeSession.close();
    prepareBridge({ broadcast });

    await expect(request).rejects.toBeInstanceOf(BridgeSessionClosed);
    expect(broadcast).not.toHaveBeenCalled();
  });
});
