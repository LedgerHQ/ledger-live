import type { KeyRingAction, KeyRingRuntime } from "../types";
import type { KeyRingMemberKeyRecord, KeyRingTreeRecord } from "@domain/entity-key-ring";

/** Wraps `parts` in the opaque value the store extra, the identity provider and the client take. */
export function toRuntime(parts: RuntimeParts): KeyRingRuntime {
  const runtime: KeyRingRuntime = Object.freeze({ kind: "KeyRingRuntime" });
  runtimes.set(runtime, parts);
  return runtime;
}

/** What `runtime` holds. Throws on a runtime this package did not build. */
export function runtimePartsOf(runtime: KeyRingRuntime): RuntimeParts {
  const parts = runtimes.get(runtime);
  if (!parts) throw new Error("Unknown key ring runtime");
  return parts;
}

/** The runtime of a thunk `extraArgument`, or undefined when it holds none this package built. */
export function findRuntime(extra: unknown): KeyRingRuntime | undefined {
  if (typeof extra !== "object" || extra === null || !("keyRingRuntime" in extra)) return undefined;
  const runtime = extra.keyRingRuntime as KeyRingRuntime;
  return runtimes.has(runtime) ? runtime : undefined;
}

/** What a store's runtime does for this package: where the identity is read, and the state transitions the key ring thunks dispatch. */
export type RuntimeParts = Readonly<{
  /**
   * The key tree and the member key of this instance in the store now, read from one state
   * snapshot so they never come from two moments. The v1 SDK signs with the raw member key record.
   */
  readIdentity: () => Readonly<{
    trustchain: KeyRingTreeRecord | null;
    memberCredentials: KeyRingMemberKeyRecord | null;
  }>;
  /** A new member key, not stored: `commitKeyRingMemberKey` stores it. */
  generateMemberKey: () => KeyRingMemberKeyRecord;
  /** The action that loads the persisted state at boot, with a new member key when needed. */
  importState: (persisted: unknown) => KeyRingAction;
  /** The action that leaves the key tree and keeps a new member key only. */
  reset: () => KeyRingAction;
}>;

const runtimes = new WeakMap<KeyRingRuntime, RuntimeParts>();
