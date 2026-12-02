export type AgentIntentEnvironment = "production" | "staging";

// Mirrors the SDK's `DirectApp16AccountAccessCompletion`; import it once agent-intent-sdk is in the catalog.
export type AgentAccountAccess = {
  /** Legacy wire name, kept for the completion payload. */
  readonly mode: "direct-app16-key-reader";
  readonly environment: AgentIntentEnvironment;
  readonly trustchainId: string;
  readonly applicationPath: string;
};

export type AgentRecoveryProof = {
  readonly previousTrustchainId: string;
  readonly requestSignature: string;
};

/**
 * What the agent is told once the device steps are done. An enrollment carries `accountAccess`
 * when the user granted it; a recovery carries its proof and no account access.
 */
export type AgentEnrollmentResult =
  | {
      readonly kind: "enrollment";
      readonly agentPubkey: string;
      readonly trustchainId: string;
      readonly accountAccess?: AgentAccountAccess;
    }
  | {
      readonly kind: "recovery";
      readonly agentPubkey: string;
      readonly trustchainId: string;
      readonly recovery: AgentRecoveryProof;
    };
