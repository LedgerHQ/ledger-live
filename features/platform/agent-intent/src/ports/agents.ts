import type { AgentSource } from "../agents/agentAccess";

export type AgentProfileInput = {
  readonly name: string;
  readonly description: string;
  readonly source: AgentSource;
  readonly iconRef?: string;
};

/** The BFF agent profile endpoints, authenticated by the app. */
export interface AgentProfilePort {
  create(agentPublicKey: string, profile: AgentProfileInput): Promise<void>;
  /** Keeps the stored avatar when `iconRef` is absent; `missing` when the agent has no profile. */
  update(agentPublicKey: string, profile: AgentProfileInput): Promise<"updated" | "missing">;
  delete(agentPublicKey: string): Promise<void>;
}

/**
 * How long a record outlives the device step it stands for: past the time a write whose response
 * was lost takes to be listed, after which the agents list is the record.
 */
export const POSSIBLE_COMMIT_RETENTION_MS = 15 * 60 * 1000;

/** One device step attempt that may have committed, or one stream a removal closes. */
export type PossibleCommit = {
  /**
   * Unique per attempt: a failure clears only its own record, never another attempt's. A removal's
   * is per stream, shared by its retries, which write it again.
   */
  readonly attempt: string;
  /** The enrollment request of the attempt; absent on a removal's record. */
  readonly signature?: string;
  readonly agentKey: string;
  /** The trustchain the device step ran on. */
  readonly trustchainId: string;
  /** Set for a Ledger Sync grant: the agent may hold account access. */
  readonly accountAccess?: boolean;
  /**
   * Set on an App-18 record once its write is known done: the stream the agent was added to. On a
   * removal's record: the stream it closes.
   */
  readonly streamPath?: string;
  /**
   * The store keeps the record until then, and every query ignores it from then on. While the
   * step may still write, past its last allowed write (the request's expiry, or
   * `DEVICE_STEP_WINDOW_MS` after the step started); once it settled,
   * `POSSIBLE_COMMIT_RETENTION_MS` after that. A removal's record: past the closes' last allowed
   * write (`DEVICE_STEP_WINDOW_MS` after it was written), then `POSSIBLE_COMMIT_RETENTION_MS`, or
   * that long after a later failure.
   */
  readonly keepUntil: string;
};

/**
 * Device step attempts that may have committed, and streams a removal closes, kept across app
 * restarts: a rejection, a completion without account access or a removal, sent after a commit
 * or on a lagging listing, would tell an agent or the user it has no access while it has. Agent
 * keys are lowercase hex, in records and queries.
 */
export interface PossibleCommitStorePort {
  /** Writes this attempt's record, over its earlier one. */
  mark(commit: PossibleCommit): Promise<void>;
  /** Forgets this attempt's record only: its device step committed nothing. */
  forget(attempt: string): Promise<void>;
  /** Whether a record of the agent, of any request or removal, exists: on this trustchain when given. */
  hasForAgent(agentKey: string, trustchainId?: string): Promise<boolean>;
  /** Whether a record of the agent, under any request, on this trustchain has `accountAccess`. */
  hasAccountAccessForAgent(agentKey: string, trustchainId: string): Promise<boolean>;
  /**
   * Whether an App-18 or removal record (without `accountAccess`) of the agent, under any request,
   * on this trustchain has no `streamPath`, or one outside `listedStreamPaths` (compared exactly, as
   * the App-18 SDK lists them): a stream may hold the agent that the listing does not show yet.
   */
  hasUnlistedStreamForAgent(
    agentKey: string,
    trustchainId: string,
    listedStreamPaths: readonly string[],
  ): Promise<boolean>;
  /** Forgets the agent's `accountAccess` records on this trustchain, once its grant was removed. */
  forgetAccountAccessForAgent(agentKey: string, trustchainId: string): Promise<void>;
  /** Forgets the agent's records on this trustchain, once its removal from it completed. */
  forgetAgent(agentKey: string, trustchainId: string): Promise<void>;
}

/** The wallet's Ledger Sync membership, which only its WalletSync flows can change. */
export interface App16MembershipPort {
  /**
   * The current membership, read again on each call (a removal reads it before and after its
   * steps); undefined when Ledger Sync is off or its members cannot be read.
   */
  hasMember(agentPublicKey: string): Promise<boolean | undefined>;
  removeMember(agentPublicKey: string): Promise<void>;
}
