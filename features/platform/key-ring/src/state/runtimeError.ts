/** A key ring thunk or reader ran on a store built without `keyRingRuntimeExtra`. */
export class KeyRingRuntimeMissingError extends Error {
  override name = "KeyRingRuntimeMissingError";
  constructor() {
    super(
      "No key ring runtime in the thunk extraArgument: spread `keyRingRuntimeExtra(...)` into it",
    );
  }
}
