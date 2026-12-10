import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { DmkCompatTransport } from "@ledgerhq/live-dmk-shared";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import getAddress from "../../../../hw/getAddress";
import type { EnsureAppReadyInput } from "../types";
import { buildConnectAppDeviceActionInput } from "./buildConnectAppDAInput";

jest.mock("@ledgerhq/live-dmk-shared", () => ({
  DmkCompatTransport: jest.fn().mockImplementation(function (this: any, dmk, sessionId) {
    this.dmk = dmk;
    this.sessionId = sessionId;
  }),
}));

jest.mock("@domain/entity-currency-crypto", () => ({
  ...jest.requireActual("@domain/entity-currency-crypto"),
  getCryptoCurrencyById: jest.fn((id: string) => ({ id })),
}));

jest.mock("../../../../hw/getAddress", () => ({
  __esModule: true,
  default: jest.fn().mockResolvedValue({
    address: "0xderived",
  }),
}));

const mockDmkCompatTransport = jest.mocked(DmkCompatTransport);
const mockGetDeprecationConfig = jest.fn();
const mockGetMinVersion = jest.fn();
const mockGetCryptoCurrencyById = jest.mocked(getCryptoCurrencyById);
const mockGetAddress = jest.mocked(getAddress);

function makeInput(overrides: Partial<EnsureAppReadyInput> = {}): EnsureAppReadyInput {
  return {
    appName: "Ethereum",
    dependencies: ["1inch"],
    requireLatestFirmware: false,
    ...overrides,
  };
}

function makeDmk() {
  return {
    _unsafeBypassIntentQueue: jest.fn(),
  } as any;
}

