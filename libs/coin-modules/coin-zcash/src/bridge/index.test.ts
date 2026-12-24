/**
 * The Zcash-specific hooks the host apps reach for by name: the UFVK export
 * flow calls `getFullViewingKey` on the bridge, and the flows that price a
 * transaction before a recipient exists call `getEstimationRecipient` (whose
 * live-common default throws).
 */
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import BigNumber from "bignumber.js";
import { makeScanAccounts, makeSync } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { createBridges } from "./index";
import {
  ZCASH_ESTIMATION_RECIPIENT,
  ZCASH_SHIELDED_SPENDABILITY_DELAY_BLOCKS,
  zainoEndpoint,
} from "../constants";
import type { SignerContext } from "../types/signer";
import type { ZcashAccount } from "../types/bridge";
import { firstValueFrom, of } from "rxjs";
import { DeviceModelId } from "@ledgerhq/devices";
import type { SignOperationEvent } from "@ledgerhq/types-live";
import { ZcashShieldedNotSupportedOnDevice } from "../types/errors";
import { buildSignOperation } from "./signOperation";
import { buildLegacySignOperation, buildPreparedLegacySignOperation } from "../legacy";
import { getZCashClient } from "../logic/engineClient";
import { testContext } from "../test/coinConfig";
import { birthdayTimestamp } from "../logic/birthday";

jest.mock("../logic/engineClient", () => ({ getZCashClient: jest.fn() }));

// Each builder returns its own marker function, so a test can tell which one served the call.
const shieldedSign = jest.fn(() => of({ type: "shielded" } as unknown as SignOperationEvent));
const legacySign = jest.fn(() => of({ type: "legacy" } as unknown as SignOperationEvent));
const nanoSSign = jest.fn(() => of({ type: "nanoS" } as unknown as SignOperationEvent));
const shieldedPrepare = jest.fn();
const legacyPrepare = jest.fn();
const shieldedStatus = jest.fn();
const legacyStatus = jest.fn();
const shieldedEstimate = jest.fn();
const legacyEstimate = jest.fn();
const shieldedBroadcast = jest.fn();
const legacyBroadcast = jest.fn();
jest.mock("./signOperation", () => ({ buildSignOperation: jest.fn(() => shieldedSign) }));
jest.mock("./prepareTransaction", () => ({
  buildPrepareTransaction: jest.fn(() => shieldedPrepare),
}));
jest.mock("./getTransactionStatus", () => ({
  buildGetTransactionStatus: jest.fn(() => shieldedStatus),
}));
jest.mock("./estimateMaxSpendable", () => ({
  buildEstimateMaxSpendable: jest.fn(() => shieldedEstimate),
}));
jest.mock("./broadcast", () => ({ buildBroadcast: jest.fn(() => shieldedBroadcast) }));
jest.mock("../legacy", () => ({
  ...jest.requireActual("../legacy"),
  buildLegacySignOperation: jest.fn(() => legacySign),
  buildPreparedLegacySignOperation: jest.fn(() => nanoSSign),
  buildLegacyPrepareTransaction: jest.fn(() => legacyPrepare),
  buildLegacyGetTransactionStatus: jest.fn(() => legacyStatus),
  buildLegacyEstimateMaxSpendable: jest.fn(() => legacyEstimate),
  buildLegacyBroadcast: jest.fn(() => legacyBroadcast),
}));
jest.mock("@ledgerhq/ledger-wallet-framework/bridge/jsHelpers", () => ({
  ...jest.requireActual("@ledgerhq/ledger-wallet-framework/bridge/jsHelpers"),
  makeSync: jest.fn(() => jest.fn()),
  makeScanAccounts: jest.fn(() => jest.fn()),
}));
const mockedGetZCashClient = jest.mocked(getZCashClient);

const currency = getCryptoCurrencyById("zcash");

const account = {
  currency,
  freshAddressPath: "44'/133'/0'/0/4",
} as unknown as ZcashAccount;

function makeSignerContext(getFullViewingKey: jest.Mock): SignerContext {
  return jest.fn(async (_deviceId, fn) => fn({ getFullViewingKey })) as unknown as SignerContext;
}

