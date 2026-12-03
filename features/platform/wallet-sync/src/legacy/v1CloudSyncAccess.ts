import type { CloudSyncAuth, JWT, AuthCachePolicy } from "@shared/cloud-sync";
import type { EncryptionKey } from "@shared/key-store";

/** The v1 trustchain, as the legacy callers hold it: the stream's location and its key. */
export type V1Trustchain = Readonly<{
  rootId: string;
  walletSyncEncryptionKey: string;
  applicationPath: string;
}>;

/** The v1 member keypair, which the v1 SDK authenticates with. */
export type V1MemberCredentials = Readonly<{ pubkey: string; privatekey: string }>;

/** The part of the v1 trustchain SDK the legacy Cloud Sync callers use. */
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

/** The encryption key of a v1 trustchain: its root as `id`, its application path, its v1 encryption. */
export function v1EncryptionKey(
  trustchainSdk: V1TrustchainSdk,
  trustchain: V1Trustchain,
): EncryptionKey {
  return {
    id: trustchain.rootId,
    path: trustchain.applicationPath,
    encrypt: data => trustchainSdk.encryptUserData(trustchain, data),
    decrypt: data => trustchainSdk.decryptUserData(trustchain, data),
  };
}

/** The Cloud Sync auth of a v1 member of `trustchain`. */
export function v1CloudSyncAuth(
  trustchainSdk: V1TrustchainSdk,
  trustchain: V1Trustchain,
  memberCredentials: V1MemberCredentials,
): CloudSyncAuth {
  return {
    withAuth: (job, policy) => trustchainSdk.withAuth(trustchain, memberCredentials, job, policy),
  };
}
