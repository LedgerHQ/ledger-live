import BigNumber from "bignumber.js";
import { encodeTokenAccountId, getSyncHash } from "@ledgerhq/ledger-wallet-framework/account";
import { encodeAccountId } from "@ledgerhq/ledger-wallet-framework/account/accountId";
import { log } from "@ledgerhq/logs";
import { SyncConfig, DerivationMode } from "@ledgerhq/types-live";
import { firstValueFrom, toArray, type Observable } from "rxjs";
import { SYNC_TYPE_TRANSPARENT, SYNC_TYPE_SHIELDED } from "@ledgerhq/types-live";
import { getPublicBalance } from "../logic/getPublicBalance";
import { lastBlock } from "../logic";
import { listOperations } from "./listOperations";
import {
  getMockedCurrency,
  getMockedTokenCurrency,
  MOCK_TOKEN_PROGRAM_ID,
} from "../__tests__/fixtures/currency.fixture";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import {
  EXPLORER_TRANSFER_TYPES,
  PROGRAM_ID,
  TOKEN_RECORD_NAME,
  TRANSACTION_TYPE,
} from "../constants";
import { sdkClient } from "../network/sdk";
import {
  getMockedAccount,
  getMockedTokenAccount,
  mockAleoResources,
  mockUnspentRecord1,
} from "../__tests__/fixtures/account.fixture";
import { getMockedConfig } from "../__tests__/fixtures/config.fixture";
import type { AleoAccount, AleoOperation, AleoPrivateRecord, AleoTokenAccount } from "../types";
import { AleoApiConfigurationResetError } from "../errors";
import { getMockedOperation } from "../__tests__/fixtures/operation.fixture";
import { deepFreezeLikeImmer } from "../__tests__/helpers/freeze";
import {
  getMockedRecord,
  getMockedTransactionDetails,
  MOCK_ALEO_ADDRESS,
} from "../__tests__/fixtures/api.fixture";
import coinConfig from "../config";
import {
  accessProvableApi,
  fetchAllOwnedRecords,
  getStakingPosition,
  patchPublicOperations,
} from "../network/utils";
import { listPrivateOperations } from "./listPrivateOperations";
import { getPrivateBalance } from "../logic/getPrivateBalance";
import {
  performPublicSync,
  performPrivateSync,
  createPrivateSyncObservable,
  createPublicSyncObservable,
  postSync,
  sync,
  tagRejectedBroadcasts,
} from "./sync";
import { apiClient } from "../network/api";
import { buildSyncObservables, makeGetAccountShape } from "./sync";

jest.mock("@ledgerhq/ledger-wallet-framework/account", () => ({
  ...jest.requireActual("@ledgerhq/ledger-wallet-framework/account"),
  getSyncHash: jest.fn(),
}));
jest.mock("../logic");
jest.mock("../network/utils", () => ({
  ...jest.requireActual("../network/utils"),
  accessProvableApi: jest.fn(),
  fetchAllOwnedRecords: jest.fn(),
  getStakingPosition: jest.fn(),
  patchPublicOperations: jest.fn(),
}));
jest.mock("./listOperations");
jest.mock("../network/api");
jest.mock("./listPrivateOperations");
jest.mock("../logic/getPrivateBalance");
jest.mock("../logic/getPublicBalance");
jest.mock("../network/sdk");

jest.mock("@ledgerhq/logs", () => ({
  log: jest.fn(),
}));

const mockGetSyncHash = jest.mocked(getSyncHash);
const mockGetPublicBalance = jest.mocked(getPublicBalance);
const mockLastBlock = jest.mocked(lastBlock);
const mockGetStakingPosition = jest.mocked(getStakingPosition);
const mockListOperations = jest.mocked(listOperations);
const mockAccessProvableApi = jest.mocked(accessProvableApi);
const mockFetchAllOwnedRecords = jest.mocked(fetchAllOwnedRecords);
const mockListPrivateOperations = jest.mocked(listPrivateOperations);
const getKnownTransactionIds = () => mockListPrivateOperations.mock.calls[0][0].knownTransactionIds;
const mockGetPrivateBalance = jest.mocked(getPrivateBalance);
const mockPatchPublicOperations = jest.mocked(patchPublicOperations);
const mockApiClient = jest.mocked(apiClient);
const mockDecryptRecord = jest.mocked(sdkClient.decryptRecord);

