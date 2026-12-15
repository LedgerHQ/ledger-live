import {
  AgentIntentIdentityRecordSchema,
  type AgentIntentEnvironment,
  type App18Identity,
  type PersistedAgentIntentIdentity,
} from "@domain/entity-agent-intent-identity";
import type { MemberCredentials } from "@ledgerhq/ledger-key-ring-protocol/types";
import { IdentityStoreWriteError } from "../errors";
import { sameId } from "../internals/storedIdentity";
import { completeApp18Identity, type CompleteApp18IdentityInput } from "./completeApp18Identity";
import {
  resolveApp18Identity,
  type App18DeviceStep,
  type App18IdentityDependencies,
  type ResolveApp18IdentityOptions,
} from "./resolveApp18Identity";

export type EnsureApp18IdentityDependencies = App18IdentityDependencies & {
  /**
   * Writes the identity to disk now, instead of after the app's write delay, and refuses when it
   * does not hold these pending credentials (`persistedHoldingPending`).
   */
  readonly persist: (memberCredentials: MemberCredentials) => Promise<unknown>;
  /** Adds the credentials to the trustchain of the device seed, on the Device Intent executor. */
  readonly runDeviceStep: (
    deviceStep: App18DeviceStep,
  ) => Promise<CompleteApp18IdentityInput["result"]>;
};

/**
 * Restores the App-18 identity, or creates it with a device step. The pending credentials are
 * written to disk first: the device adds their key to the trustchain, and losing them would
 * leave a member nobody can use.
 */
export async function ensureApp18Identity(
  { persist, runDeviceStep, ...dependencies }: EnsureApp18IdentityDependencies,
  options?: ResolveApp18IdentityOptions,
): Promise<App18Identity> {
  const resolved = await resolveApp18Identity(dependencies, options);
  if (resolved.type === "ready") return resolved.identity;
  await persist(resolved.memberCredentials);
  const result = await runDeviceStep(resolved);
  return completeApp18Identity(dependencies, { deviceStep: resolved, result });
}

/** The value `persist` writes, once it holds these pending credentials for the environment. */
export function persistedHoldingPending(
  persisted: PersistedAgentIntentIdentity | undefined,
  environment: AgentIntentEnvironment,
  memberCredentials: MemberCredentials,
): PersistedAgentIntentIdentity {
  const record = AgentIntentIdentityRecordSchema.safeParse(persisted?.[environment]);
  const holdsPending =
    record.success &&
    record.data.trustchain === null &&
    sameId(record.data.memberCredentials.pubkey, memberCredentials.pubkey);
  if (persisted === undefined || !holdsPending) throw new IdentityStoreWriteError();
  return persisted;
}
