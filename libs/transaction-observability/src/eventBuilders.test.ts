import type { Account, AccountLike, Operation, SignedOperation } from "@ledgerhq/types-live";
import { setEnv } from "@shared/env";
import {
  buildBroadcastCommonEvent,
  buildSignCommonEvent,
  buildTransactionAbandonedEvent,
  buildTransactionFailureEvent,
  buildTransactionIntentEvent,
  buildTransactionSettlementEvent,
  buildTransactionSuccessEvent,
} from "./eventBuilders";
import { TransactionDataSource, TransactionPathway, TransactionStage } from "./logEvent";
import { ErrorCategory } from "./errorCategory";
import type { TransactionLike } from "./transactionShape";
import { earnLifecycleProduct } from "./earnLifecycleHost";
import { clearPendingTxLifecycle, sendTxLifecycle } from "./txLifecycle";
import { toTxLifecyclePayload } from "./txLifecycleProducts";
import { listenToTxLifecycle } from "./txLifecycleEndpoint.mock";

const account = (currency: { id: string; family: string; ticker: string }) =>
  ({ id: "account-id", type: "Account", currency }) as unknown as Account;

const cardano = account({ id: "cardano", family: "cardano", ticker: "ADA" });
const cosmos = account({ id: "cosmos", family: "cosmos", ticker: "ATOM" });
const sei = account({ id: "sei_evm", family: "evm", ticker: "SEI" });
const solana = account({ id: "solana", family: "solana", ticker: "SOL" });

const tx = (fields: Record<string, unknown>): TransactionLike => fields;
const signed = (op: Record<string, unknown>) =>
  ({ signature: "0xsig", operation: op }) as unknown as SignedOperation;

const attribution = (mainAccount: Account, over: Partial<{ account: AccountLike }> = {}) => ({
  account: over.account ?? mainAccount,
  mainAccount,
  pathway: TransactionPathway.Send,
});

beforeEach(() => setEnv("LEDGER_CLIENT_VERSION", "llc/test"));

describe("buildSignCommonEvent", () => {
  it("derives the action and the delegation target from the transaction", () => {
    const common = buildSignCommonEvent({
      ...attribution(cardano),
      transaction: tx({ family: "cardano", mode: "delegate", poolId: "pool123" }),
    });

    expect(common).toMatchObject({
      appVersion: "llc/test",
      currencyId: "cardano",
      family: "cardano",
      currencyTicker: "ADA",
      earnTransactionType: "delegate",
      rawTransactionType: "delegate",
      validators: ["pool123"],
      dataSource: TransactionDataSource.Sign,
      isSendMax: false,
    });
  });

  it("leaves the action undefined for a non-staking transaction", () => {
    const common = buildSignCommonEvent({
      ...attribution(cardano),
      transaction: tx({ family: "cardano", mode: "send" }),
    });

    expect(common.earnTransactionType).toBeUndefined();
    expect(common.rawTransactionType).toBe("send");
  });

  it("reports the token's own id and ticker for a token account", () => {
    const tokenAccount = {
      type: "TokenAccount",
      token: { id: "ethereum/erc20/usdc", ticker: "USDC" },
    } as unknown as AccountLike;

    const common = buildSignCommonEvent({
      ...attribution(sei, { account: tokenAccount }),
      transaction: tx({ family: "ethereum", mode: "delegate" }),
    });

    expect(common).toMatchObject({ tokenId: "ethereum/erc20/usdc", tokenTicker: "USDC" });
  });

  it("carries send-max through", () => {
    const common = buildSignCommonEvent({
      ...attribution(cosmos),
      transaction: tx({ family: "cosmos", mode: "delegate", useAllAmount: true }),
    });
    expect(common.isSendMax).toBe(true);
  });

  describe("for a Solana exit signed with a mode", () => {
    const STAKE_ACCOUNT = "StakeAccountA1111111111111111111111111111111";
    const lifecycle = listenToTxLifecycle();

    beforeEach(() => clearPendingTxLifecycle("desktop"));

    afterEach(() => clearPendingTxLifecycle("desktop"));

    const exitOf = (mode: string) =>
      buildSignCommonEvent({
        ...attribution(solana),
        transaction: tx({ family: "solana", mode, recipient: STAKE_ACCOUNT, useAllAmount: true }),
      });

    it.each([
      ["undelegate", "undelegate", "stake.undelegate"],
      ["unstake", "withdraw", "stake.withdraw"],
    ])("should name the %s exit %s", (mode, earnTransactionType, rawTransactionType) => {
      expect(exitOf(mode)).toMatchObject({ earnTransactionType, rawTransactionType });
    });

    it("should report no delegation target, never the stake account", () => {
      expect(exitOf("undelegate").validators).toBeUndefined();
    });

    it("should leave a Solana send out of the funnel", () => {
      expect(exitOf("send").earnTransactionType).toBeUndefined();
    });

    it.each(["undelegate", "unstake"])(
      "should send a native intent then its outcome for the %s exit",
      async mode => {
        const common = exitOf(mode);
        const intent = toTxLifecyclePayload(buildTransactionIntentEvent(common), "desktop");
        const outcome = toTxLifecyclePayload(buildTransactionSuccessEvent(common), "desktop");
        expect(intent).toMatchObject({ event: "tx_intent", path: "native", network: "solana" });
        expect(outcome).toMatchObject({ event: "tx_terminal", path: "native", outcome: "success" });

        if (intent) sendTxLifecycle(earnLifecycleProduct, intent);
        if (outcome) sendTxLifecycle(earnLifecycleProduct, outcome);

        const sentEvents = (await lifecycle.received()).map(({ body }) => body.event);
        expect(sentEvents).toEqual(["tx_intent", "tx_terminal"]);
      },
    );
  });
});

