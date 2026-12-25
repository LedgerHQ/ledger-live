import { useMemo } from "react";
import { useDispatch } from "~/context/hooks";
import { readKeyRingRuntime, type KeyRingRuntime } from "@features/platform-key-ring";

/**
 * The key ring runtime of the store, from its thunk `extraArgument`.
 * Throws `KeyRingRuntimeMissingError` when the store was built without `keyRingRuntimeExtra`.
 */
export function useKeyRingRuntime(): KeyRingRuntime {
  const dispatch = useDispatch();
  return useMemo(
    () =>
      (
        dispatch as (
          thunk: (_d: unknown, _g: unknown, extra: unknown) => KeyRingRuntime,
        ) => KeyRingRuntime
      )((_dispatch, _getState, extra) => readKeyRingRuntime(extra)),
    [dispatch],
  );
}
