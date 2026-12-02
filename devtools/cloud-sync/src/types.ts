import type { AuthCachePolicy, JWT } from "@shared/cloud-sync";

// Structural copies of the v1 key ring types the host app hands over: no dependency on the protocol.
/** The host app's v1 trustchain. */
export type Trustchain = Readonly<{
  rootId: string;
  walletSyncEncryptionKey: string;
  applicationPath: string;
}>;

/** The host app's v1 member keypair. */
export type MemberCredentials = Readonly<{ pubkey: string; privatekey: string }>;

/** The part of the v1 trustchain SDK the Cloud Sync DevTool uses. */
export type TrustchainSDK = Readonly<{
  withAuth: <T>(
    trustchain: Trustchain,
    memberCredentials: MemberCredentials,
    job: (jwt: JWT) => Promise<T>,
    policy?: AuthCachePolicy,
  ) => Promise<T>;
  encryptUserData: (trustchain: Trustchain, data: Uint8Array) => Promise<Uint8Array>;
  decryptUserData: (trustchain: Trustchain, data: Uint8Array) => Promise<Uint8Array>;
}>;

/** Snapshot of the host app's current trustchain Redux state. */
export interface TrustchainLiveState {
  readonly memberCredentials: MemberCredentials | null;
  readonly trustchain: Trustchain | null;
}

/** Props contract for the Cloud Sync DevTool. Built by `@devtools/bindings`. */
export interface CloudSyncDevToolProps {
  readonly liveState: TrustchainLiveState | null;
  readonly createSdk: (options: { trustchainApiBaseUrl: string }) => TrustchainSDK;
  readonly cloudSyncApiBaseUrl: string;
  readonly trustchainApiBaseUrl: string;
  readonly walletSyncVersion?: number;
  readonly useProd?: boolean;
  readonly setUseProd?: (v: boolean) => void;
}
