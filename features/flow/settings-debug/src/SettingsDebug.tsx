import React from "react";
import type { SettingsDebugProps } from "./SettingsDebug.types";
import { SettingsDebugView } from "./SettingsDebugView";
import { useSettingsDebugViewModel } from "./useSettingsDebugViewModel";

/** The Debug section: the user id, copied to the clipboard when its row is selected. */
export function SettingsDebug(props: SettingsDebugProps) {
  return <SettingsDebugView {...useSettingsDebugViewModel(props)} />;
}
