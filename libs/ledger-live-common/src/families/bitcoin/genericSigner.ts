import { firstValueFrom, from } from "rxjs";
import type Transport from "@ledgerhq/hw-transport";
import Btc from "@ledgerhq/hw-app-btc";
import { getCryptoCurrencyById, type CryptoCurrency } from "@domain/entity-currency-crypto";
import { getNetworkParameters } from "@ledgerhq/coin-bitcoin/networks";
import type { BitcoinCoinConfig } from "@ledgerhq/coin-bitcoin-utxo/config";
import type { GetAddressFn } from "@ledgerhq/ledger-wallet-framework/bridge/getAddressWrapper";
import type { DerivationMode } from "@ledgerhq/types-live";
import type { CoinFrameworkSigner } from "../../bridge/generic-coin-framework/types";
import type { GetAddressResult, Resolver } from "../../hw/getAddress/types";
import { withDevice } from "../../hw/deviceAccess";
import { executeWithSigner } from "../../bridge/setup";
import { accountModuleContext } from "../../bridge/generic-coin-framework/account-module/host";
import { signPsbtWithPaymentTransaction } from "./paymentTransactionSigner";
import { resolver } from "./setup";

/** What the generic `signOperation` passes the device: the bitcoin bridge api adds `currency`. */
export type BitcoinDeviceOptions = {
  currency?: string;
  derivationMode?: string;
  inputPaths?: string[];
};

/**
 * The device signer the generic bridge drives for a bitcoin-family account. hw-app-btc needs the
 * currency to pick the app's protocol and the addresses' network, so each call reads it from its
 * options. The PSBT the account module crafted is signed through `createPaymentTransaction`, which
 * every bitcoin-family app accepts.
 */
export type BitcoinFrameworkSigner = {
  getAddress(path: string, options?: BitcoinDeviceOptions): Promise<GetAddressResult>;
  signTransaction(
    path: string,
    unsignedPsbt: string,
    options?: BitcoinDeviceOptions,
  ): Promise<string>;
};

function currencyOf(options: BitcoinDeviceOptions | undefined): CryptoCurrency {
  if (!options?.currency) throw new Error("bitcoin device signer: the currency is missing");
  return getCryptoCurrencyById(options.currency);
}

export const createBitcoinFrameworkSigner = (
  transport: Transport,
  resolve: Resolver = resolver,
): BitcoinFrameworkSigner => ({
  getAddress: async (path, options) =>
    resolve(transport, {
      currency: currencyOf(options),
      path,
      derivationMode: (options?.derivationMode ?? "") as DerivationMode,
    }),
  signTransaction: async (path, unsignedPsbt, options) => {
    const currency = currencyOf(options);
    const config = await accountModuleContext(currency.id, true).config(currency.id);
    return signPsbtWithPaymentTransaction(
      new Btc({ transport, currency: currency.id }),
      config as unknown as BitcoinCoinConfig,
      unsignedPsbt,
      { path, ...(options?.inputPaths ? { inputPaths: options.inputPaths } : {}) },
    );
  },
});

export const readAccountXpub = (
  transport: Transport,
  { currency, path }: { currency: CryptoCurrency; path: string },
): Promise<string> =>
  new Btc({ transport, currency: currency.id }).getWalletXpub({
    path,
    xpubVersion: getNetworkParameters(currency.id).xpubVersion.readUInt32BE(0),
  });

const onDevice = <T>(deviceId: string, run: (transport: Transport) => Promise<T>): Promise<T> =>
  firstValueFrom(withDevice(deviceId)(transport => from(run(transport))));

const getAddress: GetAddressFn = (deviceId, options) =>
  onDevice(deviceId, transport => resolver(transport, options));

export default {
  context: executeWithSigner(transport => createBitcoinFrameworkSigner(transport)),
  getAddress,
  getAccountXpub: (deviceId, options) =>
    onDevice(deviceId, transport => readAccountXpub(transport, options)),
} satisfies CoinFrameworkSigner<BitcoinFrameworkSigner>;
