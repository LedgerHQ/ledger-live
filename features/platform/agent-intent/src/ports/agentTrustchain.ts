import type {
  TrustchainDeviceCallbacks,
  TrustchainSDK,
} from "@ledgerhq/ledger-key-ring-protocol/types";

/** The App-18 SDK calls the agent steps make. */
export type AgentTrustchainPort = Pick<
  TrustchainSDK,
  | "restoreTrustchain"
  | "getApplicationStream"
  | "getStreams"
  | "createStreamWithDevice"
  | "closeStreamWithDevice"
  | "addMemberToApplicationWithDevice"
>;

/** The App-18 SDK of one Device Intent session, so its device login is shared by every step. */
export type AgentDeviceSession = {
  readonly sdk: AgentTrustchainPort;
  readonly deviceId: string;
  readonly callbacks?: TrustchainDeviceCallbacks;
};
