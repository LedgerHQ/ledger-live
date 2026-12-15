import { DdLogs } from "@datadog/mobile-react-native";
import {
  setCoinModuleCallObserver,
  setCoinObservabilityConfigReader,
} from "@features/platform-coin-observability";
import {
  emitTransactionEvent,
  resetTransactionObservers,
  setTransactionObserver,
  TransactionDataSource,
  TransactionPathway,
  TransactionStage,
  type SettlementLogEvent,
} from "@ledgerhq/transaction-observability";
import { setOperationSink } from "@shared/observability-operations";
import {
  coinModuleCallLogger,
  transactionBroadcastLogger,
  transactionSettlementLogger,
} from "./datadog";
import { datadogOperationSink } from "./datadogOperationSink";
// oxlint-disable-next-line import/no-unassigned-import
import "./datadogObservers";

jest.mock("@datadog/mobile-react-native", () => ({
  DdLogs: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
  TrackingConsent: { GRANTED: "granted", NOT_GRANTED: "not_granted" },
  DatadogProvider: { initialize: jest.fn() },
}));

jest.mock("@datadog/mobile-react-navigation", () => ({}));
jest.mock("./const", () => ({ ScreenName: {} }));
jest.mock("./utils/datadogUtils", () => ({ buildFeatureFlagTags: jest.fn(() => ({})) }));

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

describe("datadogObservers", () => {
  afterAll(() => {
    resetTransactionObservers();
    setCoinObservabilityConfigReader(null);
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
      jest.mocked(DdLogs.info).mockClear();
      jest.mocked(DdLogs.warn).mockClear();
      jest.mocked(DdLogs.error).mockClear();
      setCoinObservabilityConfigReader(() => observabilityOn);
    });

    afterEach(() => {
      setCoinObservabilityConfigReader(null);
    });

    it("forwards a settlement event to DdLogs without triggering tx_broadcast", () => {
      emitTransactionEvent(settlementEvent);

      expect(DdLogs.info).toHaveBeenCalledTimes(1);
      expect(DdLogs.info).toHaveBeenCalledWith("tx_settlement", {
        settlement: expect.objectContaining({
          outcome: "settled_success",
          family: "evm",
          currency_id: "ethereum",
          operation_type: "out",
          time_to_settle_ms: 12000,
        }),
      });
      expect(DdLogs.warn).not.toHaveBeenCalled();
      expect(DdLogs.error).not.toHaveBeenCalled();
    });

    it("still forwards a broadcast event to DdLogs as tx_broadcast unchanged", () => {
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

      expect(DdLogs.info).toHaveBeenCalledTimes(1);
      expect(DdLogs.info).toHaveBeenCalledWith(
        "tx_broadcast",
        expect.objectContaining({
          broadcast: expect.objectContaining({ family: "evm", manifest_id: "some-live-app" }),
        }),
      );
      expect(DdLogs.warn).not.toHaveBeenCalled();
      expect(DdLogs.error).not.toHaveBeenCalled();
    });

    it("sends nothing when coinObservability is off", () => {
      setCoinObservabilityConfigReader(null);

      emitTransactionEvent(settlementEvent);

      expect(DdLogs.info).not.toHaveBeenCalled();
      expect(DdLogs.warn).not.toHaveBeenCalled();
      expect(DdLogs.error).not.toHaveBeenCalled();
    });
  });
});