describe("createBridges", () => {
  it("exposes getFullViewingKey, defaulting the path to the account's fresh address path", async () => {
    const getFullViewingKey = jest.fn().mockResolvedValue({ viewKey: "uview1test" });
    const { accountBridge } = createBridges(makeSignerContext(getFullViewingKey), testContext);

    await expect(
      accountBridge.getFullViewingKey(account, { deviceId: "device-1" }),
    ).resolves.toEqual({ viewKey: "uview1test", path: "44'/133'/0'/0/4" });
    expect(getFullViewingKey).toHaveBeenCalledWith("44'/133'/0'/0/4");
  });

  it("honours an explicit path", async () => {
    const getFullViewingKey = jest.fn().mockResolvedValue({ viewKey: "uview1other" });
    const { accountBridge } = createBridges(makeSignerContext(getFullViewingKey), testContext);

    await accountBridge.getFullViewingKey(account, { deviceId: "device-1", path: "m/32'/133'/1'" });

    expect(getFullViewingKey).toHaveBeenCalledWith("m/32'/133'/1'");
  });

  it("exposes an estimation recipient", () => {
    const { accountBridge } = createBridges(makeSignerContext(jest.fn()), testContext);

    expect(accountBridge.getEstimationRecipient?.(account)).toBe(ZCASH_ESTIMATION_RECIPIENT);
  });

  it("exposes deriveShieldedAddress, delegating to getZCashClient", async () => {
    const deriveShieldedAddress = jest.fn().mockResolvedValue("u1derived");
    mockedGetZCashClient.mockResolvedValue({ deriveShieldedAddress } as any);
    const { accountBridge } = createBridges(makeSignerContext(jest.fn()), testContext);

    const result = await accountBridge.deriveShieldedAddress!("uview1testufvk");

    expect(deriveShieldedAddress).toHaveBeenCalledWith("uview1testufvk");
    expect(result).toBe("u1derived");
  });

  it("exposes findBlockHeightAtDate, resolving the birthday through the account's Zaino client", async () => {
    const findBlockHeight = jest.fn().mockResolvedValue(3_428_143);
    mockedGetZCashClient.mockResolvedValue({ findBlockHeight } as any);
    const { accountBridge } = createBridges(makeSignerContext(jest.fn()), testContext);

    const result = await accountBridge.findBlockHeightAtDate(account, "2026-07-28");

    expect(mockedGetZCashClient).toHaveBeenCalledWith(
      zainoEndpoint((await testContext.config(currency.id)).zaino.url, currency.id),
    );
    expect(findBlockHeight).toHaveBeenCalledWith(birthdayTimestamp("2026-07-28"));
    expect(result).toBe(3_428_143);
  });

  it("getShieldedAddress delegates to the signer with the account's freshAddressPath by default", async () => {
    const getShieldedAddress = jest.fn().mockResolvedValue({ address: "u1testunified" });
    const signerContext: SignerContext = jest.fn(async (_deviceId, fn) =>
      fn({ getShieldedAddress }),
    ) as unknown as SignerContext;
    const { accountBridge } = createBridges(signerContext, testContext);

    const result = await accountBridge.getShieldedAddress(account, { deviceId: "device-1" });

    expect(result).toEqual({ address: "u1testunified" });
    expect(getShieldedAddress).toHaveBeenCalledWith("44'/133'/0'/0/4", undefined);
  });

  it("getShieldedAddress passes display=true when requested", async () => {
    const getShieldedAddress = jest.fn().mockResolvedValue({ address: "u1testunified" });
    const signerContext: SignerContext = jest.fn(async (_deviceId, fn) =>
      fn({ getShieldedAddress }),
    ) as unknown as SignerContext;
    const { accountBridge } = createBridges(signerContext, testContext);

    await accountBridge.getShieldedAddress(account, { deviceId: "device-1", display: true });

    expect(getShieldedAddress).toHaveBeenCalledWith("44'/133'/0'/0/4", true);
  });
});

