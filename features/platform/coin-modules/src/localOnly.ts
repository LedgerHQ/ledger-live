import type { AccountUUID } from "@domain/entity-account";

const LOCAL_ONLY_NETWORKS: ReadonlySet<string> = new Set([
  "zcash",
  "zcash_regtest",
  "zcash_testnet",
]);

/** A network whose viewing keys and decrypted notes never reach a remote backend, whatever the remote config says. */
export function isLocalOnlyNetwork(network: string): boolean {
  return LOCAL_ONLY_NETWORKS.has(network);
}

/** Per-account secrets such as a viewing key: never written to the account stores nor synchronized. */
export type AccountSecretProvider<
  Secrets extends Record<string, unknown> = Record<string, unknown>,
> = {
  getSecrets(accountUUID: AccountUUID): Promise<Secrets | undefined>;
};
