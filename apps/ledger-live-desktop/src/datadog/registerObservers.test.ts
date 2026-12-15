import {
  emitTransactionEvent,
  resetTransactionObservers,
  setTransactionObserver,
  TransactionDataSource,
  TransactionPathway,
  TransactionStage,
  type SettlementLogEvent,
} from "@ledgerhq/transaction-observability";
import {
  setCoinModuleCallObserver,
  setCoinObservabilityConfigReader,
} from "@features/platform-coin-observability";
import { setOperationSink } from "@shared/observability-operations";
import {
  __resetDatadogLogsForTesting,
  coinModuleCallLogger,
  initDatadogLogs,
  transactionBroadcastLogger,
  transactionSettlementLogger,
} from "./logs";
import { datadogOperationSink } from "./operationSink";
// oxlint-disable-next-line import/no-unassigned-import
import "./registerObservers";

jest.mock("./config", () => ({
  getDatadogBuildConfig: jest.fn(),
  buildBeforeSend: jest.fn(() => () => true),
}));

jest.mock("~/support/os", () => ({
  getOperatingSystemSupportStatus: jest.fn(() => ({ supported: true })),
}));

jest.mock("@datadog/browser-logs", () => ({
  datadogLogs: {
    init: jest.fn(),
    setGlobalContext: jest.fn(),
    logger: {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    },
  },
}));

jest.mock("@datadog/browser-rum", () => ({
  datadogRum: {
    startOperation: jest.fn(),
    succeedOperation: jest.fn(),
    failOperation: jest.fn(),
  },
}));

jest.mock("@ledgerhq/transaction-observability", () => {
  const actual = jest.requireActual("@ledgerhq/transaction-observability");
  return {
    ...actual,
    setTransactionObserver: jest.fn(actual.setTransactionObserver),
  };
});

jest.mock("@features/platform-coin-observability", () => {
  const actual = jest.requireActual("@features/platform-coin-observability");
  return {
    ...actual,
    setCoinModuleCallObserver: jest.fn(actual.setCoinModuleCallObserver),
  };
});

jest.mock("@shared/observability-operations", () => {
  const actual = jest.requireActual("@shared/observability-operations");
  return {
    ...actual,
    setOperationSink: jest.fn(actual.setOperationSink),
  };
});

const initialTransactionObservers = jest
  .mocked(setTransactionObserver)
  .mock.calls.map(([observer]) => observer);
const initialCoinModuleObservers = jest
  .mocked(setCoinModuleCallObserver)
  .mock.calls.map(([observer]) => observer);
const initialOperationSinks = jest.mocked(setOperationSink).mock.calls.map(([sink]) => sink);

const getDatadogBuildConfig = jest.mocked(jest.requireMock("./config").getDatadogBuildConfig);
const getOperatingSystemSupportStatus = jest.mocked(
  jest.requireMock("~/support/os").getOperatingSystemSupportStatus,
);
const datadogLogs = jest.requireMock("@datadog/browser-logs").datadogLogs;

const observabilityOn = {
  includeSyncPath: true,
  syncPathSampleRate: 0.1,
  preparationSampleRate: 0.1,
  maxFailuresPerKey: 5,
};

const settlementEvent: SettlementLogEvent = {
  status: "settled_success",
  stage: TransactionStage.Settlement,
  appVersion: "1.0.0",
  pathway: TransactionPathway.Send,
  currencyId: "ethereum",
  family: "evm",
  operationType: "OUT",
  isTestnet: false,
  timeToSettleMs: 12000,
};

describe("datadog registerObservers", () => {
  afterAll(() => {
    resetTransactionObservers();
    setCoinObservabilityConfigReader(null);
    __resetDatadogLogsForTesting();
  });

  it("registers the Datadog observers and operation sink on module load", () => {
    expect(initialTransactionObservers).toEqual([
      transactionBroadcastLogger,
      transactionSettlementLogger,
    ]);
    expect(initialCoinModuleObservers).toContain(coinModuleCallLogger);
    expect(initialOperationSinks).toEqual([datadogOperationSink]);
  });

  describe("event forwarding through emitTransactionEvent", () => {
    beforeEach(() => {
      __resetDatadogLogsForTesting();
      datadogLogs.init.mockClear();
      datadogLogs.setGlobalContext.mockClear();
      datadogLogs.logger.info.mockClear();
      datadogLogs.logger.warn.mockClear();
      datadogLogs.logger.error.mockClear();
      getOperatingSystemSupportStatus.mockReturnValue({ supported: true });
      getDatadogBuildConfig.mockReturnValue({
        applicationId: null,
        clientToken: "token",
        site: "datadoghq.eu",
        service: "ledger-live-desktop",
        env: "production",
      });
      setCoinObservabilityConfigReader(() => observabilityOn);
    });

    afterEach(() => {
      setCoinObservabilityConfigReader(null);
    });

    it("forwards a settlement event to datadogLogs.logger without triggering tx_broadcast", () => {
      initDatadogLogs(() => true);

      emitTransactionEvent(settlementEvent);

      expect(datadogLogs.logger.info).toHaveBeenCalledTimes(1);
      expect(datadogLogs.logger.info).toHaveBeenCalledWith("tx_settlement", {
        settlement: expect.objectContaining({
          outcome: "settled_success",
          family: "evm",
          currency_id: "ethereum",
          operation_type: "out",
          time_to_settle_ms: 12000,
        }),
      });
      expect(datadogLogs.logger.warn).not.toHaveBeenCalled();
      expect(datadogLogs.logger.error).not.toHaveBeenCalled();
    });

    it("still forwards a broadcast event to datadogLogs.logger as tx_broadcast unchanged", () => {
      initDatadogLogs(() => true);

      emitTransactionEvent({
        status: "success",
        stage: TransactionStage.Broadcast,
        appVersion: "1.0.0",
        pathway: TransactionPathway.WalletApiSignAndBroadcast,
        manifestId: "some-live-app",
        currencyId: "ethereum",
        family: "evm",
        currencyTicker: "ETH",
        isTestnet: false,
        isSendMax: false,
        dataSource: TransactionDataSource.Broadcast,
      });

      expect(datadogLogs.logger.info).toHaveBeenCalledTimes(1);
      expect(datadogLogs.logger.info).toHaveBeenCalledWith(
        "tx_broadcast",
        expect.objectContaining({
          broadcast: expect.objectContaining({ family: "evm", manifest_id: "some-live-app" }),
        }),
      );
      expect(datadogLogs.logger.warn).not.toHaveBeenCalled();
      expect(datadogLogs.logger.error).not.toHaveBeenCalled();
    });

    it("sends nothing when coinObservability is off", () => {
      initDatadogLogs(() => true);
      setCoinObservabilityConfigReader(null);

      emitTransactionEvent(settlementEvent);

      expect(datadogLogs.logger.info).not.toHaveBeenCalled();
      expect(datadogLogs.logger.warn).not.toHaveBeenCalled();
      expect(datadogLogs.logger.error).not.toHaveBeenCalled();
    });

    it("sends nothing when Datadog logs are not initialized", () => {
      emitTransactionEvent(settlementEvent);

      expect(datadogLogs.logger.info).not.toHaveBeenCalled();
      expect(datadogLogs.logger.warn).not.toHaveBeenCalled();
      expect(datadogLogs.logger.error).not.toHaveBeenCalled();
    });
  });
});
