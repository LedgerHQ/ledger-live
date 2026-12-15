export class UserRefusedOnDevice extends Error {
  override name = "UserRefusedOnDevice";
  constructor(message?: string) {
    super(message || "UserRefusedOnDevice");
  }
}

/**
 * `errorCode` the Zcash signer kit reports when the Zcash app installed on the
 * device cannot read a V6 (ZIP-229) source transaction. Not a device status word:
 * the kit raises it from the app version, before any APDU is sent.
 */
export const UNSUPPORTED_V6_TRANSACTION_ERROR_CODE = "unsupported_v6_transaction";

/**
 * `_tag` of that same kit error. Matched alongside the code, so a rename of either
 * one on its own still reaches the mapping rather than degrading to a bare tag.
 * Both are strings the kit does not export; until it does, this is the guard.
 */
export const UNSUPPORTED_V6_TRANSACTION_ERROR_TAG = "UnsupportedV6TransactionError";

/**
 * Spending a UTXO whose source transaction is a V6 (Ironwood) one, on a Zcash app
 * that predates V6 support.
 *
 * The app rejects such a transaction before signing anything, so this reports a
 * limitation of the installed app. The default message stands in for the signer
 * kit's own, which names the installed version; neither names a version to install.
 */
export class UnsupportedV6SourceTransaction extends Error {
  override name = "UnsupportedV6SourceTransaction";
  constructor(message?: string) {
    super(
      message ||
        "The Zcash app version installed on the device does not support V6 (Ironwood) source transactions, so a UTXO received from one cannot be signed. Support is expected in a future Zcash app update.",
    );
  }
}

/**
 * `errorCode` and `_tag` the Zcash signer kit reports, before any APDU, for a V7
 * (ZIP 248) source transaction: no Zcash app reads one on the transparent path.
 */
export const UNSUPPORTED_V7_TRANSACTION_ERROR_CODE = "unsupported_v7_transaction";
export const UNSUPPORTED_V7_TRANSACTION_ERROR_TAG = "UnsupportedV7TransactionError";

/** Spending a UTXO whose source transaction is a V7 (ZIP 248) one. */
export class UnsupportedV7SourceTransaction extends Error {
  override name = "UnsupportedV7SourceTransaction";
  constructor() {
    super(
      "The Zcash app does not support V7 (ZIP 248) source transactions, so a UTXO received from one cannot be signed.",
    );
  }
}

/**
 * `errorCode` the Zcash signer kit reports when the device refuses an output that
 * carries the receivers of the unified address the user entered. Not a device
 * status word, and a string the kit does not export.
 */
export const USER_ADDRESS_REFUSED_ERROR_CODE = "user_address_refused";

/** `_tag` of that same kit error, matched alongside the code like the V6 pair above. */
export const USER_ADDRESS_REFUSED_ERROR_TAG = "UserAddressRefusedError";

/**
 * The device refused an output carrying the receivers of the address the user
 * entered, so it could not display that address as typed.
 */
export class UserAddressRefusedOnDevice extends Error {
  override name = "UserAddressRefusedOnDevice";
  constructor(message?: string) {
    super(
      message ||
        "The device refused the output that carried the receivers of the address you entered.",
    );
  }
}

/**
 * `errorCode` the Zcash signer kit reports when the installed Zcash app cannot take
 * a declared output account. Not a device status word: the kit raises it from the
 * app version, before any APDU is sent.
 */
export const UNSUPPORTED_OUTPUT_ACCOUNT_ERROR_CODE = "unsupported_output_account";

/** `_tag` of that same kit error, matched alongside the code like the pairs above. */
export const UNSUPPORTED_OUTPUT_ACCOUNT_ERROR_TAG = "UnsupportedOutputAccountDeclarationError";

/**
 * `errorCode` the Zcash signer kit reports when the device refuses the declaration
 * that an output goes to another account of the same seed.
 */
export const OUTPUT_ACCOUNT_REFUSED_ERROR_CODE = "output_account_refused";

/** `_tag` of that same kit error. */
export const OUTPUT_ACCOUNT_REFUSED_ERROR_TAG = "OutputAccountRefusedError";

/**
 * The installed Zcash app cannot take the declaration that an output goes to
 * another account of the seed. Signing the same transaction without the
 * declaration is still possible.
 */
export class ZcashOutputAccountNotSupported extends Error {
  override name = "ZcashOutputAccountNotSupported";
  constructor(message?: string) {
    super(
      message ||
        "The Zcash app version installed on the device does not support declaring a transfer to another account of the seed.",
    );
  }
}

/** The device refused the declaration that an output goes to another account of the seed. */
export class ZcashOutputAccountRefused extends Error {
  override name = "ZcashOutputAccountRefused";
  constructor(message?: string) {
    super(
      message ||
        "The device refused the declaration that this transfer goes to another account of your seed.",
    );
  }
}
