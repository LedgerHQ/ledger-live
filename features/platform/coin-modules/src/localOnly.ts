/**
 * Networks whose viewing keys and decrypted note history must never leave the device process.
 * Any remote source (`portfolio-service`, A4, coin-service) must refuse these networks regardless
 * of remote configuration.
 */
export const LOCAL_ONLY_NETWORKS: ReadonlySet<string> = new Set(["zcash", "zcash_testnet"]);

export function isLocalOnlyNetwork(network: string): boolean {
  return LOCAL_ONLY_NETWORKS.has(network);
}

/**
 * In-memory / `SecretStore`-backed provider for per-account secrets (e.g. Zcash UFVK, Aleo view
 * key). Never written to the account stores (`StateStore`/`HistoryStore`) or synchronized via Ledger Sync.
 */
export type AccountSecretProvider<
  Secrets extends Record<string, unknown> = Record<string, unknown>,
> = {
  getSecrets(accountUUID: string): Promise<Secrets | undefined>;
};
