import { Scenario, ScenarioTransaction } from "@ledgerhq/coin-tester/main";
import type { Account, DerivationMode } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import type { BitcoinCoinConfig } from "@ledgerhq/coin-bitcoin/config";
import BigNumber from "bignumber.js";
import { networks } from "bitcoinjs-lib";
import { getNodeTransaction, mineToWalletAddress, spentOutpoints } from "../helpers";
import { killSandbox, spawnSandbox } from "../sandbox";
import { makeGenericAdapterAccount } from "../fixtures";
import { buildGenericSigner, type GenericBitcoinSigner } from "../signer";
import { buildSpeculosSigner } from "../speculos";
import { getBitcoinGenericBridges, type BitcoinGenericTransaction } from "../genericBridges";
import { waitForExplorerSync } from "../utils";

const RECIPIENT = "bcrt1qajglhjtctn88f5l6rajzz52fy78fhxspjajjwz";
export const FUNDING_BTC = 2;
export const FUNDED_ADDRESSES = 2;

// The regtest xpub version (tpub), as the software signer serializes it.
const REGTEST_XPUB_VERSION = 0x043587cf;

// The Bitcoin Test apps show testnet addresses: they are re-encoded for regtest.
const speculosSigner = async (api: string | undefined, config: BitcoinCoinConfig) => {
  if (!api) throw new Error("no Speculos API URL: see scenarii.test.ts");
  return buildSpeculosSigner({
    api,
    currency: "bitcoin_testnet",
    xpubVersion: REGTEST_XPUB_VERSION,
    config,
    addressNetwork: { from: networks.testnet, to: networks.regtest },
  });
};

/** Sends 3 BTC from an account funded with {@link FUNDING_BTC} on each of two addresses. */
export const spendAcrossAddresses = (): ScenarioTransaction<
  BitcoinGenericTransaction,
  Account
> => ({
  name: "Send 3 BTC, spending the outputs of two addresses",
  amount: new BigNumber(3e8),
  recipient: RECIPIENT,
  expect: async (previousAccount, currentAccount) => {
    const [latestOperation] = currentAccount.operations;
    expect(latestOperation.type).toBe("OUT");
    expect(currentAccount.balance.toFixed()).toBe(
      previousAccount.balance.minus(latestOperation.value).toFixed(),
    );
    const spent = spentOutpoints(await getNodeTransaction(latestOperation.hash));
    expect(spent).toHaveLength(2);
  },
});

type ScenarioOptions = {
  transaction?: BitcoinCoinConfig["transaction"];
  /** The account-level path (`purpose'/1'/0'`) and the derivation mode it goes with. */
  accountPath?: string;
  derivationMode?: DerivationMode;
};

const makeScenario = (
  name: string,
  buildSigner: (config: BitcoinCoinConfig) => Promise<GenericBitcoinSigner>,
  {
    transaction = { version: 2, signalsRbf: true },
    accountPath = "84'/1'/0'",
    derivationMode = "native_segwit",
  }: ScenarioOptions = {},
): Scenario<BitcoinGenericTransaction, Account> => ({
  name,
  setup: async () => {
    const fundedPaths = Array.from({ length: FUNDED_ADDRESSES }, (_, i) => `${accountPath}/0/${i}`);
    const { sandbox, explorerUrl } = await spawnSandbox();
    const coinConfig: BitcoinCoinConfig = {
      status: { type: "active" },
      name: "Bitcoin Regtest",
      unit: { name: "bitcoin", code: "𝚝BTC", magnitude: 8 },
      network: "bitcoin_regtest",
      explorerId: "btc_regtest",
      explorer: { url: explorerUrl },
      transaction,
    } as BitcoinCoinConfig;
    LiveConfig.setConfig({
      config_currency_bitcoin_regtest: { type: "object", default: coinConfig },
    });

    const signer = await buildSigner(coinConfig);
    const xpub = await signer.getXpub(accountPath);
    const funded = await Promise.all(fundedPaths.map(path => signer.getAddress(path)));
    for (const { address } of funded) await sandbox.airdrop(address, String(FUNDING_BTC));

    const { accountBridge, currencyBridge } = await getBitcoinGenericBridges(signer);
    const currency = getCryptoCurrencyById("bitcoin_regtest");
    const account: Account = {
      ...makeGenericAdapterAccount(
        funded[0].address,
        funded[0].publicKey,
        fundedPaths[0],
        currency,
      ),
      id: `js:2:${currency.id}:${xpub}:${derivationMode}`,
      xpub,
      derivationMode,
    };
    return { accountBridge, currencyBridge, account, retryLimit: 15, retryInterval: 1_000 };
  },
  getTransactions: () => [spendAcrossAddresses()],
  beforeSync: async () => {
    await mineToWalletAddress("1");
    await waitForExplorerSync();
  },
  beforeAll: account => {
    expect(account.balance.toFixed()).toBe(new BigNumber(FUNDING_BTC * 2e8).toFixed());
    expect(account.operations.filter(op => op.type === "IN")).toHaveLength(FUNDED_ADDRESSES);
  },
  teardown: async () => {
    await killSandbox();
  },
});

export const scenarioBitcoinAccountModule = makeScenario(
  "Ledger Live Bitcoin — generic adapter on the UTXO account module",
  () => buildGenericSigner(),
);

/** The same scenario signed by the legacy Bitcoin Test app in Speculos (`SPECULOS_BITCOIN_LEGACY_API_URL`). */
export const scenarioBitcoinAccountModuleSpeculos = makeScenario(
  "Ledger Live Bitcoin — generic adapter on the UTXO account module, legacy app in Speculos",
  async config => speculosSigner(process.env.SPECULOS_BITCOIN_LEGACY_API_URL, config),
  // As Ledger Wallet configures the currencies of legacy apps: hw-app-btc signs them in version 1.
  { transaction: { version: 1 } },
);

/** Signed by the Bitcoin Test app (app-bitcoin-new) in Speculos (`SPECULOS_BITCOIN_API_URL`). */
export const scenarioBitcoinAccountModuleSpeculosNew = makeScenario(
  "Ledger Live Bitcoin — generic adapter on the UTXO account module, Bitcoin app in Speculos",
  async config => speculosSigner(process.env.SPECULOS_BITCOIN_API_URL, config),
);

/** The same, on a taproot account. */
export const scenarioBitcoinAccountModuleSpeculosTaproot = makeScenario(
  "Ledger Live Bitcoin — generic adapter on the UTXO account module, taproot, Bitcoin app in Speculos",
  async config => speculosSigner(process.env.SPECULOS_BITCOIN_API_URL, config),
  { accountPath: "86'/1'/0'", derivationMode: "taproot" },
);
