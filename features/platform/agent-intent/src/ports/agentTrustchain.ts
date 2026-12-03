import type {
  MemberCredentials,
  Trustchain,
  TrustchainDeviceCallbacks,
  TrustchainMember,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import type { TrustchainPort, TrustchainStreamView } from "./trustchain";

// Remove once the wallet pins the LKRP of ts-libs#205, which declares these methods.
export interface AgentTrustchainPort extends Pick<
  TrustchainPort,
  "restoreTrustchain" | "getApplicationStream"
> {
  getStreams(
    trustchain: Trustchain,
    memberCredentials: MemberCredentials,
    options: { readonly pathPrefix: string; readonly ignorePermissionsChecks?: boolean },
  ): Promise<readonly TrustchainStreamView[]>;
  createStreamWithDevice(
    deviceId: string,
    trustchain: Trustchain,
    path: string,
    member: TrustchainMember,
    callbacks?: TrustchainDeviceCallbacks,
  ): Promise<void>;
  closeStreamWithDevice(
    deviceId: string,
    trustchain: Trustchain,
    path: string,
    callbacks?: TrustchainDeviceCallbacks,
  ): Promise<boolean>;
  addMemberToApplicationWithDevice(
    deviceId: string,
    trustchain: Trustchain,
    member: TrustchainMember,
    callbacks?: TrustchainDeviceCallbacks,
  ): Promise<string>;
}

/** The App-18 SDK of one Device Intent session, so its device login is shared by every step. */
export type AgentDeviceSession = {
  readonly sdk: AgentTrustchainPort;
  readonly deviceId: string;
  readonly callbacks?: TrustchainDeviceCallbacks;
};