describe("buildTransactionIntentEvent", () => {
  it("marks a sign-stage common event as intent", () => {
    const common = buildSignCommonEvent({
      ...attribution(cardano),
      transaction: tx({ family: "cardano", mode: "delegate" }),
    });

    expect(buildTransactionIntentEvent(common)).toMatchObject({
      status: "intent",
      stage: TransactionStage.Sign,
      earnTransactionType: "delegate",
    });
  });
});

describe("buildBroadcastCommonEvent", () => {
  it("derives the action from the optimistic operation type", () => {
    const common = buildBroadcastCommonEvent({
      ...attribution(cosmos),
      signedOperation: signed({ type: "DELEGATE", extra: {} }),
    });

    expect(common).toMatchObject({
      earnTransactionType: "delegate",
      rawTransactionType: "DELEGATE",
      dataSource: TransactionDataSource.Broadcast,
    });
  });

  it("reads the validators cosmos copies into the operation extra", () => {
    const common = buildBroadcastCommonEvent({
      ...attribution(cosmos),
      signedOperation: signed({
        type: "DELEGATE",
        extra: { validators: [{ address: "cosmosvaloper1" }] },
      }),
    });

    expect(common.validators).toEqual(["cosmosvaloper1"]);
  });

  it("reports no validators for a family that does not copy them across", () => {
    const common = buildBroadcastCommonEvent({
      ...attribution(cardano),
      signedOperation: signed({ type: "DELEGATE", extra: {} }),
    });

    expect(common.validators).toBeUndefined();
  });

  // Both claimReward and compoundReward become REWARD, so transactionRaw is the only way to
  // tell them apart on the generic-coin-framework families.
  it("prefers the exact mode off transactionRaw where it survives", () => {
    const common = buildBroadcastCommonEvent({
      ...attribution(sei),
      signedOperation: signed({
        type: "REWARD",
        extra: {},
        transactionRaw: { mode: "compoundReward", valAddress: "0xval" },
      }),
    });

    expect(common).toMatchObject({
      earnTransactionType: "compoundReward",
      rawTransactionType: "compoundReward",
      validators: ["0xval"],
    });
  });

  it("falls back to the operation type when transactionRaw carries no usable mode", () => {
    const common = buildBroadcastCommonEvent({
      ...attribution(sei),
      signedOperation: signed({ type: "REWARD", extra: {}, transactionRaw: { mode: "send" } }),
    });

    expect(common).toMatchObject({
      earnTransactionType: "claimReward",
      rawTransactionType: "REWARD",
    });
  });

  it("derives nothing from a plain send, so it never enters the funnel", () => {
    const common = buildBroadcastCommonEvent({
      ...attribution(cosmos),
      signedOperation: signed({ type: "OUT", extra: {} }),
    });

    expect(common.earnTransactionType).toBeUndefined();
  });
});

