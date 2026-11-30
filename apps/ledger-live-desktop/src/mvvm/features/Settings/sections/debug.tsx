import React, { useMemo } from "react";
import { userIdSelector } from "@domain/entity-client-identity";
import { SettingsDebug, type SettingsDebugPort } from "@features/flow-settings-debug";
import { TrackScreen } from "@shared/analytics-react";
import { useSelector } from "LLD/hooks/redux";

/** The Debug section's port on desktop: the user id from the store, which the section copies. */
function useDesktopDebugPort(): SettingsDebugPort {
  const userId = useSelector(userIdSelector);
  const values = useMemo(() => ({ userId }), [userId]);
  return useMemo(() => ({ values, setValue: () => undefined }), [values]);
}

/** The Debug section of the new Settings on desktop, shown in developer mode behind newSettings. */
export function DesktopDebugSection() {
  const port = useDesktopDebugPort();
  return (
    <>
      <TrackScreen category="Settings" name="Debug" />
      <SettingsDebug port={port} testID="settings-debug" />
    </>
  );
}
