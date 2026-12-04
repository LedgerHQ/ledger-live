import { Principal } from "@icp-sdk/core/principal";
import {
  KNOWN_TOPICS,
  LAST_SYNC_THRESHOLD_IN_DAYS,
  MAINNET_GOVERNANCE_CANISTER_ID,
  MAX_AGE_BONUS,
  MAX_DISSOLVE_DELAY_BONUS,
  MAX_HOT_KEYS_PER_NEURON,
  MAX_NEURON_AGE_FOR_AGE_BONUS,
  MAX_NEURON_ID,
  NNS_CLEAR_FOLLOWING_AFTER_SECONDS,
  NNS_MATURITY_MODULATION_WORST_CASE_PERCENT,
  NNS_MAXIMUM_DISSOLVE_DELAY,
  NNS_MINIMUM_DISSOLVE_DELAY_TO_VOTE,
  NNS_START_REDUCING_VOTING_POWER_AFTER_SECONDS,
  SECONDS_IN_DAY,
  SECONDS_IN_HOUR,
  SECONDS_IN_MINUTE,
  SECONDS_IN_MONTH,
  SECONDS_IN_YEAR,
} from "../consts";
import { AccountIdentifier, SubAccount } from "../logic/accountIdentifier";
import { fromOpt } from "../network/candid";
import type { ICPTransactionType, Transaction } from "../types/common";
import {
  ICPNeuron,
  ListNeuronsResponse,
  NeuronCommandOutcome,
  NeuronsData,
  NeuronState,
  RawNeuron,
  RawNeuronInfo,
} from "../types/neuron";

// ---- raw candid decode → normalized ICPNeuron --------------------------------------------------

/** Derive a neuron's ledger account identifier (hex) from its 32-byte governance subaccount. */
export const neuronAccountIdentifier = (subaccount: Uint8Array | number[]): string => {
  const subAccount = SubAccount.fromBytes(Uint8Array.from(subaccount));
  if (subAccount instanceof Error) throw subAccount;
  return AccountIdentifier.fromPrincipal({
    principal: Principal.fromText(MAINNET_GOVERNANCE_CANISTER_ID),
    subAccount,
  }).toHex();
};

// The voting-power fields appear on both the Neuron and the NeuronInfo record. NeuronInfo is the
// canister's own computed view, so prefer it and fall back to the full neuron.
const pick = <T>(fromInfo: ([] | [T]) | undefined, fromNeuron: [] | [T]): T | undefined =>
  (fromInfo && fromOpt(fromInfo)) ?? fromOpt(fromNeuron);

const toICPNeuron = (raw: RawNeuron, info?: RawNeuronInfo): ICPNeuron => {
  const id = fromOpt(raw.id)?.id;
  const dissolveState = fromOpt(raw.dissolve_state);
  const controller = fromOpt(raw.controller)?.toText();
  const votingPowerRefreshedTimestampSeconds = pick(
    info?.voting_power_refreshed_timestamp_seconds,
    raw.voting_power_refreshed_timestamp_seconds,
  );
  const decidingVotingPower = pick(info?.deciding_voting_power, raw.deciding_voting_power);
  const potentialVotingPower = pick(info?.potential_voting_power, raw.potential_voting_power);
  return {
    accountIdentifier: neuronAccountIdentifier(raw.account),
    state: (info?.state ?? NeuronState.Unspecified) as NeuronState,
    dissolveDelaySeconds: info?.dissolve_delay_seconds ?? 0n,
    ageSeconds: info?.age_seconds ?? 0n,
    cachedNeuronStakeE8s: raw.cached_neuron_stake_e8s,
    neuronFeesE8s: raw.neuron_fees_e8s,
    maturityE8sEquivalent: raw.maturity_e8s_equivalent,
    stakedMaturityE8sEquivalent: fromOpt(raw.staked_maturity_e8s_equivalent) ?? 0n,
    createdTimestampSeconds: raw.created_timestamp_seconds,
    hotKeys: raw.hot_keys.map(p => p.toText()),
    followees: raw.followees.map(([topic, { followees }]) => ({
      topic,
      followeeIds: followees.map(f => f.id),
    })),
    autoStakeMaturity: fromOpt(raw.auto_stake_maturity) ?? false,
    // Omitted when absent (not set to undefined) for exactOptionalPropertyTypes.
    ...(id !== undefined && { id }),
    ...(dissolveState !== undefined && { dissolveState }),
    ...(controller !== undefined && { controller }),
    ...(votingPowerRefreshedTimestampSeconds !== undefined && {
      votingPowerRefreshedTimestampSeconds,
    }),
    ...(decidingVotingPower !== undefined && { decidingVotingPower }),
    ...(potentialVotingPower !== undefined && { potentialVotingPower }),
  };
};

