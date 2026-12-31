import { toDatadogBroadcastLog, toDatadogSettlementLog } from "./datadogEvent";
import { buildTransactionFailureEvent } from "./eventBuilders";
import {
  TransactionDataSource,
  TransactionPathway,
  TransactionStage,
  type LogEvent,
  type SettlementLogEvent,
  type SettlementOutcome,
} from "./logEvent";
import { ErrorCategory } from "./errorCategory";

// A plain send: no staking action derived, which the Segment mapping would drop.
const common = {
  appVersion: "t",
  pathway: TransactionPathway.WalletApiSignAndBroadcast,
  manifestId: "some-live-app",
  source: { type: "live-app", name: "some-live-app" } as const,
  currencyId: "ethereum",
  family: "evm",
  tokenId: "ethereum/erc20/usd__coin",
  currencyTicker: "ETH",
  isTestnet: false,
  isSendMax: true,
  dataSource: TransactionDataSource.Broadcast,
  validators: ["0xVALIDATOR"],
};

describe("toDatadogBroadcastLog", () => {
  it("ignores sign-stage events", () => {
    expect(
      toDatadogBroadcastLog({ status: "intent", stage: TransactionStage.Sign, ...common }),
    ).toBeNull();
    expect(
      toDatadogBroadcastLog({
        status: "failure",
        stage: TransactionStage.Sign,
        error: new Error("refused"),
        errorCategory: ErrorCategory.UserDeviceRefused,
        ...common,
      }),
    ).toBeNull();
  });

  it("keeps a broadcast success with no staking action, with the allow-listed attributes", () => {
    expect(
      toDatadogBroadcastLog({ status: "success", stage: TransactionStage.Broadcast, ...common }),
    ).toEqual({
      message: "tx_broadcast",
      status: "success",
      attributes: {
        family: "evm",
        currency_id: "ethereum",
        token_id: "ethereum/erc20/usd__coin",
        pathway: "wallet-api/transaction.signandbroadcast",
        source_type: "live-app",
        manifest_id: "some-live-app",
        is_testnet: false,
        is_send_max: true,
        app_version: "t",
      },
    });
  });

  it("reports a broadcast failure with its sanitized message, never the signed payload", () => {
    // The node controls the message, and it can quote the transaction.
    const rawTx = "0x02f8b1" + "ab".repeat(120);
    const error = Object.assign(new Error(`rejected ${rawTx}: nonce too low`), {
      name: "NonceTooLow",
    });
    const event: LogEvent = {
      status: "failure",
      stage: TransactionStage.Broadcast,
      error,
      errorCategory: ErrorCategory.Blockchain,
      txPayload: { signature: "0xSIGNED_TX", rawData: { secret: "0xRAW" } },
      ...common,
    };

    const log = toDatadogBroadcastLog(event);

    expect(log).toMatchObject({
      message: "tx_broadcast",
      status: "failure",
      attributes: {
        error_name: "NonceTooLow",
        error_message: "rejected [id]: nonce too low",
        error_category: ErrorCategory.Blockchain,
        family: "evm",
      },
    });
    // The whole log, not only `attributes`: it is everything a host can send.
    const serialized = JSON.stringify(log);
    expect(serialized).not.toContain(rawTx);
    expect(serialized).not.toContain("0xSIGNED_TX");
    expect(serialized).not.toContain("0xRAW");
    expect(serialized).not.toContain("0xVALIDATOR");
    expect(Object.keys(log ?? {})).toEqual(["message", "status", "attributes"]);
  });

  // Named and numeric accounts, which no length-based redaction would catch.
  it.each([
    ["Near: no access key found for alice.near", "alice.near"],
    ["hedera: evm address is missing for 0.0.1234", "0.0.1234"],
  ])("never sends the account a broadcast error names: %s", (message, account) => {
    const log = toDatadogBroadcastLog({
      status: "failure",
      stage: TransactionStage.Broadcast,
      error: new Error(message),
      errorCategory: ErrorCategory.Unknown,
      ...common,
    });

    expect(log?.attributes.error_message).toContain("[id]");
    expect(JSON.stringify(log)).not.toContain(account);
  });

  it("lowercases pathway and source type, as Datadog does for the tags of its log-based metrics", () => {
    const log = toDatadogBroadcastLog({
      status: "success",
      stage: TransactionStage.Broadcast,
      ...common,
      pathway: TransactionPathway.Dapp,
      source: { type: "dApp", name: "some-dapp" },
    });

    expect(log?.attributes).toMatchObject({
      pathway: "dapp/eth_sendtransaction",
      source_type: "dapp",
    });
  });

  it("includes http_status and error_code when the failure carries safe transport fields", () => {
    const error = Object.assign(new Error("Bad Gateway"), {
      name: "AxiosError",
      code: "ERR_BAD_RESPONSE",
      response: { status: 502 },
    });
    const log = toDatadogBroadcastLog({
      status: "failure",
      stage: TransactionStage.Broadcast,
      error,
      errorCategory: ErrorCategory.Unknown,
      ...common,
    });

    expect(log?.attributes).toMatchObject({
      http_status: 502,
      error_code: "ERR_BAD_RESPONSE",
    });
  });

  it("omits unsafe error codes and out-of-range HTTP statuses", () => {
    const error = Object.assign(new Error("failed"), {
      status: 999,
      code: "0x1234567890abcdef1234567890abcdef12345678",
    });
    const log = toDatadogBroadcastLog({
      status: "failure",
      stage: TransactionStage.Broadcast,
      error,
      errorCategory: ErrorCategory.Unknown,
      ...common,
    });

    expect(log?.attributes).not.toHaveProperty("http_status");
    expect(log?.attributes).not.toHaveProperty("error_code");
  });

  it("preserves http_status and error_code across buildTransactionFailureEvent for RPC envelopes and plain objects", () => {
    const walletApiEnvelope = {
      getData: () => ({
        code: "ERR_BAD_RESPONSE",
        message: "Bad Gateway",
        response: { status: 502 },
      }),
    };
    const fromEnvelope = toDatadogBroadcastLog(
      buildTransactionFailureEvent(common, {
        stage: TransactionStage.Broadcast,
        error: walletApiEnvelope,
      }),
    );
    expect(fromEnvelope?.attributes).toMatchObject({
      http_status: 502,
      error_code: "ERR_BAD_RESPONSE",
    });

    const fromPlainObject = toDatadogBroadcastLog(
      buildTransactionFailureEvent(common, {
        stage: TransactionStage.Broadcast,
        error: { message: "Service Unavailable", status: 503, code: "ERR_NETWORK" },
      }),
    );
    expect(fromPlainObject?.attributes).toMatchObject({
      http_status: 503,
      error_code: "ERR_NETWORK",
    });

    const fromNumericRpcObject = toDatadogBroadcastLog(
      buildTransactionFailureEvent(common, {
        stage: TransactionStage.Broadcast,
        error: { message: "execution reverted", code: -32000 },
      }),
    );
    expect(fromNumericRpcObject?.attributes).toMatchObject({
      error_code: "-32000",
    });

    const throwingGetter = { message: "boom" };
    Object.defineProperty(throwingGetter, "code", {
      get() {
        throw new Error("unreadable getter");
      },
    });
    const fromThrowingGetter = toDatadogBroadcastLog(
      buildTransactionFailureEvent(common, {
        stage: TransactionStage.Broadcast,
        error: throwingGetter,
      }),
    );
    expect(fromThrowingGetter?.attributes).not.toHaveProperty("error_code");
    expect(fromThrowingGetter?.attributes).not.toHaveProperty("http_status");
  });
});

