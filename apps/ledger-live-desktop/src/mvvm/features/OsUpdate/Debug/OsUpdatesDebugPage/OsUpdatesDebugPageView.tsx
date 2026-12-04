import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import OsUpdateGallery from "../Gallery";
import OsUpdatesOrchestratorDebug from "../Orchestrator";
import type {
  OsUpdatesDebugMode,
  OsUpdatesDebugPageViewModel,
} from "./useOsUpdatesDebugPageViewModel";

const MODES: readonly Readonly<{ mode: OsUpdatesDebugMode; label: string; description: string }>[] =
  [
    {
      mode: "gallery",
      label: "Screen gallery",
      description: "Every screen and modal state with fake data. No device needed",
    },
    {
      mode: "liveFlow",
      label: "Live flow",
      description: "Run the real update on a connected device",
    },
  ];

export function OsUpdatesDebugPageView({
  mode,
  onSelectMode,
}: Readonly<OsUpdatesDebugPageViewModel>) {
  const selected = MODES.find(option => option.mode === mode);

  return (
    <main
      className="mx-auto flex w-full max-w-4xl flex-col gap-16 px-4"
      data-testid="os-updates-debug-page"
    >
      <section className="flex flex-col gap-8 rounded-lg bg-surface p-16">
        <span className="body-2-semi-bold text-base">Mode</span>
        <div className="flex flex-row flex-wrap gap-8">
          {MODES.map(option => (
            <Button
              key={option.mode}
              size="sm"
              appearance={option.mode === mode ? "base" : "gray"}
              onClick={() => onSelectMode(option.mode)}
            >
              {option.label}
            </Button>
          ))}
        </div>
        <span className="body-2 text-muted">{selected?.description}</span>
      </section>
      {mode === "gallery" ? <OsUpdateGallery /> : <OsUpdatesOrchestratorDebug />}
    </main>
  );
}
