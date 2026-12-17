import {
  getAddressFormatDerivationMode,
  type GetAddressOptions,
} from "@ledgerhq/ledger-wallet-framework/derivation";
import type { DerivationMode } from "@ledgerhq/types-live";
import { UnsupportedDerivation } from "@ledgerhq/ledger-wallet-framework/errors";
import { AddressFormat, BitcoinAddress, SignerContext } from "./signer";
import { GetAddressFn } from "@ledgerhq/ledger-wallet-framework/bridge/getAddressWrapper";
import type { Logger } from "@ledgerhq/coin-module-framework/config";
import { bitcoinDefaults, type BitcoinCoinConfig } from "./config";

const FORMAT_BY_PURPOSE: Readonly<Record<string, AddressFormat>> = {
  "44": "legacy",
  "49": "p2sh",
  "84": "bech32",
  "86": "bech32m",
};

const getFormatFromPath = (path: string): AddressFormat | undefined => {
  const purpose = path
    .replace(/^m\//, "")
    .split("/")[0]
    ?.replace(/['hH]$/, "");
  return purpose === undefined ? undefined : FORMAT_BY_PURPOSE[purpose];
};

const ADDRESS_FORMATS: ReadonlySet<string> = new Set([
  "legacy",
  "p2sh",
  "bech32",
  "bech32m",
  "cashaddr",
]);

const isAddressFormat = (format: string): format is AddressFormat => ADDRESS_FORMATS.has(format);

const getFormatFromMode = (derivationMode: DerivationMode | undefined): AddressFormat => {
  if (derivationMode === undefined) return "legacy";
  const format = getAddressFormatDerivationMode(derivationMode);
  return isAddressFormat(format) ? format : "legacy";
};

const configByCurrency: Partial<Record<string, BitcoinCoinConfig>> = bitcoinDefaults;

const resolveFormat = (options: GetAddressOptions): AddressFormat => {
  const { currency, path, derivationMode } = options;
  if (configByCurrency[currency.id]?.addressFormat === "cashaddr") return "cashaddr";
  const modeFormat = getFormatFromMode(derivationMode);
  if (modeFormat === "cashaddr") return modeFormat;
  return getFormatFromPath(path) ?? modeFormat;
};

const resolver = (signerContext: SignerContext, logger: Logger): GetAddressFn => {
  return async (deviceId: string, options: GetAddressOptions) => {
    const { currency, path, verify } = options;
    const format = resolveFormat(options);

    let result: BitcoinAddress;
    try {
      result = await signerContext(deviceId, currency, signer =>
        signer.getWalletPublicKey(path, {
          verify: verify || false,
          format,
        }),
      );
    } catch (e: any) {
      // TODO Should normalize error returned from ledgerjs
      if (
        e &&
        e.message &&
        (e.message.includes("invalid format") || e.message.includes("Unsupported address format"))
      ) {
        throw new UnsupportedDerivation();
      }
      throw e;
    }

    const { bitcoinAddress, publicKey, chainCode } = result;

    logger(
      "hw",
      `getAddress ${currency.id} path=${path} address=${bitcoinAddress} publicKey=${publicKey} chainCode=${chainCode}`,
    );
    return {
      address: bitcoinAddress,
      path,
      publicKey,
      ...(chainCode ? { chainCode } : {}),
    };
  };
};

export default resolver;