describe("outcome events", () => {
  const common = buildSignCommonEvent({
    ...attribution(cosmos),
    transaction: tx({ family: "cosmos", mode: "delegate" }),
  });

  it("tags a success as a broadcast-stage success", () => {
    expect(buildTransactionSuccessEvent(common)).toMatchObject({
      status: "success",
      stage: TransactionStage.Broadcast,
      earnTransactionType: "delegate",
    });
  });

  it("classifies a failure and keeps the signed payload for broadcast-stage failures", () => {
    const signedOperation = { signature: "0xsig", rawData: { a: 1 } } as unknown as SignedOperation;
    const event = buildTransactionFailureEvent(common, {
      stage: TransactionStage.Broadcast,
      error: Object.assign(new Error("nope"), { name: "NotEnoughBalance" }),
      signedOperation,
    });

    expect(event).toMatchObject({
      status: "failure",
      stage: TransactionStage.Broadcast,
      errorCategory: ErrorCategory.GasInsufficientBalance,
    });
    expect(event.txPayload).toEqual({ signature: "0xsig", rawData: { a: 1 } });
  });

  it.each([
    [
      { accountModule: { transaction: "0xtx" }, a: 1 },
      { signature: "0xsig", rawData: { a: 1 } },
    ],
    [{ accountModule: { transaction: "0xtx" } }, { signature: "0xsig" }],
  ])("leaves the crafted transaction of an account module out of a failure", (rawData, payload) => {
    const event = buildTransactionFailureEvent(common, {
      stage: TransactionStage.Broadcast,
      error: new Error("nope"),
      signedOperation: { signature: "0xsig", rawData } as unknown as SignedOperation,
    });

    expect(event.txPayload).toEqual(payload);
  });

  it("has no signed payload at the sign stage, since signing never completed", () => {
    const event = buildTransactionFailureEvent(common, {
      stage: TransactionStage.Sign,
      error: Object.assign(new Error(""), { name: "UserRefusedOnDevice" }),
    });

    expect(event.txPayload).toBeUndefined();
    expect(event.errorCategory).toBe(ErrorCategory.UserDeviceRefused);
  });

  it("unwraps an RPC envelope so the reported name is the real cause", () => {
    const event = buildTransactionFailureEvent(common, {
      stage: TransactionStage.Sign,
      error: { isRpcError: true, code: 4001, reason: "User rejected" },
    });

    expect(event.error.name).toBe("UserRejectedRequest");
    expect(event.errorCategory).toBe(ErrorCategory.UserModalDismissed);
  });

  it("reports a minified Cardano refusal as DeviceStatusError and leaves the thrown error as is", () => {
    const thrown = Object.assign(new Error("Action rejected by user on device."), {
      name: "A",
      code: 0x6985,
    });
    const event = buildTransactionFailureEvent(common, {
      stage: TransactionStage.Sign,
      error: thrown,
    });

    expect(event.error.name).toBe("DeviceStatusError");
    expect(event.errorCategory).toBe(ErrorCategory.UserDeviceRefused);
    expect(thrown.name).toBe("A");
  });

  it.each([
    [TransactionStage.Sign, ErrorCategory.LedgerBackend],
    [TransactionStage.Broadcast, ErrorCategory.Blockchain],
  ] as const)("passes the %s stage to the classifier of a Ledger 4xx", (stage, expected) => {
    const event = buildTransactionFailureEvent(common, {
      stage,
      error: Object.assign(new Error("not found"), {
        name: "LedgerAPI4xx",
        status: 404,
        url: "https://cosmos.coin.ledger.com/x",
      }),
    });

    expect(event.errorCategory).toBe(expected);
  });

  it("coerces a non-Error throwable", () => {
    const event = buildTransactionFailureEvent(common, {
      stage: TransactionStage.Sign,
      error: "just a string",
    });

    expect(event.error.message).toBe("just a string");
    expect(event.errorCategory).toBe(ErrorCategory.Unknown);
  });

  it("reports an abandoned sign prompt as a dismissal", () => {
    expect(buildTransactionAbandonedEvent(common)).toMatchObject({
      status: "failure",
      stage: TransactionStage.Sign,
      errorCategory: ErrorCategory.UserModalDismissed,
    });
  });
});

