import { Principal } from "@icp-sdk/core/principal";
import {
  E8S_PER_ICP,
  KNOWN_TOPICS,
  LAST_SYNC_THRESHOLD_IN_DAYS,
  MAX_HOT_KEYS_PER_NEURON,
  MAX_NEURON_ID,
  NNS_CLEAR_FOLLOWING_AFTER_SECONDS,
  NNS_MAXIMUM_DISSOLVE_DELAY,
  NNS_MINIMUM_DISSOLVE_DELAY_TO_VOTE,
  NNS_START_REDUCING_VOTING_POWER_AFTER_SECONDS,
  SECONDS_IN_DAY,
  SECONDS_IN_FOUR_YEARS,
  SECONDS_IN_MONTH,
  SECONDS_IN_YEAR,
  SECONDS_IN_7_DAYS,
} from "../consts";
import { DEFAULT_MIN_NEURON_STAKE, DEFAULT_TRANSFER_FEE } from "../tuning";
import type { ICPTransactionType, Transaction } from "../types/common";
import {
  ICPNeuron,
  ListNeuronsResponse,
  NeuronCommandOutcome,
  NeuronDissolveState,
  NeuronsData,
  NeuronState,
  RawNeuron,
} from "../types/neuron";
import {
  ageMultiplier,
  applyNeuronCommand,
  bonusMultiplier,
  canRetryNeuronCommand,
  dissolveDelayMultiplier,
  getBannerState,
  getNeuronActionPermissions,
  getNeuronDissolveDurationSeconds,
  getSecondsTillVotingPowerExpires,
  hasEnoughMaturityToStake,
  isDeviceControlledNeuron,
  isEnoughMaturityToSpawn,
  isNeuronDissolved,
  maxAllowedSplitAmount,
  minAllowedSplitAmount,
  minNeuronSplittable,
  minTopUpAmount,
  neuronCanAddHotKey,
  neuronCanBeSplit,
  neuronCanDisburse,
  neuronCanSpawn,
  neuronCanStakeMaturity,
  neuronCanVote,
  neuronDecidingVotingPower,
  neuronPotentialVotingPower,
  neuronsNeedSync,
  neuronStake,
  neuronState,
  parseNeuronId,
  secondsToDuration,
  toNeuronsData,
  votingPowerNeedsRefresh,
} from "./neuron";

type NeuronOverrides = { [K in keyof ICPNeuron]?: ICPNeuron[K] | undefined };

const baseNeuron = (overrides: NeuronOverrides = {}): ICPNeuron => ({
  id: 1n,
  accountIdentifier: "ab".repeat(32),
  state: NeuronState.Locked,
  dissolveDelaySeconds: BigInt(NNS_MAXIMUM_DISSOLVE_DELAY),
  ageSeconds: BigInt(SECONDS_IN_FOUR_YEARS),
  cachedNeuronStakeE8s: BigInt(E8S_PER_ICP),
  neuronFeesE8s: 0n,
  maturityE8sEquivalent: 0n,
  stakedMaturityE8sEquivalent: 0n,
  createdTimestampSeconds: 0n,
  dissolveState: { DissolveDelaySeconds: BigInt(NNS_MAXIMUM_DISSOLVE_DELAY) },
  hotKeys: [],
  followees: [],
  autoStakeMaturity: false,
  ...(overrides as Partial<ICPNeuron>),
});

const MIN_STAKE = BigInt(DEFAULT_MIN_NEURON_STAKE);
const NOW_SECONDS = 1_800_000_000;

// The dissolve state each NeuronState comes with on the wire: a fixed delay when locked, an unlock
// time otherwise — two years out while dissolving, seven days out for a spawning child, already
// passed once dissolved. None for Unspecified, a snapshot that carried no NeuronInfo.
const wireDissolveState = (state: NeuronState): NeuronDissolveState | undefined => {
  switch (state) {
    case NeuronState.Locked:
      return { DissolveDelaySeconds: BigInt(NNS_MAXIMUM_DISSOLVE_DELAY) };
    case NeuronState.Dissolving:
      return { WhenDissolvedTimestampSeconds: BigInt(NOW_SECONDS + NNS_MAXIMUM_DISSOLVE_DELAY) };
    case NeuronState.Dissolved:
      return { WhenDissolvedTimestampSeconds: BigInt(NOW_SECONDS - 1) };
    case NeuronState.Spawning:
      return { WhenDissolvedTimestampSeconds: BigInt(NOW_SECONDS + SECONDS_IN_7_DAYS) };
    default:
      return undefined;
  }
};
const inState = (state: NeuronState, overrides: NeuronOverrides = {}): ICPNeuron =>
  baseNeuron({ state, dissolveState: wireDissolveState(state), ...overrides });

// The voting-power fields are deliberately different on the two records so the tests can tell which
// one the decode read.
const listNeuronsResponse = (): ListNeuronsResponse => {
  const raw: RawNeuron = {
    id: [{ id: 123n }],
    account: new Array(32).fill(1),
    controller: [Principal.anonymous()],
    hot_keys: [Principal.anonymous()],
    cached_neuron_stake_e8s: 300_000_000n,
    neuron_fees_e8s: 0n,
    created_timestamp_seconds: 1_600_000_000n,
    aging_since_timestamp_seconds: 1_600_000_000n,
    dissolve_state: [{ DissolveDelaySeconds: BigInt(NNS_MAXIMUM_DISSOLVE_DELAY) }],
    followees: [[4, { followees: [{ id: 999n }] }]],
    maturity_e8s_equivalent: 0n,
    staked_maturity_e8s_equivalent: [],
    auto_stake_maturity: [true],
    voting_power_refreshed_timestamp_seconds: [1_700_000_000n],
    potential_voting_power: [900_000_000n],
    deciding_voting_power: [450_000_000n],
  };
  return {
    neuron_infos: [
      [
        123n,
        {
          state: NeuronState.Locked,
          age_seconds: BigInt(SECONDS_IN_FOUR_YEARS),
          dissolve_delay_seconds: BigInt(NNS_MAXIMUM_DISSOLVE_DELAY),
          voting_power_refreshed_timestamp_seconds: [1_700_000_001n],
          potential_voting_power: [900_000_001n],
          deciding_voting_power: [450_000_001n],
        },
      ],
    ],
    full_neurons: [raw],
  };
};

