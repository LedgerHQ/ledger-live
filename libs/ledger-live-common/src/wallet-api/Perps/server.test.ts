import { from } from "rxjs";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import calService, { convertCertificateToDeviceData } from "@ledgerhq/ledger-cal-service";
import { DmkSignerHyperliquid } from "@ledgerhq/live-signer-hyperliquid";
import { UserRefusedOnDevice } from "@ledgerhq/ledger-wallet-framework/errors";
import {
  handlers,
  type PerpsDepositParams,
  type PerpsDepositResult,
  type PerpsSignParams,
  type PerpsSignResult,
  type PerpsWithdrawParams,
  type PerpsWithdrawResult,
} from "./server";
import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import type { PerpsMigrationParams, PerpsMigrationResult } from "./migration";
import { getMainAccount, getParentAccount } from "../../account";
import { withDevice } from "../../hw/deviceAccess";
import { isDmkTransport } from "../../hw/dmkUtils";
import { getAccountIdFromWalletAccountId } from "../converters";
import { createFixtureAccount } from "../../mock/fixtures/cryptoCurrencies";

jest.mock("@ledgerhq/wallet-api-server", () => ({
  customWrapper: jest.fn(handler => handler),
}));

jest.mock("@ledgerhq/wallet-api-core", () => ({
  ...jest.requireActual("@ledgerhq/wallet-api-core"),
  createAccountNotFound: jest.fn(id => ({ code: "AccountNotFound", id })),
  createUnknownError: jest.fn(opts => ({ code: "UnknownError", ...opts })),
  ServerError: class ServerError extends Error {
    constructor(public error: unknown) {
      super("ServerError");
    }
  },
}));

jest.mock("@ledgerhq/ledger-cal-service", () => ({
  __esModule: true,
  default: { getCertificate: jest.fn() },
  convertCertificateToDeviceData: jest.fn(),
}));

jest.mock("@ledgerhq/live-signer-hyperliquid", () => ({
  DmkSignerHyperliquid: jest.fn(),
  SignActionsAbortedError: class SignActionsAbortedError extends Error {
    override name = "SignActionsAbortedError";
  },
}));

jest.mock("../converters", () => ({
  getAccountIdFromWalletAccountId: jest.fn(),
  getWalletApiIdFromAccountId: jest.fn((id: string) => `wallet:${id}`),
}));

jest.mock("../../account", () => ({
  getMainAccount: jest.fn(),
  getParentAccount: jest.fn(),
  getAccountCurrency: jest.fn(
    (account: { type: string; currency?: { id: string }; token?: { id: string } }) =>
      account.type === "TokenAccount" ? account.token : account.currency,
  ),
}));

jest.mock("../../hw/deviceAccess", () => ({
  withDevice: jest.fn(),
}));

jest.mock("../../hw/dmkUtils", () => ({
  isDmkTransport: jest.fn(),
}));

// ─── Fixtures ────────────────────────────────────────────────────────────────

const mockAccount = createFixtureAccount("abcd");
const ACCOUNT_ID = mockAccount.id;
const WALLET_ACCOUNT_ID = `wallet:${ACCOUNT_ID}`;
const DERIVATION_PATH = mockAccount.freshAddressPath;
const DEVICE_ID = "mock-device-id";

const baseHyperCoreAccount = createFixtureAccount("hc");
const mockHyperCoreAccount = {
  ...baseHyperCoreAccount,
  id: "js:2:hypercore:0x0hc:",
  currency: {
    ...baseHyperCoreAccount.currency,
    id: "hypercore",
    units: [{ name: "USDC", code: "USDC", magnitude: 6 }],
  },
  // accountValue − usedMargin, in USDC atomic units.
  spendableBalance: new BigNumber("1000500000"),
};
const HYPERCORE_WALLET_ACCOUNT_ID = `wallet:${mockHyperCoreAccount.id}`;

const mockCertificate = { descriptor: "aabbcc", signature: "ddeeff" };
const mockDeviceData = new Uint8Array([0xaa, 0xbb, 0xcc, 0x15, 0x03, 0xdd, 0xee, 0xff]);

