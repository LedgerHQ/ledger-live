import type { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import {
  CryptoCurrencyIdSchema,
  type CryptoCurrency,
} from "@ledgerhq/ledger-wallet-framework/types";
import type { AccountBridge, CurrencyBridge } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import type { SuiContext } from "../config";
import { makeSuiContext, noopLogger } from "../test/context";
import { getAddress as signerGetAddress } from "../signer";
import type { SuiAccount, SuiSigner, Transaction, TransactionStatus } from "../types";
import { makeBroadcast } from "./broadcast";
import { createTransaction } from "./createTransaction";
import { makeEstimateMaxSpendable } from "./estimateMaxSpendable";
import { fromOperationExtraRaw, toOperationExtraRaw } from "./formatters";
import { getTransactionStatus } from "./getTransactionStatus";
import { makeGetFeesForTransaction } from "./getFeesForTransaction";
import { hydrate, makeGetPreloadStrategy, makePreload } from "./preload";
import { makePrepareTransaction } from "./prepareTransaction";
import { assignFromAccountRaw, assignToAccountRaw } from "./serialization";
import { buildSignOperation } from "./signOperation";
import { buildSignRawOperation } from "./signRawOperation";
import { makeAccountSync, makeGetAccountShape } from "./synchronisation";
import { createBridges } from "./index";

// Mock all dependencies
jest.mock("../signer");
jest.mock("./signOperation");
jest.mock("./signRawOperation");
jest.mock("./synchronisation");
jest.mock("./broadcast");
jest.mock("./createTransaction");
jest.mock("./estimateMaxSpendable");
jest.mock("./getFeesForTransaction");
jest.mock("./getTransactionStatus");
jest.mock("./preload");
jest.mock("./prepareTransaction");
jest.mock("./serialization");
jest.mock("./formatters");

const mockSignerGetAddress = signerGetAddress as jest.MockedFunction<typeof signerGetAddress>;
const mockBuildSignOperation = buildSignOperation as jest.MockedFunction<typeof buildSignOperation>;
const mockBuildSignRawOperation = buildSignRawOperation as jest.MockedFunction<
  typeof buildSignRawOperation
>;
const mockMakeGetAccountShape = makeGetAccountShape as jest.MockedFunction<
  typeof makeGetAccountShape
>;
const mockMakeAccountSync = makeAccountSync as jest.MockedFunction<typeof makeAccountSync>;
const mockMakeBroadcast = makeBroadcast as jest.MockedFunction<typeof makeBroadcast>;
const mockCreateTransaction = createTransaction as jest.MockedFunction<typeof createTransaction>;
const mockMakeEstimateMaxSpendable = makeEstimateMaxSpendable as jest.MockedFunction<
  typeof makeEstimateMaxSpendable
>;
const mockMakeGetFeesForTransaction = makeGetFeesForTransaction as jest.MockedFunction<
  typeof makeGetFeesForTransaction
>;
const mockGetTransactionStatus = getTransactionStatus as jest.MockedFunction<
  typeof getTransactionStatus
>;
const mockMakeGetPreloadStrategy = makeGetPreloadStrategy as jest.MockedFunction<
  typeof makeGetPreloadStrategy
>;
const mockHydrate = hydrate as jest.MockedFunction<typeof hydrate>;
const mockMakePreload = makePreload as jest.MockedFunction<typeof makePreload>;
const mockMakePrepareTransaction = makePrepareTransaction as jest.MockedFunction<
  typeof makePrepareTransaction
>;
const mockAssignFromAccountRaw = assignFromAccountRaw as jest.MockedFunction<
  typeof assignFromAccountRaw
>;
const mockAssignToAccountRaw = assignToAccountRaw as jest.MockedFunction<typeof assignToAccountRaw>;
const mockFromOperationExtraRaw = fromOperationExtraRaw as jest.MockedFunction<
  typeof fromOperationExtraRaw
>;
const mockToOperationExtraRaw = toOperationExtraRaw as jest.MockedFunction<
  typeof toOperationExtraRaw
>;

describe("bridge/index", () => {
  let mockSignerContext: SignerContext<SuiSigner>;
  let mockContext: SuiContext;
  let mockGetFeesForTransaction: jest.Mock;
  let mockEstimateMaxSpendableFn: jest.Mock;
  let mockBroadcastFn: jest.Mock;
  let mockPrepareTransactionFn: jest.Mock;
  let mockSyncFn: jest.Mock;
  let mockGetPreloadStrategyFn: jest.Mock;
  let mockPreloadFn: jest.Mock;
  let mockCurrency: CryptoCurrency;

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup mock signer context
    mockSignerContext = jest.fn() as any;

    mockContext = makeSuiContext();

    // Setup mock currency
    mockCurrency = {
      id: CryptoCurrencyIdSchema.parse("sui"),
      name: "Sui",
      family: "sui",
      units: [],
      type: "CryptoCurrency",
      ticker: "SUI",
      managerAppName: "Sui",
      coinType: 784,
      scheme: "sui",
      color: "#000000",
      explorerViews: [],
    } as CryptoCurrency;

    // Setup mock functions
    mockSignerGetAddress.mockReturnValue(jest.fn());
    mockBuildSignOperation.mockReturnValue(jest.fn());
    mockBuildSignRawOperation.mockReturnValue(jest.fn());
    mockGetFeesForTransaction = jest.fn();
    mockEstimateMaxSpendableFn = jest.fn().mockResolvedValue(new BigNumber("1000000"));
    mockBroadcastFn = jest.fn().mockResolvedValue({});
    mockPrepareTransactionFn = jest.fn().mockResolvedValue({});
    mockSyncFn = jest.fn().mockReturnValue({});
    mockGetPreloadStrategyFn = jest.fn().mockResolvedValue({});
    mockPreloadFn = jest.fn().mockResolvedValue({});
    mockMakeGetFeesForTransaction.mockReturnValue(mockGetFeesForTransaction);
    mockMakeGetAccountShape.mockReturnValue({} as any);
    mockMakeAccountSync.mockReturnValue(mockSyncFn as any);
    mockMakeBroadcast.mockReturnValue(mockBroadcastFn as any);
    mockCreateTransaction.mockReturnValue({} as any);
    mockMakeEstimateMaxSpendable.mockReturnValue(mockEstimateMaxSpendableFn as any);
    mockGetTransactionStatus.mockReturnValue({} as any);
    mockMakeGetPreloadStrategy.mockReturnValue(mockGetPreloadStrategyFn as any);
    mockHydrate.mockReturnValue(undefined);
    mockMakePreload.mockReturnValue(mockPreloadFn as any);
    mockMakePrepareTransaction.mockReturnValue(mockPrepareTransactionFn as any);
    mockAssignFromAccountRaw.mockReturnValue(undefined);
    mockAssignToAccountRaw.mockReturnValue(undefined);
    mockFromOperationExtraRaw.mockReturnValue({} as any);
    mockToOperationExtraRaw.mockReturnValue({} as any);
  });

  describe("createBridges", () => {
    it("should build every module with the given context and return bridges", () => {
      const result = createBridges(mockSignerContext, mockContext);

      expect(mockMakeBroadcast).toHaveBeenCalledWith(mockContext);
      expect(mockMakeAccountSync).toHaveBeenCalledWith(mockContext);
      expect(mockMakeGetAccountShape).toHaveBeenCalledWith(mockContext);
      expect(mockMakeGetFeesForTransaction).toHaveBeenCalledWith(mockContext);
      expect(mockMakeGetPreloadStrategy).toHaveBeenCalledWith(mockContext);
      expect(mockMakePreload).toHaveBeenCalledWith(mockContext);
      expect(result).toHaveProperty("currencyBridge");
      expect(result).toHaveProperty("accountBridge");
      expect(typeof result.currencyBridge).toBe("object");
      expect(typeof result.accountBridge).toBe("object");
    });

    it("should call signerGetAddress with signer context and logger", () => {
      createBridges(mockSignerContext, mockContext);

      expect(mockSignerGetAddress).toHaveBeenCalledWith(mockSignerContext, noopLogger);
    });

    it("should call buildSignOperation with signer context and context", () => {
      createBridges(mockSignerContext, mockContext);

      expect(mockBuildSignOperation).toHaveBeenCalledWith(mockSignerContext, mockContext);
    });

    it("should expose a signRawOperation built with the signer context and context", () => {
      const rawSigner = jest.fn();
      mockBuildSignRawOperation.mockReturnValue(rawSigner);

      const { accountBridge } = createBridges(mockSignerContext, mockContext);

      expect(mockBuildSignRawOperation).toHaveBeenCalledWith(mockSignerContext, mockContext);
      expect(accountBridge.signRawOperation).toBe(rawSigner);
    });
  });

  describe("currencyBridge", () => {
    let currencyBridge: CurrencyBridge;

    beforeEach(() => {
      const bridges = createBridges(mockSignerContext, mockContext);
      currencyBridge = bridges.currencyBridge;
    });

    it("should have all required currency bridge methods", () => {
      expect(currencyBridge).toHaveProperty("getPreloadStrategy");
      expect(currencyBridge).toHaveProperty("preload");
      expect(currencyBridge).toHaveProperty("hydrate");
      expect(currencyBridge).toHaveProperty("scanAccounts");
    });

    it("should return getPreloadStrategy from preload module", async () => {
      const strategy = await currencyBridge.getPreloadStrategy?.(mockCurrency);
      expect(mockGetPreloadStrategyFn).toHaveBeenCalledWith(mockCurrency);
      expect(strategy).toEqual({});
    });

    it("should return preload from preload module", async () => {
      const result = await currencyBridge.preload?.(mockCurrency);
      expect(mockPreloadFn).toHaveBeenCalledWith(mockCurrency);
      expect(result).toEqual({});
    });

    it("should return hydrate from preload module", () => {
      const data = { some: "data" };
      currencyBridge.hydrate?.(data, mockCurrency);
      expect(mockHydrate).toHaveBeenCalledWith(data, mockCurrency);
    });

    it("should have scanAccounts function", () => {
      expect(typeof currencyBridge.scanAccounts).toBe("function");
    });
  });

  describe("accountBridge", () => {
    let accountBridge: AccountBridge<Transaction, SuiAccount, TransactionStatus>;

    beforeEach(() => {
      const bridges = createBridges(mockSignerContext, mockContext);
      accountBridge = bridges.accountBridge;
    });

    it("should have all required account bridge methods", () => {
      const expectedMethods = [
        "estimateMaxSpendable",
        "createTransaction",
        "updateTransaction",
        "getTransactionStatus",
        "prepareTransaction",
        "sync",
        "receive",
        "signOperation",
        "broadcast",
        "assignFromAccountRaw",
        "assignToAccountRaw",
        "fromOperationExtraRaw",
        "toOperationExtraRaw",
        "getSerializedAddressParameters",
      ];

      expectedMethods.forEach(method => {
        expect(accountBridge).toHaveProperty(method);
      });
    });

    it("should call estimateMaxSpendable from estimateMaxSpendable module", async () => {
      const account = {} as SuiAccount;
      const transaction = {} as Transaction;
      const result = await accountBridge.estimateMaxSpendable({ account, transaction });
      expect(mockMakeEstimateMaxSpendable).toHaveBeenCalledWith(mockGetFeesForTransaction);
      expect(mockEstimateMaxSpendableFn).toHaveBeenCalledWith({ account, transaction });
      expect(result).toBeInstanceOf(BigNumber);
    });

    it("should call createTransaction from createTransaction module", () => {
      const account = {} as SuiAccount;
      const result = accountBridge.createTransaction(account);
      expect(mockCreateTransaction).toHaveBeenCalledWith(account);
      expect(result).toEqual({});
    });

    it("should call getTransactionStatus from getTransactionStatus module", () => {
      const transaction = {} as Transaction;
      const result = accountBridge.getTransactionStatus({} as SuiAccount, transaction);
      expect(mockGetTransactionStatus).toHaveBeenCalledWith({} as SuiAccount, transaction);
      expect(result).toEqual({});
    });

    it("should call prepareTransaction from prepareTransaction module", async () => {
      const account = {} as SuiAccount;
      const transaction = {} as Transaction;
      const result = await accountBridge.prepareTransaction(account, transaction);
      expect(mockMakePrepareTransaction).toHaveBeenCalledWith(mockGetFeesForTransaction);
      expect(mockPrepareTransactionFn).toHaveBeenCalledWith(account, transaction);
      expect(result).toEqual({});
    });

    it("should call sync from synchronisation module", () => {
      const account = {} as SuiAccount;
      const result = accountBridge.sync(account, { paginationConfig: {} });
      expect(mockSyncFn).toHaveBeenCalledWith(account, { paginationConfig: {} });
      expect(result).toEqual({});
    });

    it("should call broadcast from broadcast module", async () => {
      const account = {} as SuiAccount;
      const signedOperation = {} as any;
      const result = await accountBridge.broadcast({ account, signedOperation });
      expect(mockBroadcastFn).toHaveBeenCalledWith({ account, signedOperation });
      expect(result).toEqual({});
    });

    it("should call assignFromAccountRaw from serialization module", () => {
      const accountRaw = {} as any;
      const account = {} as SuiAccount;
      accountBridge.assignFromAccountRaw?.(accountRaw, account);
      expect(mockAssignFromAccountRaw).toHaveBeenCalledWith(accountRaw, account);
    });

    it("should call assignToAccountRaw from serialization module", () => {
      const account = {} as SuiAccount;
      const accountRaw = {} as any;
      accountBridge.assignToAccountRaw?.(account, accountRaw);
      expect(mockAssignToAccountRaw).toHaveBeenCalledWith(account, accountRaw);
    });

    it("should call fromOperationExtraRaw from formatters module", () => {
      const operationExtraRaw = {} as any;
      const result = accountBridge.fromOperationExtraRaw?.(operationExtraRaw);
      expect(mockFromOperationExtraRaw).toHaveBeenCalledWith(operationExtraRaw);
      expect(result).toEqual({});
    });

    it("should call toOperationExtraRaw from formatters module", () => {
      const operationExtra = {} as any;
      const result = accountBridge.toOperationExtraRaw?.(operationExtra);
      expect(mockToOperationExtraRaw).toHaveBeenCalledWith(operationExtra);
      expect(result).toEqual({});
    });

    it("should have receive function", () => {
      expect(typeof accountBridge.receive).toBe("function");
    });

    it("should have signOperation function", () => {
      expect(typeof accountBridge.signOperation).toBe("function");
    });

    it("should have updateTransaction function", () => {
      expect(typeof accountBridge.updateTransaction).toBe("function");
    });

    it("should have getSerializedAddressParameters function", () => {
      expect(typeof accountBridge.getSerializedAddressParameters).toBe("function");
    });
  });

  describe("error handling", () => {
    it("should handle errors in createBridges gracefully", () => {
      mockMakeBroadcast.mockImplementation(() => {
        throw new Error("Config error");
      });

      expect(() => createBridges(mockSignerContext, mockContext)).toThrow("Config error");
    });

    it("should handle errors in signerGetAddress gracefully", () => {
      mockSignerGetAddress.mockImplementation(() => {
        throw new Error("Signer error");
      });

      expect(() => createBridges(mockSignerContext, mockContext)).toThrow("Signer error");
    });
  });
});