describe("toNeuronsData", () => {
  it("normalizes a list_neurons response into ICPNeurons", () => {
    const { fullNeurons } = toNeuronsData(listNeuronsResponse(), 42);
    expect(fullNeurons).toHaveLength(1);
    const [n] = fullNeurons;
    expect(n.id).toBe(123n);
    expect(n.state).toBe(NeuronState.Locked);
    expect(n.dissolveDelaySeconds).toBe(BigInt(NNS_MAXIMUM_DISSOLVE_DELAY));
    expect(n.ageSeconds).toBe(BigInt(SECONDS_IN_FOUR_YEARS));
    expect(n.controller).toBe("2vxsx-fae");
    expect(n.autoStakeMaturity).toBe(true);
    expect(n.followees).toEqual([{ topic: 4, followeeIds: [999n] }]);
    expect(n.accountIdentifier).toMatch(/^[0-9a-f]{64}$/);
  });

  it("prefers the NeuronInfo voting-power fields over the full neuron's", () => {
    const [n] = toNeuronsData(listNeuronsResponse()).fullNeurons;
    expect(n.votingPowerRefreshedTimestampSeconds).toBe(1_700_000_001n);
    expect(n.potentialVotingPower).toBe(900_000_001n);
    expect(n.decidingVotingPower).toBe(450_000_001n);
  });

  it("falls back to the full neuron when NeuronInfo omits them, and omits them when both do", () => {
    const response = listNeuronsResponse();
    response.neuron_infos[0][1].voting_power_refreshed_timestamp_seconds = [];
    response.neuron_infos[0][1].deciding_voting_power = [];
    response.full_neurons[0].deciding_voting_power = [];

    const [n] = toNeuronsData(response).fullNeurons;
    expect(n.votingPowerRefreshedTimestampSeconds).toBe(1_700_000_000n);
    expect("decidingVotingPower" in n).toBe(false);
  });
});

describe("parseNeuronId", () => {
  it("returns the id canonically", () => {
    expect(parseNeuronId("0123")).toEqual({ id: "123" });
  });

  it("accepts the largest id a nat64 holds", () => {
    expect(parseNeuronId(String(MAX_NEURON_ID))).toEqual({ id: String(MAX_NEURON_ID) });
  });

  it.each(["12a3", "-1", "1.5", ""])("refuses %p as not a neuron id", text => {
    expect(parseNeuronId(text)).toEqual({ issue: "notANeuronId" });
  });

  it.each(["0x10", " 5", "+5"])("refuses %p, which BigInt alone would take", text => {
    expect(parseNeuronId(text)).toEqual({ issue: "notANeuronId" });
  });

  it.each(["0", String(MAX_NEURON_ID + 1n)])("refuses %p as out of range", text => {
    expect(parseNeuronId(text)).toEqual({ issue: "outOfRange" });
  });
});

describe("bonus multipliers (Mission 70)", () => {
  it("bonusMultiplier is 1 at zero and 1+maxBonus at the cap", () => {
    expect(bonusMultiplier({ amount: 0n, amountForMaxBonus: 100, maxBonus: 2 })).toBe(1);
    expect(bonusMultiplier({ amount: 100n, amountForMaxBonus: 100, maxBonus: 2 })).toBe(3);
  });

  it("dissolve-delay bonus is quadratic: 1.5x at half the max delay, 3x at the cap", () => {
    expect(dissolveDelayMultiplier(BigInt(NNS_MAXIMUM_DISSOLVE_DELAY / 2))).toBeCloseTo(1.5);
    expect(dissolveDelayMultiplier(BigInt(NNS_MAXIMUM_DISSOLVE_DELAY))).toBe(3);
  });

  it("age bonus is linear up to +25% at four years", () => {
    expect(ageMultiplier(BigInt(SECONDS_IN_FOUR_YEARS))).toBe(1.25);
    expect(ageMultiplier(BigInt(SECONDS_IN_FOUR_YEARS * 2))).toBe(1.25);
  });
});

describe("neuronCanVote", () => {
  const withDelay = (seconds: number) =>
    neuronCanVote(
      baseNeuron({
        dissolveDelaySeconds: BigInt(seconds),
        dissolveState: { DissolveDelaySeconds: BigInt(seconds) },
      }),
    );

  it("turns on exactly at the two-week threshold", () => {
    expect(withDelay(NNS_MINIMUM_DISSOLVE_DELAY_TO_VOTE - 1)).toBe(false);
    expect(withDelay(NNS_MINIMUM_DISSOLVE_DELAY_TO_VOTE)).toBe(true);
  });

  it("excludes the delay a freshly staked neuron gets by default", () => {
    expect(withDelay(SECONDS_IN_7_DAYS)).toBe(false);
  });

  // NeuronInfo.dissolve_delay_seconds is the countdown at the last read; the canister judges
  // eligibility from where the countdown stands now.
  it("reads a dissolving neuron's countdown as it stands now, not as the snapshot froze it", () => {
    const dissolving = baseNeuron({
      state: NeuronState.Dissolving,
      dissolveDelaySeconds: BigInt(NNS_MINIMUM_DISSOLVE_DELAY_TO_VOTE),
      dissolveState: {
        WhenDissolvedTimestampSeconds: BigInt(NOW_SECONDS + NNS_MINIMUM_DISSOLVE_DELAY_TO_VOTE),
      },
    });

    expect(neuronCanVote(dissolving, NOW_SECONDS)).toBe(true);
    expect(neuronCanVote(dissolving, NOW_SECONDS + 1)).toBe(false);
  });

  it("falls back to the snapshot figure when there is no dissolve state", () => {
    const bare = baseNeuron({
      dissolveDelaySeconds: BigInt(NNS_MINIMUM_DISSOLVE_DELAY_TO_VOTE),
      dissolveState: undefined,
    });

    expect(neuronCanVote(bare, NOW_SECONDS)).toBe(true);
  });
});