describe("toDatadogSettlementLog", () => {
  const settlement: SettlementLogEvent = {
    status: "settled_success",
    stage: TransactionStage.Settlement,
    appVersion: "t",
    pathway: TransactionPathway.WalletApiSignAndBroadcast,
    manifestId: "some-live-app",
    source: { type: "live-app", name: "some-live-app" },
    currencyId: "ethereum",
    family: "evm",
    tokenId: "ethereum/erc20/usd__coin",
    operationType: "OUT",
    isTestnet: false,
    timeToSettleMs: 1500,
  };

  it("ignores sign-stage and broadcast-stage events", () => {
    expect(
      toDatadogSettlementLog({ status: "intent", stage: TransactionStage.Sign, ...common }),
    ).toBeNull();
    expect(
      toDatadogSettlementLog({ status: "success", stage: TransactionStage.Broadcast, ...common }),
    ).toBeNull();
    expect(
      toDatadogSettlementLog({
        status: "failure",
        stage: TransactionStage.Broadcast,
        error: new Error("rejected"),
        errorCategory: ErrorCategory.Blockchain,
        ...common,
      }),
    ).toBeNull();
  });

  it.each<SettlementOutcome>(["settled_success", "settled_failed", "expired_unconfirmed"])(
    "maps %s with the allow-listed attributes",
    status => {
      expect(toDatadogSettlementLog({ ...settlement, status })).toEqual({
        message: "tx_settlement",
        status,
        attributes: {
          outcome: status,
          family: "evm",
          currency_id: "ethereum",
          token_id: "ethereum/erc20/usd__coin",
          operation_type: "out",
          pathway: "wallet-api/transaction.signandbroadcast",
          source_type: "live-app",
          manifest_id: "some-live-app",
          is_testnet: false,
          app_version: "t",
          time_to_settle_ms: 1500,
        },
      });
    },
  );

  it("lowercases pathway, source type and operation type", () => {
    const log = toDatadogSettlementLog({
      ...settlement,
      pathway: TransactionPathway.Dapp,
      source: { type: "dApp", name: "some-dapp" },
      operationType: "DELEGATE",
    });

    expect(log?.attributes).toMatchObject({
      pathway: "dapp/eth_sendtransaction",
      source_type: "dapp",
      operation_type: "delegate",
    });
  });

  it.each([0, 1500])("includes time_to_settle_ms when it is %s", timeToSettleMs => {
    const log = toDatadogSettlementLog({ ...settlement, timeToSettleMs });

    expect(log?.attributes).toHaveProperty("time_to_settle_ms", timeToSettleMs);
  });

  it.each([undefined, null, Number.NaN, Number.POSITIVE_INFINITY, -1])(
    "omits time_to_settle_ms when it is %s",
    timeToSettleMs => {
      const log = toDatadogSettlementLog({
        ...settlement,
        timeToSettleMs: timeToSettleMs as number | undefined,
      });

      expect(log?.attributes).not.toHaveProperty("time_to_settle_ms");
    },
  );

  it("strips fields that are not allow-listed", () => {
    const event = {
      ...settlement,
      hash: "0xHASH",
      accountId: "js:2:ethereum:0xADDR:",
      address: "0xADDR",
    } as SettlementLogEvent;

    const log = toDatadogSettlementLog(event);
    const serialized = JSON.stringify(log);

    expect(log?.attributes).not.toHaveProperty("hash");
    expect(log?.attributes).not.toHaveProperty("accountId");
    expect(log?.attributes).not.toHaveProperty("address");
    expect(serialized).not.toContain("0xHASH");
    expect(serialized).not.toContain("0xADDR");
  });
});
