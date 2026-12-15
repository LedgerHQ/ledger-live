import type { SignerContext as FrameworkSignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { PcztTransaction, SignPcztTransactionResult } from "@ledgerhq/device-signer-kit-zcash";

export type { PcztTransaction, SignPcztTransactionResult };

// Option D: coin-zcash carries its own signer type contracts instead of
// importing them from @ledgerhq/coin-bitcoin. Unlike coin-bitcoin's
// BitcoinSigner (hw-app-btc-shaped, and a 3-arg SignerContext carrying a
// per-call `crypto` for its multi-currency dispatch), coin-zcash is
// single-currency, so it uses the standard framework `SignerContext<T>`
// (2-arg: deviceId, fn) like every other modern coin-module (kaspa, aleo).
// Which signing path a send takes depends on the bridge's mode: with the
// shielded engine every flow is signed as a PCZT (signPcztTransaction);
// without it (transparent-only mode, `src/legacy`) a transparent send is
// signed by the device's legacy transaction path (createPaymentTransaction).
// Kept named `BitcoinSigner` for continuity with the copied adapter code and
// tests.

export type BitcoinAddress = {
  publicKey: string;
  bitcoinAddress: string;
  chainCode: string;
};

export type ZcashAddress = {
  publicKey: string;
  address: string;
  chainCode: string;
};

export type ZcashViewKey = {
  viewKey: string;
};

export type ZcashShieldedAddress = {
  address: string;
};

/**
 * Structural mirror of the previous-transaction shape produced by the Bitcoin
 * signer's `splitTransaction` (`@ledgerhq/coin-bitcoin`'s `SignerTransaction`).
 */
export type SignerTransactionLike = {
  version: Uint8Array;
  inputs: {
    prevout: Uint8Array;
    script: Uint8Array;
    sequence: Uint8Array;
    tree?: Uint8Array;
  }[];
  outputs?: { amount: Uint8Array; script: Uint8Array }[];
  locktime?: Uint8Array;
  timestamp?: Uint8Array;
  nVersionGroupId?: Uint8Array;
  nExpiryHeight?: Uint8Array;
  extraData?: Uint8Array;
  // Raw hex of the source transaction. Set by the Zcash createSigner wrapper
  // around splitTransaction so toLegacyTransaction can populate
  // serializedPreviousTransactionOverride — required for any source tx that
  // carries a shielded bundle (Orchard), whose bytes are stripped by
  // serializeTransaction, causing the device to compute a wrong ZIP-244 txid.
  rawTxHex?: string;
};

/**
 * Structural mirror of `@ledgerhq/coin-bitcoin`'s `CreateTransaction` (the
 * argument of `BitcoinSigner.createPaymentTransaction`). Only the fields the
 * Zcash transparent signing flow needs are modelled. The 5th element of each
 * input tuple is the previous output's block height — the DMK signer derives
 * the Zcash consensus branch id from it.
 */
export type BitcoinCreateTransactionLike = {
  inputs: Array<
    [
      SignerTransactionLike,
      number,
      string | null | undefined,
      number | null | undefined,
      (number | null | undefined)?,
    ]
  >;
  associatedKeysets: string[];
  changePath?: string;
  outputScriptHex: string;
  lockTime?: number;
  blockHeight?: number;
  sigHashType?: number;
  segwit?: boolean;
  additionals: string[];
  expiryHeight?: Uint8Array;
  /**
   * Network the transaction belongs to; the signer picks the consensus branch id
   * from that network's activation heights. Mainnet when omitted.
   */
  network?: "mainnet" | "testnet";
  /** From this height, the signer uses the NU8 consensus branch id on `network`. */
  nu8ActivationHeight?: number;
  onDeviceStreaming?: (arg: { progress: number; total: number; index: number }) => void;
  onDeviceSignatureRequested?: () => void;
  onDeviceSignatureGranted?: () => void;
};

export interface BitcoinSigner {
  getAddress(path: string, display?: boolean): Promise<ZcashAddress>;
  getFullViewingKey(path: string): Promise<ZcashViewKey>;
  getShieldedAddress(path: string, display?: boolean): Promise<ZcashShieldedAddress>;
  signPcztTransaction(pczt: PcztTransaction): Promise<SignPcztTransactionResult>;
  /** Transparent send signed by the device, for hosts without the shielded engine (`src/legacy`). */
  createPaymentTransaction(arg: BitcoinCreateTransactionLike): Promise<string>;
}

export type SignerContext = FrameworkSignerContext<BitcoinSigner>;