describe("neuronPotentialVotingPower", () => {
  it("applies the 3x dissolve and 1.25x age bonuses (1 ICP → 3.75 ICP of power)", () => {
    expect(neuronPotentialVotingPower(baseNeuron())).toBe(BigInt(3.75 * E8S_PER_ICP));
  });

  it("is zero below the vote-eligibility dissolve delay", () => {
    expect(
      neuronPotentialVotingPower(
        baseNeuron({
          dissolveDelaySeconds: BigInt(SECONDS_IN_7_DAYS),
          dissolveState: { DissolveDelaySeconds: BigInt(SECONDS_IN_7_DAYS) },
        }),
      ),
    ).toBe(0n);
  });

  // The canister's potential_and_deciding_voting_power reads dissolve_delay_seconds(now), so a
  // dissolving neuron's bonus follows its countdown and the snapshot's figure is stale from the
  // moment it is read. Its age is zero on-chain as well, which makes this figure exact.
  it("counts a dissolving neuron's delay bonus from where the countdown stands (1 ICP → 1.5 ICP)", () => {
    const dissolving = baseNeuron({
      state: NeuronState.Dissolving,
      ageSeconds: 0n,
      dissolveDelaySeconds: BigInt(NNS_MAXIMUM_DISSOLVE_DELAY),
      dissolveState: {
        WhenDissolvedTimestampSeconds: BigInt(NOW_SECONDS + NNS_MAXIMUM_DISSOLVE_DELAY / 2),
      },
    });

    expect(neuronPotentialVotingPower(dissolving, NOW_SECONDS)).toBe(BigInt(1.5 * E8S_PER_ICP));
  });

  // The canister's stake_e8s subtracts neuron_fees_e8s before applying the bonuses, so a neuron
  // penalised for a rejected proposal votes on less than its cached stake. Omitting the subtraction
  // overstated its power by the fee times the full bonus.
  it("subtracts the rejection fees a neuron has accrued (0.8 ICP → 3 ICP of power)", () => {
    expect(
      neuronPotentialVotingPower(baseNeuron({ neuronFeesE8s: BigInt(0.2 * E8S_PER_ICP) })),
    ).toBe(BigInt(3 * E8S_PER_ICP));
  });

  it("counts staked maturity toward the base, net of those fees (1.4 ICP → 5.25 ICP of power)", () => {
    expect(
      neuronPotentialVotingPower(
        baseNeuron({
          neuronFeesE8s: BigInt(0.1 * E8S_PER_ICP),
          stakedMaturityE8sEquivalent: BigInt(0.5 * E8S_PER_ICP),
        }),
      ),
    ).toBe(BigInt(5.25 * E8S_PER_ICP));
  });

  it("keeps bigint precision for a whale neuron with a fractional bonus (stake above 2^53 e8s)", () => {
    // 1e9 ICP, far above Number's 2^53 exact-integer limit. baseNeuron has max dissolve (3x) and a
    // full 4y age (1.25x) → 3.75x, exercising a fractional multiplier at scale.
    const stake = 100_000_000_000_000_000n;
    expect(
      neuronPotentialVotingPower(
        baseNeuron({ cachedNeuronStakeE8s: stake, stakedMaturityE8sEquivalent: 0n }),
      ),
    ).toBe((stake * 375n) / 100n);
  });
});

describe("neuronState", () => {
  it("derives the state from the dissolve state, as the canister does", () => {
    expect(neuronState(inState(NeuronState.Locked), NOW_SECONDS)).toBe(NeuronState.Locked);
    expect(neuronState(inState(NeuronState.Dissolving), NOW_SECONDS)).toBe(NeuronState.Dissolving);
    expect(neuronState(inState(NeuronState.Dissolved), NOW_SECONDS)).toBe(NeuronState.Dissolved);
  });

  // The snapshot only changes on a device-signed read, but the unlock time passes on its own; the
  // canister's current_state reads Dissolved from the moment now >= when_dissolved.
  it("reads Dissolved once a neuron the snapshot shows dissolving reaches its unlock time", () => {
    const dissolving = inState(NeuronState.Dissolving, {
      dissolveState: { WhenDissolvedTimestampSeconds: BigInt(NOW_SECONDS) },
    });

    expect(neuronState(dissolving, NOW_SECONDS - 1)).toBe(NeuronState.Dissolving);
    expect(neuronState(dissolving, NOW_SECONDS)).toBe(NeuronState.Dissolved);
  });

  // A spawning child's dissolve state is an unlock time seven days out, which on its own reads as
  // Dissolving — a state the maturity actions are offered in.
  it("keeps the snapshot's Spawning verdict over a dissolve state that reads as dissolving", () => {
    expect(neuronState(inState(NeuronState.Spawning), NOW_SECONDS)).toBe(NeuronState.Spawning);
  });

  // The duration helper answers 0n without a dissolve state, which read naively is Dissolved.
  it("keeps the snapshot state when there is no dissolve state to derive from", () => {
    const bare = inState(NeuronState.Locked, { dissolveState: undefined });

    expect(neuronState(bare, NOW_SECONDS)).toBe(NeuronState.Locked);
    expect(neuronState(inState(NeuronState.Unspecified), NOW_SECONDS)).toBe(
      NeuronState.Unspecified,
    );
  });

  it("reads a zero fixed delay as dissolved, as the canister does", () => {
    const zero = inState(NeuronState.Locked, { dissolveState: { DissolveDelaySeconds: 0n } });

    expect(neuronState(zero, NOW_SECONDS)).toBe(NeuronState.Dissolved);
  });
});

describe("state permissions & dissolve duration", () => {
  it("maps state to the allowed dissolve transition", () => {
    expect(getNeuronActionPermissions(inState(NeuronState.Locked), NOW_SECONDS)).toEqual({
      canStartDissolving: true,
      canStopDissolving: false,
    });
    expect(getNeuronActionPermissions(inState(NeuronState.Dissolving), NOW_SECONDS)).toEqual({
      canStartDissolving: false,
      canStopDissolving: true,
    });
    expect(getNeuronActionPermissions(inState(NeuronState.Dissolved), NOW_SECONDS)).toEqual({
      canStartDissolving: false,
      canStopDissolving: false,
    });
  });

  // Stop dissolving on a dissolved neuron is refused with RequiresDissolving; Disburse is the one
  // action it has, and the delay it sets from there starts at zero.
  it("withholds Stop dissolving once a dissolving neuron's unlock time has passed", () => {
    const stale = inState(NeuronState.Dissolving, {
      dissolveState: { WhenDissolvedTimestampSeconds: BigInt(NOW_SECONDS - 1) },
    });

    expect(getNeuronActionPermissions(stale, NOW_SECONDS)).toEqual({
      canStartDissolving: false,
      canStopDissolving: false,
    });
    expect(isNeuronDissolved(stale, NOW_SECONDS)).toBe(true);
    expect(neuronCanDisburse(stale, BigInt(DEFAULT_TRANSFER_FEE), NOW_SECONDS)).toBe(true);
  });

  it("returns the fixed delay when locked and the countdown when dissolving", () => {
    expect(getNeuronDissolveDurationSeconds(baseNeuron())).toBe(BigInt(NNS_MAXIMUM_DISSOLVE_DELAY));

    const dissolving = baseNeuron({
      state: NeuronState.Dissolving,
      dissolveState: { WhenDissolvedTimestampSeconds: 2_000n },
    });
    expect(getNeuronDissolveDurationSeconds(dissolving, 500)).toBe(1_500n);
    // Past the dissolve timestamp clamps to zero.
    expect(getNeuronDissolveDurationSeconds(dissolving, 3_000)).toBe(0n);
  });

  // NeuronInfo.dissolve_delay_seconds is the same figure at the last read; with nothing to count
  // from, it is the best there is — and zero would read as dissolved.
  it("reads the snapshot figure when there is no dissolve state to count from", () => {
    const bare = baseNeuron({ dissolveDelaySeconds: 1_234n, dissolveState: undefined });

    expect(getNeuronDissolveDurationSeconds(bare, NOW_SECONDS)).toBe(1_234n);
  });
});

