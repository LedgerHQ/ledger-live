import Eth from "@ledgerhq/hw-app-eth";
import {
  CeloAppFeeCurrencyNotRecognized,
  CeloAppTransactionSigningFailed,
} from "@ledgerhq/hw-app-eth/errors";
import type { LedgerEthTransactionResolution } from "@ledgerhq/hw-app-eth/services/types";
import ledgerServiceCelo from "./services/ledger";

const DATA_REJECTION_ERRORS = new Set([
  "CeloAppPleaseEnableContractData",
  "CeloAppTransactionSigningFailed",
]);

const EVM_ADDRESS_LENGTH = 20;

function describedAddress(descriptorHex: string): string | undefined {
  const descriptor = Buffer.from(descriptorHex, "hex");
  if (descriptor.length === 0) return undefined;
  const tickerLength = descriptor[0];
  const addressStart = 1 + tickerLength;
  if (descriptor.length < addressStart + EVM_ADDRESS_LENGTH) return undefined;
  return `0x${descriptor.subarray(addressStart, addressStart + EVM_ADDRESS_LENGTH).toString("hex")}`;
}

function isDescribed(address: string, resolution: LedgerEthTransactionResolution | null): boolean {
  const wanted = address.toLowerCase();
  return !!resolution?.erc20Tokens.some(descriptor => describedAddress(descriptor) === wanted);
}

/**
 * Heavily inspired by celo-web-wallet
 * https://github.com/celo-tools/celo-web-wallet/blob/master/src/features/ledger/CeloLedgerApp.ts
 */
export default class Celo extends Eth {
  constructor(
    transport: ConstructorParameters<typeof Eth>[0],
    scrambleKey?: ConstructorParameters<typeof Eth>[1],
    loadConfig?: ConstructorParameters<typeof Eth>[2],
  ) {
    super(transport, scrambleKey, loadConfig, ledgerServiceCelo);
  }

  async signTransaction(
    path: string,
    rawTxHex: string,
  ): Promise<{ s: string; v: string; r: string }> {
    // Resolve explicitly via the injected Celo ledger service so that
    // Eth.signTransaction does not emit its "missing resolution" deprecation
    // warning. On failure we fall back to blind signing (null), matching
    // Eth's own internal fallback behavior.
    const resolution = await this.ledgerService
      .resolveTransaction(rawTxHex, this.loadConfig, {
        externalPlugins: true,
        erc20: true,
        uniswapV3: false,
      })
      .catch(e => {
        console.warn(
          "hw-app-celo: resolveTransaction failed, falling back to blind signing: " + String(e),
        );
        return null;
      });
    try {
      return await super.signTransaction(path, rawTxHex, resolution);
    } catch (e) {
      throw this.explainDataRejection(e, rawTxHex, resolution);
    }
  }

  // The app answers 0x6a80 both for a fee currency it has no descriptor for, whatever its
  // Blind signing setting, and for calldata while Blind signing is off.
  private explainDataRejection(
    error: unknown,
    rawTxHex: string,
    resolution: LedgerEthTransactionResolution | null,
  ): unknown {
    if (!(error instanceof Error) || !DATA_REJECTION_ERRORS.has(error.name)) return error;

    let transaction: { data?: string; feeCurrency?: string };
    try {
      transaction = this.ledgerService.parseTransaction(
        `0x${Buffer.from(rawTxHex, "hex").toString("hex")}`,
      );
    } catch {
      return error;
    }

    const { feeCurrency } = transaction;
    if (feeCurrency && !isDescribed(feeCurrency, resolution)) {
      return new CeloAppFeeCurrencyNotRecognized(
        `The Celo app doesn't recognize the fee currency ${feeCurrency} (code: 0x6a80)`,
        { feeCurrency, cause: error },
      );
    }

    const hasCalldata = !!transaction.data && transaction.data !== "0x";
    if (error.name === "CeloAppPleaseEnableContractData" && !hasCalldata) {
      return new CeloAppTransactionSigningFailed(
        "The Celo app couldn't sign this transaction (code: 0x6a80, blind signing: off)",
        {
          statusWord: 0x6a80,
          blindSigningEnabled: false,
          cause: "cause" in error ? error.cause : undefined,
        },
      );
    }

    return error;
  }
}