/** Fold a `list_neurons` response (full neurons + per-neuron info) into a NeuronsData snapshot. */
export const toNeuronsData = (
  response: ListNeuronsResponse,
  lastUpdatedMSecs: number = Date.now(),
): NeuronsData => {
  const infoById = new Map<bigint, RawNeuronInfo>(response.neuron_infos);
  const neurons = response.full_neurons.map(raw =>
    toICPNeuron(raw, fromOpt(raw.id) ? infoById.get(fromOpt(raw.id)!.id) : undefined),
  );
  return new NeuronsData(neurons, lastUpdatedMSecs);
};

// ---- neuron ids --------------------------------------------------------------------------------

export type NeuronIdReading =
  | { id: string; issue?: undefined }
  | { id?: undefined; issue: "notANeuronId" | "outOfRange" };

/**
 * Decimal digits only, as the builder requires, and between 1 and MAX_NEURON_ID. The id comes back
 * canonical, since `0123` and `123` are the same neuron.
 */
export const parseNeuronId = (text: string): NeuronIdReading => {
  if (!/^\d+$/.test(text)) return { issue: "notANeuronId" };
  const value = BigInt(text);
  if (value === 0n || value > MAX_NEURON_ID) return { issue: "outOfRange" };
  return { id: value.toString() };
};

// ---- state / dissolve --------------------------------------------------------------------------

export type NeuronActionPermissions = {
  canStartDissolving: boolean;
  canStopDissolving: boolean;
};

/**
 * The neuron's state as the canister would report it now, not as the snapshot did.
 *
 * `state` is `NeuronInfo.state` at the last device-signed read, but a dissolving neuron passes its
 * unlock time on its own and is then Dissolved on-chain, where a gate keyed on the snapshot still
 * offers Stop dissolving (refused with RequiresDissolving), withholds Disburse and counts the neuron
 * as a voter. `dissolveState` is the live anchor: the canister's own `Neuron::state(now)` derives
 * Locked / Dissolving / Dissolved from it the same way (`dissolve_state_and_age.rs`, `current_state`).
 *
 * The snapshot verdict stands in two cases. Spawning is decided by `spawn_at_timestamp_seconds`,
 * which the wallet does not decode, and a spawning child's dissolve state is an unlock time seven
 * days out — read on its own that is Dissolving, which would re-offer Stake maturity. It stands past
 * the seven days too: the mint clears `spawn_at` and leaves the child dissolved on-chain, which the
 * snapshot cannot see, so the card keeps saying Spawning and offers nothing until a device-signed
 * read — the safe direction, and the one place this helper chooses not to be live. And with no
 * dissolve state there is nothing to derive from.
 */
export const neuronState = (
  neuron: ICPNeuron,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): NeuronState => {
  const { dissolveState, state } = neuron;
  if (state === NeuronState.Spawning || dissolveState === undefined) return state;
  if ("DissolveDelaySeconds" in dissolveState) {
    // A zero fixed delay is dissolved, as the canister reads it (`neuron/types.rs`,
    // dissolved_at_timestamp_seconds).
    return dissolveState.DissolveDelaySeconds > 0n ? NeuronState.Locked : NeuronState.Dissolved;
  }
  return dissolveState.WhenDissolvedTimestampSeconds > BigInt(nowSeconds)
    ? NeuronState.Dissolving
    : NeuronState.Dissolved;
};

/**
 * Which dissolve transitions the neuron's current state allows. Disburse is not among them: it has
 * a fee floor as well as a state, so it is neuronCanDisburse, beside split, spawn and stake
 * maturity — a state-only answer here reads as "may disburse", and once was.
 */
export const getNeuronActionPermissions = (
  neuron: ICPNeuron,
  nowSeconds?: number,
): NeuronActionPermissions => {
  const state = neuronState(neuron, nowSeconds);
  return {
    canStartDissolving: state === NeuronState.Locked,
    canStopDissolving: state === NeuronState.Dissolving,
  };
};

/** A dissolved neuron sets (not increases) its dissolve delay when re-locking. */
export const isNeuronDissolved = (neuron: ICPNeuron, nowSeconds?: number): boolean =>
  neuronState(neuron, nowSeconds) === NeuronState.Dissolved;

export const hasFollowees = (neuron: ICPNeuron): boolean => neuron.followees.length > 0;

/**
 * The dissolve delay as it stands now: the fixed delay when locked, the countdown when dissolving.
 * `dissolveDelaySeconds` is the same figure at the last read, and serves only when there is no
 * dissolve state to count from.
 */