describe("sync.ts", () => {
  const mockCurrency = getMockedCurrency();
  const mockConfig = getMockedConfig("mainnet");
  const mockConfigWithTokens = { ...mockConfig, enableTokens: true };
  const mockConfigWithStaking = { ...mockConfig, enableStaking: true };
  const mockTokenCurrency = getMockedTokenCurrency();
  const mockDerivationMode: DerivationMode = "";
  const mockLedgerAccountId = encodeAccountId({
    type: "js",
    version: "2",
    currencyId: mockCurrency.id,
    xpubOrAddress: MOCK_ALEO_ADDRESS,
    derivationMode: mockDerivationMode,
    customData: "AViewKey123",
  });
  const mockAccount = getMockedAccount({
    freshAddress: MOCK_ALEO_ADDRESS,
    id: mockLedgerAccountId,
  });
  const mockSyncHash = "mock-sync-hash";
  const mockSyncConfig: SyncConfig = {
    paginationConfig: {},
  };
  const mockInitialAccount: AleoAccount = {
    ...getMockedAccount({ freshAddress: MOCK_ALEO_ADDRESS, id: mockLedgerAccountId }),
    syncHash: mockSyncHash,
    aleoResources: {
      transparentBalance: new BigNumber(500000),
      provableApi: null,
      privateBalance: null,
      unspentPrivateRecords: null,
      lastPrivateSyncDate: null,
    },
  };
  const infoWithPending = (pendingOperations: AleoOperation[]) => {
    return {
      index: mockAccount.index,
      derivationPath: mockAccount.freshAddressPath,
      address: mockAccount.freshAddress,
      currency: mockCurrency,
      derivationMode: mockDerivationMode,
      initialAccount: { ...mockInitialAccount, pendingOperations },
    };
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetSyncHash.mockResolvedValue(mockSyncHash);
    coinConfig.setCoinConfig(() => mockConfig);

    mockGetPublicBalance.mockResolvedValue([
      {
        asset: { type: "native" as const },
        value: BigInt(mockAccount.balance.toString()),
      },
    ]);

    mockLastBlock.mockResolvedValue({
      height: 100,
      hash: "mock-block-hash",
      time: new Date("2024-01-01"),
    });

    // Nothing bonded by default: staking-specific expectations override this per test.
    mockGetStakingPosition.mockResolvedValue({
      bondedBalance: new BigNumber(0),
      bondedValidator: null,
      unbondingBalance: new BigNumber(0),
      unbondingHeight: null,
      withdrawalAddress: null,
    });

    mockListOperations.mockResolvedValue({
      operations: [],
      tokenOperations: [],
      calTokens: new Map(),
      nextCursor: null,
    });
    mockAccessProvableApi.mockResolvedValue(mockAleoResources.provableApi);
    mockFetchAllOwnedRecords.mockResolvedValue([]);
    mockApiClient.getTokenBalance.mockResolvedValue(null);
    mockListPrivateOperations.mockResolvedValue({ operations: [], consumedRecordTags: new Set() });
    mockGetPrivateBalance.mockResolvedValue({ balance: new BigNumber(0), unspentRecords: [] });
    mockPatchPublicOperations.mockResolvedValue([]);
  });

  describe("performPublicSync", () => {
    it("should preserve viewKey from initial account", async () => {
      const result = await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: mockInitialAccount,
        },
        mockSyncConfig,
      );

      expect(result).toMatchObject({ id: mockInitialAccount.id });
    });

    it("should create account shape with native balance", async () => {
      const result = await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: undefined,
        },
        mockSyncConfig,
      );

      const expectedAccountId = encodeAccountId({
        type: "js",
        version: "2",
        currencyId: mockCurrency.id,
        xpubOrAddress: mockAccount.freshAddress,
        derivationMode: mockDerivationMode,
      });

      expect(result).toMatchObject({
        type: "Account",
        id: expectedAccountId,
        balance: mockAccount.balance,
        spendableBalance: mockAccount.spendableBalance,
        blockHeight: 100,
        operations: [],
        operationsCount: 0,
        lastSyncDate: expect.any(Date),
        aleoResources: {
          transparentBalance: mockAccount.balance,
          provableApi: null,
        },
      });
    });

    it("should handle empty balance array", async () => {
      mockGetPublicBalance.mockResolvedValue([]);

      const result = await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: undefined,
        },
        mockSyncConfig,
      );

      expect(result.balance).toEqual(new BigNumber(0));
      expect(result.spendableBalance).toEqual(new BigNumber(0));
    });

    it("should update balance when it changes", async () => {
      const mockUpdatedBalance = 10;
      mockGetPublicBalance.mockResolvedValue([
        {
          asset: { type: "native" as const },
          value: BigInt(mockUpdatedBalance),
        },
      ]);

      const result = await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: mockInitialAccount,
        },
        mockSyncConfig,
      );

      expect(result).toMatchObject({
        balance: new BigNumber(mockUpdatedBalance),
        aleoResources: {
          transparentBalance: new BigNumber(mockUpdatedBalance),
        },
      });
    });

    it("should pass correct pagination parameters when syncing from scratch", async () => {
      await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: undefined,
        },
        mockSyncConfig,
      );

      expect(mockListOperations).toHaveBeenCalledTimes(1);
      expect(mockListOperations).toHaveBeenCalledWith({
        config: mockConfig,
        currencyId: mockCurrency.id,
        address: mockAccount.freshAddress,
        ledgerAccountId: expect.any(String),
        options: {
          minHeight: 0,
          order: "asc",
        },
      });
    });

    it("should pass cursor from latest operation block height when resuming sync", async () => {
      const mockOperation = getMockedOperation({
        blockHeight: 12345,
        accountId: mockInitialAccount.id,
        extra: {
          transactionType: "public",
          functionId: "transfer_public",
        },
      });

      const accountWithOperations = {
        ...mockInitialAccount,
        operations: [mockOperation],
      };

      await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithOperations,
        },
        mockSyncConfig,
      );

      expect(mockListOperations).toHaveBeenCalledTimes(1);
      expect(mockListOperations).toHaveBeenCalledWith({
        config: mockConfig,
        currencyId: mockCurrency.id,
        address: mockAccount.freshAddress,
        ledgerAccountId: mockInitialAccount.id,
        options: {
          minHeight: 0,
          order: "asc",
          cursor: mockOperation.blockHeight?.toString(),
        },
      });
    });

    it("should correctly merge new operations with existing operations", async () => {
      const oldOperation = getMockedOperation({
        id: "op1",
        hash: "hash1",
        type: "OUT",
        blockHeight: 100,
        accountId: mockInitialAccount.id,
        senders: [mockAccount.freshAddress],
        date: new Date("2023-01-02"),
      });

      const newOperation = getMockedOperation({
        id: "op2",
        hash: "hash2",
        type: "IN",
        value: new BigNumber(200),
        blockHeight: 200,
        accountId: mockInitialAccount.id,
        senders: ["aleo1sender"],
        recipients: [mockAccount.freshAddress],
        date: new Date("2024-01-02"),
      });

      const accountWithOperations = {
        ...mockInitialAccount,
        operations: [oldOperation],
      };

      mockGetPublicBalance.mockResolvedValue([
        {
          asset: { type: "native" as const },
          value: BigInt(1000),
        },
      ]);

      mockListOperations.mockResolvedValue({
        operations: [newOperation as any],
        tokenOperations: [],
        calTokens: new Map(),
        nextCursor: null,
      });

      const result = await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithOperations,
        },
        mockSyncConfig,
      );

      expect(result.operationsCount).toBe(2);
      expect(result.operations).toEqual([
        expect.objectContaining({ id: "op2", blockHeight: 200 }),
        expect.objectContaining({ id: "op1", blockHeight: 100 }),
      ]);
    });

    it("should propagate errors", async () => {
      mockGetPublicBalance.mockRejectedValue(new Error("Network timeout"));

      await expect(
        performPublicSync(
          {
            index: mockAccount.index,
            derivationPath: mockAccount.freshAddressPath,
            address: mockAccount.freshAddress,
            currency: mockCurrency,
            derivationMode: mockDerivationMode,
            initialAccount: undefined,
          },
          mockSyncConfig,
        ),
      ).rejects.toThrow("Network timeout");
    });

    it("should fall back to initialAccount.blockHeight when lastBlock returns null", async () => {
      mockLastBlock.mockResolvedValue(null as any);
      const accountWithBlockHeight = { ...mockInitialAccount, blockHeight: 42 };

      const result = await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithBlockHeight,
        },
        mockSyncConfig,
      );

      expect(result.blockHeight).toBe(42);
    });

    it("should fall back to 0 for blockHeight when lastBlock returns null and there is no initialAccount", async () => {
      mockLastBlock.mockResolvedValue(null as any);

      const result = await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: undefined,
        },
        mockSyncConfig,
      );

      expect(result.blockHeight).toBe(0);
    });

    it("should treat undefined operations as empty array", async () => {
      const accountWithNoOps = { ...mockInitialAccount, operations: undefined as any };

      const result = await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithNoOps,
        },
        mockSyncConfig,
      );

      expect(result.operations).toEqual([]);
    });

    it("should preserve existing private operations during public sync", async () => {
      const privateOp = getMockedOperation({
        id: "priv-op",
        extra: { transactionType: "private", functionId: "transfer_private" },
      });
      const accountWithPrivateOps = { ...mockInitialAccount, operations: [privateOp] };

      const result = await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithPrivateOps,
        },
        mockSyncConfig,
      );

      expect(result.operations).toEqual(
        expect.arrayContaining([expect.objectContaining({ id: "priv-op" })]),
      );
    });

    it("should include preserved private balance in total balance during public sync", async () => {
      const accountWithPrivateBalance = {
        ...mockInitialAccount,
        aleoResources: {
          ...mockInitialAccount.aleoResources!,
          privateBalance: new BigNumber(2500),
        },
      };

      const result = await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithPrivateBalance,
        },
        mockSyncConfig,
      );

      expect(result.balance).toEqual(new BigNumber(100000 + 2500));
    });

    it("should reset public sync cursor when token migration is required", async () => {
      coinConfig.setCoinConfig(() => mockConfigWithTokens);
      const publicOp = getMockedOperation({
        blockHeight: 900,
        extra: { transactionType: "public", functionId: "transfer_public" },
      });
      const accountNeedingMigration = {
        ...mockInitialAccount,
        operations: [publicOp],
        aleoResources: {
          ...mockInitialAccount.aleoResources!,
          hasMigratedPublicTokens: false,
        },
      };

      await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountNeedingMigration,
        },
        mockSyncConfig,
      );

      expect(mockListOperations).toHaveBeenCalledWith(
        expect.objectContaining({
          address: MOCK_ALEO_ADDRESS,
          options: expect.not.objectContaining({ cursor: expect.anything() }),
        }),
      );
      coinConfig.setCoinConfig(() => mockConfig);
    });

    describe("staking migration and gating", () => {
      const staleStakingOp = getMockedOperation({
        id: "stale-bond-op",
        hash: "tx-bond",
        type: "OUT",
        blockHeight: 900,
        senders: [""],
        recipients: [""],
        extra: {
          transactionType: "public",
          functionId: TRANSACTION_TYPE.BOND_PUBLIC,
          programId: PROGRAM_ID.CREDITS,
        },
      });
      const transferOp = getMockedOperation({
        id: "transfer-op",
        hash: "tx-transfer",
        blockHeight: 950,
        extra: { transactionType: "public", functionId: "transfer_public" },
      });

      const accountWith = (
        aleoResourceOverrides: Partial<NonNullable<typeof mockInitialAccount.aleoResources>>,
      ) => ({
        ...mockInitialAccount,
        operations: [transferOp, staleStakingOp],
        aleoResources: { ...mockInitialAccount.aleoResources!, ...aleoResourceOverrides },
      });

      const syncWith = (initialAccount: typeof mockInitialAccount) =>
        performPublicSync(
          {
            index: mockAccount.index,
            derivationPath: mockAccount.freshAddressPath,
            address: mockAccount.freshAddress,
            currency: mockCurrency,
            derivationMode: mockDerivationMode,
            initialAccount,
          },
          mockSyncConfig,
        );

      afterEach(() => {
        coinConfig.setCoinConfig(() => mockConfig);
      });

      it("should reset the cursor, drop the stale staking op and mark the account migrated", async () => {
        coinConfig.setCoinConfig(() => mockConfigWithStaking);

        const result = await syncWith(accountWith({ hasMigratedStaking: false }));

        expect(mockListOperations).toHaveBeenCalledWith(
          expect.objectContaining({
            options: expect.not.objectContaining({ cursor: expect.anything() }),
          }),
        );
        expect(result.operations?.map(op => op.id)).not.toContain("stale-bond-op");
        expect(result.aleoResources?.hasMigratedStaking).toBe(true);
      });

      it("should keep the cursor and the cached staking ops once the migration has run", async () => {
        coinConfig.setCoinConfig(() => mockConfigWithStaking);

        const result = await syncWith(accountWith({ hasMigratedStaking: true }));

        expect(mockListOperations).toHaveBeenCalledWith(
          expect.objectContaining({
            options: expect.objectContaining({ cursor: "950" }),
          }),
        );
        expect(result.operations?.map(op => op.id)).toContain("stale-bond-op");
      });

      it("should hide cached staking ops and clear the marker while staking is disabled", async () => {
        const result = await syncWith(accountWith({ hasMigratedStaking: true }));

        expect(result.operations?.map(op => op.id)).not.toContain("stale-bond-op");
        expect(result.operations?.map(op => op.id)).toContain("transfer-op");
        expect(result.aleoResources?.hasMigratedStaking).toBeUndefined();
      });

      it("should keep a bond_public from another program while staking is disabled", async () => {
        const foreignBondOp = getMockedOperation({
          id: "foreign-bond-op",
          hash: "tx-foreign-bond",
          blockHeight: 920,
          extra: {
            transactionType: "public",
            functionId: TRANSACTION_TYPE.BOND_PUBLIC,
            programId: MOCK_TOKEN_PROGRAM_ID,
          },
        });

        const result = await syncWith({
          ...mockInitialAccount,
          operations: [transferOp, foreignBondOp],
          aleoResources: { ...mockInitialAccount.aleoResources!, hasMigratedStaking: true },
        });

        expect(result.operations?.map(op => op.id)).toContain("foreign-bond-op");
      });
    });

    it("should exclude incoming public ops whose ids are already patched locally", async () => {
      const patchedPublicOp = getMockedOperation({
        id: "patched-op",
        hash: "tx-patched",
        blockHeight: 100,
        senders: [mockAccount.freshAddress],
        extra: {
          transactionType: "public",
          functionId: "transfer_public_to_private",
          patched: true,
        },
      });
      const incomingDuplicate = getMockedOperation({
        id: "patched-op",
        hash: "tx-patched",
        blockHeight: 100,
        recipients: [""],
        extra: {
          transactionType: "public",
          functionId: "transfer_public_to_private",
        },
      });
      const accountWithPatchedOp = {
        ...mockInitialAccount,
        operations: [patchedPublicOp],
      };

      mockListOperations.mockResolvedValueOnce({
        operations: [incomingDuplicate as never],
        tokenOperations: [],
        calTokens: new Map(),
        nextCursor: null,
      });

      const result = await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithPatchedOp,
        },
        mockSyncConfig,
      );

      expect(result.operations).toHaveLength(1);
      const preservedOp = result.operations?.[0];
      expect(preservedOp?.senders).toEqual(patchedPublicOp.senders);
      expect(
        preservedOp?.extra &&
          typeof preservedOp.extra === "object" &&
          "patched" in preservedOp.extra &&
          preservedOp.extra.patched,
      ).toBe(true);
    });

    it("should exclude incoming token ops whose ids are already patched in a sub-account", async () => {
      coinConfig.setCoinConfig(() => mockConfigWithTokens);

      const tokenAccountId = encodeTokenAccountId(mockLedgerAccountId, mockTokenCurrency);
      const patchedTokenOp = getMockedOperation({
        id: encodeTokenAccountId(mockLedgerAccountId, mockTokenCurrency) + ":op1-IN",
        hash: "tx-patched-token",
        blockHeight: 100,
        accountId: tokenAccountId,
        senders: ["aleo1sender"],
        recipients: [MOCK_ALEO_ADDRESS],
        extra: {
          transactionType: "public",
          functionId: EXPLORER_TRANSFER_TYPES.PUBLIC_TO_PRIVATE,
          patched: true,
        },
      });
      const incomingDuplicate = getMockedOperation({
        id: patchedTokenOp.id,
        hash: "tx-patched-token",
        blockHeight: 100,
        accountId: tokenAccountId,
        senders: [],
        recipients: [MOCK_ALEO_ADDRESS],
        extra: {
          transactionType: "public",
          functionId: EXPLORER_TRANSFER_TYPES.PUBLIC_TO_PRIVATE,
        },
      });

      const tokenSubAccount = getMockedTokenAccount(mockTokenCurrency, {
        id: tokenAccountId,
        parentId: mockLedgerAccountId,
        operations: [patchedTokenOp],
      });
      const accountWithPatchedTokenOp = {
        ...mockInitialAccount,
        subAccounts: [tokenSubAccount],
      };

      mockListOperations.mockResolvedValueOnce({
        operations: [],
        tokenOperations: [incomingDuplicate as never],
        calTokens: new Map([[MOCK_TOKEN_PROGRAM_ID, mockTokenCurrency]]),
        nextCursor: null,
      });

      const result = await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithPatchedTokenOp,
        },
        mockSyncConfig,
      );

      const resultSubAccount = result.subAccounts?.find(sa => sa.id === tokenAccountId);
      expect(resultSubAccount?.operations).toHaveLength(1);
      const preservedOp = resultSubAccount?.operations[0];
      expect(preservedOp?.senders).toEqual(patchedTokenOp.senders);
      expect(
        preservedOp?.extra &&
          typeof preservedOp.extra === "object" &&
          "patched" in preservedOp.extra &&
          preservedOp.extra.patched,
      ).toBe(true);
    });

    it("should not trigger full re-sync on CAL change when tokens are disabled", async () => {
      const publicOp = getMockedOperation({
        blockHeight: 900,
        extra: { transactionType: "public", functionId: "transfer_public" },
      });
      const accountWithStoredHash = {
        ...mockInitialAccount,
        syncHash: "stored-hash",
        operations: [publicOp],
      };

      mockGetSyncHash.mockResolvedValue("cal-changed-hash");

      const result = await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithStoredHash,
        },
        mockSyncConfig,
      );

      expect(mockGetSyncHash).not.toHaveBeenCalled();
      expect(result.syncHash).toBe(accountWithStoredHash.syncHash);
      expect(mockListOperations).toHaveBeenCalledWith(
        expect.objectContaining({
          options: expect.objectContaining({ cursor: publicOp.blockHeight?.toString() }),
        }),
      );
    });

    it("should call getSyncHash and include result as syncHash when tokens are enabled", async () => {
      coinConfig.setCoinConfig(() => mockConfigWithTokens);

      const result = await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: mockInitialAccount,
        },
        mockSyncConfig,
      );

      expect(mockGetSyncHash).toHaveBeenCalledWith(mockCurrency.id, undefined);
      expect(result.syncHash).toBe(mockSyncHash);
    });

    it("should reset public sync cursor when syncHash has changed (tokens enabled)", async () => {
      coinConfig.setCoinConfig(() => mockConfigWithTokens);
      mockGetSyncHash.mockResolvedValue("new-sync-hash");
      const publicOp = getMockedOperation({
        blockHeight: 900,
        extra: { transactionType: "public", functionId: "transfer_public" },
      });
      const accountWithOldSyncHash = {
        ...mockInitialAccount,
        syncHash: "old-sync-hash",
        operations: [publicOp],
      };

      await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithOldSyncHash,
        },
        mockSyncConfig,
      );

      expect(mockListOperations).toHaveBeenCalledWith(
        expect.objectContaining({
          options: expect.not.objectContaining({ cursor: expect.anything() }),
        }),
      );
    });

    it("should pass cursor when syncHash matches initial account", async () => {
      const publicOp = getMockedOperation({
        blockHeight: 12345,
        extra: { transactionType: "public", functionId: "transfer_public" },
      });
      const accountWithMatchingSyncHash = {
        ...mockInitialAccount,
        syncHash: mockSyncHash,
        operations: [publicOp],
      };

      await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithMatchingSyncHash,
        },
        mockSyncConfig,
      );

      expect(mockListOperations).toHaveBeenCalledWith(
        expect.objectContaining({
          options: expect.objectContaining({ cursor: "12345" }),
        }),
      );
    });

    describe("staking position", () => {
      const bondedBalance = new BigNumber(70000);
      const unbondingBalance = new BigNumber(5000);
      const publicSyncInfo = {
        index: mockAccount.index,
        derivationPath: mockAccount.freshAddressPath,
        address: mockAccount.freshAddress,
        currency: mockCurrency,
        derivationMode: mockDerivationMode,
        initialAccount: undefined,
      };

      beforeEach(() => {
        coinConfig.setCoinConfig(() => mockConfigWithStaking);
        mockGetStakingPosition.mockResolvedValue({
          bondedBalance,
          bondedValidator: "aleo1validator",
          unbondingBalance,
          unbondingHeight: 250,
          withdrawalAddress: mockAccount.freshAddress,
        });
      });

      it("persists the position onto aleoResources", async () => {
        const result = await performPublicSync(publicSyncInfo, mockSyncConfig);

        expect(result.aleoResources).toMatchObject({
          bondedBalance,
          bondedValidator: "aleo1validator",
          unbondingBalance,
          unbondingHeight: 250,
        });
      });

      it("counts bonded and unbonding funds in balance but not spendableBalance", async () => {
        const result = await performPublicSync(publicSyncInfo, mockSyncConfig);

        // no initialAccount, so the private balance is 0 and liquid == transparent
        expect(result.spendableBalance).toEqual(mockAccount.balance);
        expect(result.balance).toEqual(
          mockAccount.balance.plus(bondedBalance).plus(unbondingBalance),
        );
      });

      it("does not persist the withdrawal address", async () => {
        const result = await performPublicSync(publicSyncInfo, mockSyncConfig);

        expect(result.aleoResources).not.toHaveProperty("withdrawalAddress");
      });

      describe("when enableStaking is off", () => {
        beforeEach(() => {
          coinConfig.setCoinConfig(() => mockConfig);
        });

        it("does not read the staking mappings at all", async () => {
          await performPublicSync(publicSyncInfo, mockSyncConfig);

          expect(mockGetStakingPosition).not.toHaveBeenCalled();
        });

        it("leaves the staking fields absent rather than zeroed", async () => {
          const result = await performPublicSync(publicSyncInfo, mockSyncConfig);

          // absent, not 0/null: the mappings were never read, so there is nothing to claim
          expect(result.aleoResources).not.toHaveProperty("bondedBalance");
          expect(result.aleoResources).not.toHaveProperty("bondedValidator");
          expect(result.aleoResources).not.toHaveProperty("unbondingBalance");
          expect(result.aleoResources).not.toHaveProperty("unbondingHeight");
        });

        it("keeps balance and spendableBalance equal, as before the rollout", async () => {
          const result = await performPublicSync(publicSyncInfo, mockSyncConfig);

          expect(result.balance).toEqual(mockAccount.balance);
          expect(result.spendableBalance).toEqual(mockAccount.balance);
        });

        it("drops a previously persisted position, so the flag acts as a kill switch", async () => {
          const bondedAccount: AleoAccount = {
            ...mockInitialAccount,
            aleoResources: {
              ...mockInitialAccount.aleoResources!,
              bondedBalance: new BigNumber(70000),
              bondedValidator: "aleo1validator",
              unbondingBalance: new BigNumber(5000),
              unbondingHeight: 250,
            },
          };

          const result = await performPublicSync(
            { ...publicSyncInfo, initialAccount: bondedAccount },
            mockSyncConfig,
          );

          expect(result.aleoResources).not.toHaveProperty("bondedBalance");
          expect(result.balance).toEqual(result.spendableBalance);
        });
      });
    });
  });

  describe("accessProvableApi handling", () => {
    it("should not call accessProvableApi when there is no initialAccount", async () => {
      await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: undefined,
        },
        mockSyncConfig,
      );

      expect(mockAccessProvableApi).not.toHaveBeenCalled();
    });

    it("should call accessProvableApi with correct args from initialAccount", async () => {
      const accountWithProvableApi = getMockedAccount();

      await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithProvableApi,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
      });

      expect(mockAccessProvableApi).toHaveBeenCalledTimes(1);
      expect(mockAccessProvableApi).toHaveBeenCalledWith({
        config: mockConfig,
        viewKey: "AViewKey123",
        provableApi: accountWithProvableApi.aleoResources?.provableApi,
      });
    });

    it("should fall back to existing provableApi when accessProvableApi throws", async () => {
      const accountWithProvableApi = getMockedAccount();
      mockAccessProvableApi.mockRejectedValueOnce(new Error("Network failure"));

      // catch block swallows the error and falls back to initialAccount.aleoResources.provableApi;
      // scanner is not synced on the fallback so performPrivateSync resolves to null gracefully
      await expect(
        performPrivateSync({
          info: {
            index: mockAccount.index,
            derivationPath: mockAccount.freshAddressPath,
            address: mockAccount.freshAddress,
            currency: mockCurrency,
            derivationMode: mockDerivationMode,
            initialAccount: accountWithProvableApi,
          },
          syncConfig: mockSyncConfig,
          currentPublicOps: [],
        }),
      ).resolves.toBeNull();
    });

    it("should rethrow when accessProvableApi throws a non-reset error and there is no prior provableApi", async () => {
      mockAccessProvableApi.mockRejectedValueOnce(new Error("boom"));
      const { aleoResources: _aleoResources, ...accountWithNoResources } = mockInitialAccount;

      // catch only falls back to existing config; with no prior provableApi the error is rethrown
      await expect(
        performPrivateSync({
          info: {
            index: mockAccount.index,
            derivationPath: mockAccount.freshAddressPath,
            address: mockAccount.freshAddress,
            currency: mockCurrency,
            derivationMode: mockDerivationMode,
            initialAccount: accountWithNoResources,
          },
          syncConfig: mockSyncConfig,
          currentPublicOps: [],
        }),
      ).rejects.toThrow("boom");
    });

    it("should store the updated provableApi returned by accessProvableApi in aleoResources", async () => {
      const updatedProvableApi = {
        ...mockAleoResources.provableApi,
        scannerStatus: { synced: true, percentage: 100 },
      };
      mockAccessProvableApi.mockResolvedValueOnce(updatedProvableApi);

      const result = await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: mockInitialAccount,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
      });

      expect(result?.aleoResources?.provableApi).toEqual(updatedProvableApi);
    });
  });

  describe("private sync path", () => {
    const configuredProvableApi = {
      ...mockAleoResources.provableApi!,
      scannerStatus: { percentage: 100, synced: true },
    };

    it("should skip private sync when there is no initialAccount", async () => {
      await expect(
        performPrivateSync({
          info: {
            index: mockAccount.index,
            derivationPath: mockAccount.freshAddressPath,
            address: mockAccount.freshAddress,
            currency: mockCurrency,
            derivationMode: mockDerivationMode,
            initialAccount: undefined as any,
          },
          syncConfig: mockSyncConfig,
          currentPublicOps: [],
        }),
      ).rejects.toThrow();

      expect(mockFetchAllOwnedRecords).not.toHaveBeenCalled();
      expect(mockListPrivateOperations).not.toHaveBeenCalled();
      expect(mockGetPrivateBalance).not.toHaveBeenCalled();
    });

    it("should re-throw AleoApiConfigurationResetError from accessProvableApi", async () => {
      mockAccessProvableApi.mockRejectedValueOnce(new AleoApiConfigurationResetError());

      await expect(
        performPrivateSync({
          info: {
            index: mockAccount.index,
            derivationPath: mockAccount.freshAddressPath,
            address: mockAccount.freshAddress,
            currency: mockCurrency,
            derivationMode: mockDerivationMode,
            initialAccount: mockInitialAccount,
          },
          syncConfig: mockSyncConfig,
          currentPublicOps: [],
        }),
      ).rejects.toThrow("AleoApiConfigurationResetError");

      expect(mockFetchAllOwnedRecords).not.toHaveBeenCalled();
      expect(mockListPrivateOperations).not.toHaveBeenCalled();
      expect(mockGetPrivateBalance).not.toHaveBeenCalled();
      expect(mockPatchPublicOperations).not.toHaveBeenCalled();
    });

    it("should skip private sync (including patchPublicOperations) when record scanner is not ready (scannerStatus.synced is false)", async () => {
      const notReadyProvableApi = {
        ...mockAleoResources.provableApi!,
        scannerStatus: { synced: false, percentage: 50 },
      };
      mockAccessProvableApi.mockResolvedValueOnce(notReadyProvableApi);

      const result = await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: mockInitialAccount,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
      });

      expect(result).toBeNull();
      expect(mockFetchAllOwnedRecords).not.toHaveBeenCalled();
      expect(mockListPrivateOperations).not.toHaveBeenCalled();
      expect(mockGetPrivateBalance).not.toHaveBeenCalled();
      expect(mockPatchPublicOperations).not.toHaveBeenCalled();
    });

    it("should run private sync and call all private APIs when provableApi is configured", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      const mockPrivateRecords = [getMockedRecord()];
      const mockUnspentRecords = [getMockedRecord({ record_ciphertext: "unspent_cipher" })];
      const mockPrivateOps = [
        getMockedOperation({
          extra: { transactionType: "private", functionId: "transfer_private" },
        }),
      ];
      const mockUnspentResult = [
        {
          ...getMockedRecord(),
          microcredits: "50000",
          decryptedData: { owner: "", data: {}, nonce: "", version: 0 },
        },
      ];

      mockFetchAllOwnedRecords
        .mockResolvedValueOnce(mockPrivateRecords)
        .mockResolvedValueOnce(mockUnspentRecords);
      mockListPrivateOperations.mockResolvedValueOnce({
        operations: mockPrivateOps,
        consumedRecordTags: new Set(),
      });
      mockGetPrivateBalance.mockResolvedValueOnce({
        balance: new BigNumber(50000),
        unspentRecords: mockUnspentResult,
      });

      const result = await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: mockInitialAccount,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
      });

      expect(mockFetchAllOwnedRecords).toHaveBeenCalledTimes(2);
      expect(mockFetchAllOwnedRecords).toHaveBeenCalledWith({
        config: mockConfig,
        uuid: configuredProvableApi.uuid,
        start: 0,
      });
      expect(mockFetchAllOwnedRecords).toHaveBeenCalledWith({
        config: mockConfig,
        uuid: configuredProvableApi.uuid,
        unspent: true,
      });
      expect(mockListPrivateOperations).toHaveBeenCalledTimes(1);
      expect(mockListPrivateOperations).toHaveBeenCalledWith({
        config: mockConfig,
        viewKey: "AViewKey123",
        address: mockAccount.freshAddress,
        ledgerAccountId: expect.any(String),
        privateRecords: mockPrivateRecords,
        knownTransactionIds: new Set(),
      });
      expect(mockGetPrivateBalance).toHaveBeenCalledTimes(1);
      expect(mockGetPrivateBalance).toHaveBeenCalledWith({
        config: mockConfig,
        viewKey: "AViewKey123",
        privateRecords: mockUnspentRecords,
        oldUnspentRecords: [],
      });
      expect(result?.aleoResources?.privateBalance).toEqual(new BigNumber(50000));
      expect(result?.aleoResources?.unspentPrivateRecords).toEqual(mockUnspentResult);
      expect(result?.aleoResources?.lastPrivateSyncDate).toBeInstanceOf(Date);
    });

    it("should pass the hashes of already listed operations as known transaction ids", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      const oldPrivateOp = getMockedOperation({
        id: "old-private",
        hash: "at1oldprivate",
        extra: { transactionType: "private", functionId: "transfer_private" },
      });
      const publicOp = getMockedOperation({ id: "public", hash: "at1public" });

      await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: { ...mockInitialAccount, operations: [oldPrivateOp] },
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [publicOp],
      });

      expect(mockListPrivateOperations).toHaveBeenCalledTimes(1);
      expect(getKnownTransactionIds()).toEqual(new Set(["at1public", "at1oldprivate"]));
    });

    it("should leave cached private fee operations out of known transaction ids", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      const oldFeeOp = getMockedOperation({
        id: "old-fee",
        type: "FEES",
        hash: "at1oldfee",
        extra: { transactionType: "private", functionId: "fee_private" },
      });

      await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: { ...mockInitialAccount, operations: [oldFeeOp] },
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
      });

      expect(mockListPrivateOperations).toHaveBeenCalledTimes(1);
      expect(getKnownTransactionIds()).toEqual(new Set());
    });

    it("should use latest private operation blockHeight as start cursor for getAccountOwnedRecords", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      const privateOp = getMockedOperation({
        blockHeight: 9999,
        extra: { transactionType: "private", functionId: "transfer_private" },
      });
      const accountWithPrivateOps = { ...mockInitialAccount, operations: [privateOp] };

      await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithPrivateOps,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
      });

      expect(mockFetchAllOwnedRecords).toHaveBeenCalledTimes(2);
      expect(mockFetchAllOwnedRecords).toHaveBeenCalledWith(
        expect.objectContaining({ start: 9999 }),
      );
    });

    it("should reset private sync cursor to 0 when freshSyncHash differs from initialAccount.syncHash", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      const privateOp = getMockedOperation({
        blockHeight: 9999,
        extra: { transactionType: "private", functionId: "transfer_private" },
      });
      const accountWithOldSyncHash = {
        ...mockInitialAccount,
        syncHash: "old-sync-hash",
        operations: [privateOp],
      };

      await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithOldSyncHash,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
        freshSyncHash: "new-sync-hash",
      });

      expect(mockFetchAllOwnedRecords).toHaveBeenCalledWith(expect.objectContaining({ start: 0 }));
    });

    it("should persist freshSyncHash in private sync result", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      const freshSyncHash = "new-sync-hash";

      const result = await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: mockInitialAccount,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
        freshSyncHash,
      });

      expect(result?.syncHash).toBe(freshSyncHash);
    });

    it("should use 0 as start cursor when previous private op has undefined blockHeight", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      const unconfirmedPrivateOp = getMockedOperation({
        blockHeight: undefined,
        extra: { transactionType: "private", functionId: "transfer_private" },
      });

      await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: { ...mockInitialAccount, operations: [unconfirmedPrivateOp] },
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
      });

      expect(mockFetchAllOwnedRecords).toHaveBeenCalledTimes(2);
      expect(mockFetchAllOwnedRecords).toHaveBeenCalledWith(expect.objectContaining({ start: 0 }));
    });

    it("should use public operation blockHeight for listOperations cursor, not the private op height", async () => {
      const privateOp = getMockedOperation({
        blockHeight: 9999,
        extra: { transactionType: "private", functionId: "transfer_private" },
      });
      const publicOp = getMockedOperation({
        blockHeight: 500,
        extra: { transactionType: "public", functionId: "transfer_public" },
      });
      const accountWithMixedOps = { ...mockInitialAccount, operations: [privateOp, publicOp] };

      await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithMixedOps,
        },
        mockSyncConfig,
      );

      expect(mockListOperations).toHaveBeenCalledTimes(1);
      expect(mockListOperations).toHaveBeenCalledWith(
        expect.objectContaining({
          options: expect.objectContaining({ cursor: "500" }),
        }),
      );
    });

    it("should compute totalBalance as transparentBalance plus privateBalance", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      mockGetPrivateBalance.mockResolvedValueOnce({
        balance: new BigNumber(500000),
        unspentRecords: [],
      });

      const result = await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: mockInitialAccount,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
        freshTransparentBalance: new BigNumber(1000000),
      });

      expect(result?.balance).toEqual(new BigNumber(1500000));
      expect(result?.spendableBalance).toEqual(new BigNumber(1500000));
    });

    it("should fall back to aleoResources.transparentBalance when no freshTransparentBalance is supplied", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      mockGetPrivateBalance.mockResolvedValueOnce({
        balance: new BigNumber(5000),
        unspentRecords: [],
      });
      const accountWithTransparentBalance = {
        ...mockInitialAccount,
        aleoResources: {
          ...mockInitialAccount.aleoResources!,
          transparentBalance: new BigNumber(1000),
        },
      };

      const result = await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithTransparentBalance,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
        // freshTransparentBalance intentionally omitted
      });

      expect(result?.balance).toEqual(new BigNumber(6000)); // 1000 + 5000
    });

    it("should fall back to BigNumber(0) for transparentBalance when aleoResources is undefined", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      mockGetPrivateBalance.mockResolvedValueOnce({
        balance: new BigNumber(5000),
        unspentRecords: [],
      });
      const { aleoResources: _aleoResources2, ...accountWithNoResources } = mockInitialAccount;

      const result = await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithNoResources,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
      });

      expect(result?.balance).toEqual(new BigNumber(5000)); // 0 + 5000
    });

    it("should merge public and private operations in result sorted by date descending", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      const oldPublicOp = getMockedOperation({
        id: "pub_old",
        date: new Date("2023-01-01"),
        blockHeight: 100,
      });
      const newPublicOp = getMockedOperation({
        id: "pub_new",
        date: new Date("2024-01-01"),
        blockHeight: 200,
      });
      const newPrivateOp = getMockedOperation({
        id: "priv_new",
        date: new Date("2024-06-01"),
        blockHeight: 300,
        extra: { transactionType: "private", functionId: "transfer_private" },
      });

      const accountWithOps = { ...mockInitialAccount, operations: [oldPublicOp] };

      mockListOperations.mockResolvedValueOnce({
        operations: [newPublicOp],
        tokenOperations: [],
        calTokens: new Map(),
        nextCursor: null,
      });
      mockListPrivateOperations.mockResolvedValueOnce({
        operations: [newPrivateOp],
        consumedRecordTags: new Set(),
      });
      mockPatchPublicOperations.mockResolvedValueOnce([newPublicOp, oldPublicOp]);

      const result = await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithOps,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [newPublicOp, oldPublicOp],
      });

      expect(result?.operationsCount).toBe(3);
      expect(result?.operations).toEqual([
        expect.objectContaining({ id: "priv_new" }),
        expect.objectContaining({ id: "pub_new" }),
        expect.objectContaining({ id: "pub_old" }),
      ]);
    });

    it("should preserve aleoResources fields from initialAccount when private sync does not run", async () => {
      const lastPrivateSyncDate = new Date("2024-01-01");
      const accountWithResources = {
        ...mockInitialAccount,
        aleoResources: {
          ...mockInitialAccount.aleoResources!,
          privateBalance: new BigNumber(999999),
          lastPrivateSyncDate,
        },
      };

      const result = await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: accountWithResources,
        },
        mockSyncConfig,
      );

      // provableApi is null so private sync is skipped — fields preserved
      expect(result.aleoResources?.privateBalance).toEqual(new BigNumber(999999));
      expect(result.aleoResources?.lastPrivateSyncDate).toBe(lastPrivateSyncDate);
      expect(result.aleoResources?.unspentPrivateRecords).toBeNull();
      expect(mockPatchPublicOperations).not.toHaveBeenCalled();
    });

    it("should call patchPublicOperations with correct args when private sync runs", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      const newPublicOp = getMockedOperation({ id: "pub_op", hash: "at1pub" });
      const privateRecord = getMockedRecord();
      mockListOperations.mockResolvedValueOnce({
        operations: [newPublicOp as any],
        tokenOperations: [],
        calTokens: new Map(),
        nextCursor: null,
      });
      mockFetchAllOwnedRecords.mockResolvedValueOnce([privateRecord]).mockResolvedValueOnce([]);

      await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: mockInitialAccount,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [newPublicOp],
      });

      expect(mockPatchPublicOperations).toHaveBeenCalledTimes(1);
      expect(mockPatchPublicOperations).toHaveBeenCalledWith({
        config: mockConfig,
        publicOperations: expect.any(Array),
        privateRecords: [privateRecord],
        address: mockAccount.freshAddress,
        ledgerAccountId: expect.any(String),
        viewKey: "AViewKey123",
      });
    });

    it("should use patchPublicOperations result as public operations in merged output", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      const patchedOp = getMockedOperation({ id: "patched_op", date: new Date("2024-03-01") });
      mockPatchPublicOperations.mockResolvedValueOnce([patchedOp]);

      const result = await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: mockInitialAccount,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
      });

      expect(result?.operations).toEqual(
        expect.arrayContaining([expect.objectContaining({ id: "patched_op" })]),
      );
    });

    it("should filter unspent records whose tags appear in consumedRecordTags before passing to getPrivateBalance", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      const consumedTag = "consumed-record-tag";
      const spentRecord = getMockedRecord({ tag: consumedTag, record_ciphertext: "spent" });
      const unspentRecord = getMockedRecord({ tag: "unspent-tag", record_ciphertext: "unspent" });

      mockFetchAllOwnedRecords
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([spentRecord, unspentRecord]); // unspent from scanner (with stale data)
      mockListPrivateOperations.mockResolvedValueOnce({
        operations: [],
        consumedRecordTags: new Set([consumedTag]),
      });

      await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: mockInitialAccount,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
      });

      expect(mockGetPrivateBalance).toHaveBeenCalledTimes(1);
      expect(mockGetPrivateBalance).toHaveBeenCalledWith({
        config: mockConfig,
        viewKey: "AViewKey123",
        privateRecords: [unspentRecord],
        oldUnspentRecords: [],
      });
    });
  });

  describe("token-enabled private sync", () => {
    const configuredProvableApi = {
      ...mockAleoResources.provableApi!,
      scannerStatus: { percentage: 100, synced: true },
    };

    const tokenPrivateRecord = getMockedRecord({
      program_name: MOCK_TOKEN_PROGRAM_ID,
      record_name: TOKEN_RECORD_NAME,
      function_name: EXPLORER_TRANSFER_TYPES.PRIVATE,
      block_height: 200,
      sender: "aleo1sender",
      tag: "token-tag",
      record_ciphertext: "token-cipher",
    });

    beforeEach(() => {
      coinConfig.setCoinConfig(() => mockConfigWithTokens);
      setCryptoAssetsStore({
        findTokenById: async () => undefined,
        findTokenByAddressInCurrency: jest.fn().mockImplementation(async (programName: string) => {
          if (programName === MOCK_TOKEN_PROGRAM_ID) {
            return mockTokenCurrency;
          }
          return undefined;
        }),
        getTokensSyncHash: async () => "",
      });
      mockDecryptRecord.mockResolvedValue({
        owner: "owner.private",
        data: { amount: "100u128" },
        nonce: "nonce",
        version: 1,
      });
    });

    afterEach(() => {
      coinConfig.setCoinConfig(() => mockConfig);
    });

    it("should fetch native and token records when tokens are enabled", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      mockFetchAllOwnedRecords
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([tokenPrivateRecord])
        .mockResolvedValueOnce([tokenPrivateRecord]);

      await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: mockInitialAccount,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
      });

      expect(mockFetchAllOwnedRecords).toHaveBeenCalledTimes(4);
      expect(mockFetchAllOwnedRecords).toHaveBeenCalledWith(
        expect.objectContaining({
          programs: [],
          functions: [],
          start: 0,
        }),
      );
    });

    const runTokenSync = (tokenRecords: AleoPrivateRecord[]) => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      mockFetchAllOwnedRecords
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(tokenRecords)
        .mockResolvedValueOnce([]);

      return performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: mockInitialAccount,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
      });
    };

    it("should pass the hashes of the account's outgoing token transfers as known transaction ids", async () => {
      mockApiClient.getTransactionById.mockResolvedValueOnce(
        getMockedTransactionDetails("at1token"),
      );

      await runTokenSync([
        { ...tokenPrivateRecord, sender: MOCK_ALEO_ADDRESS, transaction_id: "at1token  " },
        getMockedRecord({
          transaction_id: "at1token",
          function_name: EXPLORER_TRANSFER_TYPES.FEE_PRIVATE,
        }),
        getMockedRecord({ transaction_id: "at1join", function_name: "join" }),
      ]);

      expect(mockListPrivateOperations).toHaveBeenCalledTimes(1);
      expect(getKnownTransactionIds()).toEqual(new Set(["at1token"]));
    });

    it.each([
      ["an incoming token transfer", { sender: "aleo1sender" }],
      [
        "a token missing from the catalog",
        { sender: MOCK_ALEO_ADDRESS, program_name: "unknown_token.aleo" },
      ],
      [
        "a shield of the account's own public tokens",
        {
          sender: MOCK_ALEO_ADDRESS,
          function_name: EXPLORER_TRANSFER_TYPES.PUBLIC_TO_PRIVATE,
        },
      ],
      [
        "a batched token transfer",
        { sender: MOCK_ALEO_ADDRESS, function_name: `${EXPLORER_TRANSFER_TYPES.PRIVATE}_2` },
      ],
    ])(
      "should leave %s eligible for a fee operation",
      async (_, overrides: Partial<AleoPrivateRecord>) => {
        await runTokenSync([{ ...tokenPrivateRecord, ...overrides, transaction_id: "at1token" }]);

        expect(mockListPrivateOperations).toHaveBeenCalledTimes(1);
        expect(getKnownTransactionIds()).toEqual(new Set());
      },
    );

    it("should pass token records to listPrivateOperations for consumed tag computation", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      mockFetchAllOwnedRecords
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([tokenPrivateRecord])
        .mockResolvedValueOnce([]);

      await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: mockInitialAccount,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
      });

      expect(mockListPrivateOperations).toHaveBeenCalledWith(
        expect.objectContaining({
          tokenRecords: [tokenPrivateRecord],
        }),
      );
    });

    it("should use last private block height as token fetch cursor after private token migration", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      const privateOp = getMockedOperation({
        blockHeight: 7777,
        extra: { transactionType: "private", functionId: "transfer_private" },
      });
      const migratedAccount = {
        ...mockInitialAccount,
        operations: [privateOp],
        aleoResources: {
          ...mockInitialAccount.aleoResources!,
          hasMigratedPrivateTokens: true,
        },
      };

      await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: migratedAccount,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
      });

      expect(mockFetchAllOwnedRecords).toHaveBeenCalledWith(
        expect.objectContaining({
          programs: [],
          functions: [],
          start: 7777,
        }),
      );
    });

    it("should filter token unspent records using consumedRecordTags before building sub-accounts", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      const consumedTag = "consumed-token-tag";
      const spentTokenRecord = getMockedRecord({
        ...tokenPrivateRecord,
        tag: consumedTag,
      });
      const unspentTokenRecord = getMockedRecord({
        ...tokenPrivateRecord,
        tag: "live-token-tag",
        record_ciphertext: "live-cipher",
      });
      const tokenSubAccount = getMockedTokenAccount(mockTokenCurrency, {
        id: encodeTokenAccountId(mockLedgerAccountId, mockTokenCurrency),
        parentId: mockLedgerAccountId,
      });

      mockFetchAllOwnedRecords
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([spentTokenRecord, unspentTokenRecord]);
      mockListPrivateOperations.mockResolvedValueOnce({
        operations: [],
        consumedRecordTags: new Set([consumedTag]),
      });

      const result = await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: mockInitialAccount,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
        publicSubAccounts: [tokenSubAccount],
      });

      const tokenSubAccountResult = result?.subAccounts?.find(
        (subAccount): subAccount is AleoTokenAccount => "unspentPrivateRecords" in subAccount,
      );
      expect(tokenSubAccountResult?.unspentPrivateRecords).toHaveLength(1);
      expect(tokenSubAccountResult?.unspentPrivateRecords?.[0].tag).toBe("live-token-tag");
    });

    it("should set private token migration flags and return token sub-accounts when tokens are enabled", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      mockFetchAllOwnedRecords
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([tokenPrivateRecord])
        .mockResolvedValueOnce([tokenPrivateRecord]);

      const result = await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: mockInitialAccount,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [],
      });

      expect(result?.aleoResources?.hasMigratedPrivateTokens).toBe(true);
      expect(result?.aleoResources?.hasMigratedPublicTokens).toBe(true);
      expect(result?.subAccounts).toHaveLength(1);
    });

    it("should attach private token ops without mutating a deep-frozen account", async () => {
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      const parentOp = getMockedOperation({
        id: "coin-parent",
        hash: tokenPrivateRecord.transaction_id,
        type: "NONE",
        accountId: mockLedgerAccountId,
        subOperations: [],
      });
      const unrelatedOp = getMockedOperation({
        id: "coin-unrelated",
        hash: "tx-unrelated",
        accountId: mockLedgerAccountId,
      });
      const frozenAccount = deepFreezeLikeImmer({
        ...mockInitialAccount,
        operations: [parentOp, unrelatedOp],
      });
      mockPatchPublicOperations.mockResolvedValueOnce(frozenAccount.operations);
      mockFetchAllOwnedRecords
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([tokenPrivateRecord])
        .mockResolvedValueOnce([tokenPrivateRecord]);

      const result = await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: frozenAccount,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: frozenAccount.operations,
      });

      expect(result?.operations).toContainEqual(
        expect.objectContaining({
          id: "coin-parent",
          subOperations: [
            expect.objectContaining({ type: "IN", hash: tokenPrivateRecord.transaction_id }),
          ],
        }),
      );
      expect(result?.operations).toContainEqual(unrelatedOp);
      expect(parentOp.subOperations).toEqual([]);
    });

    it("should strip sub-operations from operations when tokens are disabled during private sync", async () => {
      coinConfig.setCoinConfig(() => mockConfig);
      mockAccessProvableApi.mockResolvedValueOnce(configuredProvableApi);
      const tokenSubOp = getMockedOperation({
        hash: "tx-with-sub",
        type: "IN",
        accountId: "token-account",
      });
      const parentWithSubOp = getMockedOperation({
        hash: "tx-with-sub",
        type: "NONE",
        subOperations: [tokenSubOp],
      });

      const result = await performPrivateSync({
        info: {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: mockInitialAccount,
        },
        syncConfig: mockSyncConfig,
        currentPublicOps: [parentWithSubOp],
      });

      expect(result?.operations?.every(op => (op.subOperations ?? []).length === 0)).toBe(true);
      expect(result?.subAccounts).toEqual([]);
    });
  });

  // helper – collects all emissions from an observable into an array
  function collectAll<T>(obs: Observable<T>): Promise<T[]> {
    return firstValueFrom(obs.pipe(toArray()));
  }

  describe("buildSyncObservables / makeGetAccountShape", () => {
    const baseInfo = {
      index: mockAccount.index,
      derivationPath: mockAccount.freshAddressPath,
      address: mockAccount.freshAddress,
      currency: mockCurrency,
      derivationMode: mockDerivationMode,
      initialAccount: mockInitialAccount,
    };

    it("createPublicSyncObservable emits and completes on success", async () => {
      // import createPublicSyncObservable from "./sync"
      const emissions = await collectAll(createPublicSyncObservable(baseInfo, mockSyncConfig));
      expect(emissions).toHaveLength(1);
      expect(emissions[0].blockHeight).toBe(100);
    });

    it("createPublicSyncObservable errors when performPublicSync throws", async () => {
      mockGetPublicBalance.mockRejectedValue(new Error("rpc down"));
      const shape$ = createPublicSyncObservable(baseInfo, mockSyncConfig);
      await expect(firstValueFrom(shape$)).rejects.toThrow("rpc down");
    });

    it("createPrivateSyncObservable emits a provableApi reset and errors when accessProvableApi throws AleoApiConfigurationResetError", async () => {
      mockAccessProvableApi.mockRejectedValueOnce(new AleoApiConfigurationResetError());
      const emissions: Partial<AleoAccount>[] = [];

      await expect(
        new Promise<void>((resolve, reject) =>
          createPrivateSyncObservable(baseInfo, mockSyncConfig, []).subscribe({
            next: v => emissions.push(v),
            complete: resolve,
            error: reject,
          }),
        ),
      ).rejects.toThrow("AleoApiConfigurationResetError");

      expect(emissions).toHaveLength(1);
      expect(emissions[0].aleoResources?.provableApi).toBeNull();
    });

    it("createPrivateSyncObservable errors when performPrivateSync throws", async () => {
      const configuredProvableApi = {
        ...mockAleoResources.provableApi!,
        scannerStatus: { percentage: 100, synced: true },
      };
      mockAccessProvableApi.mockResolvedValue(configuredProvableApi);
      mockFetchAllOwnedRecords.mockRejectedValue(new Error("scanner down"));

      const shape$ = createPrivateSyncObservable(baseInfo, mockSyncConfig, []);
      await expect(firstValueFrom(shape$)).rejects.toThrow("scanner down");
    });

    it("createPrivateSyncObservable completes when performPrivateSync throws AbortError", async () => {
      const configuredProvableApi = {
        ...mockAleoResources.provableApi!,
        scannerStatus: { percentage: 100, synced: true },
      };
      mockAccessProvableApi.mockResolvedValue(configuredProvableApi);

      const abortError = new Error("The operation was aborted");
      abortError.name = "AbortError";
      mockFetchAllOwnedRecords.mockRejectedValue(abortError);

      const emissions: Partial<AleoAccount>[] = [];

      await new Promise<void>((resolve, reject) =>
        createPrivateSyncObservable(baseInfo, mockSyncConfig, []).subscribe({
          next: value => emissions.push(value),
          complete: resolve,
          error: reject,
        }),
      );

      expect(emissions).toHaveLength(0);
      expect(log).toHaveBeenCalledWith(
        "aleo/createPrivateSyncObservable",
        `Private sync aborted for ${mockCurrency.id}`,
      );
    });

    it("public-only sync emits exactly one value and completes", async () => {
      const { syncs } = buildSyncObservables(baseInfo, {
        paginationConfig: {},
        syncType: SYNC_TYPE_TRANSPARENT,
      });

      expect(syncs).toHaveLength(1);
      const emissions = await collectAll(syncs[0]);
      expect(emissions).toHaveLength(1);
      expect(emissions[0]).toMatchObject({ blockHeight: 100 });
    });

    it("private-only sync (SYNC_TYPE_SHIELDED) emits a provableApi reset and errors when accessProvableApi throws AleoApiConfigurationResetError", async () => {
      mockAccessProvableApi.mockRejectedValueOnce(new AleoApiConfigurationResetError());
      const emissions: Partial<AleoAccount>[] = [];

      const { syncs } = buildSyncObservables(baseInfo, {
        paginationConfig: {},
        syncType: SYNC_TYPE_SHIELDED,
      });

      expect(syncs).toHaveLength(1);

      await expect(
        new Promise<void>((resolve, reject) =>
          syncs[0].subscribe({ next: v => emissions.push(v), complete: resolve, error: reject }),
        ),
      ).rejects.toThrow("AleoApiConfigurationResetError");

      expect(emissions).toHaveLength(1);
      expect(emissions[0].aleoResources?.provableApi).toBeNull();
    });

    it("private-only sync (SYNC_TYPE_SHIELDED) emits zero values when scanner is configured but not fully synced", async () => {
      // Account with provableApi already configured (has aleoResources)
      const accountWithProvableApi: AleoAccount = {
        ...getMockedAccount(),
        aleoResources: {
          ...mockAleoResources,
          provableApi: {
            ...mockAleoResources.provableApi!,
            scannerStatus: { percentage: 30, synced: false },
          },
        },
      };

      // accessProvableApi returns a refreshed provableApi with updated percentage
      const refreshedProvableApi = {
        ...mockAleoResources.provableApi!,
        scannerStatus: { percentage: 75, synced: false },
      };
      mockAccessProvableApi.mockResolvedValue(refreshedProvableApi);

      const { syncs } = buildSyncObservables(
        { ...baseInfo, initialAccount: accountWithProvableApi },
        { paginationConfig: {}, syncType: SYNC_TYPE_SHIELDED },
      );

      expect(syncs).toHaveLength(1);
      const emissions = await collectAll(syncs[0]);
      // performPrivateSync returns null when scanner is not ready → no subscriber.next call
      expect(emissions).toHaveLength(0);
    });

    it("combined sync (SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED) does NOT emit progress when scanner is not ready", async () => {
      const accountWithProvableApi: AleoAccount = {
        ...getMockedAccount(),
        aleoResources: { ...mockAleoResources },
      };
      const notSyncedProvableApi = {
        ...mockAleoResources.provableApi!,
        scannerStatus: { percentage: 50, synced: false },
      };
      mockAccessProvableApi.mockResolvedValue(notSyncedProvableApi);

      const { syncs } = buildSyncObservables(
        { ...baseInfo, initialAccount: accountWithProvableApi },
        { paginationConfig: {}, syncType: SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED },
      );

      expect(syncs).toHaveLength(1);
      const emissions = await collectAll(syncs[0]);
      // Public sync emits its result; private sync (not ready, emitProgressUpdates=false) skips
      expect(emissions).toHaveLength(1);
      expect(emissions[0]).toMatchObject({ blockHeight: 100 }); // only the public result
    });

    it("returns no syncs when syncType is 0", () => {
      const { syncs } = buildSyncObservables(baseInfo, {
        paginationConfig: {},
        syncType: 0,
      });

      expect(syncs).toHaveLength(0);
    });

    it("returns no syncs for SYNC_TYPE_SHIELDED when there is no initialAccount", () => {
      const { syncs } = buildSyncObservables(
        { ...baseInfo, initialAccount: undefined },
        { paginationConfig: {}, syncType: SYNC_TYPE_SHIELDED },
      );

      expect(syncs).toHaveLength(0);
    });

    it("should handle undefined operations in private-only sync path", async () => {
      const accountWithNoOps = { ...mockInitialAccount, operations: undefined as any };

      mockAccessProvableApi.mockResolvedValue({
        ...mockAleoResources.provableApi!,
        scannerStatus: { percentage: 100, synced: true },
      });

      const { syncs } = buildSyncObservables(
        { ...baseInfo, initialAccount: accountWithNoOps },
        { paginationConfig: {}, syncType: SYNC_TYPE_SHIELDED },
      );

      expect(syncs).toHaveLength(1);
      const emissions = await collectAll(syncs[0]);
      expect(emissions).toHaveLength(1); // progress update emitted; no crash despite undefined ops
    });

    it("public+private sync emits public result first, then private result", async () => {
      const configuredProvableApi = {
        ...mockAleoResources.provableApi!,
        scannerStatus: { percentage: 100, synced: true },
      };
      mockAccessProvableApi.mockResolvedValue(configuredProvableApi);
      mockGetPrivateBalance.mockResolvedValue({
        balance: new BigNumber(5000),
        unspentRecords: [],
      });

      // Combined sync only runs private when account has been synced before (lastPrivateSyncDate set)
      const syncedBaseInfo = {
        ...baseInfo,
        initialAccount: {
          ...mockInitialAccount,
          aleoResources: {
            ...mockInitialAccount.aleoResources!,
            lastPrivateSyncDate: new Date("2024-01-01"),
          },
        },
      };

      const { syncs } = buildSyncObservables(syncedBaseInfo, {
        paginationConfig: {},
        syncType: SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED,
      });

      expect(syncs).toHaveLength(1);
      const [first, second] = await collectAll(syncs[0]);

      // first emission: public result
      expect(first.blockHeight).toBe(100);

      // second emission: private result (has lastPrivateSyncDate, updated balance)
      expect(second.aleoResources?.lastPrivateSyncDate).toBeInstanceOf(Date);
      expect(second.aleoResources?.privateBalance).toEqual(new BigNumber(5000));
    });

    it("public+private sync keeps the freshly-fetched staking position in the private emission", async () => {
      // Regression guard: the private shape is spread last, so if it read the staking
      // position from initialAccount instead of the public cycle's result, a bond made
      // since the last sync would be reverted on every combined sync.
      const configuredProvableApi = {
        ...mockAleoResources.provableApi!,
        scannerStatus: { percentage: 100, synced: true },
      };
      mockAccessProvableApi.mockResolvedValue(configuredProvableApi);
      mockGetPrivateBalance.mockResolvedValue({
        balance: new BigNumber(5000),
        unspentRecords: [],
      });
      coinConfig.setCoinConfig(() => mockConfigWithStaking);

      const freshlyBonded = new BigNumber(70000);
      mockGetStakingPosition.mockResolvedValue({
        bondedBalance: freshlyBonded,
        bondedValidator: "aleo1freshvalidator",
        unbondingBalance: new BigNumber(0),
        unbondingHeight: null,
        withdrawalAddress: null,
      });

      const syncedBaseInfo = {
        ...baseInfo,
        initialAccount: {
          ...mockInitialAccount,
          aleoResources: {
            ...mockInitialAccount.aleoResources!,
            lastPrivateSyncDate: new Date("2024-01-01"),
            // stale: what the account knew before this cycle
            bondedBalance: new BigNumber(0),
            bondedValidator: null,
          },
        },
      };

      const { syncs } = buildSyncObservables(syncedBaseInfo, {
        paginationConfig: {},
        syncType: SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED,
      });

      const [, second] = await collectAll(syncs[0]);

      expect(second.aleoResources?.bondedBalance).toEqual(freshlyBonded);
      expect(second.aleoResources?.bondedValidator).toBe("aleo1freshvalidator");
      // and the bonded amount still counts towards balance but not spendableBalance
      expect(second.balance).toEqual(second.spendableBalance!.plus(freshlyBonded));
    });

    it("public+private sync keeps the staking migration flag the public cycle just set", async () => {
      // Tokens are off on purpose: that leaves syncHash stale, so it cannot signal that a
      // public sync ran this cycle.
      const configuredProvableApi = {
        ...mockAleoResources.provableApi!,
        scannerStatus: { percentage: 100, synced: true },
      };
      mockAccessProvableApi.mockResolvedValue(configuredProvableApi);
      coinConfig.setCoinConfig(() => mockConfigWithStaking);

      const unmigratedInfo = {
        ...baseInfo,
        initialAccount: {
          ...mockInitialAccount,
          syncHash: undefined,
          aleoResources: {
            ...mockInitialAccount.aleoResources!,
            lastPrivateSyncDate: new Date("2024-01-01"),
            hasMigratedStaking: false,
          },
        },
      };

      const { syncs } = buildSyncObservables(unmigratedInfo, {
        paginationConfig: {},
        syncType: SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED,
      });

      const [first, second] = await collectAll(syncs[0]);

      expect(first.aleoResources?.hasMigratedStaking).toBe(true);
      expect(second.aleoResources?.hasMigratedStaking).toBe(true);
    });

    it("private-only sync does not re-persist a stale staking position while enableStaking is off", async () => {
      // A private-only sync receives no freshStakingPosition, so the private path has to
      // check the flag itself rather than relying on the public path having skipped the fetch.
      const configuredProvableApi = {
        ...mockAleoResources.provableApi!,
        scannerStatus: { percentage: 100, synced: true },
      };
      mockAccessProvableApi.mockResolvedValue(configuredProvableApi);
      coinConfig.setCoinConfig(() => mockConfig);

      const bondedAccount: AleoAccount = {
        ...mockInitialAccount,
        aleoResources: {
          ...mockInitialAccount.aleoResources!,
          lastPrivateSyncDate: new Date("2024-01-01"),
          bondedBalance: new BigNumber(70000),
          bondedValidator: "aleo1validator",
          unbondingBalance: new BigNumber(5000),
          unbondingHeight: 250,
        },
      };

      const { syncs } = buildSyncObservables(
        { ...baseInfo, initialAccount: bondedAccount },
        { paginationConfig: {}, syncType: SYNC_TYPE_SHIELDED },
      );

      const [emission] = await collectAll(syncs[0]);

      expect(emission.aleoResources).not.toHaveProperty("bondedBalance");
      expect(emission.aleoResources).not.toHaveProperty("unbondingHeight");
      expect(emission.balance).toEqual(emission.spendableBalance);
    });

    it("private-only sync leaves the fields absent when no position has ever been synced", async () => {
      // enableStaking is on but no public cycle ran, so there is no position to carry. Absent
      // has to stay absent: zeroing it would claim the mappings were read and came back empty.
      const configuredProvableApi = {
        ...mockAleoResources.provableApi!,
        scannerStatus: { percentage: 100, synced: true },
      };
      mockAccessProvableApi.mockResolvedValue(configuredProvableApi);
      coinConfig.setCoinConfig(() => mockConfigWithStaking);

      const neverStakedAccount: AleoAccount = {
        ...mockInitialAccount,
        aleoResources: {
          ...mockInitialAccount.aleoResources!,
          lastPrivateSyncDate: new Date("2024-01-01"),
        },
      };

      const { syncs } = buildSyncObservables(
        { ...baseInfo, initialAccount: neverStakedAccount },
        { paginationConfig: {}, syncType: SYNC_TYPE_SHIELDED },
      );

      const [emission] = await collectAll(syncs[0]);

      expect(emission.aleoResources).not.toHaveProperty("bondedBalance");
      expect(emission.aleoResources).not.toHaveProperty("bondedValidator");
      expect(emission.aleoResources).not.toHaveProperty("unbondingBalance");
      expect(emission.aleoResources).not.toHaveProperty("unbondingHeight");
      expect(emission.balance).toEqual(emission.spendableBalance);
    });

    it("private-only sync carries an already-synced position through untouched", async () => {
      // The flip side of the above: a position the account already holds is the best value
      // available when no public cycle ran, so it must survive rather than be dropped.
      const configuredProvableApi = {
        ...mockAleoResources.provableApi!,
        scannerStatus: { percentage: 100, synced: true },
      };
      mockAccessProvableApi.mockResolvedValue(configuredProvableApi);
      coinConfig.setCoinConfig(() => mockConfigWithStaking);

      const bondedAccount: AleoAccount = {
        ...mockInitialAccount,
        aleoResources: {
          ...mockInitialAccount.aleoResources!,
          lastPrivateSyncDate: new Date("2024-01-01"),
          bondedBalance: new BigNumber(70000),
          bondedValidator: "aleo1validator",
          unbondingBalance: new BigNumber(5000),
          unbondingHeight: 250,
        },
      };

      const { syncs } = buildSyncObservables(
        { ...baseInfo, initialAccount: bondedAccount },
        { paginationConfig: {}, syncType: SYNC_TYPE_SHIELDED },
      );

      const [emission] = await collectAll(syncs[0]);

      expect(emission.aleoResources).toMatchObject({
        bondedBalance: new BigNumber(70000),
        bondedValidator: "aleo1validator",
        unbondingBalance: new BigNumber(5000),
        unbondingHeight: 250,
      });
      expect(emission.balance).toEqual(emission.spendableBalance!.plus(75000));
    });

    // The private shape spreads last, so what it says about the migration flag is what sticks.
    it.each([
      ["preserves a migrated account while staking is on", true, true, true],
      ["leaves an unmigrated account unmigrated while staking is on", true, false, false],
      ["clears the marker while staking is off", false, true, false],
      ["leaves the marker absent while staking is off", false, false, false],
    ])("private-only sync %s", async (_, enableStaking, storedFlag, expected) => {
      const configuredProvableApi = {
        ...mockAleoResources.provableApi!,
        scannerStatus: { percentage: 100, synced: true },
      };
      mockAccessProvableApi.mockResolvedValue(configuredProvableApi);
      coinConfig.setCoinConfig(() => (enableStaking ? mockConfigWithStaking : mockConfig));

      const account: AleoAccount = {
        ...mockInitialAccount,
        aleoResources: {
          ...mockInitialAccount.aleoResources!,
          lastPrivateSyncDate: new Date("2024-01-01"),
          hasMigratedStaking: storedFlag,
        },
      };

      const { syncs } = buildSyncObservables(
        { ...baseInfo, initialAccount: account },
        { paginationConfig: {}, syncType: SYNC_TYPE_SHIELDED },
      );

      const [emission] = await collectAll(syncs[0]);

      if (expected) {
        expect(emission.aleoResources?.hasMigratedStaking).toBe(true);
      } else {
        expect(emission.aleoResources).not.toHaveProperty("hasMigratedStaking");
      }
    });

    it("re-enabling staking after a disabled private sync still triggers the migration", async () => {
      const configuredProvableApi = {
        ...mockAleoResources.provableApi!,
        scannerStatus: { percentage: 100, synced: true },
      };
      mockAccessProvableApi.mockResolvedValue(configuredProvableApi);

      const stakingOp = getMockedOperation({
        id: "cached-bond",
        hash: "tx-bond",
        type: "OUT",
        blockHeight: 400,
        extra: {
          transactionType: "public",
          functionId: TRANSACTION_TYPE.BOND_PUBLIC,
          programId: PROGRAM_ID.CREDITS,
        },
      });
      const transferOp = getMockedOperation({
        id: "cached-transfer",
        hash: "tx-transfer",
        blockHeight: 950,
        extra: { transactionType: "public", functionId: "transfer_public" },
      });
      const migratedAccount: AleoAccount = {
        ...mockInitialAccount,
        operations: [transferOp, stakingOp],
        aleoResources: {
          ...mockInitialAccount.aleoResources!,
          lastPrivateSyncDate: new Date("2024-01-01"),
          hasMigratedStaking: true,
        },
      };

      // Staking off: the private-only sync drops the bond row.
      coinConfig.setCoinConfig(() => mockConfig);
      mockPatchPublicOperations.mockResolvedValue([transferOp, stakingOp] as never);

      const { syncs } = buildSyncObservables(
        { ...baseInfo, initialAccount: migratedAccount },
        { paginationConfig: {}, syncType: SYNC_TYPE_SHIELDED },
      );
      const [disabledEmission] = await collectAll(syncs[0]);

      expect(disabledEmission.operations?.map(op => op.id)).not.toContain("cached-bond");
      expect(disabledEmission.aleoResources).not.toHaveProperty("hasMigratedStaking");

      // Staking back on, against the account that private sync produced.
      coinConfig.setCoinConfig(() => mockConfigWithStaking);
      const strippedAccount: AleoAccount = {
        ...migratedAccount,
        operations: disabledEmission.operations!,
        aleoResources: disabledEmission.aleoResources!,
      };

      await performPublicSync(
        {
          index: mockAccount.index,
          derivationPath: mockAccount.freshAddressPath,
          address: mockAccount.freshAddress,
          currency: mockCurrency,
          derivationMode: mockDerivationMode,
          initialAccount: strippedAccount,
        },
        mockSyncConfig,
      );

      expect(mockListOperations).toHaveBeenLastCalledWith(
        expect.objectContaining({
          options: expect.not.objectContaining({ cursor: expect.anything() }),
        }),
      );
    });

    it("private-only sync keeps staking ops out of the list while staking is disabled", async () => {
      const configuredProvableApi = {
        ...mockAleoResources.provableApi!,
        scannerStatus: { percentage: 100, synced: true },
      };
      mockAccessProvableApi.mockResolvedValue(configuredProvableApi);
      coinConfig.setCoinConfig(() => mockConfig);

      const stakingOp = getMockedOperation({
        id: "cached-bond",
        hash: "tx-bond",
        type: "OUT",
        extra: {
          transactionType: "public",
          functionId: TRANSACTION_TYPE.BOND_PUBLIC,
          programId: PROGRAM_ID.CREDITS,
        },
      });
      const transferOp = getMockedOperation({
        id: "cached-transfer",
        hash: "tx-transfer",
        extra: { transactionType: "public", functionId: "transfer_public" },
      });

      const account: AleoAccount = {
        ...mockInitialAccount,
        operations: [transferOp, stakingOp],
        aleoResources: {
          ...mockInitialAccount.aleoResources!,
          lastPrivateSyncDate: new Date("2024-01-01"),
        },
      };

      // The patching pass is mocked; the staking filter runs on whatever it returns.
      mockPatchPublicOperations.mockResolvedValue([transferOp, stakingOp] as never);

      const { syncs } = buildSyncObservables(
        { ...baseInfo, initialAccount: account },
        { paginationConfig: {}, syncType: SYNC_TYPE_SHIELDED },
      );

      const [emission] = await collectAll(syncs[0]);
      const ids = emission.operations?.map(op => op.id);

      expect(ids).not.toContain("cached-bond");
      expect(ids).toContain("cached-transfer");
    });

    it("makeGetAccountShape completes immediately with no emissions when syncType is 0", async () => {
      const shape$ = makeGetAccountShape()(baseInfo, { paginationConfig: {}, syncType: 0 });
      const emissions = await collectAll(shape$);
      expect(emissions).toHaveLength(0);
    });

    it("makeGetAccountShape emits one value and completes for public-only sync", async () => {
      const shape$ = makeGetAccountShape()(baseInfo, {
        paginationConfig: {},
        syncType: SYNC_TYPE_TRANSPARENT,
      });
      const emissions = await collectAll(shape$);
      expect(emissions).toHaveLength(1);
      expect(emissions[0].blockHeight).toBe(100);
    });

    it("makeGetAccountShape errors the outer observable when public sync throws", async () => {
      mockGetPublicBalance.mockRejectedValue(new Error("Network failure"));

      const shape$ = makeGetAccountShape()(baseInfo, { paginationConfig: {} });

      await expect(firstValueFrom(shape$)).rejects.toThrow("Network failure");
    });

    it("makeGetAccountShape errors the outer observable when private sync throws after public emits", async () => {
      const configuredProvableApi = {
        ...mockAleoResources.provableApi!,
        scannerStatus: { percentage: 100, synced: true },
      };
      mockAccessProvableApi.mockResolvedValue(configuredProvableApi);
      // Make one of the private sub-calls throw
      mockFetchAllOwnedRecords.mockRejectedValue(new Error("Scanner unavailable"));

      // Combined sync only runs private when account has been privately synced before
      const infoWithSyncedAccount = {
        ...baseInfo,
        initialAccount: {
          ...mockInitialAccount,
          aleoResources: {
            ...mockInitialAccount.aleoResources!,
            lastPrivateSyncDate: new Date("2024-01-01"),
          },
        },
      };

      const shape$ = makeGetAccountShape()(infoWithSyncedAccount, {
        paginationConfig: {},
        syncType: SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED,
      });

      const emissions: Partial<AleoAccount>[] = [];
      await expect(
        new Promise<void>((resolve, reject) =>
          shape$.subscribe({ next: v => emissions.push(v), complete: resolve, error: reject }),
        ),
      ).rejects.toThrow("Scanner unavailable");

      // The public emission arrived before the private failure
      expect(emissions).toHaveLength(1);
      expect(emissions[0].blockHeight).toBe(100);
    });
  });

  describe("postSync", () => {
    it("should return synced account unchanged when there are no pending operations", () => {
      const synced: AleoAccount = {
        ...mockInitialAccount,
        operations: [getMockedOperation({ hash: "confirmed-hash" })],
        pendingOperations: [],
      };

      expect(postSync(synced, synced)).toBe(synced);
    });

    it("should remove only confirmed pending operations and keep unconfirmed ones", () => {
      const confirmedOp = getMockedOperation({
        id: "account-tx-confirmed-OUT",
        hash: "tx-confirmed",
        type: "OUT",
      });
      const pendingConfirmedOp = getMockedOperation({
        id: "account-tx-confirmed-OUT",
        hash: "tx-confirmed",
        type: "OUT",
      });
      const pendingUnconfirmedOp = getMockedOperation({
        id: "account-tx-pending-OUT",
        hash: "tx-pending",
        type: "OUT",
      });

      const synced: AleoAccount = {
        ...mockInitialAccount,
        operations: [confirmedOp],
        pendingOperations: [pendingConfirmedOp, pendingUnconfirmedOp],
      };

      const result = postSync(synced, synced);

      expect(result.pendingOperations).toEqual([
        expect.objectContaining({ id: pendingUnconfirmedOp.id }),
      ]);
    });

    it("should keep a pending OUT op when only the IN side of a private -> public self-transfer is confirmed", () => {
      const confirmedPublicInOp = getMockedOperation({
        id: "account-tx-self-transfer-IN",
        hash: "tx-self-transfer",
        type: "IN",
      });
      const pendingPrivateOutOp = getMockedOperation({
        id: "account-tx-self-transfer-OUT",
        hash: "tx-self-transfer",
        type: "OUT",
      });

      const synced: AleoAccount = {
        ...mockInitialAccount,
        operations: [confirmedPublicInOp],
        pendingOperations: [pendingPrivateOutOp],
      };

      const result = postSync(synced, synced);

      // The pending OUT should still be present - the confirmed set only has the "IN" id.
      expect(result.pendingOperations).toEqual([
        expect.objectContaining({ id: pendingPrivateOutOp.id }),
      ]);
    });

    it("should remove a pending OUT op once the private OUT side of a self-transfer is confirmed", () => {
      const confirmedPublicInOp = getMockedOperation({
        id: "account-tx-self-transfer-IN",
        hash: "tx-self-transfer",
        type: "IN",
      });
      const confirmedPrivateOutOp = getMockedOperation({
        id: "account-tx-self-transfer-OUT",
        hash: "tx-self-transfer",
        type: "OUT",
      });
      const pendingPrivateOutOp = getMockedOperation({
        id: "account-tx-self-transfer-OUT",
        hash: "tx-self-transfer",
        type: "OUT",
      });

      const synced: AleoAccount = {
        ...mockInitialAccount,
        operations: [confirmedPublicInOp, confirmedPrivateOutOp],
        pendingOperations: [pendingPrivateOutOp],
      };

      const result = postSync(synced, synced);

      expect(result.pendingOperations).toEqual([]);
    });

    it("should remove confirmed pending operations on sub-accounts and keep unconfirmed ones", () => {
      const confirmedSubOp = getMockedOperation({
        id: "token-account-tx-confirmed-OUT",
        hash: "tx-confirmed",
        type: "OUT",
      });
      const pendingConfirmedSubOp = getMockedOperation({
        id: "token-account-tx-confirmed-OUT",
        hash: "tx-confirmed",
        type: "OUT",
      });
      const pendingUnconfirmedSubOp = getMockedOperation({
        id: "token-account-tx-pending-OUT",
        hash: "tx-pending",
        type: "OUT",
      });
      const tokenSubAccount = getMockedTokenAccount(undefined, {
        operations: [confirmedSubOp],
        pendingOperations: [pendingConfirmedSubOp, pendingUnconfirmedSubOp],
      });

      const synced: AleoAccount = {
        ...mockInitialAccount,
        pendingOperations: [],
        subAccounts: [tokenSubAccount],
      };

      const result = postSync(synced, synced);

      expect(result.pendingOperations).toEqual([]);
      expect(result.subAccounts?.[0].pendingOperations).toEqual([
        expect.objectContaining({ id: pendingUnconfirmedSubOp.id }),
      ]);
    });

    it("should run pending cleanup when only sub-accounts have pending operations", () => {
      const pendingSubOp = getMockedOperation({
        id: "token-account-tx-pending-OUT",
        hash: "tx-pending",
        type: "OUT",
      });
      const tokenSubAccount = getMockedTokenAccount(undefined, {
        pendingOperations: [pendingSubOp],
      });

      const synced: AleoAccount = {
        ...mockInitialAccount,
        pendingOperations: [],
        subAccounts: [tokenSubAccount],
      };

      const result = postSync(synced, synced);

      expect(result).not.toBe(synced);
      expect(result.subAccounts?.[0].pendingOperations).toEqual([
        expect.objectContaining({ id: pendingSubOp.id }),
      ]);
    });

    it("should remove main account pending operations confirmed on a sub-account", () => {
      const confirmedSubOp = getMockedOperation({
        id: "shared-tx-OUT",
        hash: "tx-shared",
        type: "OUT",
      });
      const pendingMainOp = getMockedOperation({
        id: "shared-tx-OUT",
        hash: "tx-shared",
        type: "OUT",
      });
      const tokenSubAccount = getMockedTokenAccount(undefined, {
        operations: [confirmedSubOp],
        pendingOperations: [],
      });

      const synced: AleoAccount = {
        ...mockInitialAccount,
        pendingOperations: [pendingMainOp],
        subAccounts: [tokenSubAccount],
      };

      const result = postSync(synced, synced);

      expect(result.pendingOperations).toEqual([]);
    });

    it("should treat missing sub-account pendingOperations as empty", () => {
      const tokenSubAccount = getMockedTokenAccount(undefined, {
        pendingOperations: [],
      });

      const synced: AleoAccount = {
        ...mockInitialAccount,
        pendingOperations: [],
        subAccounts: [tokenSubAccount],
      };

      expect(postSync(synced, synced)).toBe(synced);
    });

    it("should remove a pending private send whose rejected transaction is listed as a fee under another hash", () => {
      const listedRejectedFeeOp = getMockedOperation({
        id: "account-at1confirmed-FEES",
        hash: "at1confirmed",
        type: "FEES",
        extra: { ...getMockedOperation().extra, broadcastHash: "at1broadcast" },
      });
      const pendingOutOp = getMockedOperation({
        id: "account-at1broadcast-OUT",
        hash: "at1broadcast",
        type: "OUT",
      });
      const unrelatedPendingOp = getMockedOperation({
        id: "account-at1other-OUT",
        hash: "at1other",
        type: "OUT",
      });

      const synced: AleoAccount = {
        ...mockInitialAccount,
        operations: [listedRejectedFeeOp],
        pendingOperations: [pendingOutOp, unrelatedPendingOp],
      };

      const result = postSync(synced, synced);

      expect(result.pendingOperations).toEqual([
        expect.objectContaining({ id: unrelatedPendingOp.id }),
      ]);
    });

    it("should remove a pending token sub-operation whose rejected transaction is listed under another hash", () => {
      const listedRejectedOp = getMockedOperation({
        id: "account-at1confirmed-NONE",
        hash: "at1confirmed",
        type: "NONE",
        extra: { ...getMockedOperation().extra, broadcastHash: "at1broadcast" },
      });
      const pendingSubOp = getMockedOperation({
        id: "token-account-at1broadcast-OUT",
        hash: "at1broadcast",
        type: "OUT",
      });
      const tokenSubAccount = getMockedTokenAccount(undefined, {
        pendingOperations: [pendingSubOp],
      });

      const synced: AleoAccount = {
        ...mockInitialAccount,
        operations: [listedRejectedOp],
        pendingOperations: [],
        subAccounts: [tokenSubAccount],
      };

      const result = postSync(synced, synced);

      expect(result.subAccounts?.[0].pendingOperations).toEqual([]);
    });
  });

  describe("tagRejectedBroadcasts", () => {
    const listedConfirmedOp = getMockedOperation({ id: "listed-OUT", hash: "at1confirmed" });
    const pendingBroadcastOp = getMockedOperation({ id: "pending-OUT", hash: "at1broadcast" });
    const shape: Partial<AleoAccount> = { operations: [listedConfirmedOp] };

    it("tags the listed operation with the broadcast hash the node resolves to it", async () => {
      mockApiClient.getTransactionById.mockResolvedValueOnce(
        getMockedTransactionDetails("at1confirmed", { status: "Rejected" }),
      );

      const result = await tagRejectedBroadcasts(infoWithPending([pendingBroadcastOp]), shape);

      expect(mockApiClient.getTransactionById).toHaveBeenCalledTimes(1);
      expect(mockApiClient.getTransactionById).toHaveBeenCalledWith(mockConfig, "at1broadcast");
      expect(result.operations).toEqual([
        expect.objectContaining({
          extra: expect.objectContaining({ broadcastHash: "at1broadcast" }),
        }),
      ]);
    });

    it("does not look up pending operations already listed under their own hash", async () => {
      const pendingListedOp = getMockedOperation({ id: "pending-OUT", hash: "at1confirmed" });

      const result = await tagRejectedBroadcasts(infoWithPending([pendingListedOp]), shape);

      expect(mockApiClient.getTransactionById).not.toHaveBeenCalled();
      expect(result).toBe(shape);
    });

    it("leaves the shape unchanged when the node resolves the pending hash to itself", async () => {
      mockApiClient.getTransactionById.mockResolvedValueOnce(
        getMockedTransactionDetails("at1broadcast"),
      );

      const result = await tagRejectedBroadcasts(infoWithPending([pendingBroadcastOp]), shape);

      expect(result).toBe(shape);
    });

    it("leaves the shape unchanged when the pending transaction is not found yet", async () => {
      mockApiClient.getTransactionById.mockRejectedValueOnce(new Error("404"));

      const result = await tagRejectedBroadcasts(infoWithPending([pendingBroadcastOp]), shape);

      expect(result).toBe(shape);
    });

    it("looks up a token sub-account pending hash once the parent pending operation has expired", async () => {
      mockApiClient.getTransactionById.mockResolvedValueOnce(
        getMockedTransactionDetails("at1confirmed", { status: "Rejected" }),
      );
      const tokenSubAccount = getMockedTokenAccount(undefined, {
        pendingOperations: [pendingBroadcastOp],
      });
      const info = {
        ...infoWithPending([]),
        initialAccount: {
          ...mockInitialAccount,
          pendingOperations: [],
          subAccounts: [tokenSubAccount],
        },
      };

      const result = await tagRejectedBroadcasts(info, shape);

      expect(mockApiClient.getTransactionById).toHaveBeenCalledWith(mockConfig, "at1broadcast");
      expect(result.operations).toEqual([
        expect.objectContaining({
          extra: expect.objectContaining({ broadcastHash: "at1broadcast" }),
        }),
      ]);
    });

    it("tags the shape emitted by makeGetAccountShape", async () => {
      mockListOperations.mockResolvedValueOnce({
        operations: [listedConfirmedOp],
        tokenOperations: [],
        calTokens: new Map(),
        nextCursor: null,
      });
      mockApiClient.getTransactionById.mockResolvedValueOnce(
        getMockedTransactionDetails("at1confirmed", { status: "Rejected" }),
      );
      const [emission] = await firstValueFrom(
        makeGetAccountShape()(infoWithPending([pendingBroadcastOp]), {
          paginationConfig: {},
          syncType: SYNC_TYPE_TRANSPARENT,
        }).pipe(toArray()),
      );

      expect(emission.operations).toEqual([
        expect.objectContaining({
          extra: expect.objectContaining({ broadcastHash: "at1broadcast" }),
        }),
      ]);
    });

    it("tags the shape emitted by the private sync", async () => {
      mockAccessProvableApi.mockResolvedValueOnce({
        ...mockAleoResources.provableApi!,
        scannerStatus: { percentage: 100, synced: true },
      });
      mockListPrivateOperations.mockResolvedValueOnce({
        operations: [listedConfirmedOp],
        consumedRecordTags: new Set(),
      });
      mockApiClient.getTransactionById.mockResolvedValueOnce(
        getMockedTransactionDetails("at1confirmed", { status: "Rejected" }),
      );

      const [emission] = await firstValueFrom(
        createPrivateSyncObservable(infoWithPending([pendingBroadcastOp]), mockSyncConfig, []).pipe(
          toArray(),
        ),
      );

      const listedOp = emission.operations?.find(op => op.hash === "at1confirmed");
      expect(listedOp).toMatchObject({ extra: { broadcastHash: "at1broadcast" } });
    });
  });

  describe("concurrent syncs", () => {
    const configuredProvableApi = {
      ...mockAleoResources.provableApi,
      scannerStatus: { percentage: 100, synced: true },
    };
    const syncStartedAt = new Date("2026-01-01T10:00:00Z");
    const newerSyncLandedAt = new Date("2026-01-01T10:05:00Z");

    // A sync computes its shape from the account it started with; the updater it emits is
    // applied to whatever the store holds by the time it lands.
    const applySync = (startedFrom: AleoAccount, landsOn: AleoAccount, syncType: number) =>
      new Promise<AleoAccount>(resolve => {
        let account = landsOn;
        sync(startedFrom, { paginationConfig: {}, syncType }).subscribe({
          next: updater => {
            account = updater(account);
          },
          complete: () => resolve(account),
          error: () => resolve(account),
        });
      });

    const startedFrom: AleoAccount = {
      ...mockInitialAccount,
      lastSyncDate: syncStartedAt,
      aleoResources: {
        transparentBalance: new BigNumber(500000),
        provableApi: configuredProvableApi,
        privateBalance: new BigNumber(100),
        unspentPrivateRecords: [],
        lastPrivateSyncDate: syncStartedAt,
        hasMigratedStaking: true,
        bondedBalance: new BigNumber(20000),
        bondedValidator: "aleo1validator",
        unbondingBalance: new BigNumber(0),
        unbondingHeight: null,
      },
    };

    describe("when a public sync landed while a private sync was running", () => {
      const afterPublicSync: AleoAccount = {
        ...startedFrom,
        lastSyncDate: newerSyncLandedAt,
        aleoResources: {
          ...startedFrom.aleoResources!,
          transparentBalance: new BigNumber(400000),
          bondedBalance: new BigNumber(0),
          bondedValidator: null,
          unbondingBalance: new BigNumber(20000),
          unbondingHeight: 300,
        },
      };

      beforeEach(() => {
        coinConfig.setCoinConfig(() => mockConfigWithStaking);
        mockAccessProvableApi.mockResolvedValue(configuredProvableApi);
        mockGetPrivateBalance.mockResolvedValue({
          balance: new BigNumber(300),
          unspentRecords: [],
        });
      });

      it("keeps the public fields of the newer public sync", async () => {
        const result = await applySync(startedFrom, afterPublicSync, SYNC_TYPE_SHIELDED);

        expect(result.lastSyncDate).toEqual(newerSyncLandedAt);
        expect(result.aleoResources).toMatchObject({
          transparentBalance: new BigNumber(400000),
          bondedBalance: new BigNumber(0),
          bondedValidator: null,
          unbondingBalance: new BigNumber(20000),
          unbondingHeight: 300,
          privateBalance: new BigNumber(300),
        });
        expect(result.spendableBalance).toEqual(new BigNumber(400300));
        expect(result.balance).toEqual(new BigNumber(420300));
      });

      it("keeps the public fields of the newer public sync when the private sync resets provableApi", async () => {
        mockAccessProvableApi.mockRejectedValue(new AleoApiConfigurationResetError());

        const result = await applySync(startedFrom, afterPublicSync, SYNC_TYPE_SHIELDED);

        expect(result.aleoResources).toMatchObject({
          provableApi: null,
          transparentBalance: new BigNumber(400000),
          bondedBalance: new BigNumber(0),
          unbondingBalance: new BigNumber(20000),
          unbondingHeight: 300,
        });
      });
    });

    describe("when a private sync landed while a public sync was running", () => {
      const afterPrivateSync: AleoAccount = {
        ...startedFrom,
        aleoResources: {
          ...startedFrom.aleoResources!,
          privateBalance: new BigNumber(300),
          unspentPrivateRecords: [mockUnspentRecord1],
          lastPrivateSyncDate: newerSyncLandedAt,
        },
      };

      it("keeps the private fields of the newer private sync", async () => {
        const result = await applySync(startedFrom, afterPrivateSync, SYNC_TYPE_TRANSPARENT);

        expect(result.aleoResources).toMatchObject({
          privateBalance: new BigNumber(300),
          unspentPrivateRecords: [mockUnspentRecord1],
          lastPrivateSyncDate: newerSyncLandedAt,
          transparentBalance: new BigNumber(mockAccount.balance.toString()),
        });
        expect(result.spendableBalance).toEqual(mockAccount.balance.plus(300));
      });
    });

    describe("when nothing else lands during the sync", () => {
      beforeEach(() => {
        mockAccessProvableApi.mockResolvedValue(configuredProvableApi);
        mockGetPrivateBalance.mockResolvedValue({
          balance: new BigNumber(300),
          unspentRecords: [],
        });
      });

      it("advances both sync dates in a combined sync", async () => {
        const result = await applySync(
          startedFrom,
          startedFrom,
          SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED,
        );

        expect(result.lastSyncDate.getTime()).toBeGreaterThan(syncStartedAt.getTime());
        expect(result.aleoResources?.lastPrivateSyncDate?.getTime()).toBeGreaterThan(
          syncStartedAt.getTime(),
        );
        expect(result.aleoResources).toMatchObject({
          transparentBalance: new BigNumber(mockAccount.balance.toString()),
          privateBalance: new BigNumber(300),
        });
      });

      it("keeps the last private sync date when the private sync of a combined sync fails", async () => {
        mockGetPrivateBalance.mockRejectedValue(new Error("network error"));

        const result = await applySync(
          startedFrom,
          startedFrom,
          SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED,
        );

        expect(result.lastSyncDate.getTime()).toBeGreaterThan(syncStartedAt.getTime());
        expect(result.aleoResources).toMatchObject({
          transparentBalance: new BigNumber(mockAccount.balance.toString()),
          privateBalance: new BigNumber(100),
          lastPrivateSyncDate: syncStartedAt,
        });
      });

      it("keeps the last private sync date when the private sync of a combined sync resets provableApi", async () => {
        mockAccessProvableApi.mockRejectedValue(new AleoApiConfigurationResetError());

        const result = await applySync(
          startedFrom,
          startedFrom,
          SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED,
        );

        expect(result.lastSyncDate.getTime()).toBeGreaterThan(syncStartedAt.getTime());
        expect(result.aleoResources).toMatchObject({
          provableApi: null,
          transparentBalance: new BigNumber(mockAccount.balance.toString()),
          privateBalance: new BigNumber(100),
          lastPrivateSyncDate: syncStartedAt,
        });
      });
    });

    describe("when a sync date was saved while the clock ran ahead", () => {
      const aheadOfClock = new Date(Date.now() + 24 * 60 * 60 * 1000);

      beforeEach(() => {
        mockAccessProvableApi.mockResolvedValue(configuredProvableApi);
        mockGetPrivateBalance.mockResolvedValue({
          balance: new BigNumber(300),
          unspentRecords: [],
        });
      });

      it("applies the public sync", async () => {
        const account: AleoAccount = { ...startedFrom, lastSyncDate: aheadOfClock };

        const result = await applySync(account, account, SYNC_TYPE_TRANSPARENT);

        expect(result.lastSyncDate.getTime()).toBeLessThan(aheadOfClock.getTime());
        expect(result.aleoResources?.transparentBalance).toEqual(
          new BigNumber(mockAccount.balance.toString()),
        );
      });

      it("applies the private sync", async () => {
        const account: AleoAccount = {
          ...startedFrom,
          aleoResources: { ...startedFrom.aleoResources!, lastPrivateSyncDate: aheadOfClock },
        };

        const result = await applySync(account, account, SYNC_TYPE_SHIELDED);

        expect(result.aleoResources?.lastPrivateSyncDate?.getTime()).toBeLessThan(
          aheadOfClock.getTime(),
        );
        expect(result.aleoResources?.privateBalance).toEqual(new BigNumber(300));
      });

      it("keeps the public fields of a public sync that landed while the private sync was running", async () => {
        const account: AleoAccount = { ...startedFrom, lastSyncDate: aheadOfClock };
        const afterPublicSync: AleoAccount = {
          ...account,
          lastSyncDate: newerSyncLandedAt,
          aleoResources: { ...account.aleoResources!, transparentBalance: new BigNumber(400000) },
        };

        const result = await applySync(account, afterPublicSync, SYNC_TYPE_SHIELDED);

        expect(result.lastSyncDate).toEqual(newerSyncLandedAt);
        expect(result.aleoResources?.transparentBalance).toEqual(new BigNumber(400000));
      });

      it("keeps the private fields of a private sync that landed while the public sync was running", async () => {
        const account: AleoAccount = {
          ...startedFrom,
          aleoResources: { ...startedFrom.aleoResources!, lastPrivateSyncDate: aheadOfClock },
        };
        const afterPrivateSync: AleoAccount = {
          ...account,
          aleoResources: {
            ...account.aleoResources!,
            privateBalance: new BigNumber(300),
            lastPrivateSyncDate: newerSyncLandedAt,
          },
        };

        const result = await applySync(account, afterPrivateSync, SYNC_TYPE_TRANSPARENT);

        expect(result.aleoResources).toMatchObject({
          privateBalance: new BigNumber(300),
          lastPrivateSyncDate: newerSyncLandedAt,
        });
      });
    });
  });
});
