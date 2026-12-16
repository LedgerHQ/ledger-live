import type { AgentIntentEnvironment } from "@domain/entity-agent-intent-identity";
import type { AgentSource as SdkAgentSource } from "../internals/agentIntentSdk/enrollment";
import type { EnrollmentChannelWebSocketFactory } from "../internals/agentIntentSdk/enrollmentChannel";

/** Where the agent runs, from its link; the profile stores it. */
export type AgentSource = SdkAgentSource;

/** Opens the relay's WebSocket, for an app or a test that brings its own. */
export type AgentRelayWebSocketFactory = EnrollmentChannelWebSocketFactory;

/** The wallet's Ledger Sync trustchain, as its store holds it. */
export type LedgerSyncContext = {
  readonly rootId: string;
  readonly applicationPath: string;
  readonly environment: AgentIntentEnvironment;
};

/** Wire shape of the enrollment completion; the mode name predates the OWNER-based permission. */
export type App16AccountAccess = {
  readonly mode: "direct-app16-key-reader";
  readonly environment: AgentIntentEnvironment;
  readonly trustchainId: string;
  readonly applicationPath: string;
};

/** The App-18 stream an enrollment added the agent to. */
export type App18AgentAccess = { readonly trustchainId: string; readonly streamPath: string };
