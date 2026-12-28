import path from "node:path";
import { fileURLToPath } from "node:url";
import Mocha from "mocha";
import { sanitizeError } from "@ledgerhq/live-e2e-shared";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { byCodeUnit } from "@ledgerhq/live-e2e-shared/exclusiveLock/byCodeUnit";
import {
  accountLockKey,
  acquireExclusiveLock,
  EXCLUSIVE_LOCK_ACQUIRE_TIMEOUT_MS,
  EXCLUSIVE_LOCK_NESTED_DRAIN_MS,
  lockKeys,
  refuseExclusiveLocks,
  takeExclusiveLockWaitedMs,
  tryAcquireExclusiveLock,
  type AbandonableLease,
  type Lease,
  type LockTarget,
  type SharedResource,
} from "@ledgerhq/live-e2e-shared/exclusiveLock";
import { setAppBroadcastLaunchArgument } from "@e2e-mobile/utils/AppLaunchArguments";
import {
  writeLockAttemptReport,
  type DeclaredLockKeys,
  type LockAttemptPlan,
} from "@e2e-mobile/utils/ExclusiveLockAttempts";

const EXCLUSIVE_LOCK_ACQUIRE_HOOK_TIMEOUT = EXCLUSIVE_LOCK_ACQUIRE_TIMEOUT_MS + 2 * 60_000;
const EXCLUSIVE_LOCK_RELEASE_HOOK_TIMEOUT = EXCLUSIVE_LOCK_NESTED_DRAIN_MS + 60_000;
const LOCK_OPTIONS = { allowNested: true };

type SpecLockState = {
  readonly appAccounts: Account[];
  readonly cliAccounts: Account[];
  readonly resources: SharedResource[];
  hooksRegistered: boolean;
  cid: string;
  label: string;
  lease?: Lease;
  lockedKeys?: readonly string[];
  failure?: unknown;
  busy: boolean;
  appBroadcastDisabled: boolean;
};

const SPEC_LOCK_STATE = Symbol.for("@ledgerhq/e2e-mobile-v2/specExclusiveLock");

const isSpecLockState = (value: unknown): value is SpecLockState =>
  typeof value === "object" && value !== null && Array.isArray(Reflect.get(value, "appAccounts"));

/** On globalThis, so the config's and the spec's copies of this module share one worker state. */
function specLockState(): SpecLockState {
  const existing: unknown = Reflect.get(globalThis, SPEC_LOCK_STATE);
  if (isSpecLockState(existing)) return existing;
  const created: SpecLockState = {
    appAccounts: [],
    cliAccounts: [],
    resources: [],
    hooksRegistered: false,
    cid: "0-0",
    label: "unknown spec",
    busy: false,
    appBroadcastDisabled: process.env.DISABLE_TRANSACTION_BROADCAST !== "0",
  };
  Reflect.set(globalThis, SPEC_LOCK_STATE, created);
  return created;
}

/** Only `DISABLE_TRANSACTION_BROADCAST=0` lets the app broadcast; a spec may still turn it off. */
const isAppBroadcastDisabled = () => specLockState().appBroadcastDisabled;

/** Called while the spec file loads: the app never broadcasts, whatever the run allows. */
export function disableAppBroadcast(): void {
  specLockState().appBroadcastDisabled = true;
}

const accountsToLock = (): Account[] =>
  isAppBroadcastDisabled() ? [] : specLockState().appAccounts;

const targetsToLock = (): LockTarget[] => {
  const { cliAccounts, resources } = specLockState();
  return [...accountsToLock(), ...cliAccounts, ...resources];
};

const declaredLockKeys = (): DeclaredLockKeys => {
  const { cliAccounts, resources } = specLockState();
  return {
    appAccounts: lockKeys(accountsToLock()),
    cliAccounts: lockKeys(cliAccounts),
    resources: lockKeys(resources),
  };
};

const allKeys = (keys: DeclaredLockKeys): string[] =>
  [...new Set([...keys.appAccounts, ...keys.cliAccounts, ...keys.resources])].toSorted(byCodeUnit);

const enumAccounts = (): Account[] =>
  Object.values(Account).filter((value: unknown): value is Account => value instanceof Account);

/** Rebuilds what an earlier attempt declared, from its keys, before this attempt loads the spec. */
function targetsFromKeys(keys: DeclaredLockKeys): LockTarget[] | undefined {
  const accounts = enumAccounts();
  const accountsWithKeys = (accountKeys: readonly string[]) =>
    accountKeys.map(key => accounts.find(account => accountLockKey(account) === key));
  const declaredAccounts = accountsWithKeys([...keys.appAccounts, ...keys.cliAccounts]);
  const foundAccounts = declaredAccounts.filter((account): account is Account => !!account);
  if (foundAccounts.length !== declaredAccounts.length) return undefined;
  return [...foundAccounts, ...keys.resources.map(lockKey => ({ lockKey }))];
}