describe("stake & split", () => {
  it("neuronStake subtracts fees and never goes negative", () => {
    expect(neuronStake(baseNeuron({ cachedNeuronStakeE8s: 300n, neuronFeesE8s: 100n }))).toBe(200n);
    expect(neuronStake(baseNeuron({ cachedNeuronStakeE8s: 100n, neuronFeesE8s: 300n }))).toBe(0n);
  });

  it("a neuron can be split only when it can leave the minimum stake on both halves plus fee", () => {
    const fee = BigInt(DEFAULT_TRANSFER_FEE);
    expect(minNeuronSplittable(fee, MIN_STAKE)).toBe(2n * MIN_STAKE + fee);
    expect(
      neuronCanBeSplit(
        baseNeuron({ cachedNeuronStakeE8s: minNeuronSplittable(fee, MIN_STAKE) }),
        fee,
        MIN_STAKE,
      ),
    ).toBe(true);
    expect(
      neuronCanBeSplit(
        baseNeuron({ cachedNeuronStakeE8s: minNeuronSplittable(fee, MIN_STAKE) - 1n }),
        fee,
        MIN_STAKE,
      ),
    ).toBe(false);
  });

  it("split bounds leave the minimum stake on both neurons at the smallest splittable size", () => {
    const fee = BigInt(DEFAULT_TRANSFER_FEE);
    const neuron = baseNeuron({ cachedNeuronStakeE8s: minNeuronSplittable(fee, MIN_STAKE) });
    // The only valid amount at exactly the minimum splittable stake.
    expect(minAllowedSplitAmount(fee, MIN_STAKE)).toBe(MIN_STAKE + fee);
    expect(maxAllowedSplitAmount(neuron, MIN_STAKE)).toBe(MIN_STAKE + fee);
  });

  it("maxAllowedSplitAmount clamps to zero below the minimum stake", () => {
    expect(maxAllowedSplitAmount(baseNeuron({ cachedNeuronStakeE8s: 1n }), MIN_STAKE)).toBe(0n);
  });

  // disburse moves the stake less the ledger fee with the fee on top: at or under the fee there is
  // nothing to move and the ledger refuses the transfer after the signature.
  it("lets a dissolved neuron disburse only a stake above the fee", () => {
    const fee = BigInt(DEFAULT_TRANSFER_FEE);
    const dissolved = (stake: bigint) =>
      inState(NeuronState.Dissolved, { cachedNeuronStakeE8s: stake });

    expect(neuronCanDisburse(dissolved(fee + 1n), fee, NOW_SECONDS)).toBe(true);
    expect(neuronCanDisburse(dissolved(fee), fee, NOW_SECONDS)).toBe(false);
    expect(neuronCanDisburse(inState(NeuronState.Locked), fee, NOW_SECONDS)).toBe(false);
  });

  it("caps hot keys at the canister's ten", () => {
    const holding = (count: number) =>
      baseNeuron({ hotKeys: Array.from({ length: count }, (_, i) => `key-${i}`) });

    expect(neuronCanAddHotKey(holding(MAX_HOT_KEYS_PER_NEURON - 1))).toBe(true);
    expect(neuronCanAddHotKey(holding(MAX_HOT_KEYS_PER_NEURON))).toBe(false);
  });

  // refresh_neuron reads the ledger balance after the transfer and refuses it under the minimum
  // stake, so what a top-up has to add is whatever the cached stake is short of it.
  it("asks a top-up for at least what the neuron is short of the minimum stake", () => {
    const withStake = (stake: number) => baseNeuron({ cachedNeuronStakeE8s: BigInt(stake) });

    expect(minTopUpAmount(withStake(DEFAULT_MIN_NEURON_STAKE), MIN_STAKE)).toBe(0n);
    expect(minTopUpAmount(withStake(DEFAULT_MIN_NEURON_STAKE / 2), MIN_STAKE)).toBe(
      BigInt(DEFAULT_MIN_NEURON_STAKE / 2),
    );
    expect(minTopUpAmount(withStake(0), MIN_STAKE)).toBe(MIN_STAKE);
  });
});

