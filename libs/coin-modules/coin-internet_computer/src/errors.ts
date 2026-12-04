/*
 * When the transferID/Memo is non number
 */
export class InvalidMemoICP extends Error {
  override name = "InvalidMemoICP";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "InvalidMemoICP");
    if (fields) Object.assign(this, fields);
  }
}

// Staking amount below the minimum neuron stake.
export class NotEnoughTransferAmount extends Error {
  override name = "NotEnoughTransferAmount";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "NotEnoughTransferAmount");
    if (fields) Object.assign(this, fields);
  }
}

// Requested dissolve delay below the network minimum (bounds passed as { minSeconds } at throw time).
export class ICPDissolveDelayLTMin extends Error {
  override name = "ICPDissolveDelayLTMin";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPDissolveDelayLTMin");
    if (fields) Object.assign(this, fields);
  }
}

// Requested dissolve delay above the network maximum (bounds passed as { maxSeconds } at throw time).
export class ICPDissolveDelayGTMax extends Error {
  override name = "ICPDissolveDelayGTMax";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPDissolveDelayGTMax");
    if (fields) Object.assign(this, fields);
  }
}

// Requested dissolve delay below the neuron's current delay (a neuron's delay can only increase).
export class ICPDissolveDelayLTCurrent extends Error {
  override name = "ICPDissolveDelayLTCurrent";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPDissolveDelayLTCurrent");
    if (fields) Object.assign(this, fields);
  }
}

// The amount to add to a dissolve delay is not a whole number of days above zero. Distinct from
// ICPDissolveDelayLTMin: the network minimum is not what was violated — nothing was entered to add.
export class ICPInvalidDissolveDelayIncrease extends Error {
  override name = "ICPInvalidDissolveDelayIncrease";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPInvalidDissolveDelayIncrease");
    if (fields) Object.assign(this, fields);
  }
}

// Referenced neuron is absent from the account's synced neuron set.
export class ICPNeuronNotFound extends Error {
  override name = "ICPNeuronNotFound";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPNeuronNotFound");
    if (fields) Object.assign(this, fields);
  }
}

// Hot key is not a valid principal.
export class ICPInvalidHotKey extends Error {
  override name = "ICPInvalidHotKey";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPInvalidHotKey");
    if (fields) Object.assign(this, fields);
  }
}

export class ICPHotKeyAlreadyExists extends Error {
  override name = "ICPHotKeyAlreadyExists";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPHotKeyAlreadyExists");
    if (fields) Object.assign(this, fields);
  }
}

// The canister accepts the controller as a hot key; it just grants nothing, since the controller can
// already vote and set following.
export class ICPHotKeyIsController extends Error {
  override name = "ICPHotKeyIsController";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPHotKeyIsController");
    if (fields) Object.assign(this, fields);
  }
}

// Split would leave less than the minimum stake on either resulting neuron.
export class ICPSplitNotAllowed extends Error {
  override name = "ICPSplitNotAllowed";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPSplitNotAllowed");
    if (fields) Object.assign(this, fields);
  }
}

// The neuron is spawning, so the canister refuses to spawn from it, or its maturity would not clear
// the minimum stake after modulation.
export class ICPSpawnNotAllowed extends Error {
  override name = "ICPSpawnNotAllowed";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPSpawnNotAllowed");
    if (fields) Object.assign(this, fields);
  }
}

// The canister refuses stake_maturity on a spawning or a dissolved neuron, and there is nothing to
// stake without maturity.
export class ICPStakeMaturityNotAllowed extends Error {
  override name = "ICPStakeMaturityNotAllowed";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPStakeMaturityNotAllowed");
    if (fields) Object.assign(this, fields);
  }
}

// The topic is outside FOLLOWABLE_TOPICS: one the canister has retired, or one the Ledger ICP app
// refuses to sign a follow on. The pickers never offer these, so this catches a transaction
// assembled some other way before it costs a signature.
export class ICPFollowTopicNotAllowed extends Error {
  override name = "ICPFollowTopicNotAllowed";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPFollowTopicNotAllowed");
    if (fields) Object.assign(this, fields);
  }
}

// More followees than a topic may hold (passed as { max } at throw time).
export class ICPTooManyFollowees extends Error {
  override name = "ICPTooManyFollowees";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPTooManyFollowees");
    if (fields) Object.assign(this, fields);
  }
}

// A followee entry that is not a neuron id ({ id } is the entry as given).
export class ICPInvalidFolloweeId extends Error {
  override name = "ICPInvalidFolloweeId";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPInvalidFolloweeId");
    if (fields) Object.assign(this, fields);
  }
}

// A neuron listed twice on one topic ({ id }, canonical): the tally would count it twice.
export class ICPDuplicateFollowee extends Error {
  override name = "ICPDuplicateFollowee";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPDuplicateFollowee");
    if (fields) Object.assign(this, fields);
  }
}

// The neuron lists itself ({ id }, canonical): accepted by the canister, but always an abstention
// in the tally.
export class ICPFolloweeIsSelf extends Error {
  override name = "ICPFolloweeIsSelf";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPFolloweeIsSelf");
    if (fields) Object.assign(this, fields);
  }
}

// Only a locked neuron can start dissolving (RequiresNotDissolving otherwise).
export class ICPStartDissolvingNotAllowed extends Error {
  override name = "ICPStartDissolvingNotAllowed";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPStartDissolvingNotAllowed");
    if (fields) Object.assign(this, fields);
  }
}