describe("buildConnectAppDeviceActionInput", () => {
  afterEach(() => {
    jest.clearAllMocks();
    mockGetMinVersion.mockReturnValue(undefined);
    mockGetDeprecationConfig.mockReturnValue(undefined);
    mockGetAddress.mockResolvedValue({ address: "0xderived" } as any);
    mockGetCryptoCurrencyById.mockImplementation((id: string) => ({ id }) as any);
  });

  it("GIVEN app requirements WHEN building the input THEN missing applications are rejected", () => {
    // GIVEN
    const dmk = makeDmk();
    mockGetMinVersion.mockImplementation((appName, model) => {
      if (appName === "Ethereum" && model === DeviceModelId.NANO_X) return "1.2.3";
      if (appName === "1inch" && model === DeviceModelId.NANO_S) return "4.5.6";
      return undefined;
    });
    mockGetDeprecationConfig.mockReturnValue([{ deviceModelId: "nanoS" }] as any);

    // WHEN
    const result = buildConnectAppDeviceActionInput({
      dmk,
      sessionId: "session-1",
      ensureAppReadyInput: makeInput({
        requireLatestFirmware: true,
      }),
      getDeprecationConfig: mockGetDeprecationConfig,
      getMinVersion: mockGetMinVersion,
      unlockTimeout: 0,
    });

    // THEN
    expect(result).toMatchObject({
      application: {
        name: "Ethereum",
        constraints: [
          {
            minVersion: "1.2.3-0",
            applicableModels: [DeviceModelId.NANO_X],
          },
        ],
      },
      dependencies: [
        {
          name: "1inch",
          constraints: [
            {
              minVersion: "4.5.6-0",
              applicableModels: [DeviceModelId.NANO_S],
            },
          ],
        },
      ],
      requireLatestFirmware: true,
      allowMissingApplication: false,
      allowNonOnboardedDevice: false,
      requireSecureConnection: false,
      unlockTimeout: 0,
      deprecationConfig: [{ deviceModelId: "nanoS" }],
    });
    expect(result.requiredDerivation).toBeUndefined();
    expect(mockGetDeprecationConfig).toHaveBeenCalledWith("Ethereum", ["1inch"]);
  });

  it("forwards allowNonOnboardedDevice and requireSecureConnection when enabled", () => {
    const dmk = makeDmk();

    const result = buildConnectAppDeviceActionInput({
      dmk,
      sessionId: "session-1",
      ensureAppReadyInput: makeInput({
        appName: "BOLOS",
        dependencies: [],
        allowNonOnboardedDevice: true,
        requireSecureConnection: true,
      }),
      getDeprecationConfig: mockGetDeprecationConfig,
      getMinVersion: mockGetMinVersion,
      unlockTimeout: 0,
    });

    expect(result).toMatchObject({
      application: { name: "BOLOS" },
      dependencies: [],
      allowNonOnboardedDevice: true,
      requireSecureConnection: true,
    });
  });

  it("applies the flow's floor to the app it opens on every model, keeping a higher configured floor", () => {
    mockGetMinVersion.mockImplementation((appName, model) =>
      appName === "Ledger Sync" && model === DeviceModelId.STAX ? "1.4.0" : undefined,
    );

    const result = buildConnectAppDeviceActionInput({
      dmk: makeDmk(),
      sessionId: "session-1",
      ensureAppReadyInput: makeInput({ appName: "Ledger Sync", minVersion: "1.3.0" }),
      getDeprecationConfig: mockGetDeprecationConfig,
      getMinVersion: mockGetMinVersion,
      unlockTimeout: 0,
    });

    const floors = Object.fromEntries(
      result.application.constraints?.map(({ applicableModels, minVersion }) => [
        applicableModels?.[0],
        minVersion,
      ]) ?? [],
    );
    expect(floors[DeviceModelId.STAX]).toBe("1.4.0-0");
    expect(floors[DeviceModelId.NANO_X]).toBe("1.3.0-0");
    expect(Object.keys(floors)).toHaveLength(Object.values(DeviceModelId).length);
    expect(result.dependencies).toEqual([{ name: "1inch", constraints: [] }]);
  });

  it("raises a configured floor lower than the flow's own", () => {
    mockGetMinVersion.mockReturnValue("1.2.0");

    const result = buildConnectAppDeviceActionInput({
      dmk: makeDmk(),
      sessionId: "session-1",
      ensureAppReadyInput: makeInput({ appName: "Ledger Sync", minVersion: "1.3.0" }),
      getDeprecationConfig: mockGetDeprecationConfig,
      getMinVersion: mockGetMinVersion,
      unlockTimeout: 0,
    });

    expect(
      result.application.constraints?.every(({ minVersion }) => minVersion === "1.3.0-0"),
    ).toBe(true);
  });

  it.each([
    ["a prerelease floor at the same version", "1.3.0-rc2", "1.3.0-rc2"],
    ["the latest version", "latest", "latest"],
  ])("keeps a configured floor that names %s", (_, configured, expected) => {
    mockGetMinVersion.mockReturnValue(configured);

    const result = buildConnectAppDeviceActionInput({
      dmk: makeDmk(),
      sessionId: "session-1",
      ensureAppReadyInput: makeInput({ appName: "Ledger Sync", minVersion: "1.3.0" }),
      getDeprecationConfig: mockGetDeprecationConfig,
      getMinVersion: mockGetMinVersion,
      unlockTimeout: 0,
    });

    expect(result.application.constraints?.every(({ minVersion }) => minVersion === expected)).toBe(
      true,
    );
  });

  it.each(["1.3", "v1.3.0"])("refuses a flow floor %s the device kit cannot take", minVersion => {
    expect(() =>
      buildConnectAppDeviceActionInput({
        dmk: makeDmk(),
        sessionId: "session-1",
        ensureAppReadyInput: makeInput({ appName: "Ledger Sync", minVersion }),
        getDeprecationConfig: mockGetDeprecationConfig,
        getMinVersion: mockGetMinVersion,
        unlockTimeout: 0,
      }),
    ).toThrow("not a semver version");
  });

  it("builds a required derivation callback when derivation is requested", async () => {
    // GIVEN
    const dmk = makeDmk();
    const result = buildConnectAppDeviceActionInput({
      dmk,
      sessionId: "session-1",
      ensureAppReadyInput: makeInput({
        requiresDerivation: {
          currencyId: "ethereum",
          derivationMode: "ethM" as any,
          path: "44'/60'/0'/0/0",
          forceFormat: "eip55",
        },
      }),
      getDeprecationConfig: mockGetDeprecationConfig,
      getMinVersion: mockGetMinVersion,
      unlockTimeout: 0,
    });

    // WHEN / THEN
    await expect(result.requiredDerivation?.()).resolves.toBe("0xderived");
    expect(mockDmkCompatTransport).toHaveBeenCalledWith(dmk, "session-1");
    expect(dmk._unsafeBypassIntentQueue).toHaveBeenNthCalledWith(1, {
      bypass: true,
      sessionId: "session-1",
    });
    expect(dmk._unsafeBypassIntentQueue).toHaveBeenNthCalledWith(2, {
      bypass: false,
      sessionId: "session-1",
    });
    expect(mockGetCryptoCurrencyById).toHaveBeenCalledWith("ethereum");
    expect(mockGetAddress).toHaveBeenCalledWith(expect.anything(), {
      currency: { id: "ethereum" },
      derivationMode: "ethM",
      path: "44'/60'/0'/0/0",
      forceFormat: "eip55",
    });
  });

  it("restores the DMK intent queue bypass when derivation fails", async () => {
    // GIVEN
    const dmk = makeDmk();
    const error = new Error("derivation failed");
    mockGetAddress.mockRejectedValue(error);
    const result = buildConnectAppDeviceActionInput({
      dmk,
      sessionId: "session-1",
      ensureAppReadyInput: makeInput({
        requiresDerivation: {
          currencyId: "ethereum",
          derivationMode: "ethM" as any,
          path: "44'/60'/0'/0/0",
        },
      }),
      getDeprecationConfig: mockGetDeprecationConfig,
      getMinVersion: mockGetMinVersion,
      unlockTimeout: 0,
    });

    // WHEN / THEN
    await expect(result.requiredDerivation?.()).rejects.toBe(error);
    expect(dmk._unsafeBypassIntentQueue).toHaveBeenNthCalledWith(1, {
      bypass: true,
      sessionId: "session-1",
    });
    expect(dmk._unsafeBypassIntentQueue).toHaveBeenNthCalledWith(2, {
      bypass: false,
      sessionId: "session-1",
    });
  });
});
