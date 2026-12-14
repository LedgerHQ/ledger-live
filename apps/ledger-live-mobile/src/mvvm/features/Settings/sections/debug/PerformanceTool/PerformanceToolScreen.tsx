import React, { useState } from "react";
import { PerformanceTool, type PerformanceToolProps } from "@features/flow-settings-debug/native";
import { LAST_STARTUP_EVENT_VALUES } from "LLM/utils/logLastStartupEvents";
import { getStartupTimeBase, resolveStartupEvents } from "LLM/utils/resolveStartupEvents";
import { SettingsScrollView } from "@features/flow-settings/native";

const LAST_EVENTS = new Set<string>(LAST_STARTUP_EVENT_VALUES);

function readStartupPerformance(): PerformanceToolProps {
  const events = resolveStartupEvents();
  return {
    events,
    origin: __DEV__ ? "development" : getStartupTimeBase(),
    startupTime: [...events].reverse().find(e => LAST_EVENTS.has(e.event))?.time ?? 0,
  };
}

export function PerformanceToolScreen() {
  const [performance] = useState(readStartupPerformance);
  return (
    <SettingsScrollView>
      <PerformanceTool {...performance} />
    </SettingsScrollView>
  );
}
