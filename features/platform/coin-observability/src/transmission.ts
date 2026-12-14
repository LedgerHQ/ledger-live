import type { CoinModuleCallEvent } from "./coinModuleCall";
import {
  DEFAULT_PREPARATION_SAMPLE_RATE,
  DEFAULT_SYNC_PATH_SAMPLE_RATE,
  type CoinModuleCallTransmissionConfig,
} from "./config";
import { tierFor, type CoinModuleCallTier } from "./tiers";

const FAILURE_WINDOW_MS = 60 * 60 * 1000;

// Resolved at call time rather than captured as default values: a transmitter is built at module
// load, and a captured `Math.random` would ignore any later stub of it.
const defaultRandom = (): number => Math.random();
const defaultClock = (): number => Date.now();

type TierRates = {
  syncPathSampleRate?: number;
  preparationSampleRate?: number;
};

/** Share of app sessions whose successes of a tier are sent; an `off` method is never sent. */
const rateOfTier = (
  tier: Exclude<CoinModuleCallTier, "off">,
  {
    syncPathSampleRate = DEFAULT_SYNC_PATH_SAMPLE_RATE,
    preparationSampleRate = DEFAULT_PREPARATION_SAMPLE_RATE,
  }: TierRates,
): number => {
  switch (tier) {
    case "transaction":
      return 1;
    case "preparation":
      return preparationSampleRate;
    case "sync":
      return syncPathSampleRate;
  }
};

/**
 * What a sink sends with a transmitted call, so that a dashboard can correct for sampling.
 *
 * A failure is sent from every session, a success only from the sessions in the sample, so the
 * raw logs overstate the failure rate of a sampled method. Restricting both to `inSample` gives an
 * unbiased rate, and dividing a count of successes by `sampleRate` estimates the real volume.
 */
export type CoinModuleCallSampling = {
  /** The method's tier, after the flag's `methodTiers` overrides. */
  tier: CoinModuleCallTier;
  /** Share of app sessions that send this method's successes; 1 for the transaction tier. */
  sampleRate: number;
  /** Whether this session is in the sample for this method. Always true for a sent success. */
  inSample: boolean;
};

/**
 * Builds the transmission policy a sink that leaves the process applies: every call of the
 * `transaction` tier, a sample of the `preparation` and `sync` successes, nothing of an `off`
 * method, and the failures of the other tiers up to a cap. The volume and latency of sampled
 * methods are estimated from the sample.
 *
 * Sampling is drawn once per transmitter, so once per app session, not per event: a session sends
 * all of its successes of a sampled tier or none of them, and a sampled session can be followed
 * call by call. Both tiers compare the same draw with their own rate, read on every event, so a
 * rate change still applies at once.
 * Without the cap, a node outage makes every active client send a
 * failure per call and per sync cycle; with it, each client sends at most `maxFailuresPerKey`
 * per hour for a given method, currency and error, which still shows the outage and how wide it
 * is. Past the cap the failure rate is therefore a lower bound, not an exact count.
 * A `no_response` failure shares one budget across all methods and currencies: a client that loses
 * its network fails on every key at once, and that says nothing about any one coin module.
 *
 * `readConfig` is read on every event, so a remote flag change, `methodTiers` included, applies at
 * once. Returning `null` disables transmission entirely.
 *
 * Returns the sampling attributes to send with the call, or `null` when the call is dropped.
 */
export function createCoinModuleCallTransmitter(
  readConfig: () => CoinModuleCallTransmissionConfig | null,
  { random = defaultRandom, clock = defaultClock } = {},
): (event: CoinModuleCallEvent) => CoinModuleCallSampling | null {
  const failures = new Map<string, { count: number; windowStart: number }>();
  // Drawn on first use rather than here: a sink builds its transmitter at module load.
  let sessionDraw: number | undefined;
  const sessionRandom = (): number => (sessionDraw ??= random());

  return event => {
    const config = readConfig();
    if (!config) return null;
    const tier = tierFor(event.method, config.methodTiers);
    if (tier === "off") return null;
    if (!config.includeSyncPath && tier === "sync") return null;

    const sampleRate = rateOfTier(tier, config);
    const sampling = {
      tier,
      sampleRate,
      inSample: sampleRate >= 1 || sessionRandom() < sampleRate,
    };
    if (event.status !== "failure") return sampling.inSample ? sampling : null;

    const clientLostTheNetwork = event.errorCategory === "no_response";
    const key = clientLostTheNetwork
      ? "no_response"
      : `${event.network}/${event.method}/${event.errorName ?? ""}`;
    const at = clock();
    const entry = failures.get(key);
    if (!entry || at - entry.windowStart >= FAILURE_WINDOW_MS) {
      failures.set(key, { count: 1, windowStart: at });
      return config.maxFailuresPerKey > 0 ? sampling : null;
    }
    entry.count += 1;
    return entry.count <= config.maxFailuresPerKey ? sampling : null;
  };
}
