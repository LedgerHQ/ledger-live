import type { KeyRingAction, KeyRingRuntime } from "../types";
import type { KeyRingMemberKeyRecord } from "@domain/entity-key-ring";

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

/**
 * Dispatches the action a runtime answered: in the same tick when it answered at once, as the v1
 * runtime does, once it resolves otherwise.
 */
export function dispatchAnswer(
  dispatch: (action: KeyRingAction) => unknown,
  answer: RuntimeAnswer<KeyRingAction>,
): Promise<void> {
  if (answer instanceof Promise) {
    return answer.then(action => {
      dispatch(action);
    });
  }
  dispatch(answer);
  return Promise.resolve();
}

/** A value a runtime returns at once, or later for a storage that answers asynchronously. */
export type RuntimeAnswer<T> = T | Promise<T>;

/** What a store's runtime does for this package: where the member key is read, and the state transitions the key ring thunks dispatch. */
export type RuntimeParts = Readonly<{
  /** The member key of this instance in the store now, or null before it has one. The v1 SDK signs with the raw record. */
  readMemberKey: () => KeyRingMemberKeyRecord | null;
  /** A new member key, not stored: `commitKeyRingMemberKey` stores it. */
  generateMemberKey: () => RuntimeAnswer<KeyRingMemberKeyRecord>;
  /** The action that loads the persisted state at boot, with a new member key when needed. */
  importState: (persisted: unknown) => RuntimeAnswer<KeyRingAction>;
  /** The action that leaves the key tree and keeps a new member key only. */
  reset: () => RuntimeAnswer<KeyRingAction>;
}>;

const runtimes = new WeakMap<KeyRingRuntime, RuntimeParts>();