export const getNeuronDissolveDurationSeconds = (
  neuron: ICPNeuron,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): bigint => {
  const { dissolveState } = neuron;
  if (!dissolveState) return neuron.dissolveDelaySeconds;
  if ("DissolveDelaySeconds" in dissolveState) return dissolveState.DissolveDelaySeconds;
  const remaining = dissolveState.WhenDissolvedTimestampSeconds - BigInt(nowSeconds);
  return remaining > 0n ? remaining : 0n;
};

// ---- voting power (Mission 70) ------------------------------------------------------------------

/**
 * Whether the dissolve delay is long enough for the canister to count the neuron's vote. Everything
 * downstream of voting hangs off this — voting power, periodic confirmation, the decay countdown —
 * so it is one predicate rather than the same comparison repeated at each site. Judged from the
 * delay as it stands now: the canister does the same, so a dissolving neuron drops out of voting on
 * its own, between reads.
 */
export const neuronCanVote = (neuron: ICPNeuron, nowSeconds?: number): boolean =>
  getNeuronDissolveDurationSeconds(neuron, nowSeconds) >=
  BigInt(NNS_MINIMUM_DISSOLVE_DELAY_TO_VOTE);

/**
 * Bonus multiplier for a scalar (dissolve delay or age): 1 + maxBonus·(min(amount, cap)/cap)^convexity.
 * Mission 70 uses convexity 2 for the dissolve-delay bonus (quadratic), 1 for the age bonus (linear).
 */
export const bonusMultiplier = ({
  amount,
  amountForMaxBonus,
  maxBonus,
  convexity = 1,
}: {
  amount: bigint;
  amountForMaxBonus: number;
  maxBonus: number;
  convexity?: number;
}): number => {
  const proportion =
    amountForMaxBonus === 0 ? 0 : Math.min(Number(amount), amountForMaxBonus) / amountForMaxBonus;
  return 1 + maxBonus * proportion ** convexity;
};

export const dissolveDelayMultiplier = (delaySeconds: bigint): number =>
  bonusMultiplier({
    amount: delaySeconds,
    amountForMaxBonus: NNS_MAXIMUM_DISSOLVE_DELAY,
    maxBonus: MAX_DISSOLVE_DELAY_BONUS,
    convexity: 2,
  });

export const ageMultiplier = (ageSeconds: bigint): number =>
  bonusMultiplier({
    amount: ageSeconds,
    amountForMaxBonus: MAX_NEURON_AGE_FOR_AGE_BONUS,
    maxBonus: MAX_AGE_BONUS,
  });

// Fixed-point scale for the combined voting-power bonus. 1e15 keeps `round(bonus * scale)` below
// 2^53 (bonus <= 3x), so it stays an exact integer while preserving full double precision.
const VOTING_POWER_SCALE = 1_000_000_000_000_000n;

/**
 * Potential voting power: what the neuron is worth ignoring periodic-confirmation decay. The
 * canister's `potential_and_deciding_voting_power` reads `dissolve_delay_seconds(now)` and
 * `age_seconds(now)`. The delay is read the same way here, so a dissolving neuron's figure follows
 * its countdown. The age bonus still multiplies the snapshot's `ageSeconds`, which needs
 * `aging_since_timestamp_seconds` to move: exact for a dissolving neuron, whose age is zero, and
 * understated for a locked one until the next read.
 */
export const neuronPotentialVotingPower = (neuron: ICPNeuron, nowSeconds?: number): bigint => {
  if (!neuronCanVote(neuron, nowSeconds)) return 0n;
  // The rewards-only "8-year gang" bonus is intentionally omitted: it depends on a snapshotted base
  // the wallet does not carry and does not affect potential voting power for post-migration neurons.
  const stakeE8s = neuronVotingStake(neuron);
  // Quantize the (fractional) bonus to a scaled integer so the e8s stake stays bigint — avoids the
  // Number() precision loss above 2^53 that would skew high-balance neurons.
  const scaledBonus = BigInt(
    Math.round(
      dissolveDelayMultiplier(getNeuronDissolveDurationSeconds(neuron, nowSeconds)) *
        ageMultiplier(neuron.ageSeconds) *
        Number(VOTING_POWER_SCALE),
    ),
  );
  return (stakeE8s * scaledBonus) / VOTING_POWER_SCALE;
};

// ---- periodic confirmation ----------------------------------------------------------------------

/**
 * Seconds until the neuron loses its voting power entirely and has its following cleared.
 * `undefined` when the canister reported no refresh timestamp, which is also the case for neurons
 * persisted before that field was decoded: there, staleness is unknown, not zero.
 */
