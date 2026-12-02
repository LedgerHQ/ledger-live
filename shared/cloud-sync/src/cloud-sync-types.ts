/** An access token of the Ledger Sync backend, as the Cloud Sync API takes it. */
export type JWT = {
  accessToken: string;
};

/** How `CloudSyncAuth.withAuth` gets its token: reuse it (`cache`), renew it (`refresh`), or not cache it. */
export type AuthCachePolicy = "no-cache" | "refresh" | "cache";

/**
 * The key of one synced data stream: where the stream lives on the Cloud Sync backend (`rootId`,
 * `path`) and how its data is encrypted. Cloud Sync never sees the key material.
 */
export type CloudSyncKey = Readonly<{
  rootId: string;
  path: string;
  encrypt: (data: Uint8Array) => Promise<Uint8Array>;
  decrypt: (data: Uint8Array) => Promise<Uint8Array>;
}>;

/**
 * Runs Cloud Sync calls with an access token for the stream. `policy` defaults to `cache`; an
 * implementation retries `job` with a fresh token when the token it gave has expired.
 */
export type CloudSyncAuth = Readonly<{
  withAuth: <T>(job: (jwt: JWT) => Promise<T>, policy?: AuthCachePolicy) => Promise<T>;
}>;

export class TrustchainOutdated extends Error {
  override name = "TrustchainOutdated";
  constructor() {
    super("Wallet sync data is outdated");
  }
}