describe("buildTransactionSettlementEvent", () => {
  const pendingOperation = (fields: Record<string, unknown>) =>
    ({
      hash: "0xhash",
      accountId: "account-id",
      senders: ["0xsender"],
      recipients: ["0xrecipient"],
      date: new Date(1_000),
      extra: { validators: ["cosmosvaloper1"] },
      ...fields,
    }) as unknown as Operation;

  it("reports the outcome and the time to settle, and nothing that identifies the user", () => {
    const event = buildTransactionSettlementEvent({
      account: cosmos,
      mainAccount: cosmos,
      operation: pendingOperation({ type: "DELEGATE" }),
      outcome: "settled_failed",
      now: 5_000,
      sessionStartedAt: 500,
    });

    expect(event).toEqual({
      status: "settled_failed",
      stage: TransactionStage.Settlement,
      appVersion: "llc/test",
      pathway: TransactionPathway.Unknown,
      currencyId: "cosmos",
      family: "cosmos",
      operationType: "DELEGATE",
      isTestnet: false,
      timeToSettleMs: 4_000,
    });
  });

  it("attributes a token transfer to its token", () => {
    const tokenAccount = {
      type: "TokenAccount",
      token: { id: "ethereum/erc20/usdc", ticker: "USDC" },
    } as unknown as AccountLike;

    const event = buildTransactionSettlementEvent({
      account: tokenAccount,
      mainAccount: sei,
      operation: pendingOperation({ type: "OUT" }),
      outcome: "settled_success",
      now: 1_000,
    });

    expect(event).toMatchObject({ currencyId: "sei_evm", tokenId: "ethereum/erc20/usdc" });
  });

  it("flags a testnet currency", () => {
    const testnet = account({ id: "ethereum_sepolia", family: "evm", ticker: "ETH" });
    (testnet.currency as { isTestnetFor?: string }).isTestnetFor = "ethereum";

    const event = buildTransactionSettlementEvent({
      account: testnet,
      mainAccount: testnet,
      operation: pendingOperation({ type: "OUT" }),
      outcome: "expired_unconfirmed",
      now: 1_000,
    });

    expect(event.isTestnet).toBe(true);
  });

  it("never reports a negative time to settle", () => {
    const event = buildTransactionSettlementEvent({
      account: cosmos,
      mainAccount: cosmos,
      operation: pendingOperation({ type: "OUT" }),
      outcome: "expired_unconfirmed",
      now: 0,
      sessionStartedAt: 0,
    });

    expect(event.timeToSettleMs).toBe(0);
  });

  it("leaves out the time to settle of an operation signed before this app session", () => {
    const event = buildTransactionSettlementEvent({
      account: cosmos,
      mainAccount: cosmos,
      operation: pendingOperation({ type: "OUT" }),
      outcome: "settled_success",
      now: 5_000,
      sessionStartedAt: 2_000,
    });

    expect(event).not.toHaveProperty("timeToSettleMs");
  });
});
