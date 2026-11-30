import { useMemo } from "react";
import { userIdSelector } from "@domain/entity-client-identity";
import type { SettingsDebugPort } from "@features/flow-settings-debug";
import { useSelector } from "~/context/hooks";

/** The Debug section's port on mobile: the user id from the store, which the section copies. */
export function useDebugSettingsAdapter(): SettingsDebugPort {
  const userId = useSelector(userIdSelector);
  const values = useMemo(() => ({ userId }), [userId]);
  return useMemo(() => ({ values, setValue: () => undefined }), [values]);
}
