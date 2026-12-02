import type {
  MemberCredentials,
  Trustchain,
  TrustchainDeviceCallbacks,
  TrustchainMember,
  TrustchainResult,
} from "@ledgerhq/ledger-key-ring-protocol/types";

// Remove once the wallet pins an LKRP release that exports `TrustchainStream` (ts-libs#205).
export type TrustchainStreamView = {
  readonly path: string;
  readonly members: readonly TrustchainMember[];
  readonly closed: boolean;
};

export type GetOrCreateApp18TrustchainOptions = {
  /**
   * Required: left out, the SDK uses OWNER (0xffffffff). App-18 passes KEY_READER | KEY_CREATOR
   * (0x03). A member that is already enrolled keeps its permissions.
   */
  readonly softwareMemberPermissions: number;
  /**
   * When this trustchain still restores, the call throws `TrustchainAlreadyInitialized` (or
   * `...WithOtherSeed`) instead of creating over a state that still works.
   */
  readonly currentTrustchain?: Trustchain;
  readonly callbacks?: TrustchainDeviceCallbacks;
};

/**
 * The Ledger Sync SDK operations the Agent Intent flows need, over the App-18 application.
 *
 * Methods that sign with the device take no device id: the adapter is already bound to the
 * device session of the run. Reads use the member credentials and never touch the device.
 * Adapters need the LKRP release that carries the stream methods (ts-libs#205): 1.2.2 has none.
 */
export interface TrustchainPort {
  initMemberCredentials(): Promise<MemberCredentials>;

  restoreTrustchain(
    trustchain: Trustchain,
    memberCredentials: MemberCredentials,
  ): Promise<Trustchain>;

  /**
   * The application stream at `trustchain.applicationPath`. Without `ignorePermissionsChecks`, a
   * stream the backend does not list (missing, or replaced by a newer generation) throws
   * `TrustchainOutdated` instead of resolving to undefined.
   */
  getApplicationStream(
    trustchain: Trustchain,
    memberCredentials: MemberCredentials,
    options?: { readonly ignorePermissionsChecks?: boolean },
  ): Promise<TrustchainStreamView | undefined>;

  /**
   * Every stream at `pathPrefix` or below it, except the root, compared by whole path
   * components. A trailing `/` lists only the streams below. The backend lists the latest
   * generation of each stream only.
   */
  getStreams(
    trustchain: Trustchain,
    memberCredentials: MemberCredentials,
    options: { readonly pathPrefix: string; readonly ignorePermissionsChecks?: boolean },
  ): Promise<readonly TrustchainStreamView[]>;

  /**
   * Creates the trustchain root when the seed has none, otherwise restores it, and adds this
   * member to the App-18 stream when it is missing.
   */
  getOrCreateTrustchain(
    memberCredentials: MemberCredentials,
    options: GetOrCreateApp18TrustchainOptions,
  ): Promise<TrustchainResult>;

  /**
   * Creates the stream at `path` with `member` in it. Refuses a stream that already exists, a
   * generation replaced by a newer one, and what `addMemberToStream` refuses in the ancestors.
   */
  createStream(
    trustchain: Trustchain,
    path: string,
    member: TrustchainMember,
    callbacks?: TrustchainDeviceCallbacks,
  ): Promise<void>;

  /**
   * Adds `member` to the existing stream at `path`. Does nothing when the member is already there
   * with the same permissions. Refuses other permissions, a missing or closed stream, a
   * generation replaced by a newer one, and a stream below a missing, closed or outdated ancestor.
   */
  addMemberToStream(
    trustchain: Trustchain,
    path: string,
    member: TrustchainMember,
    callbacks?: TrustchainDeviceCallbacks,
  ): Promise<void>;

  /** Resolves to false when the stream is missing (a replaced generation included) or closed. */
  closeStream(
    trustchain: Trustchain,
    path: string,
    callbacks?: TrustchainDeviceCallbacks,
  ): Promise<boolean>;

  /**
   * Adds `member` to the latest stream of the application of `trustchain.applicationPath`, which
   * may be another application than App-18 (the App-16 grant), and resolves to that stream's path.
   * Refuses what `addMemberToStream` refuses.
   */
  addMemberToApplication(
    trustchain: Trustchain,
    member: TrustchainMember,
    callbacks?: TrustchainDeviceCallbacks,
  ): Promise<string>;
}
