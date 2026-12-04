/**
 * How a provider stakes. Matches the Earn API's `category`, except that its `protocol`
 * is reported as `dedicated` — the word the API itself uses in `queryParams.focus`.
 */
export type StakingMethod = "liquid" | "pooling" | "restaking" | "dedicated";

/**
 * The live-apps and dApps whose transactions belong in the earn funnel, and how each stakes.
 *
 * A manifest id is the only reliable signal that a contract call is staking. Call data cannot
 * decide it: a selector is the keccak hash of a function signature, so `0xd0e30db0` is
 * `deposit()` on WETH — wrapping ETH — as readily as it is a vault entry. Gating on the app the
 * user opened keeps swaps, bridges and NFT mints out of `earn_transaction_*`.
 *
 * Most entries are the Earn API's ETH providers. The rest are stakePrograms redirects, which live
 * in remote config and so have no drift guard: a redirect changing its manifest goes unnoticed.
 *
 * `undefined` means the app stakes more than one way and the manifest cannot say which.
 * `kiln-staking` serves both a pooled and a dedicated product, separated only by a
 * `queryParams.focus` the bridge never sees, so its method comes from the contract instead.
 *
 * Provider apps stay in code: `stakingApps.integration.test.ts` fails when the API gains an
 * active app that is missing here. Stake-program redirects are different: their source of truth
 * is remote config, so hosts inject a synchronous reader for the already-resolved Redux value.
 */
const STAKING_LIVE_APPS = {
  lido: "liquid",
  "stader-eth": "liquid",
  chorusone: "pooling",
  "coinbase-staking": "pooling",
  "kelp-dao": "restaking",
  figment: "dedicated",
  p2p: "dedicated",
  // Pooled and dedicated share this manifest — see the docblock above.
  "kiln-staking": undefined,
  // stakePrograms redirects, not Earn API providers, so the drift guard does not cover them.
  // One manifest stakes natively, liquidly and through validators across several chains.
  stakekit: undefined,
  "p2p-ton-staking": "pooling",
  // Kiln DeFi: stablecoin vault deposits. A lending yield fits no staking method.
  "kiln-widget": undefined,
  // Redirects from Earn: Earn never signs these, so only the wallet can report them.
  // Lombard takes BTC and gives LBTC. Midas takes ETH and stablecoins.
  lombard: undefined,
  midas: undefined,
} satisfies Record<string, StakingMethod | undefined>;

type StakingAppId = keyof typeof STAKING_LIVE_APPS;
const STAKING_METHODS: Readonly<Record<string, StakingMethod | undefined>> = STAKING_LIVE_APPS;

// Built-in fallback for hosts that send no stakePrograms config. Typed against the allow list,
// so a stake program that Segment would drop fails to compile rather than going missing.
const STAKE_PROGRAM_APPS = new Set<string>([
  "kiln-widget",
  "stakekit",
  "p2p-ton-staking",
  "lombard",
  "midas",
] satisfies StakingAppId[]);
type StakeProgramAppsReader = () => readonly string[];
let readStakeProgramApps: StakeProgramAppsReader | null = null;

type StakeProgramRedirect = { platform: string };

export function stakeProgramAppIds(
  redirects: Record<string, StakeProgramRedirect> | undefined,
): string[] {
  return Object.values(redirects ?? {}).map(redirect => redirect.platform);
}

/**
 * Injects the host's resolved remote-config list. The built-in entries keep older hosts safe;
 * injected entries let operators add a stake program without waiting for a client release.
 */
export function setStakeProgramAppsReader(reader: StakeProgramAppsReader | null): void {
  readStakeProgramApps = reader;
}

function isConfiguredStakeProgram(manifestId: string): boolean {
  try {
    return readStakeProgramApps?.().includes(manifestId) ?? false;
  } catch {
    return false;
  }
}

// Own keys only. `in` and a bare index also answer for `toString` and `constructor`, which
// would open the gate for a manifest of that name and report a function as the method.
function entry(manifestId: string | undefined): StakingMethod | undefined | null {
  if (manifestId === undefined) return null;
  return Object.hasOwn(STAKING_METHODS, manifestId) ? STAKING_METHODS[manifestId] : null;
}

/** Whether a manifest's transactions belong in the earn funnel. */
export function isStakingApp(manifestId: string | undefined): boolean {
  return entry(manifestId) !== null;
}

/** Whether a manifest belongs to either an Earn provider or a stakePrograms redirect. */
export function isEarnMonitoringApp(manifestId: string | undefined): boolean {
  return (
    isStakingApp(manifestId) ||
    (manifestId !== undefined &&
      (STAKE_PROGRAM_APPS.has(manifestId) || isConfiguredStakeProgram(manifestId)))
  );
}

/** How the app stakes, when its manifest alone is enough to say. */
export function stakingMethodOf(manifestId: string | undefined): StakingMethod | undefined {
  return entry(manifestId) ?? undefined;
}

/** The manifest ids this package knows about. The drift guard checks only the Earn API's. */
export function knownStakingApps(): string[] {
  return Object.keys(STAKING_METHODS);
}