export const getSecondsTillVotingPowerExpires = (
  neuron: ICPNeuron,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): number | undefined => {
  const refreshed = neuron.votingPowerRefreshedTimestampSeconds;
  if (refreshed === undefined) return undefined;
  const deadline =
    refreshed +
    BigInt(NNS_START_REDUCING_VOTING_POWER_AFTER_SECONDS + NNS_CLEAR_FOLLOWING_AFTER_SECONDS);
  const remaining = deadline - BigInt(nowSeconds);
  return remaining > 0n ? Number(remaining) : 0;
};

/**
 * Deciding voting power: the potential power reduced by periodic-confirmation decay, i.e. what the
 * canister counts today. Full until the decay window opens, then linear to zero across it — the
 * canister's `deciding_voting_power_adjustment_factor` is a LinearMap over
 * [startReducing, startReducing + clearFollowing) onto 1..0, clamped (`network_economics.rs`).
 *
 * A missing refresh timestamp means undecayed, not expired: staleness is unknown there. Truncates
 * where the canister rounds half-to-even, a difference of at most one e8s.
 */
export const neuronDecidingVotingPower = (
  neuron: ICPNeuron,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): bigint => {
  const potential = neuronPotentialVotingPower(neuron, nowSeconds);
  const remaining = getSecondsTillVotingPowerExpires(neuron, nowSeconds);
  if (remaining === undefined || remaining >= NNS_CLEAR_FOLLOWING_AFTER_SECONDS) return potential;
  return (potential * BigInt(remaining)) / BigInt(NNS_CLEAR_FOLLOWING_AFTER_SECONDS);
};

/**
 * Whether any neuron has entered the decay window and is actively losing voting power.
 * Neurons the canister reported no refresh timestamp for are skipped, so a snapshot persisted before
 * the decode change never raises a false alarm — the next list_neurons populates the field.
 */
export const votingPowerNeedsRefresh = (
  neurons: readonly ICPNeuron[],
  nowSeconds: number = Math.floor(Date.now() / 1000),
): boolean =>
  neurons.some(neuron => {
    const refreshed = neuron.votingPowerRefreshedTimestampSeconds;
    // Only neurons eligible to vote are subject to periodic confirmation.
    if (refreshed === undefined) return false;
    if (!neuronCanVote(neuron, nowSeconds)) return false;
    return BigInt(nowSeconds) >= refreshed + BigInt(NNS_START_REDUCING_VOTING_POWER_AFTER_SECONDS);
  });

/**
 * Whether the persisted snapshot is old enough to prompt a device-signed re-sync. Neurons are only
 * refreshed by a signed list_neurons call, so background sync never ages this out on its own.
 */
export const neuronsNeedSync = (neurons: NeuronsData, nowMSecs: number = Date.now()): boolean =>
  neurons.fullNeurons.length > 0 &&
  nowMSecs - neurons.lastUpdatedMSecs >= LAST_SYNC_THRESHOLD_IN_DAYS * SECONDS_IN_DAY * 1000;

/**
 * Whether the account's own principal controls the neuron rather than merely holding a hot key.
 * Hot keys may vote and set following, but cannot disburse, split, or change the dissolve delay.
 */
export const isDeviceControlledNeuron = (neuron: ICPNeuron, principal: string): boolean =>
  neuron.controller === principal;

// ---- retry safety ------------------------------------------------------------------------------

/**
 * Errors that say the command did not take effect: the canister refused it, the replica rejected
 * it, or the node never took the message at all. Nothing ran, so re-signing repeats nothing.
 */
const NOTHING_EXECUTED = new Set(["ICPGovernanceRejected", "ICPCallRejected", "ICPNodeRefused"]);

/**
 * Commands a second execution leaves in the same state as the first, so re-signing one is safe even
 * when the first may already have run.
 *
 * The dissolve-delay commands are the counter-example and the reason this is a whitelist: both land
 * on the canister's `increase_dissolve_delay`, which *adds* to the delay the neuron already has, so
 * a second one that executes doubles the change. Split, spawn, disburse and stake_maturity each
 * move funds or mint a neuron, and are equally not repeatable.
 */
const IDEMPOTENT_COMMANDS = new Set<ICPTransactionType>([
  "list_neurons",
  "refresh_voting_power",
  "start_dissolving",
  "stop_dissolving",
  "add_hot_key",
  "remove_hot_key",
  "auto_stake_maturity",
  "follow",
]);

