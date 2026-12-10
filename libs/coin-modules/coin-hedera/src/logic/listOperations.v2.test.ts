import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { encodeTokenAccountId } from "@ledgerhq/ledger-wallet-framework/account/accountId";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import { TokenCurrencyIdSchema } from "@ledgerhq/ledger-wallet-framework/types";
import BigNumber from "bignumber.js";
import { STAKING_REWARD_ACCOUNT_ID } from "../constants";
import { apiClient } from "../network/api";
import { hgraphClient } from "../network/hgraph";
import * as networkUtils from "../network/utils";
import { getMockedEnrichedERC20Transfer } from "../test/fixtures/common.fixture";
import {
  getMockedCurrency,
  getMockedERC20TokenCurrency,
  getMockedHTSTokenCurrency,
} from "../test/fixtures/currency.fixture";
import { getMockedConfig } from "../test/fixtures/config.fixture";
import { getMockedERC20TokenTransfer } from "../test/fixtures/hgraph.fixture";
import {
  getMockedMirrorAccount,
  getMockedMirrorContractCallResult,
  getMockedMirrorToken,
  getMockedMirrorTransaction,
} from "../test/fixtures/mirror.fixture";
import type { StakingAnalysis, SyntheticBlock } from "../types";
import { listOperationsV2 as listOperations } from "./listOperations.v2";
import * as utils from "./utils";

setCryptoAssetsStore({
  findTokenById: async () => undefined,
  findTokenByAddressInCurrency: async () => undefined,
  getTokensSyncHash: async () => "",
});

jest.mock("@ledgerhq/ledger-wallet-framework/account/accountId", () => ({
  ...jest.requireActual("@ledgerhq/ledger-wallet-framework/account/accountId"),
  encodeTokenAccountId: jest.fn(),
}));
jest.mock("@ledgerhq/ledger-wallet-framework/operation");
jest.mock("../network/api");
jest.mock("../network/hgraph");
jest.mock("../network/utils", () => ({
  ...jest.requireActual("../network/utils"),
  enrichERC20Transfers: jest.fn(),
  analyzeStakingOperation: jest.fn(),
}));
jest.mock("./utils", () => ({
  ...jest.requireActual("./utils"),
  base64ToUrlSafeBase64: jest.fn().mockImplementation(hash => `encoded-${hash}`),
  getMemoFromBase64: jest.fn().mockImplementation(memo => (memo ? `decoded-${memo}` : null)),
  getSyntheticBlock: jest.fn(),
  extractFeesPayer: jest.fn(),
}));

const mockGetContractCallResult = jest.mocked(apiClient.getContractCallResult);

