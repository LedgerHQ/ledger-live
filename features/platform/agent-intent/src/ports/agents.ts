import type { AgentSource } from "../internals/agentIntentSdk/enrollment";

export type AgentProfileInput = {
  readonly name: string;
  readonly description: string;
  readonly source: AgentSource;
  readonly iconRef?: string;
};

/** The BFF agent profile endpoints, authenticated by the app. */
export interface AgentProfilePort {
  create(agentPublicKey: string, profile: AgentProfileInput): Promise<void>;
  /** Keeps the stored avatar; `missing` when the agent has no profile to update. */
  update(agentPublicKey: string, profile: AgentProfileInput): Promise<"updated" | "missing">;
  delete(agentPublicKey: string): Promise<void>;
}

export type PossibleCommit = {
  readonly signature: string;
  readonly agentKey: string;
  /**
   * The trustchain the device step ran on: only a listing of it, or a delivery for it, clears the
   * mark.
   */
  readonly trustchainId: string;
  /** The request's own expiry: the store may drop the mark after it. */
  readonly expiresAt: string;
};

/**
 * Requests whose device step may have committed, kept across app restarts: a rejection sent
 * after a commit would tell an agent it has no access while it has.
 */
export interface PossibleCommitStorePort {
  /** Keeps the marks of the same request on other trustchains. */
  mark(commit: PossibleCommit): Promise<void>;
  /** Whether a mark exists for the request: on this trustchain when given, else on any. */
  has(signature: string, trustchainId?: string): Promise<boolean>;
  /** Whether an unexpired mark exists for the agent under any request. */
  hasForAgent(agentKey: string): Promise<boolean>;
  /** Forgets the request's mark on this trustchain only. */
  forget(signature: string, trustchainId: string): Promise<void>;
}

/** The wallet's Ledger Sync membership, which only its WalletSync flows can change. */
export interface App16MembershipPort {
  /** Undefined when Ledger Sync is off or its members cannot be read. */
  hasMember(agentPublicKey: string): Promise<boolean | undefined>;
  removeMember(agentPublicKey: string): Promise<void>;
}
