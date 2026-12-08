/** An access token of the Ledger Sync backend, as the Cloud Sync API takes it. */
export type JWT = {
  accessToken: string;
};

/** How a `CloudSyncAuth` gets its token: reuse it (`cache`), renew it (`refresh`), or not cache it. */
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
 * Runs a Cloud Sync call with an access token for the stream. `policy` defaults to `cache`; an
 * implementation retries `job` with a fresh token when the token it gave has expired.
 */
export type CloudSyncAuth = <T>(
  job: (jwt: JWT) => Promise<T>,
  policy?: AuthCachePolicy,
) => Promise<T>;