describe("maturity", () => {
  it("can stake maturity only when there is some", () => {
    expect(hasEnoughMaturityToStake(baseNeuron({ maturityE8sEquivalent: 1n }))).toBe(true);
    expect(hasEnoughMaturityToStake(baseNeuron({ maturityE8sEquivalent: 0n }))).toBe(false);
  });

  // The canister rejects a spawn whose maturity would not clear the minimum stake after the
  // worst-case -5% modulation: `(maturity_to_spawn as f64 * (1 - 0.05)) as u64 < min_stake`.
  // These are the two integers either side of that boundary, so the wallet neither offers a spawn
  // the canister would reject nor hides one it would accept.
  it("matches the canister's worst-case modulation boundary exactly", () => {
    const boundary = 105_263_158n; // ceil(min stake / 0.95)
    expect(Math.floor(Number(boundary) * 0.95)).toBeGreaterThanOrEqual(DEFAULT_MIN_NEURON_STAKE);
    expect(Math.floor(Number(boundary - 1n) * 0.95)).toBeLessThan(DEFAULT_MIN_NEURON_STAKE);

    expect(
      isEnoughMaturityToSpawn(baseNeuron({ maturityE8sEquivalent: boundary }), 100, MIN_STAKE),
    ).toBe(true);
    expect(
      isEnoughMaturityToSpawn(baseNeuron({ maturityE8sEquivalent: boundary - 1n }), 100, MIN_STAKE),
    ).toBe(false);
  });

  // A stake above 2^53 is not a safe number: the boundary has to come from bigint arithmetic.
  it("keeps the boundary exact for a minimum stake that a number cannot hold", () => {
    const minStake = 9_007_199_254_740_993n;
    const boundary = 9_481_262_373_411_572n; // ceil(minStake / 0.95)

    expect(
      isEnoughMaturityToSpawn(baseNeuron({ maturityE8sEquivalent: boundary }), 100, minStake),
    ).toBe(true);
    expect(
      isEnoughMaturityToSpawn(baseNeuron({ maturityE8sEquivalent: boundary - 1n }), 100, minStake),
    ).toBe(false);
  });

  it("applies the requested percentage before the eligibility check", () => {
    const twice = 210_526_316n;
    expect(
      isEnoughMaturityToSpawn(baseNeuron({ maturityE8sEquivalent: twice }), 50, MIN_STAKE),
    ).toBe(true);
    expect(
      isEnoughMaturityToSpawn(baseNeuron({ maturityE8sEquivalent: twice }), 49, MIN_STAKE),
    ).toBe(false);
  });

  // A spawn leaves a child holding maturity and no stake for seven days, under the same controller,
  // so it reaches the wallet looking like somewhere to stake maturity from — which the canister
  // refuses, as it does on a dissolved neuron.
  const SPAWN_FLOOR = 105_263_158n;
  const spawnable = (state: NeuronState) => inState(state, { maturityE8sEquivalent: SPAWN_FLOOR });
  const canStake = (neuron: ICPNeuron) => neuronCanStakeMaturity(neuron, NOW_SECONDS);
  const canSpawn = (neuron: ICPNeuron, percentage = 100) =>
    neuronCanSpawn(neuron, MIN_STAKE, percentage, NOW_SECONDS);

  it("withholds staking maturity in the two states the canister refuses", () => {
    expect(canStake(spawnable(NeuronState.Locked))).toBe(true);
    expect(canStake(spawnable(NeuronState.Dissolving))).toBe(true);
    expect(canStake(spawnable(NeuronState.Spawning))).toBe(false);
    expect(canStake(spawnable(NeuronState.Dissolved))).toBe(false);
    expect(canStake(baseNeuron({ maturityE8sEquivalent: 0n }))).toBe(false);
  });

  // Only the spawning state is refused here: a dissolved neuron spawns fine, so the two predicates
  // cannot share one state rule.
  it("withholds spawning only from a neuron that is already spawning", () => {
    expect(canSpawn(spawnable(NeuronState.Spawning))).toBe(false);
    expect(canSpawn(spawnable(NeuronState.Dissolved))).toBe(true);
    expect(canSpawn(baseNeuron({ maturityE8sEquivalent: SPAWN_FLOOR - 1n }))).toBe(false);
    expect(canSpawn(spawnable(NeuronState.Locked), 50)).toBe(false);
  });

  // The state is judged live: a neuron the snapshot still shows dissolving has dissolved once its
  // unlock time passes, and the canister refuses to stake its maturity from then on.
  it("withholds staking maturity once a dissolving neuron's unlock time has passed", () => {
    const stale = inState(NeuronState.Dissolving, {
      maturityE8sEquivalent: SPAWN_FLOOR,
      dissolveState: { WhenDissolvedTimestampSeconds: BigInt(NOW_SECONDS - 1) },
    });

    expect(canStake(stale)).toBe(false);
    expect(canSpawn(stale)).toBe(true);
  });

  // Unspecified is the absence of a NeuronInfo, not a state the canister named.
  it("withholds nothing from a neuron whose state never arrived", () => {
    const unknown = spawnable(NeuronState.Unspecified);

    expect(canStake(unknown)).toBe(true);
    expect(canSpawn(unknown)).toBe(true);
  });
});

describe("periodic confirmation", () => {
  const REFRESHED = 1_700_000_000n;
  const decaying = (overrides: NeuronOverrides = {}) =>
    baseNeuron({ votingPowerRefreshedTimestampSeconds: REFRESHED, ...overrides });
  const decayStart = Number(REFRESHED) + NNS_START_REDUCING_VOTING_POWER_AFTER_SECONDS;
  const clearedAt = decayStart + NNS_CLEAR_FOLLOWING_AFTER_SECONDS;

  it("counts down to the moment following is cleared, clamping at zero", () => {
    expect(getSecondsTillVotingPowerExpires(decaying(), clearedAt - 60)).toBe(60);
    expect(getSecondsTillVotingPowerExpires(decaying(), clearedAt)).toBe(0);
    expect(getSecondsTillVotingPowerExpires(decaying(), clearedAt + 10_000)).toBe(0);
  });

  it("reports unknown, not expired, for a neuron persisted before the field was decoded", () => {
    expect(getSecondsTillVotingPowerExpires(baseNeuron(), clearedAt)).toBeUndefined();
    expect(votingPowerNeedsRefresh([baseNeuron()], clearedAt)).toBe(false);
  });

  it("flags a refresh only once the neuron has entered the decay window", () => {
    expect(votingPowerNeedsRefresh([decaying()], decayStart - 1)).toBe(false);
    expect(votingPowerNeedsRefresh([decaying()], decayStart)).toBe(true);
  });

  const ineligible = () =>
    decaying({
      dissolveDelaySeconds: BigInt(SECONDS_IN_7_DAYS),
      dissolveState: { DissolveDelaySeconds: BigInt(SECONDS_IN_7_DAYS) },
    });

  it("ignores neurons whose dissolve delay is too short to vote", () => {
    expect(votingPowerNeedsRefresh([ineligible()], clearedAt)).toBe(false);
  });

  describe("neuronDecidingVotingPower", () => {
    const POTENTIAL = BigInt(3.75 * E8S_PER_ICP);

    it("counts the full potential right up to the moment decay begins", () => {
      expect(neuronDecidingVotingPower(decaying(), Number(REFRESHED))).toBe(POTENTIAL);
      expect(neuronDecidingVotingPower(decaying(), decayStart)).toBe(POTENTIAL);
    });

    it("falls linearly across the decay window", () => {
      const quarter = NNS_CLEAR_FOLLOWING_AFTER_SECONDS / 4;
      expect(neuronDecidingVotingPower(decaying(), decayStart + quarter * 2)).toBe(POTENTIAL / 2n);
      expect(neuronDecidingVotingPower(decaying(), decayStart + quarter * 3)).toBe(POTENTIAL / 4n);
    });

    it("is zero from the moment following is cleared", () => {
      expect(neuronDecidingVotingPower(decaying(), clearedAt)).toBe(0n);
      expect(neuronDecidingVotingPower(decaying(), clearedAt + 10_000)).toBe(0n);
    });

    it("counts the full potential when the canister reported no refresh timestamp", () => {
      expect(neuronDecidingVotingPower(baseNeuron(), clearedAt)).toBe(POTENTIAL);
    });

    it("is zero for a neuron that cannot vote, however recently it was refreshed", () => {
      expect(neuronDecidingVotingPower(ineligible(), Number(REFRESHED))).toBe(0n);
    });
  });

  it("neuronsNeedSync fires on the threshold and never on an empty snapshot", () => {
    const stale = LAST_SYNC_THRESHOLD_IN_DAYS * SECONDS_IN_DAY * 1000;
    const data = (lastUpdated: number) => new NeuronsData([baseNeuron()], lastUpdated);
    expect(neuronsNeedSync(data(0), stale - 1)).toBe(false);
    expect(neuronsNeedSync(data(0), stale)).toBe(true);
    expect(neuronsNeedSync(new NeuronsData([], 0), stale)).toBe(false);
  });

  it("isDeviceControlledNeuron distinguishes the controller from a hot key", () => {
    const principal = "2vxsx-fae";
    expect(isDeviceControlledNeuron(baseNeuron({ controller: principal }), principal)).toBe(true);
    expect(
      isDeviceControlledNeuron(
        baseNeuron({ controller: "other", hotKeys: [principal] }),
        principal,
      ),
    ).toBe(false);
    expect(isDeviceControlledNeuron(baseNeuron(), principal)).toBe(false);
  });
});

