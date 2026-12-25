import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { encodeAccountId } from "@ledgerhq/ledger-wallet-framework/account/index";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import type { Account } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { firstValueFrom, reduce } from "rxjs";
import { getAccountBridgeByFamily } from "../../bridge/impl";
import { createCardanoLoader } from "../../coin-modules/loaders";
import { registerCoinModules } from "../../coin-modules/registry";
import { cardanoConfig } from "./config";

const API_URL = "https://cardano.coin.ledger.com/api";
const XPUB =
  "806499588e0c4a58f4119f7e6e096bf42c3f774a528d2acec9e82ceebf87d1ceb3d4f3622dd2c77c65cc89c123f79337db22cf8a69f122e36dab1bf5083bf82d";

const scannedKeyCounts: number[] = [];

const server = setupServer(
  http.post(`${API_URL}/v1/transaction`, async ({ request }) => {
    const { paymentKeys } = (await request.json()) as { paymentKeys: string[] };
    scannedKeyCounts.push(paymentKeys.length);
    return HttpResponse.json({ pageNo: 1, limit: 200, blockHeight: 1000, transactions: [] });
  }),
  http.get(`${API_URL}/v1/delegation`, () => HttpResponse.json({ delegation: null })),
  http.get(`${API_URL}/v1/network/info`, () =>
    HttpResponse.json({
      protocolParams: { stakeKeyDeposit: "2000000", utxoCostPerByte: "4310" },
    }),
  ),
);

const currency = getCryptoCurrencyById("cardano");

const emptyAccount = {
  type: "Account",
  id: encodeAccountId({
    type: "js",
    version: "2",
    currencyId: currency.id,
    xpubOrAddress: XPUB,
    derivationMode: "cardano",
  }),
  currency,
  xpub: XPUB,
  index: 0,
  derivationMode: "cardano",
  seedIdentifier: "seed",
  freshAddress: "",
  freshAddressPath: "1852'/1815'/0'/0/0",
  used: false,
  balance: new BigNumber(0),
  spendableBalance: new BigNumber(0),
  operations: [],
  pendingOperations: [],
  operationsCount: 0,
  subAccounts: [],
} as unknown as Account;

const sync = async () => {
  scannedKeyCounts.length = 0;
  const bridge = await getAccountBridgeByFamily("cardano");
  return firstValueFrom(
    bridge
      .sync(emptyAccount, { paginationConfig: {} })
      .pipe(reduce((account, update) => update(account), emptyAccount)),
  );
};

describe("cardano gap limit supplied by the application (integration)", () => {
  let appRange: number | undefined;

  beforeAll(() => {
    server.listen({ onUnhandledRequest: "error" });
    LiveConfig.setConfig(cardanoConfig);
    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: async () => undefined,
      getTokensSyncHash: async () => "integration",
    });
    registerCoinModules([createCardanoLoader(() => appRange)]);
  });

  afterAll(() => {
    server.close();
  });

  it("scans the default number of addresses when the application supplies no value", async () => {
    appRange = undefined;

    const account = await sync();

    expect(scannedKeyCounts).toEqual([20, 20]);
    expect(account.syncHash).not.toContain(":");
  });

  it("scans the number of addresses supplied by the application", async () => {
    appRange = 30;

    const account = await sync();

    expect(scannedKeyCounts).toEqual([30, 30]);
    expect(account.syncHash).toMatch(/:30$/);
  });
});