const mockDevice = { modelId: "stax", deviceId: DEVICE_ID, deviceName: undefined };

const baseParams = {
  accountId: WALLET_ACCOUNT_ID,
  metadataWithSignature: "0102030405",
  actions: [{ action: { type: "cancel" as const, cancels: [{ a: 1, o: 42 }] }, nonce: 1 }],
};

// ─── Tests ───────────────────────────────────────────────────────────────────

describe("Perps handlers", () => {
  type MockedHandlers = {
    "custom.perps.signActions": (params?: PerpsSignParams) => Promise<PerpsSignResult>;
    "custom.perps.deposit": (params?: PerpsDepositParams) => Promise<PerpsDepositResult>;
    "custom.perps.withdraw": (params?: unknown) => Promise<PerpsWithdrawResult>;
    "custom.perps.migrateAccount": (params?: PerpsMigrationParams) => Promise<PerpsMigrationResult>;
  };

  let mockSignActions: jest.Mock;
  let mockUiSigningExecute: jest.Mock;
  let mockUiDepositExecute: jest.Mock;
  let mockUiWithdrawExecute: jest.Mock;
  let mockUiMigrationExecute: jest.Mock;
  let serverHandlers: MockedHandlers;

  beforeEach(() => {
    jest.clearAllMocks();

    // Converters
    jest.mocked(getAccountIdFromWalletAccountId).mockReturnValue(ACCOUNT_ID);

    // Coin-framework
    jest.mocked(getParentAccount).mockReturnValue(mockAccount);
    jest.mocked(getMainAccount).mockReturnValue(mockAccount as never);

    // CAL service
    jest.mocked(calService.getCertificate).mockResolvedValue(mockCertificate);
    jest.mocked(convertCertificateToDeviceData).mockReturnValue(mockDeviceData);

    // DMK signer
    mockSignActions = jest.fn();
    jest
      .mocked(DmkSignerHyperliquid)
      .mockImplementation(() => ({ signActions: mockSignActions }) as never);

    // deviceAccess + dmkUtils
    jest.mocked(isDmkTransport).mockReturnValue(true);
    jest
      .mocked(withDevice)
      .mockReturnValue(job => from(job({ dmk: {}, sessionId: "session-1" } as never)));

    // UI hook — simulates the modal calling signFactory(device) then onSuccess/onError
    mockUiSigningExecute = jest
      .fn()
      .mockImplementation(async ({ signFactory, onSuccess, onError }) => {
        try {
          const result = await signFactory(mockDevice);
          onSuccess(result);
        } catch (err) {
          onError(err);
        }
      });

    mockUiDepositExecute = jest.fn();
    mockUiWithdrawExecute = jest.fn();
    mockUiMigrationExecute = jest.fn();

    serverHandlers = handlers({
      accounts: [mockAccount, mockHyperCoreAccount],
      uiHooks: {
        "signing.execute": mockUiSigningExecute,
        "deposit.execute": mockUiDepositExecute,
        "withdraw.execute": mockUiWithdrawExecute,
        "migration.execute": mockUiMigrationExecute,
      },
    }) as unknown as MockedHandlers;
  });

  describe("custom.perps.signActions", () => {
    it("should return signatures on success", async () => {
      // GIVEN
      const expectedSignatures = [{ r: "0xr", s: "0xs", v: 27 }];
      mockSignActions.mockResolvedValue(expectedSignatures);

      // WHEN
      const result = await serverHandlers["custom.perps.signActions"](baseParams);

      // THEN
      expect(result).toEqual({ signatures: expectedSignatures });
    });

    it("should call calService.getCertificate with the device modelId", async () => {
      // GIVEN
      mockSignActions.mockResolvedValue([]);

      // WHEN
      await serverHandlers["custom.perps.signActions"](baseParams);

      // THEN
      expect(calService.getCertificate).toHaveBeenCalledWith(mockDevice.modelId, "perps_data");
    });

    it("should call signActions with the correct parameters", async () => {
      // GIVEN
      mockSignActions.mockResolvedValue([]);

      // WHEN
      await serverHandlers["custom.perps.signActions"](baseParams);

      // THEN
      expect(mockSignActions).toHaveBeenCalledWith(
        DERIVATION_PATH,
        mockDeviceData,
        new Uint8Array(Buffer.from(baseParams.metadataWithSignature, "hex")),
        [{ type: "cancel", cancels: [{ a: 1, o: 42 }], nonce: 1 }],
        undefined,
      );
    });

    it("should throw a ServerError when params is undefined", async () => {
      // WHEN & THEN
      await expect(serverHandlers["custom.perps.signActions"](undefined)).rejects.toThrow(
        "ServerError",
      );
    });

    it("should throw a ServerError when account is not found", async () => {
      // GIVEN
      jest.mocked(getAccountIdFromWalletAccountId).mockReturnValue("unknown-id");

      // WHEN & THEN
      await expect(serverHandlers["custom.perps.signActions"](baseParams)).rejects.toThrow(
        "ServerError",
      );
    });

    it("should throw a ServerError when the derivation path is missing", async () => {
      // GIVEN
      jest
        .mocked(getMainAccount)
        .mockReturnValue({ ...mockAccount, freshAddressPath: "" } as never);

      // WHEN & THEN
      await expect(serverHandlers["custom.perps.signActions"](baseParams)).rejects.toThrow(
        "ServerError",
      );
    });

    it("should reject when the user cancels signing", async () => {
      // GIVEN
      mockUiSigningExecute.mockImplementation(({ onCancel }) => onCancel());

      // WHEN & THEN
      await expect(serverHandlers["custom.perps.signActions"](baseParams)).rejects.toBeInstanceOf(
        UserRefusedOnDevice,
      );
    });

    it("should throw when the transport is not a DMK transport", async () => {
      // GIVEN
      jest.mocked(isDmkTransport).mockReturnValue(false);

      // WHEN & THEN
      await expect(serverHandlers["custom.perps.signActions"](baseParams)).rejects.toThrow(
        "Not DMK transport",
      );
    });

    describe("signOnSession", () => {
      const session = {
        dmk: {},
        sessionId: "die-session",
        connectedDevice: { modelId: DeviceModelId.FLEX },
      };
      let controller: AbortController;

      beforeEach(() => {
        controller = new AbortController();
        mockUiSigningExecute.mockImplementation(async ({ signOnSession, onSuccess, onError }) => {
          try {
            onSuccess(await signOnSession(session, controller.signal));
          } catch (err) {
            onError(err);
          }
        });
      });

      it("should return signatures without opening a device", async () => {
        // GIVEN
        const expectedSignatures = [{ r: "0xr", s: "0xs", v: 27 }];
        mockSignActions.mockResolvedValue(expectedSignatures);

        // WHEN
        const result = await serverHandlers["custom.perps.signActions"](baseParams);

        // THEN
        expect(result).toEqual({ signatures: expectedSignatures });
        expect(withDevice).not.toHaveBeenCalled();
        expect(DmkSignerHyperliquid).toHaveBeenCalledWith(session.dmk, "die-session");
      });

      it("should fetch the certificate for the session's device model", async () => {
        // GIVEN
        mockSignActions.mockResolvedValue([]);

        // WHEN
        await serverHandlers["custom.perps.signActions"](baseParams);

        // THEN
        expect(calService.getCertificate).toHaveBeenCalledWith("europa", "perps_data");
      });

      it("should sign without opening the app again", async () => {
        // GIVEN
        mockSignActions.mockResolvedValue([]);

        // WHEN
        await serverHandlers["custom.perps.signActions"](baseParams);

        // THEN
        expect(mockSignActions).toHaveBeenCalledWith(
          DERIVATION_PATH,
          mockDeviceData,
          new Uint8Array(Buffer.from(baseParams.metadataWithSignature, "hex")),
          [{ type: "cancel", cancels: [{ a: 1, o: 42 }], nonce: 1 }],
          { skipOpenApp: true, signal: controller.signal },
        );
      });

      it("should not start signing when aborted while the certificate is fetched", async () => {
        // GIVEN
        jest.mocked(calService.getCertificate).mockImplementation(async () => {
          controller.abort();
          return mockCertificate;
        });

        // WHEN & THEN
        await expect(serverHandlers["custom.perps.signActions"](baseParams)).rejects.toMatchObject({
          name: "SignActionsAbortedError",
        });
        expect(mockSignActions).not.toHaveBeenCalled();
      });

      it("should reject with the signer's error", async () => {
        // GIVEN
        const refusal = new UserRefusedOnDevice();
        mockSignActions.mockRejectedValue(refusal);

        // WHEN & THEN
        await expect(serverHandlers["custom.perps.signActions"](baseParams)).rejects.toBe(refusal);
      });
    });
  });

  describe("custom.perps.deposit", () => {
    const depositParams: PerpsDepositParams = {
      receiverAccountId: HYPERCORE_WALLET_ACCOUNT_ID,
    };

    beforeEach(() => {
      jest
        .mocked(getAccountIdFromWalletAccountId)
        .mockImplementation(id =>
          id === HYPERCORE_WALLET_ACCOUNT_ID ? mockHyperCoreAccount.id : ACCOUNT_ID,
        );
    });

    it("should call deposit.execute with the resolved receiver account", async () => {
      await serverHandlers["custom.perps.deposit"](depositParams);

      expect(mockUiDepositExecute).toHaveBeenCalledWith({ receiverAccount: mockHyperCoreAccount });
    });

    it("should refuse a receiver that is not a main HyperCore account, before the UI opens", async () => {
      await expect(
        serverHandlers["custom.perps.deposit"]({ receiverAccountId: WALLET_ACCOUNT_ID }),
      ).rejects.toThrow("ServerError");
      expect(mockUiDepositExecute).not.toHaveBeenCalled();
    });

    it("should resolve with the outcome the deposit flow settles with", async () => {
      mockUiDepositExecute.mockResolvedValue({ swapId: "swap-1" });

      const result = await serverHandlers["custom.perps.deposit"](depositParams);

      expect(result).toEqual({ swapId: "swap-1" });
    });

    it("should forward the client's rejection as is", async () => {
      const refusal = new UserRefusedOnDevice();
      mockUiDepositExecute.mockRejectedValue(refusal);
      jest.spyOn(console, "warn").mockImplementation(() => {});

      await expect(serverHandlers["custom.perps.deposit"](depositParams)).rejects.toBe(refusal);
    });

    it("should resolve immediately when the client hook does not report an outcome", async () => {
      mockUiDepositExecute.mockReturnValue(undefined);

      const result = await serverHandlers["custom.perps.deposit"](depositParams);

      expect(result).toEqual({});
    });

    it("should throw a ServerError when params are undefined", async () => {
      await expect(serverHandlers["custom.perps.deposit"]()).rejects.toThrow("ServerError");
      expect(mockUiDepositExecute).not.toHaveBeenCalled();
    });

    it("should throw a ServerError when the client does not implement the deposit hook", async () => {
      const handlersWithoutDeposit = handlers({
        accounts: [mockAccount, mockHyperCoreAccount],
        uiHooks: { "signing.execute": mockUiSigningExecute },
      }) as unknown as MockedHandlers;

      await expect(handlersWithoutDeposit["custom.perps.deposit"](depositParams)).rejects.toThrow(
        "ServerError",
      );
    });

    it("should throw a ServerError when the receiver account is not found", async () => {
      jest
        .mocked(getAccountIdFromWalletAccountId)
        .mockImplementation(id => (id === "wallet:unknown" ? "unknown-id" : ACCOUNT_ID));

      await expect(
        serverHandlers["custom.perps.deposit"]({ receiverAccountId: "wallet:unknown" }),
      ).rejects.toThrow("ServerError");
      expect(mockUiDepositExecute).not.toHaveBeenCalled();
    });
  });
  describe("custom.perps.withdraw", () => {
    const withdrawParams: PerpsWithdrawParams = {
      sourceAccountId: HYPERCORE_WALLET_ACCOUNT_ID,
    };

    beforeEach(() => {
      jest
        .mocked(getAccountIdFromWalletAccountId)
        .mockImplementation(id =>
          id === HYPERCORE_WALLET_ACCOUNT_ID ? mockHyperCoreAccount.id : ACCOUNT_ID,
        );
    });

    it("should hand only the source account to withdraw.execute", async () => {
      await serverHandlers["custom.perps.withdraw"](withdrawParams);

      expect(mockUiWithdrawExecute).toHaveBeenCalledWith({ sourceAccount: mockHyperCoreAccount });
    });

    it("should resolve with the outcome the withdraw flow settles with", async () => {
      mockUiWithdrawExecute.mockResolvedValue({ swapId: "swap-1", amountTo: "0.3" });

      const result = await serverHandlers["custom.perps.withdraw"](withdrawParams);

      expect(result).toEqual({ swapId: "swap-1", amountTo: "0.3" });
    });

    it("should resolve with an empty outcome when the client hook reports none", async () => {
      mockUiWithdrawExecute.mockReturnValue(undefined);

      await expect(serverHandlers["custom.perps.withdraw"](withdrawParams)).resolves.toEqual({});
    });

    it("should forward the client's rejection as is", async () => {
      const refusal = new UserRefusedOnDevice();
      mockUiWithdrawExecute.mockRejectedValue(refusal);
      jest.spyOn(console, "warn").mockImplementation(() => {});

      await expect(serverHandlers["custom.perps.withdraw"](withdrawParams)).rejects.toBe(refusal);
    });

    it.each([
      ["undefined params", undefined],
      ["a missing source account", {}],
      ["an empty source account id", { sourceAccountId: "" }],
    ])("should throw a ServerError for %s", async (_, params) => {
      await expect(serverHandlers["custom.perps.withdraw"](params)).rejects.toThrow("ServerError");
      expect(mockUiWithdrawExecute).not.toHaveBeenCalled();
    });

    it("should report the source account as not found when it is not in the wallet", async () => {
      jest
        .mocked(getAccountIdFromWalletAccountId)
        .mockImplementation(id => (id === "wallet:unknown" ? "unknown-id" : ACCOUNT_ID));

      await expect(
        serverHandlers["custom.perps.withdraw"]({
          ...withdrawParams,
          sourceAccountId: "wallet:unknown",
        }),
      ).rejects.toMatchObject({ error: { code: "AccountNotFound", id: "wallet:unknown" } });
      expect(mockUiWithdrawExecute).not.toHaveBeenCalled();
    });

    it("should throw a ServerError when the source is not a HyperCore account", async () => {
      await expect(
        serverHandlers["custom.perps.withdraw"]({
          ...withdrawParams,
          sourceAccountId: WALLET_ACCOUNT_ID,
        }),
      ).rejects.toThrow("ServerError");
      expect(mockUiWithdrawExecute).not.toHaveBeenCalled();
    });

    it("should report the method as not implemented when the client has no withdraw hook", async () => {
      const handlersWithoutWithdraw = handlers({
        accounts: [mockAccount, mockHyperCoreAccount],
        uiHooks: { "signing.execute": mockUiSigningExecute },
      }) as unknown as MockedHandlers;

      await expect(
        handlersWithoutWithdraw["custom.perps.withdraw"](withdrawParams),
      ).rejects.toMatchObject({
        error: expect.objectContaining({ code: "NOT_IMPLEMENTED_BY_WALLET" }),
      });
    });
  });

  describe("custom.perps.migrateAccount", () => {
    const hypercoreCurrency = getCryptoCurrencyById("hypercore");
    const legacyAccount = {
      ...createFixtureAccount("legacy", getCryptoCurrencyById("arbitrum")),
      freshAddress: "0x0BA1876bEeF0f340f96B7aC540744c74281efb17",
    };
    const newAccount = {
      ...createFixtureAccount("hc-new", hypercoreCurrency),
      freshAddress: legacyAccount.freshAddress,
    };
    const otherNewAccount = {
      ...createFixtureAccount("hc-other", hypercoreCurrency),
      freshAddress: "0xFbac539F06a8B4c74f0a487AFb30d05D9D209eB2",
    };
    const migrationParams: PerpsMigrationParams = { legacyAccountId: `wallet:${legacyAccount.id}` };

    const buildHandlers = (accounts: Account[], track?: jest.Mock) => {
      jest
        .mocked(getAccountIdFromWalletAccountId)
        .mockImplementation(id => id.replace("wallet:", ""));
      return handlers({
        accounts,
        uiHooks: {
          "signing.execute": mockUiSigningExecute,
          "migration.execute": mockUiMigrationExecute,
        },
        track,
      }) as unknown as MockedHandlers;
    };

    describe("tracking", () => {
      const baseProperties = { flow: "perps", flowInitiatedFrom: "Perps", currency: "hypercore" };

      it("sends one requested event with alreadyMigrated when the account already exists", async () => {
        const track = jest.fn();
        const migrationHandlers = buildHandlers([legacyAccount, newAccount], track);

        await migrationHandlers["custom.perps.migrateAccount"](migrationParams);

        expect(track.mock.calls).toEqual([
          ["perps_migration_requested", { ...baseProperties, alreadyMigrated: true }],
        ]);
      });

      it("sends requested, then account_added, when the flow adds the account", async () => {
        const track = jest.fn();
        mockUiMigrationExecute.mockResolvedValue([newAccount]);
        const migrationHandlers = buildHandlers([legacyAccount], track);

        await migrationHandlers["custom.perps.migrateAccount"](migrationParams);

        expect(track.mock.calls).toEqual([
          ["perps_migration_requested", { ...baseProperties, alreadyMigrated: false }],
          ["perps_migration_account_added", baseProperties],
        ]);
      });

      it("sends abandoned when the user leaves the add account flow", async () => {
        const track = jest.fn();
        mockUiMigrationExecute.mockRejectedValue(new UserRefusedOnDevice());
        jest.spyOn(console, "warn").mockImplementation(() => {});
        const migrationHandlers = buildHandlers([legacyAccount], track);

        await expect(
          migrationHandlers["custom.perps.migrateAccount"](migrationParams),
        ).rejects.toBeInstanceOf(UserRefusedOnDevice);

        expect(track.mock.calls.map(([event]) => event)).toEqual([
          "perps_migration_requested",
          "perps_migration_abandoned",
        ]);
      });

      it("sends failed with a device category when the device disconnects", async () => {
        const track = jest.fn();
        const disconnected = new Error("device disconnected");
        disconnected.name = "DisconnectedDevice";
        mockUiMigrationExecute.mockRejectedValue(disconnected);
        jest.spyOn(console, "warn").mockImplementation(() => {});
        const migrationHandlers = buildHandlers([legacyAccount], track);

        await expect(
          migrationHandlers["custom.perps.migrateAccount"](migrationParams),
        ).rejects.toBe(disconnected);

        expect(track).toHaveBeenLastCalledWith("perps_migration_failed", {
          ...baseProperties,
          errorCode: "DisconnectedDevice",
          errorCategory: "device",
        });
      });

      it("sends failed when no account at the legacy address was added", async () => {
        const track = jest.fn();
        mockUiMigrationExecute.mockResolvedValue([otherNewAccount]);
        const migrationHandlers = buildHandlers([legacyAccount], track);

        await expect(
          migrationHandlers["custom.perps.migrateAccount"](migrationParams),
        ).rejects.toThrow("ServerError");

        expect(track).toHaveBeenLastCalledWith("perps_migration_failed", {
          ...baseProperties,
          errorCode: "NoAccountAtLegacyAddress",
          errorCategory: "validation",
        });
      });

      it.each([
        ["no params", undefined, "MissingParams"],
        [
          "an unknown legacy account",
          { legacyAccountId: "wallet:unknown" },
          "LegacyAccountNotFound",
        ],
        [
          "an account that is not a legacy Arbitrum account",
          { legacyAccountId: `wallet:${newAccount.id}` },
          "InvalidLegacyAccount",
        ],
      ])(
        "sends requested, then failed with a validation code, for %s",
        async (_, params, errorCode) => {
          const track = jest.fn();
          const migrationHandlers = buildHandlers([legacyAccount, newAccount], track);

          await expect(migrationHandlers["custom.perps.migrateAccount"](params)).rejects.toThrow();

          expect(track.mock.calls).toEqual([
            ["perps_migration_requested", { ...baseProperties, alreadyMigrated: false }],
            [
              "perps_migration_failed",
              { ...baseProperties, errorCode, errorCategory: "validation" },
            ],
          ]);
        },
      );

      it("sends failed with a validation code when the client cannot migrate", async () => {
        const track = jest.fn();
        const migrationHandlers = handlers({
          accounts: [legacyAccount],
          uiHooks: { "signing.execute": mockUiSigningExecute },
          track,
        }) as unknown as MockedHandlers;

        await expect(
          migrationHandlers["custom.perps.migrateAccount"](migrationParams),
        ).rejects.toThrow("ServerError");

        expect(track).toHaveBeenLastCalledWith("perps_migration_failed", {
          ...baseProperties,
          errorCode: "MigrationNotSupported",
          errorCategory: "validation",
        });
      });

      it("never sends an error name that carries free text, an account id or an address", async () => {
        const track = jest.fn();
        const failure = new Error("boom");
        failure.name = `Failed for ${legacyAccount.freshAddress}`;
        mockUiMigrationExecute.mockRejectedValue(failure);
        jest.spyOn(console, "warn").mockImplementation(() => {});
        const migrationHandlers = buildHandlers([legacyAccount], track);

        await expect(
          migrationHandlers["custom.perps.migrateAccount"](migrationParams),
        ).rejects.toBe(failure);

        expect(track).toHaveBeenLastCalledWith("perps_migration_failed", {
          ...baseProperties,
          errorCode: "unknown",
          errorCategory: "unknown",
        });
        const sent = JSON.stringify(track.mock.calls).toLowerCase();
        expect(sent).not.toContain(legacyAccount.freshAddress.toLowerCase());
        expect(sent).not.toContain(legacyAccount.id.toLowerCase());
      });
    });

    it("returns the Hyperliquid account at the legacy address without opening the flow", async () => {
      const migrationHandlers = buildHandlers([legacyAccount, otherNewAccount, newAccount]);

      const result = await migrationHandlers["custom.perps.migrateAccount"](migrationParams);

      expect(result).toEqual({
        accounts: [{ accountId: `wallet:${newAccount.id}`, created: false }],
      });
      expect(mockUiMigrationExecute).not.toHaveBeenCalled();
    });

    it("matches the legacy address whatever its case", async () => {
      const lowercase = { ...newAccount, freshAddress: legacyAccount.freshAddress.toLowerCase() };
      const migrationHandlers = buildHandlers([legacyAccount, lowercase]);

      const result = await migrationHandlers["custom.perps.migrateAccount"](migrationParams);

      expect(result.accounts).toEqual([{ accountId: `wallet:${lowercase.id}`, created: false }]);
    });

    it("opens the add account flow when no Hyperliquid account is at the legacy address", async () => {
      mockUiMigrationExecute.mockResolvedValue([newAccount]);
      const migrationHandlers = buildHandlers([legacyAccount, otherNewAccount]);

      const result = await migrationHandlers["custom.perps.migrateAccount"](migrationParams);

      expect(mockUiMigrationExecute).toHaveBeenCalledWith();
      expect(result).toEqual({
        accounts: [{ accountId: `wallet:${newAccount.id}`, created: true }],
      });
    });

    it("returns only the added account at the legacy address", async () => {
      mockUiMigrationExecute.mockResolvedValue([otherNewAccount, newAccount]);
      const migrationHandlers = buildHandlers([legacyAccount]);

      const result = await migrationHandlers["custom.perps.migrateAccount"](migrationParams);

      expect(result.accounts).toEqual([{ accountId: `wallet:${newAccount.id}`, created: true }]);
    });

    it("rejects added accounts at another address", async () => {
      mockUiMigrationExecute.mockResolvedValue([otherNewAccount]);
      const migrationHandlers = buildHandlers([legacyAccount]);

      await expect(
        migrationHandlers["custom.perps.migrateAccount"](migrationParams),
      ).rejects.toThrow("ServerError");
    });

    it("forwards a cancellation as is", async () => {
      const refusal = new UserRefusedOnDevice();
      mockUiMigrationExecute.mockRejectedValue(refusal);
      jest.spyOn(console, "warn").mockImplementation(() => {});
      const migrationHandlers = buildHandlers([legacyAccount]);

      await expect(migrationHandlers["custom.perps.migrateAccount"](migrationParams)).rejects.toBe(
        refusal,
      );
    });

    it("forwards an add account failure as is", async () => {
      const failure = new Error("add account failed");
      mockUiMigrationExecute.mockRejectedValue(failure);
      jest.spyOn(console, "warn").mockImplementation(() => {});
      const migrationHandlers = buildHandlers([legacyAccount]);

      await expect(migrationHandlers["custom.perps.migrateAccount"](migrationParams)).rejects.toBe(
        failure,
      );
    });

    it("can be retried from the start after a device disconnection", async () => {
      mockUiMigrationExecute
        .mockRejectedValueOnce(new Error("device disconnected"))
        .mockResolvedValueOnce([newAccount]);
      jest.spyOn(console, "warn").mockImplementation(() => {});
      const migrationHandlers = buildHandlers([legacyAccount]);

      await expect(
        migrationHandlers["custom.perps.migrateAccount"](migrationParams),
      ).rejects.toThrow("device disconnected");
      const result = await migrationHandlers["custom.perps.migrateAccount"](migrationParams);

      expect(result.accounts).toHaveLength(1);
      expect(mockUiMigrationExecute).toHaveBeenCalledTimes(2);
    });

    it("throws a ServerError when params are undefined", async () => {
      const migrationHandlers = buildHandlers([legacyAccount]);

      await expect(migrationHandlers["custom.perps.migrateAccount"]()).rejects.toThrow(
        "ServerError",
      );
      expect(mockUiMigrationExecute).not.toHaveBeenCalled();
    });

    it("throws a ServerError when the client does not implement the migration hook", async () => {
      const handlersWithoutMigration = handlers({
        accounts: [legacyAccount],
        uiHooks: { "signing.execute": mockUiSigningExecute },
      }) as unknown as MockedHandlers;

      await expect(
        handlersWithoutMigration["custom.perps.migrateAccount"](migrationParams),
      ).rejects.toThrow("ServerError");
    });

    it("throws a ServerError when the legacy account is not on Arbitrum", async () => {
      const ethereumAccount = createFixtureAccount("legacy-eth", getCryptoCurrencyById("ethereum"));
      const migrationHandlers = buildHandlers([ethereumAccount]);

      await expect(
        migrationHandlers["custom.perps.migrateAccount"]({
          legacyAccountId: `wallet:${ethereumAccount.id}`,
        }),
      ).rejects.toThrow("ServerError");
      expect(mockUiMigrationExecute).not.toHaveBeenCalled();
    });

    it("throws a ServerError when the legacy account is not found", async () => {
      const migrationHandlers = buildHandlers([]);

      await expect(
        migrationHandlers["custom.perps.migrateAccount"](migrationParams),
      ).rejects.toThrow("ServerError");
      expect(mockUiMigrationExecute).not.toHaveBeenCalled();
    });
  });
});