describe("getBannerState", () => {
  const REFRESHED = 1_700_000_000n;
  const votingNeuron = (overrides: NeuronOverrides = {}) =>
    baseNeuron({
      votingPowerRefreshedTimestampSeconds: REFRESHED,
      followees: [{ topic: 4, followeeIds: [9n] }],
      ...overrides,
    });
  // Recent enough that neuronsNeedSync stays quiet, and before the decay window opens.
  const NOW_MS = Number(REFRESHED) * 1000;
  const state = (neurons: ICPNeuron[], canStake = true, nowMSecs = NOW_MS) =>
    getBannerState({ neurons: new NeuronsData(neurons, nowMSecs), canStake, nowMSecs });

  it("prompts to stake only when there are no neurons and the balance allows it", () => {
    expect(state([])).toBe("stakeICP");
    expect(state([], false)).toBe("none");
  });

  it("is quiet for a fully configured, freshly confirmed neuron", () => {
    expect(state([votingNeuron()])).toBe("none");
  });

  it("puts a stale snapshot ahead of everything judged from it", () => {
    const nowMSecs = NOW_MS + LAST_SYNC_THRESHOLD_IN_DAYS * SECONDS_IN_DAY * 1000;
    const neurons = new NeuronsData([votingNeuron({ followees: [] })], NOW_MS);
    expect(getBannerState({ neurons, canStake: true, nowMSecs })).toBe("syncNeurons");
  });

  it("ranks decaying voting power above configuration gaps", () => {
    const nowMSecs = (Number(REFRESHED) + NNS_START_REDUCING_VOTING_POWER_AFTER_SECONDS) * 1000;
    expect(state([votingNeuron({ followees: [] })], true, nowMSecs)).toBe("confirmFollowing");
  });

  it("asks to raise a dissolve delay that is too short to vote", () => {
    const short = votingNeuron({
      dissolveDelaySeconds: BigInt(SECONDS_IN_7_DAYS),
      dissolveState: { DissolveDelaySeconds: BigInt(SECONDS_IN_7_DAYS) },
    });

    expect(state([short])).toBe("lockNeurons");
  });

  it("asks for followees once the neuron can vote but follows nobody", () => {
    expect(state([votingNeuron({ followees: [] })])).toBe("addFollowees");
  });
});

describe("secondsToDuration", () => {
  it("splits a duration across the NNS year and month averages", () => {
    expect(secondsToDuration(SECONDS_IN_YEAR * 2)).toMatchObject({ years: 2, months: 0, days: 0 });
    expect(secondsToDuration(SECONDS_IN_MONTH + SECONDS_IN_DAY * 2 + 61)).toMatchObject({
      years: 0,
      months: 1,
      days: 2,
      hours: 0,
      minutes: 1,
      seconds: 1,
    });
  });

  it("clamps negatives to zero and keeps precision for bigint input", () => {
    expect(secondsToDuration(-5)).toMatchObject({ years: 0, seconds: 0 });
    expect(secondsToDuration(BigInt(SECONDS_IN_YEAR) * 1_000n)).toMatchObject({ years: 1_000 });
  });
});

const afterSigning = (command: ICPTransactionType, errorName = "Error") =>
  canRetryNeuronCommand({ signed: true, errorName, command });

describe("canRetryNeuronCommand", () => {
  it("allows any retry while the signature has not left the device", () => {
    expect(
      canRetryNeuronCommand({ signed: false, errorName: "Error", command: "split_neuron" }),
    ).toBe(true);
  });

  it.each<ICPTransactionType>([
    "increase_dissolve_delay",
    "set_dissolve_delay",
    "split_neuron",
    "disburse",
    "spawn_neuron",
    "stake_maturity",
  ])("refuses %s once it may already be executing", command => {
    expect(afterSigning(command)).toBe(false);
  });

  it.each<ICPTransactionType>([
    "list_neurons",
    "refresh_voting_power",
    "start_dissolving",
    "stop_dissolving",
    "add_hot_key",
    "remove_hot_key",
    "auto_stake_maturity",
    "follow",
  ])("allows %s, which repeats harmlessly", command => {
    expect(afterSigning(command)).toBe(true);
  });

  it.each(["ICPGovernanceRejected", "ICPCallRejected", "ICPNodeRefused"])(
    "allows a retry after %s, which reports that nothing ran",
    name => {
      expect(afterSigning("split_neuron", name)).toBe(true);
    },
  );

  it.each(["ICPCallUnconfirmed", "Error", "NetworkDown"])(
    "refuses a retry after %s, which says nothing about whether the command ran",
    name => {
      expect(afterSigning("increase_dissolve_delay", name)).toBe(false);
    },
  );

  it("refuses a retry after signing when the command is not known", () => {
    expect(canRetryNeuronCommand({ signed: true, errorName: "Error", command: null })).toBe(false);
  });
});

