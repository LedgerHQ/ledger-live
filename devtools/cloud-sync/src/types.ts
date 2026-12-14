import type {
  V1MemberCredentials,
  V1Trustchain,
  V1TrustchainSdk,
} from "@features/platform-wallet-sync/legacy";

/** Snapshot of the host app's current trustchain Redux state. */
export interface TrustchainLiveState {
  readonly memberCredentials: V1MemberCredentials | null;
  readonly trustchain: V1Trustchain | null;
}

/** Props contract for the Cloud Sync DevTool. Built by `@devtools/bindings`. */
export interface CloudSyncDevToolProps {
  readonly liveState: TrustchainLiveState | null;
  readonly createSdk: (options: { trustchainApiBaseUrl: string }) => V1TrustchainSdk;
  readonly cloudSyncApiBaseUrl: string;
  readonly trustchainApiBaseUrl: string;
  readonly walletSyncVersion?: number;
  readonly useProd?: boolean;
  readonly setUseProd?: (v: boolean) => void;
}
