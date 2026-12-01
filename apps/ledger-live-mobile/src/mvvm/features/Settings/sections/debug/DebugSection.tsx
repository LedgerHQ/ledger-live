import React, { useMemo } from "react";
import {
  DebugHub,
  DebugSectionMenu,
  isOpenableMenu,
  type DebugSectionId,
} from "@features/flow-settings-debug";
import { TrackScreen } from "@shared/analytics-react";
import { useMobileDebugNavigation } from "./useMobileDebugNavigation";
import { useMobileDebugSettingsPort } from "./useMobileDebugSettingsPort";

type DebugSectionProps = Readonly<{ debugSection?: DebugSectionId }>;

/** The Debug section of the new Settings on mobile: the hub, or one of its sections. */
export function DebugSection({ debugSection }: DebugSectionProps) {
  const settings = useMobileDebugSettingsPort();
  const navigation = useMobileDebugNavigation();
  const port = useMemo(() => ({ settings, navigation }), [settings, navigation]);

  if (isOpenableMenu(debugSection, "mobile")) {
    return <DebugSectionMenu section={debugSection} platform="mobile" port={port} />;
  }

  return (
    <>
      <TrackScreen category="Settings" name="Debug" />
      <DebugHub platform="mobile" port={port} />
    </>
  );
}
