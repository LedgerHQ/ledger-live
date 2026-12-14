import React from "react";
import { OsUpdatesDebugPageView } from "./OsUpdatesDebugPageView";
import { useOsUpdatesDebugPageViewModel } from "./useOsUpdatesDebugPageViewModel";

export default function OsUpdatesDebugPage() {
  return <OsUpdatesDebugPageView {...useOsUpdatesDebugPageViewModel()} />;
}
