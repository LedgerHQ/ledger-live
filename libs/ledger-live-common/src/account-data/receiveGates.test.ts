import type { Account } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { createAccountDataRouter } from "@domain/api-account-data";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { CryptoCurrencyIdSchema } from "@domain/entity-currency-crypto";
import { TokenCurrencyIdSchema } from "@domain/entity-currency-token";
import { mockTokenCurrency } from "@domain/entity-currency-token/schema.mock";
import { createCoinModuleSource } from "@features/platform-account-source-coin-module";
import { genAccount } from "../mock/account";
import { fromLegacyAccount } from "../account/accountDescriptor";
import { registerAllCoins } from "../coin-modules/load-all-coins";
import { createCoinModuleHost } from "./coin-module/createCoinModuleHost";
import { createFullSyncSource } from "./full-sync/createFullSyncSource";

const syncLegacyAccount = jest.fn(async () => {});
const syncDetached = jest.fn(async () => {
  throw new Error("no detached sync expected");
});
jest.mock("./full-sync/syncLegacyAccount", () => ({
  syncLegacyAccount: () => syncLegacyAccount(),
}));
jest.mock("./full-sync/syncDetached", () => ({ syncDetached: () => syncDetached() }));

registerAllCoins();

const link = mockTokenCurrency({
  id: TokenCurrencyIdSchema.parse("optimism/erc20/chainlink"),
  parentCurrencyId: CryptoCurrencyIdSchema.parse("optimism"),
  tokenType: "erc20",
});

setCryptoAssetsStore({
  findTokenById: async id => (id === link.id ? link : undefined),
  findTokenByAddressInCurrency: async () => undefined,
  getTokensSyncHash: async () => "",
});

const account: Account = genAccount("receive-gates", {
  currency: getCryptoCurrencyById("optimism"),
});
const descriptor = fromLegacyAccount(account);

const router = createAccountDataRouter([
  createCoinModuleSource(createCoinModuleHost()),
  createFullSyncSource({
    findAccount: accountUUID =>
      accountUUID === computeAccountUUID(descriptor) ? account : undefined,
    prepareCurrency: async () => undefined,
    updateAccountWithUpdater: jest.fn(),
  }),
]);

describe("the receive screen gates of LINK on an Optimism account", () => {
  it("resolve without a sync", async () => {
    const assetId = CryptoOrTokenCurrencyIdSchema.parse(link.id);
    await expect(
      Promise.all([
        router.read("accountGate", descriptor),
        router.read("assetStatus", descriptor, { query: { assetId } }),
      ]),
    ).resolves.toEqual([
      { data: { gate: null }, sourceId: "full-sync" },
      { data: { assetId, status: { gate: null } }, sourceId: "full-sync" },
    ]);
    expect(syncLegacyAccount).not.toHaveBeenCalled();
    expect(syncDetached).not.toHaveBeenCalled();
  });
});