/** Releases in mocha's `after`, so a lease another holder took over fails the spec. */
function registerSpecLockHooks(): void {
  const state = specLockState();
  if (state.hooksRegistered) return;
  state.hooksRegistered = true;
  before(async function () {
    this.timeout(EXCLUSIVE_LOCK_ACQUIRE_HOOK_TIMEOUT);
    if (state.failure !== undefined) throw state.failure;
    const targets = targetsToLock();
    if (state.lease || targets.length === 0) return;
    await waitForSpecLock(targets, { appAccounts: accountsToLock().length > 0 });
    if (state.failure !== undefined) throw state.failure;
  });
  after(async function () {
    this.timeout(EXCLUSIVE_LOCK_RELEASE_HOOK_TIMEOUT);
    await releaseSpecLock();
  });
}

/** Call while the spec file loads: e2e/docs/exclusive-lock.md#declare-what-a-test-broadcasts-from */
export function declareBroadcastAccounts(...accounts: Account[]): void {
  specLockState().appAccounts.push(...accounts);
  registerSpecLockHooks();
}

/** Call while the spec file loads: e2e/docs/exclusive-lock.md#declare-what-a-test-broadcasts-from */
export function declareCliBroadcastAccounts(...accounts: Account[]): void {
  specLockState().cliAccounts.push(...accounts);
  registerSpecLockHooks();
}

/** Call while the spec file loads: e2e/docs/exclusive-lock.md#declare-what-a-test-broadcasts-from */
export function declareSharedResources(...resources: SharedResource[]): void {
  specLockState().resources.push(...resources);
  registerSpecLockHooks();
}

type HoldSpecLockOptions = {
  readonly acquired: AbandonableLease;
  readonly targets: readonly LockTarget[];
  readonly appAccounts: boolean;
};

/** CLI broadcasts wait for their confirmation, so only an app broadcast leaves a settle window. */
function holdSpecLock({ acquired, targets, appAccounts }: HoldSpecLockOptions): void {
  const state = specLockState();
  state.lease = appAccounts ? acquired : { release: () => acquired.abandon() };
  state.lockedKeys = lockKeys(targets);
}

async function waitForSpecLock(
  targets: readonly LockTarget[],
  { appAccounts }: { readonly appAccounts: boolean },
): Promise<void> {
  const state = specLockState();
  try {
    const acquired = await acquireExclusiveLock(targets, state.label, LOCK_OPTIONS);
    holdSpecLock({ acquired, targets, appAccounts });
  } catch (error) {
    state.failure = error;
    state.lease = refuseExclusiveLocks(targets, `could not be locked by ${state.label}`);
  }
}

/** Resolves to "unchecked" when the lock store failed, so the caller waits instead. */
async function tryLockSpec(
  targets: readonly LockTarget[],
  { appAccounts }: { readonly appAccounts: boolean },
): Promise<"locked" | "busy" | "unchecked"> {
  const state = specLockState();
  try {
    const acquired = await tryAcquireExclusiveLock(targets, state.label, LOCK_OPTIONS);
    if (!acquired) return "busy";
    holdSpecLock({ acquired, targets, appAccounts });
    return "locked";
  } catch (error) {
    console.warn(`[exclusiveLock] could not check the spec's accounts: ${sanitizeError(error)}`);
    return "unchecked";
  }
}

const specPath = (spec: string) => (spec.startsWith("file://") ? fileURLToPath(spec) : spec);

const holderLabel = (caps: WebdriverIO.Capabilities, specs: readonly string[]) =>
  `${String(caps.platformName ?? "mobile").toLowerCase()} ${path.basename(specPath(specs[0] ?? "unknown spec"))}`;

type LockSpecBeforeItLoadsOptions = {
  readonly caps: WebdriverIO.Capabilities;
  readonly specs: readonly string[];
  readonly cid: string;
};