// Only a dissolving neuron can stop dissolving (RequiresDissolving on a locked or dissolved one).
export class ICPStopDissolvingNotAllowed extends Error {
  override name = "ICPStopDissolvingNotAllowed";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPStopDissolvingNotAllowed");
    if (fields) Object.assign(this, fields);
  }
}

// The neuron is not dissolved, or its stake is at or under the ledger fee, so the transfer disburse
// makes cannot be funded: the ledger refuses it after the signature.
export class ICPDisburseNotAllowed extends Error {
  override name = "ICPDisburseNotAllowed";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPDisburseNotAllowed");
    if (fields) Object.assign(this, fields);
  }
}

// The neuron already holds the canister's maximum of hot keys (passed as { max } at throw time).
export class ICPTooManyHotKeys extends Error {
  override name = "ICPTooManyHotKeys";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPTooManyHotKeys");
    if (fields) Object.assign(this, fields);
  }
}

// The top-up would leave the neuron's balance under the minimum stake, which refresh_neuron refuses
// once the transfer has settled ({ missing } is the shortfall in ICP, as of the last read).
export class ICPTopUpBelowMinimumStake extends Error {
  override name = "ICPTopUpBelowMinimumStake";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPTopUpBelowMinimumStake");
    if (fields) Object.assign(this, fields);
  }
}

// The stake transfer settled, but the neuron was not claimed or refreshed from it — governance
// refused, or the claim call itself was rejected: the ICP sits in the neuron's account, unclaimed.
// `reason` carries the network's own text.
export class ICPStakeNotRefreshed extends Error {
  override name = "ICPStakeNotRefreshed";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPStakeNotRefreshed");
    if (fields) Object.assign(this, fields);
  }
}

// Top-up cannot auto-refresh: the neuron's stake nonce is not recoverable from this account's history.
export class ICPStakeMemoNotRecoverable extends Error {
  override name = "ICPStakeMemoNotRecoverable";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPStakeMemoNotRecoverable");
    if (fields) Object.assign(this, fields);
  }
}

// A call was submitted but its outcome is unknown: no terminal status was observed, or — for a stake
// transfer, or the claim behind one — the attempt failed before one could be read, in which case
// `cause` carries that failure.
export class ICPCallUnconfirmed extends Error {
  override name = "ICPCallUnconfirmed";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPCallUnconfirmed");
    if (fields) Object.assign(this, fields);
  }
}

// A list_neurons read returned no reply. Distinct from ICPCallUnconfirmed: a read has no effect to
// be unsure about, so the neurons are simply unchanged and asking again is safe.
export class ICPNeuronsNotRead extends Error {
  override name = "ICPNeuronsNotRead";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPNeuronsNotRead");
    if (fields) Object.assign(this, fields);
  }
}

// Non-blocking notices surfaced on staking transactions.
export class ICPIncreaseStakeWarning extends Error {
  override name = "ICPIncreaseStakeWarning";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPIncreaseStakeWarning");
    if (fields) Object.assign(this, fields);
  }
}

export class ICPCreateNeuronWarning extends Error {
  override name = "ICPCreateNeuronWarning";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPCreateNeuronWarning");
    if (fields) Object.assign(this, fields);
  }
}

// Spawn / stake-maturity percentage is outside the valid 1–100 integer range.
export class ICPInvalidPercentage extends Error {
  override name = "ICPInvalidPercentage";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPInvalidPercentage");
    if (fields) Object.assign(this, fields);
  }
}

// The governance canister ran the command and refused it. The call reached the network, so this is
// not a delivery failure — its `reason` field carries the canister's own text (empty if it gave none).
export class ICPGovernanceRejected extends Error {
  override name = "ICPGovernanceRejected";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPGovernanceRejected");
    if (fields) Object.assign(this, fields);
  }
}

// The replica rejected the ingress message, or the node turned it away before replication: the
// call never executed. Distinct from ICPGovernanceRejected: nothing ran, and from
// ICPCallUnconfirmed: the outcome is known.
export class ICPCallRejected extends Error {
  override name = "ICPCallRejected";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPCallRejected");
    if (fields) Object.assign(this, fields);
  }
}

// The node answered a call with a 4xx (carried as `status`, its text as `reason`): it never took the
// message, so nothing ran. Distinct from a dropped connection, a 202 or a 5xx, after which the
// message may still execute. Only a call earns this: a refused read_state says nothing about the
// call it polls, and is treated as no answer.
export class ICPNodeRefused extends Error {
  override name = "ICPNodeRefused";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPNodeRefused");
    if (fields) Object.assign(this, fields);
  }
}

// The signed call is past its ingress expiry (carried as `expiresAt`, ms epoch). The node would
// refuse it, so it is never submitted; it has to be crafted and signed again.
export class ICPTransactionExpired extends Error {
  override name = "ICPTransactionExpired";
  [key: string]: unknown;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "ICPTransactionExpired");
    if (fields) Object.assign(this, fields);
  }
}

/** A coin-config value that breaks an invariant of its reader, such as a zero retry count. */
export class IcpInvalidConfigError extends Error {
  override name = "IcpInvalidConfigError";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message ?? "IcpInvalidConfigError");
    if (fields) Object.assign(this, fields);
  }
}

/** The transfer fee of the coin config no longer matches the fee the transaction was prepared with. */
export class ICPFeeChanged extends Error {
  override name = "ICPFeeChanged";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message ?? "ICPFeeChanged");
    if (fields) Object.assign(this, fields);
  }
}