describe("signOperation routing", () => {
  const sign = (
    flag: { on: boolean },
    deviceModelId: DeviceModelId | undefined,
    transferType = "transparent",
  ) => {
    const { accountBridge } = createBridges(makeSignerContext(jest.fn()), testContext, {
      isShieldedEnabled: () => flag.on,
    });
    return firstValueFrom(
      accountBridge.signOperation({
        account,
        deviceId: "d",
        deviceModelId,
        transaction: { transferType },
      } as never),
    );
  };

  beforeEach(() => {
    shieldedSign.mockClear();
    legacySign.mockClear();
    nanoSSign.mockClear();
  });

  it("builds each signer once from the bridge context", () => {
    createBridges(makeSignerContext(jest.fn()), testContext);

    expect(buildSignOperation).toHaveBeenCalled();
    expect(buildLegacySignOperation).toHaveBeenCalled();
    expect(buildPreparedLegacySignOperation).toHaveBeenCalled();
  });

  it.each([DeviceModelId.nanoS, DeviceModelId.nanoX, undefined])(
    "uses the legacy signer for %s when the shielded engine is off",
    async model => {
      expect(await sign({ on: false }, model)).toEqual({ type: "legacy" });
    },
  );

  it.each([DeviceModelId.nanoSP, DeviceModelId.nanoX, DeviceModelId.stax, undefined])(
    "uses the shielded signer for %s when the engine is on",
    async model => {
      expect(await sign({ on: true }, model, "shielded")).toEqual({ type: "shielded" });
    },
  );

  it("signs a Nano S transparent send through the prepared legacy path", async () => {
    expect(await sign({ on: true }, DeviceModelId.nanoS)).toEqual({ type: "nanoS" });
    expect(shieldedSign).not.toHaveBeenCalled();
  });

  it.each(["transparent-to-shielded", "shielded-to-transparent", "shielded"])(
    "refuses a Nano S %s send with a dedicated error",
    async transferType => {
      await expect(sign({ on: true }, DeviceModelId.nanoS, transferType)).rejects.toBeInstanceOf(
        ZcashShieldedNotSupportedOnDevice,
      );
      expect(shieldedSign).not.toHaveBeenCalled();
      expect(legacySign).not.toHaveBeenCalled();
      expect(nanoSSign).not.toHaveBeenCalled();
    },
  );

  it("reads the flag on every call", async () => {
    const flag = { on: false };
    const { accountBridge } = createBridges(makeSignerContext(jest.fn()), testContext, {
      isShieldedEnabled: () => flag.on,
    });
    const run = () =>
      firstValueFrom(
        accountBridge.signOperation({
          account,
          deviceId: "d",
          deviceModelId: DeviceModelId.nanoX,
          transaction: { transferType: "shielded" },
        } as never),
      );

    expect(await run()).toEqual({ type: "legacy" });
    flag.on = true;
    expect(await run()).toEqual({ type: "shielded" });
  });

  it.each(["transparent", "shielded"])(
    "should use the legacy signer for a %s send when the engine is on but sends are not shielded",
    async transferType => {
      const { accountBridge } = createBridges(makeSignerContext(jest.fn()), testContext, {
        isShieldedEnabled: () => true,
        isShieldedSendEnabled: () => false,
      });

      const event = await firstValueFrom(
        accountBridge.signOperation({
          account,
          deviceId: "d",
          deviceModelId: DeviceModelId.nanoX,
          transaction: { transferType },
        } as never),
      );

      expect(event).toEqual({ type: "legacy" });
      expect(shieldedSign).not.toHaveBeenCalled();
    },
  );
});

const bridgesWith = (shieldedEngine: boolean, shieldedSends: boolean) =>
  createBridges(makeSignerContext(jest.fn()), testContext, {
    isShieldedEnabled: () => shieldedEngine,
    isShieldedSendEnabled: () => shieldedSends,
  });

const utxo = (hash: string, value: number) => ({
  hash,
  outputIndex: 0,
  value: new BigNumber(value),
  blockHeight: 1,
  address: "t1",
  rbf: false,
  isChange: false,
});
const wiringOf = (builder: unknown, shieldedSends: boolean) => {
  jest.mocked(makeSync).mockClear();
  jest.mocked(makeScanAccounts).mockClear();
  bridgesWith(true, shieldedSends);
  const [options] = jest.mocked(builder as typeof makeSync).mock.calls[0] as unknown as [
    {
      postSync: (initial: ZcashAccount, synced: ZcashAccount) => ZcashAccount;
      getAccountBalances: (account: ZcashAccount) => {
        account?: { pool?: string; value: BigNumber; locked: BigNumber }[];
      };
    },
  ];
  return options;
};

const ironwoodRow = (rows: ReturnType<ReturnType<typeof wiringOf>["getAccountBalances"]>) =>
  rows.account?.find(row => row.pool === "ironwood");