/**
 * Three ways a retry is safe: the signature never left the device, so nothing was sent; the network
 * answered that the command did not run; or running it twice makes no difference.
 *
 * Everything else is a request that may already be executing, and a retry cannot be a redelivery —
 * the expiry is minted when the call is built, so re-signing produces a new request id and the IC's
 * own de-duplication no longer covers it. Both copies can then take effect, which for an additive
 * command like increase_dissolve_delay means the change applies twice.
 */
export const canRetryNeuronCommand = ({
  signed,
  errorName,
  command,
}: {
  signed: boolean;
  errorName: string;
  command?: ICPTransactionType | null;
}): boolean =>
  !signed || NOTHING_EXECUTED.has(errorName) || (!!command && IDEMPOTENT_COMMANDS.has(command));

// ---- optimistic command application -------------------------------------------------------------

/**
 * The neuron after the canister's `increase_dissolve_delay`, which both dissolve-delay commands land
 * on: `neuron/types.rs` validates `SetDissolveTimestamp` against the current delay and applies the
 * difference through the same function. Shaped after its three arms
 * (`neuron/dissolve_state_and_age.rs`), because which one runs decides whether the neuron ends up
 * locked or dissolving — the difference the card reports. Judged from the live state, as the
 * canister does: a neuron the snapshot still shows dissolving may have dissolved since, and then
 * re-locks instead of pushing its unlock time out.
 */
const withIncreasedDissolveDelay = (
  neuron: ICPNeuron,
  additional: bigint,
  nowSeconds: number,
): ICPNeuron | undefined => {
  // The canister rejects a zero delta rather than treating it as a no-op.
  if (additional <= 0n) return undefined;
  const maximum = BigInt(NNS_MAXIMUM_DISSOLVE_DELAY);
  const capped = (seconds: bigint) => (seconds > maximum ? maximum : seconds);
  const next = capped(getNeuronDissolveDurationSeconds(neuron, nowSeconds) + additional);

  switch (neuronState(neuron, nowSeconds)) {
    case NeuronState.Locked:
      // Aging is deliberately left alone: the canister carries `aging_since_timestamp_seconds` over.
      return {
        ...neuron,
        dissolveState: { DissolveDelaySeconds: next },
        dissolveDelaySeconds: next,
      };
    case NeuronState.Dissolving:
      // Still dissolving — the unlock timestamp moves out, the neuron does not re-lock.
      return {
        ...neuron,
        dissolveState: { WhenDissolvedTimestampSeconds: BigInt(nowSeconds) + next },
        dissolveDelaySeconds: next,
      };
    case NeuronState.Dissolved:
      // "This neuron is dissolved. Set it to non-dissolving." Its remaining delay is zero, so the
      // delta is the whole new delay, and aging restarts from now.
      return {
        ...neuron,
        state: NeuronState.Locked,
        dissolveState: { DissolveDelaySeconds: capped(additional) },
        dissolveDelaySeconds: capped(additional),
        ageSeconds: 0n,
      };
    default:
      return undefined;
  }
};

/**
 * The four commands that move a neuron's dissolve state, kept together because they are one subject:
 * each either starts, stops or extends the same clock, and the last two both land on the canister's
 * `increase_dissolve_delay`.
 */
const patchDissolveState = (
  neuron: ICPNeuron,
  transaction: Transaction,
  nowSeconds: number,
): ICPNeuron | undefined => {
  switch (transaction.type) {
    case "start_dissolving": {
      if (neuronState(neuron, nowSeconds) !== NeuronState.Locked) return undefined;
      const remaining = getNeuronDissolveDurationSeconds(neuron, nowSeconds);
      return {
        ...neuron,
        state: NeuronState.Dissolving,
        dissolveState: { WhenDissolvedTimestampSeconds: BigInt(nowSeconds) + remaining },
        dissolveDelaySeconds: remaining,
        // Dissolving parks `aging_since_timestamp_seconds` at u64::MAX, which reports as age zero,
        // so the age bonus stops accruing.
        ageSeconds: 0n,
      };
    }
    case "stop_dissolving": {
      if (neuronState(neuron, nowSeconds) !== NeuronState.Dissolving) return undefined;
      const remaining = getNeuronDissolveDurationSeconds(neuron, nowSeconds);
      return {
        ...neuron,
        state: NeuronState.Locked,
        dissolveState: { DissolveDelaySeconds: remaining },
        dissolveDelaySeconds: remaining,
        // Aging restarts from the moment dissolving stops.
        ageSeconds: 0n,
      };
    }
    case "increase_dissolve_delay":
      if (!transaction.additionalDissolveDelay) return undefined;
      return withIncreasedDissolveDelay(
        neuron,
        BigInt(transaction.additionalDissolveDelay),
        nowSeconds,
      );
    case "set_dissolve_delay": {
      // The command carries an absolute unlock timestamp, which the canister turns into the delta
      // from the delay the neuron already has — and refuses a target at or below it, so there is
      // nothing to replay in that case.
      if (!transaction.dissolveDelay) return undefined;
      const delta =
        BigInt(transaction.dissolveDelay) - getNeuronDissolveDurationSeconds(neuron, nowSeconds);
      return withIncreasedDissolveDelay(neuron, delta, nowSeconds);
    }
    default:
      return undefined;
  }
};

