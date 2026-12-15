import type { WalletHandlers } from "@ledgerhq/wallet-api-server";
import {
  bitcoinFamilyAccountGetAddressLogic,
  bitcoinFamilyAccountGetAddressesLogic,
  bitcoinFamilyAccountGetPublicKeyLogic,
  bitcoinFamilyAccountGetXPubLogic,
} from "../logic/bitcoin";
import type { HandlerDeps } from "./types";

type BitcoinHandlerDeps = Pick<HandlerDeps, "manifest" | "accounts" | "tracking">;

export function createBitcoinGetAddressHandler(
  getDeps: () => BitcoinHandlerDeps,
): WalletHandlers["bitcoin.getAddress"] {
  return ({ accountId, derivationPath }) => {
    const { manifest, accounts, tracking } = getDeps();
    return bitcoinFamilyAccountGetAddressLogic(
      { manifest, accounts, tracking },
      accountId,
      derivationPath,
    );
  };
}

export function createBitcoinGetAddressesHandler(
  getDeps: () => BitcoinHandlerDeps,
): WalletHandlers["bitcoin.getAddresses"] {
  return ({ accountId, intentions }) => {
    const { manifest, accounts, tracking } = getDeps();
    return bitcoinFamilyAccountGetAddressesLogic(
      { manifest, accounts, tracking },
      accountId,
      intentions,
    );
  };
}

export function createBitcoinGetPublicKeyHandler(
  getDeps: () => BitcoinHandlerDeps,
): WalletHandlers["bitcoin.getPublicKey"] {
  return ({ accountId, derivationPath }) => {
    const { manifest, accounts, tracking } = getDeps();
    return bitcoinFamilyAccountGetPublicKeyLogic(
      { manifest, accounts, tracking },
      accountId,
      derivationPath,
    );
  };
}

export function createBitcoinGetXPubHandler(
  getDeps: () => BitcoinHandlerDeps,
): WalletHandlers["bitcoin.getXPub"] {
  return ({ accountId }) => {
    const { manifest, accounts, tracking } = getDeps();
    return bitcoinFamilyAccountGetXPubLogic({ manifest, accounts, tracking }, accountId);
  };
}