describe("send mode routing", () => {
  const methods = [
    { name: "prepareTransaction", shielded: shieldedPrepare, legacy: legacyPrepare },
    { name: "getTransactionStatus", shielded: shieldedStatus, legacy: legacyStatus },
    { name: "estimateMaxSpendable", shielded: shieldedEstimate, legacy: legacyEstimate },
    { name: "broadcast", shielded: shieldedBroadcast, legacy: legacyBroadcast },
  ] as const;

  // The four methods take different arguments, so an indexed call on their union does not typecheck.
  const callBridgeMethod = (bridge: object, name: (typeof methods)[number]["name"]) =>
    (bridge as Record<typeof name, (...args: unknown[]) => unknown>)[name]({}, {});

  const allBuilders = methods.flatMap(({ shielded, legacy }) => [shielded, legacy]);

  beforeEach(() => {
    allBuilders.forEach(builder => builder.mockClear());
  });

  it.each(methods)(
    "should call the legacy $name when the engine is on but sends are not shielded",
    ({ name, shielded, legacy }) => {
      const { accountBridge } = bridgesWith(true, false);

      callBridgeMethod(accountBridge, name);

      expect(legacy).toHaveBeenCalledTimes(1);
      expect(shielded).not.toHaveBeenCalled();
    },
  );

  it.each(methods)(
    "should call the shielded $name when both the engine and sends are shielded",
    ({ name, shielded, legacy }) => {
      const { accountBridge } = bridgesWith(true, true);

      callBridgeMethod(accountBridge, name);

      expect(shielded).toHaveBeenCalledTimes(1);
      expect(legacy).not.toHaveBeenCalled();
    },
  );

  it.each(methods)(
    "should follow the engine switch for $name when no send switch is given",
    ({ name, shielded, legacy }) => {
      const { accountBridge } = createBridges(makeSignerContext(jest.fn()), testContext, {
        isShieldedEnabled: () => true,
      });

      callBridgeMethod(accountBridge, name);

      expect(shielded).toHaveBeenCalledTimes(1);
      expect(legacy).not.toHaveBeenCalled();
    },
  );

  describe("sync wiring", () => {
    const MATURE_HEIGHT = 3_450_000 - ZCASH_SHIELDED_SPENDABILITY_DELAY_BLOCKS;
    const syncedAccount = {
      id: "zcash-account",
      blockHeight: 3_450_000,
      balance: new BigNumber(450),
      spendableBalance: new BigNumber(450),
      operations: [],
      pendingOperations: [],
      bitcoinResources: { utxos: [utxo("a", 100), utxo("b", 50)] },
      privateInfo: {
        lastProcessedBlock: 3_450_000,
        transactions: [
          {
            id: "tx-0",
            hex: "00",
            blockHeight: MATURE_HEIGHT,
            blockHash: "cc".repeat(32),
            timestamp: 1_700_000_000,
            fee: new BigNumber(0),
            decryptedData: {
              orchard_outputs: [],
              sapling_outputs: [],
              ironwood_outputs: [
                {
                  amount: new BigNumber(300),
                  transfer_type: "incoming",
                  memo: "",
                  nullifier: "00".repeat(32),
                  rho: "ee".repeat(32),
                  rseed: "ff".repeat(32),
                  cmx: "11".repeat(32),
                  position: "0",
                  recipient: "22".repeat(43),
                  isSpent: false,
                },
              ],
            },
          },
        ],
      },
    } as unknown as ZcashAccount;

    it.each([
      ["sync", makeSync],
      ["scanAccounts", makeScanAccounts],
    ])(
      "should limit the %s spendable balance to the transparent UTXOs when sends are not shielded",
      (_name, builder) => {
        const { postSync } = wiringOf(builder, false);

        expect(postSync(syncedAccount, syncedAccount).spendableBalance).toEqual(new BigNumber(150));
      },
    );

    it.each([
      ["sync", makeSync],
      ["scanAccounts", makeScanAccounts],
    ])(
      "should keep the %s spendable balance untouched when sends are shielded",
      (_name, builder) => {
        const { postSync } = wiringOf(builder, true);

        expect(postSync(syncedAccount, syncedAccount).spendableBalance).toEqual(new BigNumber(450));
      },
    );

    it.each([
      ["sync", makeSync],
      ["scanAccounts", makeScanAccounts],
    ])(
      "should fully lock the %s Ironwood balance row when sends are not shielded",
      (_name, builder) => {
        const { getAccountBalances } = wiringOf(builder, false);

        const row = ironwoodRow(getAccountBalances(syncedAccount));

        expect(row?.value).toEqual(new BigNumber(300));
        expect(row?.locked).toEqual(new BigNumber(300));
      },
    );

    it.each([
      ["sync", makeSync],
      ["scanAccounts", makeScanAccounts],
    ])(
      "should leave the %s Ironwood balance row unlocked when sends are shielded",
      (_name, builder) => {
        const { getAccountBalances } = wiringOf(builder, true);

        const row = ironwoodRow(getAccountBalances(syncedAccount));

        expect(row?.value).toEqual(new BigNumber(300));
        expect(row?.locked).toEqual(new BigNumber(0));
      },
    );
  });
});