/**
 * The neuron with its periodic-confirmation clock restarted. Restarting the clock is what restores
 * the power: neuronDecidingVotingPower derives the figure from this timestamp, so the decoded
 * snapshot field is brought along only to keep the two from disagreeing. `refresh_voting_power` does
 * exactly this, and the canister does the same on the way out of a successful `follow`
 * (governance.rs, `follow` → `refresh_voting_power`), which is what keeps the countdown and the
 * banner from asking for a confirmation that setting following just gave.
 */
const withRefreshedVotingPower = (neuron: ICPNeuron, nowSeconds: number): ICPNeuron => ({
  ...neuron,
  votingPowerRefreshedTimestampSeconds: BigInt(nowSeconds),
  decidingVotingPower:
    neuron.potentialVotingPower ?? neuronPotentialVotingPower(neuron, nowSeconds),
});

/**
 * The neuron as it stands after a `manage_neuron` command the canister has already accepted, or
 * `undefined` when the result cannot be reproduced locally.
 *
 * An accepted update call is final — governance state changed in the round that replied, with no
 * indexing lag — but only a device-signed `list_neurons` can read it back. Rather than ask for a
 * second signature per action, replay the commands whose effect is fully determined by the command
 * plus the current neuron, and the one that states its own result in the reply (stake_maturity).
 *
 * Split, spawn and disburse are what remain: each yields figures only the canister has, or a neuron
 * whose id it alone assigns, so they wait for an explicit refresh.
 */
const patchNeuron = (
  neuron: ICPNeuron,
  transaction: Transaction,
  nowSeconds: number,
  outcome: NeuronCommandOutcome | undefined,
): ICPNeuron | undefined => {
  switch (transaction.type) {
    case "start_dissolving":
    case "stop_dissolving":
    case "increase_dissolve_delay":
    case "set_dissolve_delay":
      return patchDissolveState(neuron, transaction, nowSeconds);
    case "add_hot_key": {
      const hotKey = transaction.hotKeyToAdd;
      if (!hotKey || neuron.hotKeys.includes(hotKey)) return undefined;
      return { ...neuron, hotKeys: [...neuron.hotKeys, hotKey] };
    }
    case "remove_hot_key": {
      const hotKey = transaction.hotKeyToRemove;
      if (!hotKey) return undefined;
      return { ...neuron, hotKeys: neuron.hotKeys.filter(key => key !== hotKey) };
    }
    case "auto_stake_maturity":
      return { ...neuron, autoStakeMaturity: Boolean(transaction.autoStakeMaturity) };
    case "follow": {
      if (!transaction.followTopic) return undefined;
      const topic = KNOWN_TOPICS[transaction.followTopic];
      const followeeIds = (transaction.followeesIds ?? []).map(BigInt);
      const others = neuron.followees.filter(followee => followee.topic !== topic);
      // The command replaces the whole list for the topic, so an empty one clears it rather than
      // leaving an entry with no followees.
      return {
        ...withRefreshedVotingPower(neuron, nowSeconds),
        followees: followeeIds.length === 0 ? others : [...others, { topic, followeeIds }],
      };
    }
    case "stake_maturity": {
      // The canister reports both totals after the split, so this is its answer rather than a local
      // re-derivation — which would have to apply the percentage to a maturity figure that may have
      // accrued since the snapshot was read, and match the canister's rounding.
      const { maturityE8s, stakedMaturityE8s } = outcome ?? {};
      // Checked against undefined, not for truthiness: staking the whole maturity reports "0".
      if (maturityE8s === undefined || stakedMaturityE8s === undefined) return undefined;
      return {
        ...neuron,
        maturityE8sEquivalent: BigInt(maturityE8s),
        stakedMaturityE8sEquivalent: BigInt(stakedMaturityE8s),
      };
    }
    case "refresh_voting_power":
      return withRefreshedVotingPower(neuron, nowSeconds);
    default:
      return undefined;
  }
};