describe("applyNeuronCommand", () => {
  const NOW = 1_800_000_000;
  const DELAY = BigInt(SECONDS_IN_YEAR);

  const locked = (overrides: NeuronOverrides = {}): ICPNeuron =>
    baseNeuron({
      id: 7n,
      state: NeuronState.Locked,
      dissolveDelaySeconds: DELAY,
      dissolveState: { DissolveDelaySeconds: DELAY },
      ...overrides,
    });

  const dissolving = (overrides: NeuronOverrides = {}): ICPNeuron =>
    locked({
      state: NeuronState.Dissolving,
      dissolveState: { WhenDissolvedTimestampSeconds: BigInt(NOW) + DELAY },
      ...overrides,
    });

  const command = (overrides: Record<string, unknown>) =>
    ({ neuronId: "7", ...overrides }) as unknown as Transaction;

  const applyTo = (neuron: ICPNeuron, transaction: Transaction, outcome?: NeuronCommandOutcome) =>
    applyNeuronCommand([neuron], transaction, {
      nowSeconds: NOW,
      ...(outcome !== undefined && { outcome }),
    })?.[0];

  it("turns the fixed delay into an unlock timestamp when dissolving starts", () => {
    const patched = applyTo(locked(), command({ type: "start_dissolving" }));

    expect(patched?.state).toBe(NeuronState.Dissolving);
    expect(patched?.dissolveState).toEqual({
      WhenDissolvedTimestampSeconds: BigInt(NOW) + DELAY,
    });
  });

  // The canister parks aging_since at u64::MAX while dissolving, so the age bonus stops accruing.
  // Reporting the old age would keep quoting voting power the neuron no longer earns.
  it("drops the accrued age when dissolving starts", () => {
    const patched = applyTo(locked(), command({ type: "start_dissolving" }));

    expect(patched?.ageSeconds).toBe(0n);
  });

  it("turns the remaining countdown back into a fixed delay when dissolving stops", () => {
    const patched = applyTo(dissolving(), command({ type: "stop_dissolving" }));

    expect(patched?.state).toBe(NeuronState.Locked);
    expect(patched?.dissolveState).toEqual({ DissolveDelaySeconds: DELAY });
    expect(patched?.dissolveDelaySeconds).toBe(DELAY);
  });

  // Guards against replaying a command the canister would have refused: the local state says the
  // neuron is not in the state the command requires, so the snapshot must not be edited.
  it.each([
    ["start_dissolving", dissolving()],
    ["stop_dissolving", locked()],
  ])("declines to apply %s from the wrong state", (type, neuron) => {
    expect(applyNeuronCommand([neuron], command({ type }), { nowSeconds: NOW })).toBeUndefined();
  });

  // The snapshot still says Dissolving, but the unlock time has passed: the canister sees a
  // dissolved neuron, refuses stop_dissolving, and re-locks it from a delay of zero on
  // set_dissolve_delay rather than pushing an unlock time out.
  it("judges a dissolve command from the live state, not the snapshot's", () => {
    const stale = dissolving({
      dissolveState: { WhenDissolvedTimestampSeconds: BigInt(NOW - 1) },
    });

    expect(applyTo(stale, command({ type: "stop_dissolving" }))).toBeUndefined();

    const relocked = applyTo(
      stale,
      command({ type: "set_dissolve_delay", dissolveDelay: String(SECONDS_IN_YEAR) }),
    );
    expect(relocked?.state).toBe(NeuronState.Locked);
    expect(relocked?.dissolveState).toEqual({ DissolveDelaySeconds: BigInt(SECONDS_IN_YEAR) });
  });

  it("adds the requested seconds to the current dissolve delay", () => {
    const patched = applyTo(
      locked(),
      command({ type: "increase_dissolve_delay", additionalDissolveDelay: String(SECONDS_IN_DAY) }),
    );

    expect(patched?.dissolveDelaySeconds).toBe(DELAY + BigInt(SECONDS_IN_DAY));
  });

  it("clamps an increase to the protocol maximum", () => {
    const patched = applyTo(
      locked(),
      command({
        type: "increase_dissolve_delay",
        additionalDissolveDelay: String(NNS_MAXIMUM_DISSOLVE_DELAY),
      }),
    );

    expect(patched?.dissolveDelaySeconds).toBe(BigInt(NNS_MAXIMUM_DISSOLVE_DELAY));
  });

  // Verified against dfinity/ic `neuron/dissolve_state_and_age.rs`: while the neuron is still
  // dissolving the unlock timestamp moves out and it does not re-lock, so the state must not change.
  it("pushes out the unlock timestamp of a neuron that is still dissolving", () => {
    const patched = applyTo(
      dissolving(),
      command({ type: "increase_dissolve_delay", additionalDissolveDelay: String(SECONDS_IN_DAY) }),
    );

    expect(patched?.state).toBe(NeuronState.Dissolving);
    expect(patched?.dissolveState).toEqual({
      WhenDissolvedTimestampSeconds: BigInt(NOW) + DELAY + BigInt(SECONDS_IN_DAY),
    });
  });

  // The canister's own comment: "This neuron is dissolved. Set it to non-dissolving." Its remaining
  // delay is zero, so the whole requested delay is the delta, and aging restarts.
  it("re-locks a dissolved neuron at the delay it was given", () => {
    const dissolved = locked({
      state: NeuronState.Dissolved,
      dissolveDelaySeconds: 0n,
      dissolveState: undefined,
    });

    const patched = applyTo(
      dissolved,
      command({ type: "set_dissolve_delay", dissolveDelay: String(SECONDS_IN_YEAR) }),
    );

    expect(patched?.state).toBe(NeuronState.Locked);
    expect(patched?.dissolveState).toEqual({ DissolveDelaySeconds: BigInt(SECONDS_IN_YEAR) });
    expect(patched?.ageSeconds).toBe(0n);
  });

  // Increasing a locked neuron's delay does not touch aging_since_timestamp_seconds, so the age
  // bonus it has already earned survives. Resetting it would understate its voting power.
  it("keeps the accrued age when a locked neuron's delay grows", () => {
    const patched = applyTo(
      locked(),
      command({ type: "increase_dissolve_delay", additionalDissolveDelay: String(SECONDS_IN_DAY) }),
    );

    expect(patched?.ageSeconds).toBe(BigInt(SECONDS_IN_FOUR_YEARS));
  });

  // The canister refuses a target at or below the current delay rather than treating it as a no-op,
  // so there is no state to replay.
  it.each([String(SECONDS_IN_YEAR), String(SECONDS_IN_DAY)])(
    "declines a dissolve delay of %s that does not exceed the current one",
    dissolveDelay => {
      expect(
        applyNeuronCommand([locked()], command({ type: "set_dissolve_delay", dissolveDelay }), {
          nowSeconds: NOW,
        }),
      ).toBeUndefined();
    },
  );

  it("appends and removes hot keys", () => {
    const added = applyTo(locked(), command({ type: "add_hot_key", hotKeyToAdd: "aaaaa-aa" }));
    expect(added?.hotKeys).toEqual(["aaaaa-aa"]);

    const removed = applyTo(
      locked({ hotKeys: ["aaaaa-aa", "bbbbb-bb"] }),
      command({ type: "remove_hot_key", hotKeyToRemove: "aaaaa-aa" }),
    );
    expect(removed?.hotKeys).toEqual(["bbbbb-bb"]);
  });

  it("replaces only the followed topic's list", () => {
    const neuron = locked({
      followees: [
        { topic: KNOWN_TOPICS.Governance, followeeIds: [1n] },
        { topic: KNOWN_TOPICS.ExchangeRate, followeeIds: [2n] },
      ],
    });

    const patched = applyTo(
      neuron,
      command({ type: "follow", followTopic: "Governance", followeesIds: ["3", "4"] }),
    );

    expect(patched?.followees).toEqual([
      { topic: KNOWN_TOPICS.ExchangeRate, followeeIds: [2n] },
      { topic: KNOWN_TOPICS.Governance, followeeIds: [3n, 4n] },
    ]);
  });

  // An empty list is how the canister clears a topic, so leaving an entry behind would show the
  // neuron as still following nobody in particular rather than as not following.
  it("drops the topic entirely when the list is submitted empty", () => {
    const neuron = locked({ followees: [{ topic: KNOWN_TOPICS.Governance, followeeIds: [1n] }] });

    const patched = applyTo(
      neuron,
      command({ type: "follow", followTopic: "Governance", followeesIds: [] }),
    );

    expect(patched?.followees).toEqual([]);
  });

  const decayed = () =>
    locked({
      votingPowerRefreshedTimestampSeconds: 1n,
      decidingVotingPower: 0n,
      potentialVotingPower: 500n,
    });

  it("restores the decayed voting power when following is confirmed", () => {
    const patched = applyTo(decayed(), command({ type: "refresh_voting_power" }));

    expect(patched?.votingPowerRefreshedTimestampSeconds).toBe(BigInt(NOW));
    expect(patched?.decidingVotingPower).toBe(500n);
  });

  // The canister restarts the periodic-confirmation clock on a successful follow, exactly as on
  // refresh_voting_power (governance.rs, `follow`). Leaving the snapshot's clock alone kept the
  // countdown and the banner asking for a confirmation that setting following had just given.
  it("restarts the voting-power clock when following is set", () => {
    const patched = applyTo(
      decayed(),
      command({ type: "follow", followTopic: "Governance", followeesIds: ["3"] }),
    );

    expect(patched?.votingPowerRefreshedTimestampSeconds).toBe(BigInt(NOW));
    expect(patched?.decidingVotingPower).toBe(500n);
    expect(patched?.followees).toEqual([{ topic: KNOWN_TOPICS.Governance, followeeIds: [3n] }]);
  });

  it("carries the auto-stake setting over", () => {
    const patched = applyTo(
      locked(),
      command({ type: "auto_stake_maturity", autoStakeMaturity: true }),
    );

    expect(patched?.autoStakeMaturity).toBe(true);
  });

  // These three produce figures only the canister has, or a neuron whose id it alone assigns, so
  // there is nothing honest to show until an explicit refresh.
  it.each(["split_neuron", "spawn_neuron", "disburse"])(
    "leaves the snapshot alone after %s",
    type => {
      expect(
        applyNeuronCommand([locked()], command({ type }), { nowSeconds: NOW }),
      ).toBeUndefined();
    },
  );

  describe("stake_maturity", () => {
    const staked = command({ type: "stake_maturity", percentageToStake: 50 });
    const withMaturity = locked({
      maturityE8sEquivalent: 400_000_000n,
      stakedMaturityE8sEquivalent: 100_000_000n,
    });

    // The reply states both totals, so neither is re-derived from the percentage.
    it("takes both maturity totals from what the command reported", () => {
      const patched = applyTo(withMaturity, staked, {
        maturityE8s: "200000000",
        stakedMaturityE8s: "300000000",
      });

      expect(patched?.maturityE8sEquivalent).toBe(200_000_000n);
      expect(patched?.stakedMaturityE8sEquivalent).toBe(300_000_000n);
    });

    // Staking the whole balance reports "0", which a truthiness check would read as "not reported".
    it("applies a reported zero rather than treating it as missing", () => {
      const patched = applyTo(withMaturity, staked, {
        maturityE8s: "0",
        stakedMaturityE8s: "500000000",
      });

      expect(patched?.maturityE8sEquivalent).toBe(0n);
      expect(patched?.stakedMaturityE8sEquivalent).toBe(500_000_000n);
    });

    // The percentage alone cannot stand in: maturity accrues, and the canister's rounding is its own.
    it.each([
      ["nothing was reported", undefined],
      ["only the remaining maturity was reported", { maturityE8s: "200000000" }],
      ["only the staked maturity was reported", { stakedMaturityE8s: "300000000" }],
    ])("declines when %s", (_case, outcome) => {
      expect(applyTo(withMaturity, staked, outcome)).toBeUndefined();
    });
  });

  it("leaves the other neurons in the snapshot untouched", () => {
    const other = locked({ id: 9n });

    const patched = applyNeuronCommand([other, locked()], command({ type: "start_dissolving" }), {
      nowSeconds: NOW,
    });

    expect(patched?.[0]).toBe(other);
    expect(patched?.[1]?.state).toBe(NeuronState.Dissolving);
  });

  it.each([
    ["the neuron is absent from the snapshot", "404"],
    ["no neuron is targeted", undefined],
  ])("declines when %s", (_case, neuronId) => {
    expect(
      applyNeuronCommand(
        [locked()],
        { neuronId, type: "start_dissolving" } as unknown as Transaction,
        { nowSeconds: NOW },
      ),
    ).toBeUndefined();
  });
});