/** Worker `beforeSession`: locks the keys an earlier attempt reported, unless busy and deferrable. */
export async function lockSpecBeforeItLoads({
  caps,
  specs,
  cid,
}: LockSpecBeforeItLoadsOptions): Promise<void> {
  const state = specLockState();
  state.cid = cid;
  state.label = holderLabel(caps, specs);
  takeExclusiveLockWaitedMs();

  const keys = caps["custom:exclusiveLock"]?.keys;
  if (!keys) return;
  const targets = targetsFromKeys(keys);
  if (!targets) {
    console.warn(
      `[exclusiveLock] ${state.label}: no account matches ${allKeys(keys).join(", ")}, so it locks once the app has started`,
    );
    return;
  }
  const appAccounts = keys.appAccounts.length > 0;
  if (caps["custom:exclusiveLock"]?.mayDefer) {
    const outcome = await tryLockSpec(targets, { appAccounts });
    if (outcome === "busy") state.busy = true;
    if (outcome !== "unchecked") return;
  }
  await waitForSpecLock(targets, { appAccounts });
}

type SpecLoadedGateOptions = {
  readonly decide: () => boolean;
  readonly userFilter?: RegExp;
  readonly invert: boolean;
};

/** Mocha calls `test` on its `grep` after the spec loads and before WDIO starts the session. */
export class SpecLoadedGate extends RegExp {
  private readonly decide: () => boolean;
  private readonly userFilter: RegExp | undefined;
  private readonly invert: boolean;
  private verdict: boolean | undefined;

  constructor({ decide, userFilter, invert }: SpecLoadedGateOptions) {
    super(".*");
    this.decide = decide;
    this.userFilter = userFilter;
    this.invert = invert;
  }

  override test(title: string): boolean {
    const selectedByUser = this.userFilter ? this.userFilter.test(title) !== this.invert : true;
    if (!selectedByUser) return this.invert;
    this.verdict ??= this.decide();
    return this.verdict !== this.invert;
  }
}

/** The user's `grep` or `fgrep` (e.g. `--mochaOpts.grep "/send/i"`), compiled by mocha itself. */
function userFilterOf({ grep, fgrep }: WebdriverIO.MochaOpts): RegExp | undefined {
  const compiled = new Mocha({ grep, fgrep }).options.grep;
  return compiled instanceof RegExp ? compiled : undefined;
}

function decideOnceSpecLoaded(caps: WebdriverIO.Capabilities, plan: LockAttemptPlan | undefined) {
  const state = specLockState();
  const spec = state.label;
  if (state.busy && plan?.keys) {
    writeLockAttemptReport(state.cid, { outcome: "deferred", keys: plan.keys });
    console.warn(`[exclusiveLock] ${spec} moved to the end of the queue: its locks are busy`);
    return false;
  }
  const declared = declaredLockKeys();
  const declaredKeys = allKeys(declared);
  if (state.lockedKeys && state.lockedKeys.join() !== declaredKeys.join()) {
    state.failure ??= new Error(
      `[exclusiveLock] ${spec} locked ${state.lockedKeys.join(", ")} before it loaded, but declares ${declaredKeys.join(", ") || "nothing"}`,
    );
  }
  const keysUnknownToLauncher = plan?.canRequeue === true && !plan.keys;
  if (keysUnknownToLauncher && declaredKeys.length > 0) {
    writeLockAttemptReport(state.cid, { outcome: "discovered", keys: declared });
    console.warn(
      `[exclusiveLock] ${spec} declares ${declaredKeys.join(", ")}: queued again to lock them before the app starts`,
    );
    return false;
  }
  setAppBroadcastLaunchArgument(caps, {
    disabled: isAppBroadcastDisabled() || state.failure !== undefined,
  });
  const locksOnceTheAppStarted = !state.lease && targetsToLock().length > 0;
  if (locksOnceTheAppStarted) {
    caps["appium:newCommandTimeout"] = Math.ceil(EXCLUSIVE_LOCK_ACQUIRE_HOOK_TIMEOUT / 1000);
  }
  return true;
}

/** Worker `beforeSession`: runs no test when the spec's keys are busy or still unknown. */
export function gateSpecOnceLoaded(config: WebdriverIO.Config, caps: WebdriverIO.Capabilities) {
  const mochaOpts = (config.mochaOpts ??= {});
  const userFilter = userFilterOf(mochaOpts);
  const plan = caps["custom:exclusiveLock"];
  mochaOpts.fgrep = undefined;
  mochaOpts.grep = new SpecLoadedGate({
    decide: () => decideOnceSpecLoaded(caps, plan),
    userFilter,
    invert: Boolean(mochaOpts.invert),
  });
}

/** Worker `after` and `afterSession`: the second call finds nothing left to release. */
export async function releaseSpecLock(): Promise<void> {
  const state = specLockState();
  const waitedMs = takeExclusiveLockWaitedMs();
  if (waitedMs > 0) writeLockAttemptReport(state.cid, { outcome: "ran", waitedMs });
  const held = state.lease;
  state.lease = undefined;
  await held?.release();
}