/**
 * The snapshot with `transaction`'s effect applied to the neuron it targets, or `undefined` when
 * nothing could be applied — in which case callers must leave the existing snapshot alone rather
 * than write an unchanged copy, so `lastUpdatedMSecs` keeps meaning "last read from the canister".
 *
 * `outcome` is what the accepted command reported about itself, where it reported anything; the
 * commands that need it cannot be replayed without it.
 */
export const applyNeuronCommand = (
  neurons: readonly ICPNeuron[],
  transaction: Transaction,
  {
    nowSeconds = Math.floor(Date.now() / 1000),
    outcome,
  }: { nowSeconds?: number; outcome?: NeuronCommandOutcome } = {},
): ICPNeuron[] | undefined => {
  if (!transaction.neuronId) return undefined;
  const index = neurons.findIndex(neuron => neuron.id?.toString() === transaction.neuronId);
  if (index === -1) return undefined;
  const patched = patchNeuron(neurons[index]!, transaction, nowSeconds, outcome);
  if (!patched) return undefined;
  const next = [...neurons];
  next[index] = patched;
  return next;
};

// ---- account banner -----------------------------------------------------------------------------

export type ICPBannerState =
  | "stakeICP"
  | "syncNeurons"
  | "confirmFollowing"
  | "lockNeurons"
  | "addFollowees"
  | "none";

/**
 * The single most urgent prompt for an account, in precedence order: stale data first (everything
 * below is judged from it), then losses that are already accruing, then setup the user never
 * finished.
 *
 * `lockNeurons` intentionally means "dissolve delay too short to vote". The original reference
 * tested `dissolveState === "Unlocked"`, which no NeuronState nor DissolveState variant can equal,
 * so that branch was dead and its intent had to be reconstructed.
 */
export const getBannerState = ({
  neurons,
  canStake,
  nowMSecs = Date.now(),
}: {
  neurons: NeuronsData;
  canStake: boolean;
  nowMSecs?: number;
}): ICPBannerState => {
  const { fullNeurons } = neurons;
  const nowSeconds = Math.floor(nowMSecs / 1000);
  if (fullNeurons.length === 0) return canStake ? "stakeICP" : "none";
  if (neuronsNeedSync(neurons, nowMSecs)) return "syncNeurons";
  if (votingPowerNeedsRefresh(fullNeurons, nowSeconds)) return "confirmFollowing";
  if (fullNeurons.some(n => !neuronCanVote(n, nowSeconds))) return "lockNeurons";
  if (fullNeurons.some(n => !hasFollowees(n))) return "addFollowees";
  return "none";
};

// ---- duration formatting ------------------------------------------------------------------------