describe("listOperationsV2", () => {
  const mockCurrency = getMockedCurrency();
  const mockConfig = getMockedConfig();
  const mockMirrorAccount = getMockedMirrorAccount();
  const mockSyntheticBlock: SyntheticBlock = {
    blockHeight: 1000000,
    blockHash: "0x100000",
    blockTime: new Date(),
  };
  const mockLimit = 10;
  const mockOrder = "desc";

  function listOperationsFor({
    address = mockMirrorAccount.account,
    tokenEvmAddresses = [],
  }: { address?: string; tokenEvmAddresses?: string[] } = {}) {
    return listOperations(mockConfig, {
      address,
      tokenEvmAddresses,
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });
  }

  beforeEach(() => {
    jest.clearAllMocks();

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [],
      nextCursor: null,
    });
    (hgraphClient.getERC20Transfers as jest.Mock).mockResolvedValue([]);
    (hgraphClient.getLatestIndexedConsensusTimestamp as jest.Mock).mockResolvedValue(
      new BigNumber(0),
    );
    (encodeOperationId as jest.Mock).mockImplementation(
      (accountId, hash, type) => `${accountId}-${hash}-${type}`,
    );
    (encodeTokenAccountId as jest.Mock).mockImplementation(
      (accountId, token) => `${accountId}-${token.id}`,
    );
    (utils.getSyntheticBlock as jest.Mock).mockReturnValue(mockSyntheticBlock);
    (utils.extractFeesPayer as jest.Mock).mockImplementation(input =>
      typeof input === "string"
        ? input.split("-")[0]
        : (input.transaction_id?.split("-")[0] ?? "0.0.0"),
    );
    (networkUtils.analyzeStakingOperation as jest.Mock).mockResolvedValue(null);
    (networkUtils.enrichERC20Transfers as jest.Mock).mockReturnValue([]);
  });

  it("should return empty arrays when no transactions are found", async () => {
    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [],
      nextCursor: null,
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(apiClient.getAccountTransactions).toHaveBeenCalledTimes(1);
    expect(apiClient.getAccountTransactions).toHaveBeenCalledWith({
      configOrCurrencyId: mockConfig,
      address: mockMirrorAccount.account,
      fetchAllPages: true,
      pagingToken: null,
      order: mockOrder,
      limit: mockLimit,
    });
    expect(hgraphClient.getERC20Transfers).toHaveBeenCalledTimes(1);
    expect(hgraphClient.getERC20Transfers).toHaveBeenCalledWith({
      configOrCurrencyId: mockConfig,
      address: mockMirrorAccount.account,
      fetchAllPages: true,
      order: mockOrder,
      limit: mockLimit,
      tokenEvmAddresses: [],
    });
    expect(hgraphClient.getLatestIndexedConsensusTimestamp).toHaveBeenCalledTimes(1);
    expect(result.coinOperations).toEqual([]);
    expect(result.tokenOperations).toEqual([]);
  });

  it("forwards minTimestamp to both the mirror and hgraph sources", async () => {
    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [],
      nextCursor: null,
    });

    await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
      minTimestamp: "1787236926.768102104",
    });

    expect(apiClient.getAccountTransactions).toHaveBeenCalledWith(
      expect.objectContaining({ minTimestamp: "1787236926.768102104" }),
    );
    expect(hgraphClient.getERC20Transfers).toHaveBeenCalledWith(
      expect.objectContaining({ minTimestamp: "1787236926.768102104" }),
    );
  });

  describe("erc20 floor in pagination mode", () => {
    const paginationParams = {
      limit: mockLimit,
      order: "desc" as const,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: false,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    };

    it("floors the hgraph query at the oldest transaction of the mirror page", async () => {
      (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
        transactions: [
          getMockedMirrorTransaction({ consensus_timestamp: "1787236926.768102104" }),
          getMockedMirrorTransaction({ consensus_timestamp: "1787230000.000000000" }),
        ],
        nextCursor: "1787230000.000000000",
      });

      await listOperations(mockConfig, { ...paginationParams, minTimestamp: "1750000000" });

      expect(hgraphClient.getERC20Transfers).toHaveBeenCalledWith(
        expect.objectContaining({ minTimestamp: "1787230000.000000000" }),
      );
    });

    it("keeps the caller's floor when the mirror page is empty", async () => {
      (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
        transactions: [],
        nextCursor: null,
      });

      await listOperations(mockConfig, { ...paginationParams, minTimestamp: "1750000000" });

      expect(hgraphClient.getERC20Transfers).toHaveBeenCalledWith(
        expect.objectContaining({ minTimestamp: "1750000000" }),
      );
    });

    it("leaves the hgraph query unfloored in asc order, which needs a ceiling instead", async () => {
      (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
        transactions: [getMockedMirrorTransaction({ consensus_timestamp: "1787230000.000000000" })],
        nextCursor: null,
      });

      await listOperations(mockConfig, { ...paginationParams, order: "asc" });

      expect(hgraphClient.getERC20Transfers).toHaveBeenCalledWith(
        expect.not.objectContaining({ minTimestamp: expect.anything() }),
      );
    });
  });

  it("should parse HBAR transfer transactions correctly", async () => {
    const mockTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000000",
      transaction_hash: "hash1",
      charged_tx_fee: 500000,
      result: "SUCCESS",
      memo_base64: "test-memo",
      token_transfers: [],
      staking_reward_transfers: [],
      transfers: [
        { account: mockMirrorAccount.account, amount: -1000000 },
        { account: "0.0.67890", amount: 1000000 },
      ],
      name: "CRYPTOTRANSFER",
    });

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction],
      nextCursor: null,
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.tokenOperations).toEqual([]);
    expect(result.coinOperations).toMatchObject([
      {
        type: "OUT",
        value: expect.any(Object),
        hash: "hash1",
        fee: expect.any(Object),
        date: expect.any(Date),
        senders: [mockMirrorAccount.account],
        recipients: ["0.0.67890"],
        extra: {
          pagingToken: "1625097600.000000000",
          consensusTimestamp: "1625097600.000000000",
          memo: "decoded-test-memo",
        },
      },
    ]);
  });

  it("should parse HTS token transfer transactions correctly", async () => {
    const mockTokenHTS = getMockedHTSTokenCurrency();
    const mockTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000000",
      transaction_hash: "hash1",
      charged_tx_fee: 500000,
      result: "SUCCESS",
      token_transfers: [
        {
          token_id: mockTokenHTS.contractAddress,
          account: mockMirrorAccount.account,
          amount: -1000,
        },
        { token_id: mockTokenHTS.contractAddress, account: "0.0.67890", amount: 1000 },
      ],
      staking_reward_transfers: [],
      transfers: [],
      name: "CRYPTOTRANSFER",
    });

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction],
      nextCursor: null,
    });

    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: jest.fn().mockResolvedValue(mockTokenHTS),
      getTokensSyncHash: async () => "",
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.coinOperations).toMatchObject([
      {
        type: "FEES",
        fee: expect.any(Object),
      },
    ]);
    expect(result.tokenOperations).toMatchObject([
      {
        type: "OUT",
        value: expect.any(Object),
        hash: "hash1",
        contract: mockTokenHTS.contractAddress,
        standard: "hts",
        senders: [mockMirrorAccount.account],
        recipients: ["0.0.67890"],
        extra: {
          pagingToken: "1625097600.000000000",
          consensusTimestamp: "1625097600.000000000",
        },
      },
    ]);
  });

  it("should parse ERC20 token transfer transactions correctly", async () => {
    const mockTokenERC20 = getMockedERC20TokenCurrency();
    const sharedHash = "erc20-transfer-hash";
    const sharedTimestamp = "1625097600.000000000";
    const memo = "xyz";

    const mockMirrorTransaction = getMockedMirrorTransaction({
      consensus_timestamp: sharedTimestamp,
      transaction_hash: sharedHash,
      charged_tx_fee: 300000,
      result: "SUCCESS",
      name: "CONTRACTCALL",
      memo_base64: memo,
      staking_reward_transfers: [],
      token_transfers: [],
      transfers: [{ account: mockMirrorAccount.account, amount: -300000 }],
    });
    const mockERC20Transfer = getMockedERC20TokenTransfer({
      token_evm_address: mockTokenERC20.contractAddress,
      transaction_hash: sharedHash,
      consensus_timestamp: Number(sharedTimestamp.split(".")[0]) * 10 ** 9,
      sender_account_id: 12345,
      receiver_account_id: 67890,
      sender_evm_address: mockMirrorAccount.evm_address,
      receiver_evm_address: "0xrecipient",
      amount: 5000000,
    });
    const mockContractCallResult = getMockedMirrorContractCallResult({
      block_hash: "0xblockhash123",
      gas_consumed: 75000,
      gas_limit: 100000,
      gas_used: 75000,
    });
    const mockEnrichedERC20Transfer = getMockedEnrichedERC20Transfer({
      mirrorTransaction: mockMirrorTransaction,
      contractCallResult: mockContractCallResult,
      transfers: [mockERC20Transfer],
    });

    jest.spyOn(networkUtils, "enrichERC20Transfers").mockResolvedValue([mockEnrichedERC20Transfer]);
    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [],
      nextCursor: null,
    });
    (hgraphClient.getERC20Transfers as jest.Mock).mockResolvedValue([mockERC20Transfer]);
    (hgraphClient.getLatestIndexedConsensusTimestamp as jest.Mock).mockResolvedValue(
      new BigNumber(sharedTimestamp),
    );

    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: jest.fn().mockResolvedValue(mockTokenERC20),
      getTokensSyncHash: async () => "",
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [mockTokenERC20.contractAddress],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.tokenOperations).toEqual([
      expect.objectContaining({
        type: "OUT",
        standard: "erc20",
        contract: mockTokenERC20.contractAddress,
        hash: mockMirrorTransaction.transaction_hash,
        value: new BigNumber(5000000),
        fee: new BigNumber(300000),
        senders: ["0.0.12345"],
        recipients: ["0.0.67890"],
        blockHash: null,
        extra: expect.objectContaining({
          pagingToken: mockMirrorTransaction.consensus_timestamp,
          consensusTimestamp: mockMirrorTransaction.consensus_timestamp,
          memo: `decoded-${mockMirrorTransaction.memo_base64}`,
          gasConsumed: mockContractCallResult.gas_consumed,
          gasLimit: mockContractCallResult.gas_limit,
          gasUsed: mockContractCallResult.gas_used,
        }),
      }),
    ]);
    expect(result.coinOperations).toEqual([
      expect.objectContaining({
        type: "FEES",
        value: new BigNumber(300000),
        hash: sharedHash,
      }),
    ]);
  });

  it("should use EVM address for sender/recipient when account_id is null in ERC20 transfer", async () => {
    const mockTokenERC20 = getMockedERC20TokenCurrency();
    const sharedHash = "erc20-transfer-hash";
    const sharedTimestamp = "1625097600.000000000";

    const mockMirrorTransaction = getMockedMirrorTransaction({
      consensus_timestamp: sharedTimestamp,
      transaction_hash: sharedHash,
      charged_tx_fee: 300000,
      result: "SUCCESS",
      name: "CONTRACTCALL",
      staking_reward_transfers: [],
      token_transfers: [],
      transfers: [{ account: mockMirrorAccount.account, amount: -300000 }],
    });
    const mockERC20Transfer = getMockedERC20TokenTransfer({
      token_evm_address: mockTokenERC20.contractAddress,
      transaction_hash: sharedHash,
      consensus_timestamp: Number(sharedTimestamp.split(".")[0]) * 10 ** 9,
      sender_account_id: null,
      receiver_account_id: null,
      sender_evm_address: mockMirrorAccount.evm_address,
      receiver_evm_address: "0xrecipient123",
      amount: 5000000,
    });
    const mockContractCallResult = getMockedMirrorContractCallResult();
    const mockEnrichedERC20Transfer = getMockedEnrichedERC20Transfer({
      mirrorTransaction: mockMirrorTransaction,
      contractCallResult: mockContractCallResult,
      transfers: [mockERC20Transfer],
    });

    jest.spyOn(networkUtils, "enrichERC20Transfers").mockResolvedValue([mockEnrichedERC20Transfer]);
    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [],
      nextCursor: null,
    });
    (hgraphClient.getERC20Transfers as jest.Mock).mockResolvedValue([mockERC20Transfer]);
    (hgraphClient.getLatestIndexedConsensusTimestamp as jest.Mock).mockResolvedValue(
      new BigNumber(sharedTimestamp),
    );

    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: jest.fn().mockResolvedValue(mockTokenERC20),
      getTokensSyncHash: async () => "",
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [mockTokenERC20.contractAddress],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.tokenOperations).toEqual([
      expect.objectContaining({
        senders: [mockMirrorAccount.evm_address],
        recipients: [mockERC20Transfer.receiver_evm_address],
      }),
    ]);
  });

  it("should skip ERC20 operations when sender evm address is null", async () => {
    const mockTokenERC20 = getMockedERC20TokenCurrency();
    const sharedHash = "erc20-null-sender-hash";
    const sharedTimestamp = "1625097600.000000000";
    const mockMirrorTransaction = getMockedMirrorTransaction({
      consensus_timestamp: sharedTimestamp,
      transaction_hash: sharedHash,
      name: "CONTRACTCALL",
      transfers: [],
    });
    const mockERC20Transfer = getMockedERC20TokenTransfer({
      token_evm_address: mockTokenERC20.contractAddress,
      transaction_hash: sharedHash,
      consensus_timestamp: Number(sharedTimestamp.split(".")[0]) * 10 ** 9,
      sender_account_id: null,
      receiver_account_id: 67890,
      sender_evm_address: null,
      receiver_evm_address: "0xrecipient",
      amount: 5000000,
    });
    const mockContractCallResult = getMockedMirrorContractCallResult();
    const mockEnrichedERC20Transfer = getMockedEnrichedERC20Transfer({
      mirrorTransaction: mockMirrorTransaction,
      contractCallResult: mockContractCallResult,
      transfers: [mockERC20Transfer],
    });

    jest.spyOn(networkUtils, "enrichERC20Transfers").mockResolvedValue([mockEnrichedERC20Transfer]);
    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [],
      nextCursor: null,
    });
    (hgraphClient.getERC20Transfers as jest.Mock).mockResolvedValue([mockERC20Transfer]);
    (hgraphClient.getLatestIndexedConsensusTimestamp as jest.Mock).mockResolvedValue(
      new BigNumber(sharedTimestamp),
    );

    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: jest.fn().mockResolvedValue(mockTokenERC20),
      getTokensSyncHash: async () => "",
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [mockTokenERC20.contractAddress],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.tokenOperations).toEqual([]);
    expect(result.coinOperations).toEqual([]);
  });

  it("should parse token associate transactions correctly", async () => {
    const mockTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000000",
      transaction_hash: "hash1",
      charged_tx_fee: 500000,
      result: "SUCCESS",
      token_transfers: [],
      staking_reward_transfers: [],
      transfers: [{ account: mockMirrorAccount.account, amount: -500000 }],
      name: "TOKENASSOCIATE",
    });

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction],
      nextCursor: null,
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.tokenOperations).toEqual([]);
    expect(result.coinOperations).toMatchObject([
      {
        type: "ASSOCIATE_TOKEN",
        value: expect.any(Object),
        hash: "hash1",
        fee: expect.any(Object),
        senders: [mockMirrorAccount.account],
        recipients: ["0.0.3"],
        extra: {
          pagingToken: "1625097600.000000000",
          consensusTimestamp: "1625097600.000000000",
        },
      },
    ]);
  });

  it("should include associatedTokenId in extra when ASSOCIATE_TOKEN creates a token", async () => {
    const mockTokenHTS = getMockedHTSTokenCurrency();
    const mockMirrorTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000000",
      transaction_hash: "hash1",
      charged_tx_fee: 500000,
      result: "SUCCESS",
      token_transfers: [],
      staking_reward_transfers: [],
      transfers: [{ account: mockMirrorAccount.account, amount: -500000 }],
      name: "TOKENASSOCIATE",
    });

    const mockMirrorToken = getMockedMirrorToken({
      token_id: mockTokenHTS.contractAddress,
      created_timestamp: mockMirrorTransaction.consensus_timestamp,
    });

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockMirrorTransaction],
      nextCursor: null,
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [mockMirrorToken],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.tokenOperations).toEqual([]);
    expect(result.coinOperations).toEqual([
      expect.objectContaining({
        type: "ASSOCIATE_TOKEN",
        hash: "hash1",
        extra: expect.objectContaining({
          associatedTokenId: mockTokenHTS.contractAddress,
        }),
      }),
    ]);
  });

  it("should return raw token operations even when token is not in CAL", async () => {
    const tokenId = "0.0.7890";
    const mockTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000000",
      transaction_hash: "hash1",
      charged_tx_fee: 500000,
      result: "SUCCESS",
      token_transfers: [
        { token_id: tokenId, account: mockMirrorAccount.account, amount: -1000 },
        { token_id: tokenId, account: "0.0.67890", amount: 1000 },
      ],
      staking_reward_transfers: [],
      transfers: [],
      name: "CRYPTOTRANSFER",
    });

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction],
      nextCursor: null,
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.tokenOperations).toEqual([
      expect.objectContaining({
        contract: tokenId,
        standard: "hts",
        type: "OUT",
      }),
    ]);
    expect(result.coinOperations).toEqual([
      expect.objectContaining({
        type: "FEES",
      }),
    ]);
  });

  it("should not emit FEES coin op for child HTS token transfer (nonce > 0)", async () => {
    const tokenId = "0.0.7890";
    const mockTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000000",
      transaction_hash: "hash1",
      nonce: 1,
      charged_tx_fee: 0,
      token_transfers: [
        { token_id: tokenId, account: mockMirrorAccount.account, amount: -1000 },
        { token_id: tokenId, account: "0.0.67890", amount: 1000 },
      ],
      transfers: [],
      name: "CRYPTOTRANSFER",
    });

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction],
      nextCursor: null,
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.coinOperations).toEqual([]);
    expect(result.tokenOperations).toEqual([
      expect.objectContaining({ contract: tokenId, standard: "hts", type: "OUT" }),
    ]);
  });

  it("should use pagination parameters correctly", async () => {
    const customOrder = "asc";
    const customLimit = 20;
    const lastPagingToken = "1625097500.000000000";

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [],
      nextCursor: null,
    });

    await listOperations(mockConfig, {
      limit: customLimit,
      order: customOrder,
      cursor: lastPagingToken,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(apiClient.getAccountTransactions).toHaveBeenCalledTimes(1);
    expect(apiClient.getAccountTransactions).toHaveBeenCalledWith({
      configOrCurrencyId: mockConfig,
      address: mockMirrorAccount.account,
      fetchAllPages: true,
      pagingToken: lastPagingToken,
      order: customOrder,
      limit: customLimit,
    });
  });

  it("should handle failed transactions", async () => {
    const mockTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000000",
      transaction_hash: "hash1",
      charged_tx_fee: 500000,
      result: "INVALID_SIGNATURE",
      memo_base64: "",
      token_transfers: [],
      staking_reward_transfers: [],
      transfers: [
        { account: mockMirrorAccount.account, amount: -1000000 },
        { account: "0.0.67890", amount: 1000000 },
      ],
      name: "CRYPTOTRANSFER",
    });

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction],
      nextCursor: null,
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      currencyId: mockCurrency.id,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.coinOperations).toMatchObject([{ hasFailed: true }]);
  });

  it("should include inferred fees payer in operation extra", async () => {
    (utils.extractFeesPayer as jest.Mock).mockReturnValue("0.0.23");

    const mockTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000000",
      transaction_hash: "hash1",
      transaction_id: "0.0.10067173-1761755118-730000493",
      charged_tx_fee: 40743,
      result: "INSUFFICIENT_PAYER_BALANCE",
      token_transfers: [],
      staking_reward_transfers: [],
      // account must be a transfer participant so the op survives the NONE filter; fee payer stays a different account
      transfers: [
        { account: "0.0.23", amount: -40743 },
        { account: mockMirrorAccount.account, amount: 40743 },
      ],
      name: "CRYPTOTRANSFER",
    });

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction],
      nextCursor: null,
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      currencyId: mockCurrency.id,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.coinOperations).toMatchObject([
      {
        extra: {
          transactionId: "0.0.10067173-1761755118-730000493",
          feesPayer: "0.0.23",
        },
      },
    ]);
  });

  it("should create REWARD operation when staking rewards are present", async () => {
    const mockTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000000",
      transaction_hash: "hash1",
      charged_tx_fee: 500000,
      result: "SUCCESS",
      memo_base64: "",
      token_transfers: [],
      staking_reward_transfers: [{ account: mockMirrorAccount.account, amount: 1000000 }],
      transfers: [{ account: mockMirrorAccount.account, amount: -500000 }],
      name: "CRYPTOTRANSFER",
    });

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction],
      nextCursor: null,
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      currencyId: mockCurrency.id,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    const rewardTimestamp = result.coinOperations[0].date.getTime();
    const mainTimestamp = result.coinOperations[1].date.getTime();

    expect(result.tokenOperations).toEqual([]);
    expect(rewardTimestamp).toBe(mainTimestamp + 1);
    expect(result.coinOperations).toMatchObject([
      {
        type: "REWARD",
        hash: utils.createStakingRewardOperationHash(mockTransaction.transaction_hash ?? ""),
        value: new BigNumber(1000000),
        fee: new BigNumber(0),
        senders: [STAKING_REWARD_ACCOUNT_ID],
        recipients: [mockMirrorAccount.account],
      },
      {
        type: "OUT",
        hash: mockTransaction.transaction_hash,
      },
    ]);
  });

  it("should create REWARD operation for ERC20 transfers with staking rewards", async () => {
    const mockTokenERC20 = getMockedERC20TokenCurrency();
    const mockRewardAmount = 10000000;

    const mockMirrorTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000000",
      transaction_hash: "erc20-transfer-hash",
      charged_tx_fee: 300000,
      result: "SUCCESS",
      name: "CONTRACTCALL",
      staking_reward_transfers: [{ account: mockMirrorAccount.account, amount: mockRewardAmount }],
      token_transfers: [],
      transfers: [{ account: mockMirrorAccount.account, amount: -300000 }],
    });

    const mockERC20Transfer = getMockedERC20TokenTransfer({
      token_evm_address: mockTokenERC20.contractAddress,
      transaction_hash: mockMirrorTransaction.transaction_hash,
      consensus_timestamp:
        Number(mockMirrorTransaction.consensus_timestamp.split(".")[0]) * 10 ** 9,
      sender_account_id: 12345,
      receiver_account_id: 67890,
      sender_evm_address: mockMirrorAccount.evm_address,
      receiver_evm_address: "0xrecipient",
      amount: 5000000,
    });

    const mockContractCallResult = getMockedMirrorContractCallResult();
    const mockEnrichedERC20Transfer = getMockedEnrichedERC20Transfer({
      mirrorTransaction: mockMirrorTransaction,
      contractCallResult: mockContractCallResult,
      transfers: [mockERC20Transfer],
    });

    jest.spyOn(networkUtils, "enrichERC20Transfers").mockResolvedValue([mockEnrichedERC20Transfer]);
    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [],
      nextCursor: null,
    });
    (hgraphClient.getERC20Transfers as jest.Mock).mockResolvedValue([mockERC20Transfer]);
    (hgraphClient.getLatestIndexedConsensusTimestamp as jest.Mock).mockResolvedValue(
      new BigNumber(mockMirrorTransaction.consensus_timestamp),
    );

    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: jest.fn().mockResolvedValue(mockTokenERC20),
      getTokensSyncHash: async () => "",
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [mockTokenERC20.contractAddress],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.tokenOperations).toEqual([
      expect.objectContaining({
        type: "OUT",
        standard: "erc20",
        contract: mockTokenERC20.contractAddress,
        hash: mockMirrorTransaction.transaction_hash,
        value: new BigNumber(mockERC20Transfer.amount),
      }),
    ]);
    expect(result.coinOperations).toEqual([
      expect.objectContaining({
        type: "REWARD",
        hash: utils.createStakingRewardOperationHash(mockMirrorTransaction.transaction_hash ?? ""),
        value: new BigNumber(mockRewardAmount),
      }),
      expect.objectContaining({
        type: "FEES",
        hash: mockMirrorTransaction.transaction_hash,
        value: new BigNumber(mockMirrorTransaction.charged_tx_fee),
      }),
    ]);
  });

  it("should create STAKE operation when UPDATE_ACCOUNT transaction stakes to a node", async () => {
    const mockTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000000",
      transaction_hash: "hash1",
      charged_tx_fee: 500000,
      result: "SUCCESS",
      memo_base64: "",
      token_transfers: [],
      staking_reward_transfers: [],
      transfers: [{ account: mockMirrorAccount.account, amount: -500000 }],
      name: "CRYPTOUPDATEACCOUNT",
    });

    const mockStakingAnalysis: StakingAnalysis = {
      operationType: "STAKE",
      previousStakingNodeId: null,
      targetStakingNodeId: 3,
      stakedAmount: BigInt(1000000000),
    };

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction],
      nextCursor: null,
    });
    (networkUtils.analyzeStakingOperation as jest.Mock).mockResolvedValue(mockStakingAnalysis);

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.tokenOperations).toEqual([]);
    expect(result.coinOperations).toEqual([
      expect.objectContaining({
        type: "STAKE",
        hash: "hash1",
        fee: new BigNumber(500000),
        extra: expect.objectContaining({
          previousStakingNodeId: null,
          targetStakingNodeId: 3,
          stakedAmount: new BigNumber(1000000000),
        }),
      }),
    ]);
  });

  it("should create UNSTAKE operation when UPDATE_ACCOUNT transaction removes staking", async () => {
    const mockTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000000",
      transaction_hash: "hash1",
      charged_tx_fee: 500000,
      result: "SUCCESS",
      memo_base64: "",
      token_transfers: [],
      staking_reward_transfers: [],
      transfers: [{ account: mockMirrorAccount.account, amount: -500000 }],
      name: "CRYPTOUPDATEACCOUNT",
    });

    const mockStakingAnalysis: StakingAnalysis = {
      operationType: "UNSTAKE",
      previousStakingNodeId: 3,
      targetStakingNodeId: null,
      stakedAmount: BigInt(0),
    };

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction],
      nextCursor: null,
    });
    (networkUtils.analyzeStakingOperation as jest.Mock).mockResolvedValue(mockStakingAnalysis);

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.tokenOperations).toEqual([]);
    expect(result.coinOperations).toEqual([
      expect.objectContaining({
        type: "UNSTAKE",
        hash: "hash1",
        fee: new BigNumber(500000),
        extra: expect.objectContaining({
          previousStakingNodeId: 3,
          targetStakingNodeId: null,
          stakedAmount: new BigNumber(0),
        }),
      }),
    ]);
  });

  it("should skip FEES operations for HTS IN transfers", async () => {
    const mockTokenHTS = getMockedHTSTokenCurrency();
    const mockTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000000",
      transaction_hash: "hash1",
      charged_tx_fee: 500000,
      result: "SUCCESS",
      token_transfers: [
        { token_id: mockTokenHTS.contractAddress, account: "0.0.67890", amount: -1000 },
        {
          token_id: mockTokenHTS.contractAddress,
          account: mockMirrorAccount.account,
          amount: 1000,
        },
      ],
      staking_reward_transfers: [],
      transfers: [],
      name: "CRYPTOTRANSFER",
    });

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction],
      nextCursor: null,
    });

    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: jest.fn().mockResolvedValue(mockTokenHTS),
      getTokensSyncHash: async () => "",
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.coinOperations).toEqual([]);
    expect(result.tokenOperations).toEqual([expect.objectContaining({ type: "IN" })]);
  });

  it("should drop NONE operations for HTS transfers between third parties (account not a participant)", async () => {
    const mockTokenHTS = getMockedHTSTokenCurrency();
    const mockTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000000",
      transaction_hash: "hash1",
      charged_tx_fee: 500000,
      result: "SUCCESS",
      token_transfers: [
        { token_id: mockTokenHTS.contractAddress, account: "0.0.67890", amount: -1000 },
        { token_id: mockTokenHTS.contractAddress, account: "0.0.99999", amount: 1000 },
      ],
      staking_reward_transfers: [],
      transfers: [],
      name: "CRYPTOTRANSFER",
    });

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction],
      nextCursor: null,
    });

    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: jest.fn().mockResolvedValue(mockTokenHTS),
      getTokensSyncHash: async () => "",
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.coinOperations).toEqual([]);
    expect(result.tokenOperations).toEqual([]);
  });

  it("should skip FEES operations for ERC20 IN transfers", async () => {
    const mockTokenERC20 = getMockedERC20TokenCurrency();
    const sharedHash = "erc20-in-transfer-hash";
    const sharedTimestamp = "1625097600.000000000";
    const mockMirrorTransaction = getMockedMirrorTransaction({
      consensus_timestamp: sharedTimestamp,
      transaction_hash: sharedHash,
      charged_tx_fee: 300000,
      result: "SUCCESS",
      name: "CONTRACTCALL",
      staking_reward_transfers: [],
      token_transfers: [],
      transfers: [],
    });
    const mockERC20Transfer = getMockedERC20TokenTransfer({
      token_evm_address: mockTokenERC20.contractAddress,
      transaction_hash: sharedHash,
      consensus_timestamp: Number(sharedTimestamp.split(".")[0]) * 10 ** 9,
      sender_account_id: 67890,
      receiver_account_id: 12345,
      sender_evm_address: "0xsender",
      receiver_evm_address: mockMirrorAccount.evm_address,
      amount: 5000000,
    });
    const mockContractCallResult = getMockedMirrorContractCallResult();
    const mockEnrichedERC20Transfer = getMockedEnrichedERC20Transfer({
      mirrorTransaction: mockMirrorTransaction,
      contractCallResult: mockContractCallResult,
      transfers: [mockERC20Transfer],
    });

    jest.spyOn(networkUtils, "enrichERC20Transfers").mockResolvedValue([mockEnrichedERC20Transfer]);
    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [],
      nextCursor: null,
    });
    (hgraphClient.getERC20Transfers as jest.Mock).mockResolvedValue([mockERC20Transfer]);
    (hgraphClient.getLatestIndexedConsensusTimestamp as jest.Mock).mockResolvedValue(
      new BigNumber(sharedTimestamp),
    );

    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: jest.fn().mockResolvedValue(mockTokenERC20),
      getTokensSyncHash: async () => "",
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [mockTokenERC20.contractAddress],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.coinOperations).toEqual([]);
    expect(result.tokenOperations).toEqual([expect.objectContaining({ type: "IN" })]);
  });

  it("should produce two token operations for a swap with two different-token transfers", async () => {
    const sharedHash = "erc20-in-transfer-hash";
    const mockTokenA = getMockedERC20TokenCurrency({
      id: TokenCurrencyIdSchema.parse("hedera/erc20/0xTokenA"),
      contractAddress: "0xTokenA",
    });
    const mockTokenB = getMockedERC20TokenCurrency({
      id: TokenCurrencyIdSchema.parse("hedera/erc20/0xTokenB"),
      contractAddress: "0xTokenB",
    });

    const mockErc20TransferOut = getMockedERC20TokenTransfer({
      token_evm_address: mockTokenA.contractAddress,
      sender_evm_address: mockMirrorAccount.evm_address,
      sender_account_id: 12345,
      receiver_account_id: 99999,
      transfer_type: "transfer",
      amount: 1000,
      transaction_hash: sharedHash,
    });
    const mockErc20TransferIn = getMockedERC20TokenTransfer({
      token_evm_address: mockTokenB.contractAddress,
      receiver_evm_address: mockMirrorAccount.evm_address,
      sender_account_id: 99999,
      receiver_account_id: 12345,
      transfer_type: "transfer",
      amount: 2000,
      transaction_hash: sharedHash,
    });

    const mockEnrichedERC20Transfer = getMockedEnrichedERC20Transfer({
      transfers: [mockErc20TransferOut, mockErc20TransferIn],
    });

    jest.spyOn(networkUtils, "enrichERC20Transfers").mockResolvedValue([mockEnrichedERC20Transfer]);
    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [],
      nextCursor: null,
    });
    (hgraphClient.getERC20Transfers as jest.Mock).mockResolvedValue([]);
    (hgraphClient.getLatestIndexedConsensusTimestamp as jest.Mock).mockResolvedValue(
      new BigNumber("1625097600.000000000"),
    );

    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: jest
        .fn()
        .mockResolvedValueOnce(mockTokenA) // for transfer out
        .mockResolvedValueOnce(mockTokenB), // for transfer in
      getTokensSyncHash: async () => "",
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [mockTokenA.contractAddress, mockTokenB.contractAddress],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.coinOperations).toEqual([expect.objectContaining({ type: "FEES" })]);
    expect(result.tokenOperations).toEqual([
      expect.objectContaining({ type: "OUT" }),
      expect.objectContaining({ type: "IN" }),
    ]);
  });

  it("should skip FEES operations when skipFeesForTokenOperations is true", async () => {
    const mockTokenHTS = getMockedHTSTokenCurrency();
    const mockTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000000",
      transaction_hash: "hash1",
      charged_tx_fee: 500000,
      result: "SUCCESS",
      token_transfers: [
        {
          token_id: mockTokenHTS.contractAddress,
          account: mockMirrorAccount.account,
          amount: -1000,
        },
        { token_id: mockTokenHTS.contractAddress, account: "0.0.67890", amount: 1000 },
      ],
      staking_reward_transfers: [],
      transfers: [],
      name: "CRYPTOTRANSFER",
    });

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction],
      nextCursor: null,
    });

    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: jest.fn().mockResolvedValue(mockTokenHTS),
      getTokensSyncHash: async () => "",
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: true,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.coinOperations).toEqual([]);
    expect(result.tokenOperations).toHaveLength(1);
    expect(result.tokenOperations[0].type).toBe("OUT");
  });

  it("should use encoded hash when useEncodedHash is true", async () => {
    const mockTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000000",
      transaction_hash: "hash1",
      charged_tx_fee: 500000,
      result: "SUCCESS",
      memo_base64: "",
      token_transfers: [],
      staking_reward_transfers: [],
      transfers: [
        { account: mockMirrorAccount.account, amount: -1000000 },
        { account: "0.0.67890", amount: 1000000 },
      ],
      name: "CRYPTOTRANSFER",
    });

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction],
      nextCursor: null,
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: true,
      useSyntheticBlocks: false,
    });

    expect(result.coinOperations).toEqual([expect.objectContaining({ hash: "encoded-hash1" })]);
  });

  it("should place the operation in the synthetic block of its own consensus timestamp, matching getBlock", async () => {
    const mockTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000000",
      transaction_hash: "hash1",
      charged_tx_fee: 500000,
      result: "SUCCESS",
      memo_base64: "",
      token_transfers: [],
      staking_reward_transfers: [],
      transfers: [
        { account: mockMirrorAccount.account, amount: -1000000 },
        { account: "0.0.67890", amount: 1000000 },
      ],
      name: "CRYPTOTRANSFER",
    });

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction],
      nextCursor: null,
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: true,
    });

    expect(utils.getSyntheticBlock).toHaveBeenCalledTimes(1);
    expect(utils.getSyntheticBlock).toHaveBeenCalledWith("1625097600.000000000");
    expect(result.coinOperations).toEqual([
      expect.objectContaining({
        blockHeight: mockSyntheticBlock.blockHeight,
        blockHash: mockSyntheticBlock.blockHash,
      }),
    ]);
  });

  it("should use synthetic block hash for ERC20 transfers when useSyntheticBlocks is true", async () => {
    const mockTokenERC20 = getMockedERC20TokenCurrency();
    const sharedHash = "erc20-transfer-hash-synthetic";
    const sharedTimestamp = "1625097600.000000000";
    const mockMirrorTransaction = getMockedMirrorTransaction({
      consensus_timestamp: sharedTimestamp,
      transaction_hash: sharedHash,
      charged_tx_fee: 300000,
      result: "SUCCESS",
      name: "CONTRACTCALL",
      staking_reward_transfers: [],
      token_transfers: [],
      transfers: [{ account: mockMirrorAccount.account, amount: -300000 }],
    });
    const mockERC20Transfer = getMockedERC20TokenTransfer({
      token_evm_address: mockTokenERC20.contractAddress,
      transaction_hash: sharedHash,
      consensus_timestamp: Number(sharedTimestamp.split(".")[0]) * 10 ** 9,
      sender_account_id: 12345,
      receiver_account_id: 67890,
      sender_evm_address: mockMirrorAccount.evm_address,
      receiver_evm_address: "0xrecipient",
      amount: 5000000,
    });
    const mockContractCallResult = getMockedMirrorContractCallResult({
      block_hash: "0xevm-block-hash-should-not-be-used",
    });
    const mockEnrichedERC20Transfer = getMockedEnrichedERC20Transfer({
      mirrorTransaction: mockMirrorTransaction,
      contractCallResult: mockContractCallResult,
      transfers: [mockERC20Transfer],
    });

    jest.spyOn(networkUtils, "enrichERC20Transfers").mockResolvedValue([mockEnrichedERC20Transfer]);
    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [],
      nextCursor: null,
    });
    (hgraphClient.getERC20Transfers as jest.Mock).mockResolvedValue([mockERC20Transfer]);
    (hgraphClient.getLatestIndexedConsensusTimestamp as jest.Mock).mockResolvedValue(
      new BigNumber(sharedTimestamp),
    );

    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: jest.fn().mockResolvedValue(mockTokenERC20),
      getTokensSyncHash: async () => "",
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [mockTokenERC20.contractAddress],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: true,
    });

    expect(result.tokenOperations).toEqual([
      expect.objectContaining({
        type: "OUT",
        standard: "erc20",
        blockHeight: mockSyntheticBlock.blockHeight,
        blockHash: mockSyntheticBlock.blockHash,
      }),
    ]);
  });

  it("should deduplicate CONTRACT_CALL operations when ERC20 transfer exists for same hash", async () => {
    const sharedHash = "contract-call-hash";
    const sharedTimestamp = "1625097600.000000000";
    const mockTokenERC20 = getMockedERC20TokenCurrency();

    const mockMirrorTransaction = getMockedMirrorTransaction({
      consensus_timestamp: sharedTimestamp,
      transaction_hash: sharedHash,
      charged_tx_fee: 200000,
      result: "SUCCESS",
      name: "CONTRACTCALL",
      staking_reward_transfers: [],
      transfers: [{ account: mockMirrorAccount.account, amount: -200000 }],
      token_transfers: [],
    });
    const mockERC20Transfer = getMockedERC20TokenTransfer({
      token_evm_address: mockTokenERC20.contractAddress,
      transaction_hash: sharedHash,
      consensus_timestamp: Number(sharedTimestamp) * 10 ** 9,
      sender_account_id: 1234,
      sender_evm_address: mockMirrorAccount.evm_address,
      amount: 1000000,
    });
    const mockContractCallResult = getMockedMirrorContractCallResult();
    const mockEnrichedERC20Transfer = getMockedEnrichedERC20Transfer({
      mirrorTransaction: mockMirrorTransaction,
      contractCallResult: mockContractCallResult,
      transfers: [mockERC20Transfer],
    });

    jest.spyOn(networkUtils, "enrichERC20Transfers").mockResolvedValue([mockEnrichedERC20Transfer]);
    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockMirrorTransaction],
      nextCursor: null,
    });
    (hgraphClient.getERC20Transfers as jest.Mock).mockResolvedValue([mockERC20Transfer]);
    mockGetContractCallResult.mockResolvedValue(mockContractCallResult);
    (hgraphClient.getLatestIndexedConsensusTimestamp as jest.Mock).mockResolvedValue(
      new BigNumber(sharedTimestamp),
    );

    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: jest.fn().mockResolvedValue(mockTokenERC20),
      getTokensSyncHash: async () => "",
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [mockTokenERC20.contractAddress],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.coinOperations).toEqual([expect.objectContaining({ type: "FEES" })]);
    expect(result.tokenOperations).toEqual([
      expect.objectContaining({ type: "OUT", standard: "erc20" }),
    ]);
  });

  it("should sort with nanosecond precision", async () => {
    const mockTransaction1 = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000003",
      transaction_hash: "hash3",
      charged_tx_fee: 100000,
      result: "SUCCESS",
      name: "CRYPTOTRANSFER",
      token_transfers: [],
      staking_reward_transfers: [],
      transfers: [{ account: mockMirrorAccount.account, amount: -300000 }],
    });
    const mockTransaction2 = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000001",
      transaction_hash: "hash1",
      charged_tx_fee: 100000,
      result: "SUCCESS",
      name: "CRYPTOTRANSFER",
      token_transfers: [],
      staking_reward_transfers: [],
      transfers: [{ account: mockMirrorAccount.account, amount: -100000 }],
    });
    const mockTransaction3 = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000002",
      transaction_hash: "hash2",
      charged_tx_fee: 100000,
      result: "SUCCESS",
      name: "CRYPTOTRANSFER",
      token_transfers: [],
      staking_reward_transfers: [],
      transfers: [{ account: mockMirrorAccount.account, amount: -200000 }],
    });

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction1, mockTransaction2, mockTransaction3],
      nextCursor: null,
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.coinOperations.map(op => op.hash)).toEqual(["hash3", "hash2", "hash1"]);
  });

  it("should merge and sort operations from both mirror and hgraph sources", async () => {
    const mockTokenERC20 = getMockedERC20TokenCurrency();
    const mockMirrorTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000003",
      transaction_hash: "mirror-hash",
      charged_tx_fee: 500000,
      result: "SUCCESS",
      name: "CRYPTOTRANSFER",
      staking_reward_transfers: [],
      token_transfers: [],
      transfers: [
        { account: mockMirrorAccount.account, amount: -1000000 },
        { account: "0.0.67890", amount: 1000000 },
      ],
    });
    const mockERC20MirrorTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1625097600.000000001",
      transaction_hash: "erc20-hash",
      charged_tx_fee: 300000,
      result: "SUCCESS",
      name: "CONTRACTCALL",
      staking_reward_transfers: [],
      token_transfers: [],
      transfers: [{ account: mockMirrorAccount.account, amount: -300000 }],
    });
    const mockERC20Transfer = getMockedERC20TokenTransfer({
      transaction_hash: mockERC20MirrorTransaction.transaction_hash,
      consensus_timestamp:
        Number(mockERC20MirrorTransaction.consensus_timestamp.split(".")[0]) * 10 ** 9 + 1,
      sender_account_id: 12345,
      receiver_account_id: 67890,
      sender_evm_address: mockMirrorAccount.evm_address,
      receiver_evm_address: "0xrecipient",
      amount: 5000000,
    });

    const mockContractCallResult = getMockedMirrorContractCallResult();
    const mockEnrichedERC20Transfer = getMockedEnrichedERC20Transfer({
      mirrorTransaction: mockERC20MirrorTransaction,
      contractCallResult: mockContractCallResult,
      transfers: [mockERC20Transfer],
    });

    jest.spyOn(networkUtils, "enrichERC20Transfers").mockResolvedValue([mockEnrichedERC20Transfer]);
    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockMirrorTransaction],
      nextCursor: null,
    });
    (hgraphClient.getERC20Transfers as jest.Mock).mockResolvedValue([mockERC20Transfer]);
    (hgraphClient.getLatestIndexedConsensusTimestamp as jest.Mock).mockResolvedValue(
      new BigNumber("1625097600.000000003"),
    );

    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: jest.fn().mockResolvedValue(mockTokenERC20),
      getTokensSyncHash: async () => "",
    });

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [mockTokenERC20.contractAddress],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.tokenOperations).toHaveLength(1);
    expect(result.coinOperations).toEqual([
      expect.objectContaining({ hash: mockMirrorTransaction.transaction_hash, type: "OUT" }),
      expect.objectContaining({ hash: mockERC20MirrorTransaction.transaction_hash, type: "FEES" }),
    ]);
  });

  it("should use rawTx.node as recipient when recipients array is empty", async () => {
    const nodeAccountId = "0.0.5";
    const mockTransaction = getMockedMirrorTransaction({
      node: nodeAccountId,
      token_transfers: [],
      staking_reward_transfers: [],
      transfers: [{ account: mockMirrorAccount.account, amount: -500000 }],
    });

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction],
      nextCursor: null,
    });
    (networkUtils.analyzeStakingOperation as jest.Mock).mockResolvedValue(null);

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.coinOperations).toEqual([
      expect.objectContaining({ recipients: [nodeAccountId] }),
    ]);
  });

  it("should return no coin operations for a mirror tx with empty transfers", async () => {
    const mockTransaction = getMockedMirrorTransaction({
      token_transfers: [],
      staking_reward_transfers: [],
      transfers: [],
    });

    (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
      transactions: [mockTransaction],
      nextCursor: null,
    });
    (networkUtils.analyzeStakingOperation as jest.Mock).mockResolvedValue(null);

    const result = await listOperations(mockConfig, {
      limit: mockLimit,
      order: mockOrder,
      currencyId: mockCurrency.id,
      address: mockMirrorAccount.account,
      evmAddress: mockMirrorAccount.evm_address,
      mirrorTokens: [],
      tokenEvmAddresses: [],
      fetchAllPages: true,
      skipFeesForTokenOperations: false,
      useEncodedHash: false,
      useSyntheticBlocks: false,
    });

    expect(result.coinOperations).toEqual([]);
  });

  describe("transaction moving HBAR and several tokens", () => {
    const sender = mockMirrorAccount.account;
    const firstRecipient = "0.0.67890";
    const secondRecipient = "0.0.67891";
    const usdcId = "0.0.456858";
    const hbarkId = "0.0.5022567";
    const fee = 1176695;

    const multiAssetTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1760510879.300860000",
      transaction_id: `${sender}-1760510868-818123526`,
      transaction_hash: "multi-asset-hash",
      charged_tx_fee: fee,
      name: "CRYPTOTRANSFER",
      transfers: [
        { account: sender, amount: -(2_000_000 + fee) },
        { account: firstRecipient, amount: 1_000_000 },
        { account: secondRecipient, amount: 1_000_000 },
        { account: "0.0.3", amount: 50_000 },
        { account: "0.0.98", amount: fee - 50_000 },
      ],
      token_transfers: [
        { token_id: usdcId, account: sender, amount: -10_000 },
        { token_id: usdcId, account: firstRecipient, amount: 10_000 },
        { token_id: hbarkId, account: sender, amount: -2 },
        { token_id: hbarkId, account: firstRecipient, amount: 1 },
        { token_id: hbarkId, account: secondRecipient, amount: 1 },
      ],
      staking_reward_transfers: [],
    });

    const feeOnlyTransfers = [
      { account: sender, amount: -fee },
      { account: "0.0.3", amount: 50_000 },
      { account: "0.0.98", amount: fee - 50_000 },
    ];

    beforeEach(() => {
      (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
        transactions: [multiAssetTransaction],
        nextCursor: null,
      });
    });

    it("gives the sender one HBAR operation carrying the fee and one operation per token", async () => {
      const result = await listOperationsFor({ address: sender });

      expect(result.coinOperations).toEqual([
        expect.objectContaining({
          type: "OUT",
          value: new BigNumber(2_000_000 + fee),
          fee: new BigNumber(fee),
        }),
      ]);

      expect(result.tokenOperations).toEqual([
        expect.objectContaining({
          id: `multi-asset-hash:OUT:${usdcId}`,
          contract: usdcId,
          type: "OUT",
          value: new BigNumber(10_000),
          recipients: [firstRecipient],
        }),
        expect.objectContaining({
          id: `multi-asset-hash:OUT:${hbarkId}`,
          contract: hbarkId,
          type: "OUT",
          value: new BigNumber(2),
          recipients: [secondRecipient, firstRecipient],
        }),
      ]);
    });

    it("gives a recipient only the assets it received", async () => {
      const result = await listOperationsFor({ address: secondRecipient });

      expect(result.coinOperations).toEqual([
        expect.objectContaining({ type: "IN", value: new BigNumber(1_000_000) }),
      ]);

      expect(result.tokenOperations).toEqual([
        expect.objectContaining({ contract: hbarkId, type: "IN", value: new BigNumber(1) }),
      ]);
    });

    it("keeps a single FEES operation when HBAR only pays the fee of a token transfer", async () => {
      (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
        transactions: [
          {
            ...multiAssetTransaction,
            transfers: feeOnlyTransfers,
          },
        ],
        nextCursor: null,
      });

      const result = await listOperationsFor({ address: sender });

      expect(result.coinOperations).toEqual([
        expect.objectContaining({ type: "FEES", value: new BigNumber(fee) }),
      ]);

      expect(result.tokenOperations).toEqual([
        expect.objectContaining({ contract: usdcId, type: "OUT" }),
        expect.objectContaining({ contract: hbarkId, type: "OUT" }),
      ]);
    });

    it("adds a FEES operation when the sent token is not the first one listed", async () => {
      (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
        transactions: [
          {
            ...multiAssetTransaction,
            transfers: feeOnlyTransfers,
            token_transfers: [
              { token_id: usdcId, account: firstRecipient, amount: -10_000 },
              { token_id: usdcId, account: sender, amount: 10_000 },
              { token_id: hbarkId, account: sender, amount: -2 },
              { token_id: hbarkId, account: firstRecipient, amount: 2 },
            ],
          },
        ],
        nextCursor: null,
      });

      const result = await listOperationsFor({ address: sender });

      expect(result.coinOperations).toEqual([
        expect.objectContaining({
          type: "FEES",
          value: new BigNumber(fee),
          recipients: [firstRecipient],
        }),
      ]);

      expect(result.tokenOperations).toEqual([
        expect.objectContaining({ contract: usdcId, type: "IN" }),
        expect.objectContaining({ contract: hbarkId, type: "OUT" }),
      ]);
    });

    it("keeps a single FEES operation when the fee payer of a token transfer collects a staking reward", async () => {
      const reward = 3235;

      (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
        transactions: [
          {
            ...multiAssetTransaction,
            transfers: [
              { account: sender, amount: -fee + reward },
              { account: "0.0.3", amount: 50_000 },
              { account: "0.0.98", amount: fee - 50_000 },
              { account: STAKING_REWARD_ACCOUNT_ID, amount: -reward },
            ],
            staking_reward_transfers: [{ account: sender, amount: reward }],
          },
        ],
        nextCursor: null,
      });

      const result = await listOperationsFor({ address: sender });

      expect(result.coinOperations).toEqual([
        expect.objectContaining({ type: "REWARD", value: new BigNumber(reward) }),
        expect.objectContaining({ type: "FEES", value: new BigNumber(fee) }),
      ]);
    });
  });

  describe("contract call moving HBAR and a token", () => {
    const account = mockMirrorAccount.account;
    const fee = 31_360_000;
    const deposit = 1_330_000_000;

    const contractCallTransaction = getMockedMirrorTransaction({
      consensus_timestamp: "1748627258.910143688",
      transaction_id: `${account}-1748627248-000000000`,
      transaction_hash: "contract-call-hash",
      charged_tx_fee: fee,
      name: "CONTRACTCALL",
      transfers: [
        { account, amount: -(deposit + fee) },
        { account: "0.0.1456985", amount: deposit },
        { account: "0.0.98", amount: fee },
      ],
      token_transfers: [],
      staking_reward_transfers: [],
    });

    it("gives the HBAR sent for an ERC20 token its own operation", async () => {
      const mockToken = getMockedERC20TokenCurrency();

      const erc20Transfer = getMockedERC20TokenTransfer({
        token_evm_address: mockToken.contractAddress,
        sender_account_id: 7308509,
        receiver_account_id: 12345,
        receiver_evm_address: mockMirrorAccount.evm_address,
        amount: 500,
        transaction_hash: "contract-call-hash",
      });

      jest.spyOn(networkUtils, "enrichERC20Transfers").mockResolvedValue([
        getMockedEnrichedERC20Transfer({
          transfers: [erc20Transfer],
          mirrorTransaction: contractCallTransaction,
        }),
      ]);

      (hgraphClient.getLatestIndexedConsensusTimestamp as jest.Mock).mockResolvedValue(
        new BigNumber("1748627258.910143688"),
      );

      setCryptoAssetsStore({
        findTokenById: async () => undefined,
        findTokenByAddressInCurrency: jest.fn().mockResolvedValue(mockToken),
        getTokensSyncHash: async () => "",
      });

      const result = await listOperationsFor({ tokenEvmAddresses: [mockToken.contractAddress] });

      expect(result.coinOperations).toEqual([
        expect.objectContaining({
          type: "CONTRACT_CALL",
          value: new BigNumber(deposit + fee),
          fee: new BigNumber(fee),
        }),
      ]);

      expect(result.tokenOperations).toEqual([
        expect.objectContaining({ type: "IN", value: new BigNumber(500) }),
      ]);
    });

    it("gives the HBAR spent for an ERC20 token its own operation, with the call gas, when another account called the contract", async () => {
      const mockToken = getMockedERC20TokenCurrency();
      const caller = "0.0.7777";

      const otherCallerTransaction = getMockedMirrorTransaction({
        ...contractCallTransaction,
        transaction_id: `${caller}-1748627248-000000000`,
        transfers: [
          { account: caller, amount: -fee },
          { account, amount: -deposit },
          { account: "0.0.1456985", amount: deposit },
          { account: "0.0.98", amount: fee },
        ],
      });

      const erc20Transfer = getMockedERC20TokenTransfer({
        token_evm_address: mockToken.contractAddress,
        sender_account_id: 1456985,
        receiver_account_id: 12345,
        receiver_evm_address: mockMirrorAccount.evm_address,
        amount: 500,
        transaction_hash: "contract-call-hash",
      });

      jest.spyOn(networkUtils, "enrichERC20Transfers").mockResolvedValue([
        getMockedEnrichedERC20Transfer({
          transfers: [erc20Transfer],
          mirrorTransaction: otherCallerTransaction,
        }),
      ]);

      (hgraphClient.getLatestIndexedConsensusTimestamp as jest.Mock).mockResolvedValue(
        new BigNumber("1748627258.910143688"),
      );

      setCryptoAssetsStore({
        findTokenById: async () => undefined,
        findTokenByAddressInCurrency: jest.fn().mockResolvedValue(mockToken),
        getTokensSyncHash: async () => "",
      });

      const result = await listOperationsFor({ tokenEvmAddresses: [mockToken.contractAddress] });

      expect(result.coinOperations).toEqual([
        expect.objectContaining({
          type: "CONTRACT_CALL",
          value: new BigNumber(deposit),
          extra: expect.objectContaining({ gasConsumed: 50000, gasLimit: 100000, gasUsed: 50000 }),
        }),
      ]);

      expect(result.tokenOperations).toEqual([
        expect.objectContaining({ type: "IN", value: new BigNumber(500) }),
      ]);
    });

    it("gives the HBAR sent for an HTS token its own operation", async () => {
      const tokenId = "0.0.4794920";

      (apiClient.getAccountTransactions as jest.Mock).mockResolvedValue({
        transactions: [
          {
            ...contractCallTransaction,
            token_transfers: [
              { token_id: tokenId, account: "0.0.3949434", amount: -500 },
              { token_id: tokenId, account, amount: 500 },
            ],
          },
        ],
        nextCursor: null,
      });

      (hgraphClient.getLatestIndexedConsensusTimestamp as jest.Mock).mockResolvedValue(
        new BigNumber("1748627258910143688"),
      );

      const result = await listOperationsFor();

      expect(result.coinOperations).toEqual([
        expect.objectContaining({
          type: "CONTRACT_CALL",
          value: new BigNumber(deposit + fee),
          fee: new BigNumber(fee),
        }),
      ]);

      expect(result.tokenOperations).toEqual([
        expect.objectContaining({ contract: tokenId, type: "IN", value: new BigNumber(500) }),
      ]);
    });
  });

  it("should sum ERC20 transfers of the same token and direction within one transaction", async () => {
    const mockToken = getMockedERC20TokenCurrency();

    const transfers = [99998, 99999].map(receiverAccountId => {
      return getMockedERC20TokenTransfer({
        token_evm_address: mockToken.contractAddress,
        sender_evm_address: mockMirrorAccount.evm_address,
        sender_account_id: 12345,
        receiver_account_id: receiverAccountId,
        amount: 1000,
        transaction_hash: "erc20-multi-recipient-hash",
      });
    });

    const enrichSpy = jest.spyOn(networkUtils, "enrichERC20Transfers");
    enrichSpy.mockResolvedValue([getMockedEnrichedERC20Transfer({ transfers })]);

    (hgraphClient.getLatestIndexedConsensusTimestamp as jest.Mock).mockResolvedValue(
      new BigNumber("1625097600.000000000"),
    );

    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: jest.fn().mockResolvedValue(mockToken),
      getTokensSyncHash: async () => "",
    });

    const result = await listOperationsFor({ tokenEvmAddresses: [mockToken.contractAddress] });

    expect(result.tokenOperations).toEqual([
      expect.objectContaining({
        type: "OUT",
        value: new BigNumber(2000),
        recipients: ["0.0.99998", "0.0.99999"],
      }),
    ]);
  });
});
