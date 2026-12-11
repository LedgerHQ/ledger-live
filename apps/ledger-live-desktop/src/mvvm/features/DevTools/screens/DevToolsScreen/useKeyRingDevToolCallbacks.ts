import { useCallback } from "react";
import { KeyRingTreeRecordSchema } from "@domain/entity-key-ring";
import { resetKeyRingState } from "@features/platform-key-ring";
import {
  setDebugKeyRingMemberKey,
  setDebugKeyRingTree,
} from "@features/platform-key-ring/devtools";
import type { useTrustchainDevToolProps } from "@devtools/bindings";
import { useDispatch } from "LLD/hooks/redux";

type TrustchainDevToolArgs = Parameters<typeof useTrustchainDevToolProps>;

/** What the Trustchain debug tool changes is stored in the key ring state of the app. */
export function useKeyRingDevToolCallbacks() {
  const dispatch = useDispatch();

  const onTrustchainChange = useCallback<NonNullable<TrustchainDevToolArgs[2]>>(
    tc => {
      if (tc !== null) dispatch(setDebugKeyRingTree(KeyRingTreeRecordSchema.parse(tc)));
      // null = devtool cleared trustchain locally; no Redux dispatch to avoid
      // silently rotating memberCredentials via resetKeyRingState.
    },
    [dispatch],
  );

  const onMemberCredentialsChange = useCallback<NonNullable<TrustchainDevToolArgs[3]>>(
    mc => {
      if (mc !== null) dispatch(setDebugKeyRingMemberKey(mc));
      else dispatch(resetKeyRingState());
    },
    [dispatch],
  );

  return { onTrustchainChange, onMemberCredentialsChange };
}