export type DurationParts = {
  years: number;
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

// Years and months use the NNS averages the governance canister itself uses, so a dissolve delay
// entered as "2 years" round-trips exactly.
const DURATION_UNITS = [
  ["years", SECONDS_IN_YEAR],
  ["months", SECONDS_IN_MONTH],
  ["days", SECONDS_IN_DAY],
  ["hours", SECONDS_IN_HOUR],
  ["minutes", SECONDS_IN_MINUTE],
] as const;

/**
 * Split a duration into display parts. Returns numbers rather than a formatted string so wording and
 * pluralization stay in the apps, where the translations live.
 */
export const secondsToDuration = (totalSeconds: bigint | number): DurationParts => {
  let rest = typeof totalSeconds === "bigint" ? totalSeconds : BigInt(Math.trunc(totalSeconds));
  if (rest < 0n) rest = 0n;
  const parts: DurationParts = { years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  for (const [unit, size] of DURATION_UNITS) {
    const divisor = BigInt(size);
    parts[unit] = Number(rest / divisor);
    rest %= divisor;
  }
  parts.seconds = Number(rest);
  return parts;
};

// ---- stake / split / maturity -------------------------------------------------------------------

/** Effective stake: cached stake minus accrued fees. The canister's `minted_stake_e8s`. */
export const neuronStake = (neuron: ICPNeuron): bigint => {
  const stake = neuron.cachedNeuronStakeE8s - neuron.neuronFeesE8s;
  return stake > 0n ? stake : 0n;
};

/**
 * The stake voting power is computed from: the effective stake plus staked maturity. Mirrors the
 * canister's `Neuron::stake_e8s` (`rs/nns/governance/src/neuron/mod.rs`), which subtracts the
 * rejection fees before adding staked maturity — omitting them overstates a penalised neuron's power.
 */
export const neuronVotingStake = (neuron: ICPNeuron): bigint =>
  neuronStake(neuron) + neuron.stakedMaturityE8sEquivalent;

/** A split must leave at least the minimum stake on both resulting neurons, plus the fee. */
export const minNeuronSplittable = (feeE8s: bigint, minStakeE8s: bigint): bigint =>
  2n * minStakeE8s + feeE8s;

export const neuronCanBeSplit = (neuron: ICPNeuron, feeE8s: bigint, minStakeE8s: bigint): boolean =>
  neuronStake(neuron) >= minNeuronSplittable(feeE8s, minStakeE8s);

/**
 * Bounds on the amount passed to `split`. The parent is debited the full amount and the child
 * receives it minus the fee, so the fee constrains the lower bound only.
 */
export const minAllowedSplitAmount = (feeE8s: bigint, minStakeE8s: bigint): bigint =>
  minStakeE8s + feeE8s;

export const maxAllowedSplitAmount = (neuron: ICPNeuron, minStakeE8s: bigint): bigint => {
  const max = neuronStake(neuron) - minStakeE8s;
  return max > 0n ? max : 0n;
};

/**
 * Dissolved is what `disburse_neuron` checks. The fee floor is the ledger's: the canister moves the
 * minted stake less the fee, with the fee on top, so a stake at or under the fee cannot fund the
 * transfer and is refused after the signature. Such a neuron stays listed while it holds maturity.
 */
export const neuronCanDisburse = (
  neuron: ICPNeuron,
  feeE8s: bigint,
  nowSeconds?: number,
): boolean =>
  neuronState(neuron, nowSeconds) === NeuronState.Dissolved && neuronStake(neuron) > feeE8s;

/** `add_hot_key` answers ResourceExhausted once the neuron holds MAX_HOT_KEYS_PER_NEURON. */
export const neuronCanAddHotKey = (neuron: ICPNeuron): boolean =>
  neuron.hotKeys.length < MAX_HOT_KEYS_PER_NEURON;

/**
 * The least a top-up may add. `refresh_neuron` reads the neuron's ledger balance once the transfer
 * has settled and refuses it under `neuron_minimum_stake_e8s`, with the ICP already in the neuron's
 * account. That balance is at least the cached stake as of the last read (rejection fees are burned
 * only at disburse), and more when an earlier top-up settled but its refresh was refused
 * (ICPStakeNotRefreshed): that ICP counts on-chain but is invisible here, and a `list_neurons` read
 * does not surface it either — only a successful refresh moves the cached stake. So this asks for
 * the whole shortfall the cached stake shows: never less than the ledger accepts, sometimes more.
 * Reading the account's live balance would make it exact.
 */
export const minTopUpAmount = (neuron: ICPNeuron, minStakeE8s: bigint): bigint => {
  const missing = minStakeE8s - neuron.cachedNeuronStakeE8s;
  return missing > 0n ? missing : 0n;
};

export const hasEnoughMaturityToStake = (neuron: ICPNeuron): boolean =>
  neuron.maturityE8sEquivalent > 0n;

/** Selected maturity (percentage of the neuron's maturity) must survive worst-case modulation. */
export const isEnoughMaturityToSpawn = (
  neuron: ICPNeuron,
  percentage: number,
  minStakeE8s: bigint,
): boolean => {
  const selected = (neuron.maturityE8sEquivalent * BigInt(percentage)) / 100n;
  // ceil(minStake / 0.95) in bigint: the amount after worst-case modulation reaches the minimum.
  const minSelected =
    (minStakeE8s * 100n + NNS_MATURITY_MODULATION_WORST_CASE_PERCENT - 1n) /
    NNS_MATURITY_MODULATION_WORST_CASE_PERCENT;
  return selected >= minSelected;
};

// The two predicates below fold in the states the canister refuses outright. `Unspecified` is not one
// of them: it means the snapshot carried no `NeuronInfo`, so failing closed would hide legal actions.

/**
 * `stake_maturity_of_neuron` refuses a spawning neuron and a dissolved one. The maturity floor is
 * ours rather than the canister's — it accepts a request against zero maturity, stakes nothing, and
 * still costs a device signature.
 */
export const neuronCanStakeMaturity = (neuron: ICPNeuron, nowSeconds?: number): boolean => {
  const state = neuronState(neuron, nowSeconds);
  return (
    state !== NeuronState.Spawning &&
    state !== NeuronState.Dissolved &&
    hasEnoughMaturityToStake(neuron)
  );
};

/** A neuron that is itself spawning cannot spawn again (`governance.rs` `spawn_neuron`). */
export const neuronCanSpawn = (
  neuron: ICPNeuron,
  minStakeE8s: bigint,
  percentage = 100,
  nowSeconds?: number,
): boolean =>
  neuronState(neuron, nowSeconds) !== NeuronState.Spawning &&
  isEnoughMaturityToSpawn(neuron, percentage, minStakeE8s);
