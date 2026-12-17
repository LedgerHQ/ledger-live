import type Btc from "@ledgerhq/hw-app-btc";
import { paymentTransactionParameters } from "@ledgerhq/coin-bitcoin-utxo/api";
import type { BitcoinCoinConfig } from "@ledgerhq/coin-bitcoin-utxo/config";

export type PaymentTransactionApp = Pick<Btc, "splitTransaction" | "createPaymentTransaction">;

/**
 * Signs a PSBT the UTXO coin module crafted through hw-app-btc's `createPaymentTransaction`, the way
 * Ledger Wallet signs with every bitcoin-family app: a legacy app (Litecoin, Dogecoin, …), which
 * cannot sign a PSBT, gets the payment APDU by APDU, and app-bitcoin-new gets a PSBT and a wallet
 * policy that hw-app-btc rebuilds from these arguments. They are read from the PSBT, the paths of its
 * inputs and change included. The app returns the whole signed transaction, which the module's
 * `combine` checks against what it crafted. `path` signs an input whose path the PSBT does not state.
 */
export async function signPsbtWithPaymentTransaction(
  btc: PaymentTransactionApp,
  config: BitcoinCoinConfig,
  unsignedPsbt: string,
  { path, inputPaths }: { path: string; inputPaths?: string[] },
): Promise<string> {
  const parameters = paymentTransactionParameters(config, unsignedPsbt);
  return btc.createPaymentTransaction({
    inputs: parameters.inputs.map(input => [
      btc.splitTransaction(input.prevTxHex, true, parameters.hasExtraData, parameters.additionals),
      input.vout,
      null,
      input.sequence,
    ]),
    associatedKeysets: parameters.inputs.map(
      (input, index) => input.path ?? inputPaths?.[index] ?? path,
    ),
    ...(parameters.changePath ? { changePath: parameters.changePath } : {}),
    outputScriptHex: parameters.outputScriptHex,
    ...(parameters.lockTime ? { lockTime: parameters.lockTime } : {}),
    sigHashType: parameters.sigHashType,
    segwit: parameters.segwit,
    additionals: parameters.additionals,
    ...(parameters.expiryHeight
      ? { expiryHeight: Buffer.from(parameters.expiryHeight, "hex") }
      : {}),
  });
}
