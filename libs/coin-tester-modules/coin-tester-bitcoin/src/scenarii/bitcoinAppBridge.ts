import { Scenario } from "@ledgerhq/coin-tester/main";
import type { Account, AccountBridge, CurrencyBridge } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import type { BitcoinCoinConfig } from "@ledgerhq/coin-bitcoin/config";
import { getAccountBridge, getCurrencyBridge } from "@ledgerhq/live-common/bridge/impl";
import { setAccountModuleCurrencies } from "@ledgerhq/live-common/bridge/generic-coin-framework/account-module/config";
import { registerCoinModules } from "@ledgerhq/live-common/coin-modules/registry";
import { coinModuleLoaders } from "@ledgerhq/live-common/coin-modules/loaders";
import { registerTransportModule, unregisterTransportModule } from "@ledgerhq/live-common/hw/index";
import BigNumber from "bignumber.js";
import { networks } from "bitcoinjs-lib";
import { mineToWalletAddress } from "../helpers";
import { killSandbox, spawnSandbox } from "../sandbox";
import { buildSpeculosSigner, speculosTransport } from "../speculos";
import type { BitcoinGenericTransaction } from "../genericBridges";
import { waitForExplorerSync } from "../utils";
import { FUNDED_ADDRESSES, FUNDING_BTC, spendAcrossAddresses } from "./bitcoinAccountModule";

const TRANSPORT_MODULE = "coin-tester-speculos";
const ACCOUNT_PATH = "84'/1'/0'";
const REGTEST_XPUB_VERSION = 0x043587cf;

/** Every account a scan discovers, once it completes. */
const scanAll = (scan: ReturnType<CurrencyBridge["scanAccounts"]>): Promise<Account[]> =>
  new Promise((resolve, reject) => {
    const accounts: Account[] = [];
    scan.subscribe({
      next: event => {
        if (event.type === "discovered") accounts.push(event.account);
      },
      error: reject,
      complete: () => resolve(accounts),
    });
  });

/**
 * Bitcoin regtest the way the app reaches it once a currency is routed to the account module: the
 * bridges come from `getCurrencyBridge` and `getAccountBridge`, the account from `scanAccounts`, and
 * every device call goes through `withDevice` to the Bitcoin Test app in Speculos
 * (`SPECULOS_BITCOIN_API_URL`).
 */
export const scenarioBitcoinAppBridgeSpeculos: Scenario<BitcoinGenericTransaction, Account> = {
  name: "Ledger Live Bitcoin — app bridges routed to the UTXO account module, Bitcoin app in Speculos",
  setup: async () => {
    registerCoinModules(coinModuleLoaders);
    const api = process.env.SPECULOS_BITCOIN_API_URL;
    if (!api) throw new Error("no Speculos API URL: see scenarii.test.ts");
    const { sandbox, explorerUrl } = await spawnSandbox();
    const coinConfig = {
      status: { type: "active" },
      name: "Bitcoin Regtest",
      unit: { name: "bitcoin", code: "𝚝BTC", magnitude: 8 },
      network: "bitcoin_regtest",
      explorerId: "btc_regtest",
      explorer: { url: explorerUrl },
      transaction: { version: 2, signalsRbf: true },
    } as BitcoinCoinConfig;
    LiveConfig.setConfig({
      config_currency_bitcoin_regtest: { type: "object", default: coinConfig },
    });
    setAccountModuleCurrencies(() => ["bitcoin_regtest"]);

    // Any device id opens the Speculos app, as a USB device would.
    const transport = speculosTransport(api.replace(/\/$/, ""));
    registerTransportModule({
      id: TRANSPORT_MODULE,
      open: () => Promise.resolve(transport as never),
      close: () => Promise.resolve(),
      disconnect: () => Promise.resolve(),
    });

    const funder = buildSpeculosSigner({
      api,
      currency: "bitcoin_testnet",
      xpubVersion: REGTEST_XPUB_VERSION,
      config: coinConfig,
      addressNetwork: { from: networks.testnet, to: networks.regtest },
    });
    for (let i = 0; i < FUNDED_ADDRESSES; i++) {
      const { address } = await funder.getAddress(`${ACCOUNT_PATH}/0/${i}`);
      await sandbox.airdrop(address, String(FUNDING_BTC));
    }
    await mineToWalletAddress("1");
    await waitForExplorerSync();

    const currency = getCryptoCurrencyById("bitcoin_regtest");
    const currencyBridge = await getCurrencyBridge(currency);
    const discovered = await scanAll(
      currencyBridge.scanAccounts({
        currency,
        deviceId: "",
        syncConfig: { paginationConfig: {}, blacklistedTokenIds: [] },
      }),
    );
    const account = discovered.find(
      found => found.derivationMode === "native_segwit" && found.index === 0,
    );
    if (!account) throw new Error("the scan did not discover the funded native segwit account");

    // Keyed on the xpub the app returned, and served by the account module, not wallet-btc.
    expect(account.xpub).toMatch(/^tpub/);
    expect(account.id).toBe(`js:2:bitcoin_regtest:${account.xpub}:native_segwit`);
    expect(account.accountModule).toBeDefined();
    // The coin control resources come from the module's outputs.
    expect((account as { bitcoinResources?: unknown }).bitcoinResources).toBeDefined();
    expect(account.balance.toFixed()).toBe(
      new BigNumber(FUNDING_BTC * FUNDED_ADDRESSES * 1e8).toFixed(),
    );

    const accountBridge = (await getAccountBridge(
      account,
    )) as unknown as AccountBridge<BitcoinGenericTransaction>;
    return { accountBridge, currencyBridge, account, retryLimit: 15, retryInterval: 1_000 };
  },
  getTransactions: () => [spendAcrossAddresses()],
  beforeSync: async () => {
    await mineToWalletAddress("1");
    await waitForExplorerSync();
  },
  teardown: async () => {
    unregisterTransportModule(TRANSPORT_MODULE);
    await killSandbox();
  },
};
