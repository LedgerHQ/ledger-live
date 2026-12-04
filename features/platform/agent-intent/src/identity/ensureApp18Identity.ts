import type { App18Identity } from "@domain/entity-agent-intent-identity";
import { completeApp18Identity, type CompleteApp18IdentityInput } from "./completeApp18Identity";
import {
  resolveApp18Identity,
  type App18DeviceStep,
  type App18IdentityDependencies,
  type ResolveApp18IdentityOptions,
} from "./resolveApp18Identity";

export type EnsureApp18IdentityDependencies = App18IdentityDependencies & {
  /** Writes the store to disk now, instead of after the app's write delay. */
  readonly persist: () => Promise<unknown>;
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
  await persist();
  const result = await runDeviceStep(resolved);
  return completeApp18Identity(dependencies, { deviceStep: resolved, result });
}
