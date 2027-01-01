import { WALLET_API_VERSION } from "../../wallet-api/constants";
import type { AnyAccountId, WalletApiAccountId } from "@ledgerhq/types-live";
import { LiveAppManifest } from "../../platform/types";
import { getWalletApiIdFromAccountId } from "../converters";
import semver from "semver";

/**
 * Determines if a manifest uses (Ledger Live) account ID format or UUID (Wallet API) format.
 * @param manifest - The live app manifest to check
 * @returns true if the manifest uses encoded format (v3+ dapp), false otherwise
 */
export function usesEncodedAccountIdFormat(manifest: LiveAppManifest): boolean {
  return (
    "dapp" in manifest &&
    !!manifest.apiVersion &&
    semver.satisfies(WALLET_API_VERSION, manifest.apiVersion)
  );
}

/** The dapp connector "v3" selects `accountId` itself, live apps and dapp browser <=v2 select `walletApiAccountId`. */
export function deriveAccountIdForManifest(
  accountId: AnyAccountId,
  walletApiAccountId: WalletApiAccountId,
  manifest: LiveAppManifest,
): WalletApiAccountId {
  if (usesEncodedAccountIdFormat(manifest)) {
    return getWalletApiIdFromAccountId(accountId);
  }
  return walletApiAccountId;
}
