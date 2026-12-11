import type { AuthCachePolicy, CloudSyncAuth, CloudSyncKey, JWT } from "@shared/cloud-sync";

/** The v1 trustchain, as the legacy callers hold it: the stream's location and its key. */
export type V1Trustchain = Readonly<{
  rootId: string;
  walletSyncEncryptionKey: string;
  applicationPath: string;
}>;

/** The keypair a v1 member authenticates with: `v1CloudSyncAuth` hands it to the v1 SDK. */
export type V1MemberCredentials = Readonly<{ pubkey: string; privatekey: string }>;

/** The part of the v1 SDK that `v1CloudSyncKey` and `v1CloudSyncAuth` call: pass the app's SDK. */
export type V1TrustchainSdk = Readonly<{
  withAuth: <T>(
    trustchain: V1Trustchain,
    memberCredentials: V1MemberCredentials,
    job: (jwt: JWT) => Promise<T>,
    policy?: AuthCachePolicy,
  ) => Promise<T>;
  encryptUserData: (trustchain: V1Trustchain, data: Uint8Array) => Promise<Uint8Array>;
  decryptUserData: (trustchain: V1Trustchain, data: Uint8Array) => Promise<Uint8Array>;
}>;

/** The Cloud Sync key of a v1 trustchain: its root and application path, its v1 encryption. */
export function v1CloudSyncKey(
  trustchainSdk: V1TrustchainSdk,
  trustchain: V1Trustchain,
): CloudSyncKey {
  return {
    rootId: trustchain.rootId,
    path: trustchain.applicationPath,
    encrypt: data => trustchainSdk.encryptUserData(trustchain, data),
    decrypt: data => trustchainSdk.decryptUserData(trustchain, data),
  };
}

/** Maps a v1 member of `trustchain` to a `CloudSyncAuth`, for any v1 caller of Cloud Sync. */
export function v1CloudSyncAuth(
  trustchainSdk: V1TrustchainSdk,
  trustchain: V1Trustchain,
  memberCredentials: V1MemberCredentials,
): CloudSyncAuth {
  return (job, policy) => trustchainSdk.withAuth(trustchain, memberCredentials, job, policy);
}
