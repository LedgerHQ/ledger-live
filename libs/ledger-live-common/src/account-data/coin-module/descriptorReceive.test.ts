import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { AccountDataSourceIdSchema } from "@domain/entity-account-data";
import { createAccountDataRouter } from "@domain/api-account-data";
import {
  mockAddressAccountDescriptor,
  mockUtxoAccountDescriptor,
} from "@domain/entity-account-descriptor/schema.mock";
import { createCoinModuleSource } from "@features/platform-account-source-coin-module";
import { registerAllCoins } from "../../coin-modules/load-all-coins";
import { getReceiveCapabilities } from "../../coin-modules/registry";
import { createFullSyncSource } from "../full-sync/createFullSyncSource";
import { FullSyncAccountNotFoundError } from "../full-sync/errors";
import { createCoinModuleHost } from "./createCoinModuleHost";

registerAllCoins();
const source = createCoinModuleSource(
  createCoinModuleHost({
    tokenParentId: async () => {
      throw new Error("Unexpected token lookup");
    },
  }),
);
const findLegacyAccount = jest.fn(() => undefined);
const fullSync = createFullSyncSource({
  findAccount: findLegacyAccount,
  prepareCurrency: jest.fn(),
  updateAccountWithUpdater: jest.fn(),
});
const router = createAccountDataRouter([source, fullSync]);

describe("descriptor receive with the registered coin loaders", () => {
  beforeEach(() => {
    findLegacyAccount.mockClear();
  });

  it.each([
    ["optimism", "0x0000000000000000000000000000000000000001", "m/44h/60h/2h/0/0", undefined],
    ["solana", "11111111111111111111111111111111", "m/44h/501h/1h/0h", { type: "text" }],
    ["ripple", "rPEPPER7kfTD9w2To4CQk6UCfuHM9c6GDY", "m/44h/144h/2h/0/0", { type: "tag" }],
  ] as const)(
    "reads the address, device path and memo for %s without FullSync",
    async (network, key, path, memo) => {
      const descriptor = mockAddressAccountDescriptor({ network, key, path });
      await expect(router.read("receive", descriptor)).resolves.toEqual({
        sourceId: source.id,
        data: {
          address: key,
          verification: { type: "address", address: key, path },
          ...(memo && { memo }),
        },
      });
      expect(findLegacyAccount).not.toHaveBeenCalled();
    },
  );

  it("should route a Bitcoin receive request to FullSync for its fresh address", async () => {
    await expect(router.read("receive", mockUtxoAccountDescriptor())).rejects.toBeInstanceOf(
      FullSyncAccountNotFoundError,
    );
    expect(findLegacyAccount).toHaveBeenCalledTimes(1);
  });

  it("rejects a malformed EVM address", async () => {
    await expect(
      router.read("receive", mockAddressAccountDescriptor({ network: "optimism", key: "0xabc" })),
    ).rejects.toHaveProperty("name", "ReceiveAddressUnknownError");
  });

  it.each(["bitcoin", "zcash", "canton_network", "concordium", "hedera", "aptos", "ton"])(
    "leaves the receive address of %s to its specialized reader",
    network => {
      expect(source.supports(mockAddressAccountDescriptor({ network }), "receive")).toBe(false);
    },
  );

  it.each(["canton", "concordium", "tron"])("reads account status for %s", family => {
    expect(getReceiveCapabilities(family)?.requiresAccountStatus).toBe(true);
  });

  it.each(["evm", "solana", "xrp", "kaspa", "vechain"])("skips account usage for %s", family => {
    expect(getReceiveCapabilities(family)?.requiresAccountStatus).toBe(false);
  });

  it.each(["algorand", "stellar", "hedera", "ripple"])(
    "serves the native asset locally and delegates token activation for %s",
    async network => {
      const descriptor = mockAddressAccountDescriptor({ network });
      const native = CryptoOrTokenCurrencyIdSchema.parse(network);
      const token = CryptoOrTokenCurrencyIdSchema.parse(`${network}/token`);
      const readGate = jest.fn(async () => ({
        assetId: token,
        status: { gate: { type: "activation" as const } },
      }));
      const routed = createAccountDataRouter([
        source,
        {
          id: AccountDataSourceIdSchema.parse("activation"),
          supports: () => true,
          read: { assetStatus: readGate },
        },
      ]);
      await expect(
        routed.read("assetStatus", descriptor, { query: { assetId: native } }),
      ).resolves.toMatchObject({ sourceId: source.id, data: { status: { gate: null } } });
      await expect(
        routed.read("assetStatus", descriptor, { query: { assetId: token } }),
      ).resolves.toMatchObject({
        sourceId: "activation",
        data: { status: { gate: { type: "activation" } } },
      });
      expect(readGate).toHaveBeenCalledTimes(1);
    },
  );

  it("keeps conservative defaults for an unregistered family", () => {
    expect(getReceiveCapabilities("unknown")).toBeUndefined();
  });
});
