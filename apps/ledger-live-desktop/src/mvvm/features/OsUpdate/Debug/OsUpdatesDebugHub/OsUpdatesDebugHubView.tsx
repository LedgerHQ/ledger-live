import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { ArrowLeft } from "@ledgerhq/lumen-ui-react/symbols";
import type { OsUpdatesDebugHubViewModel } from "./useOsUpdatesDebugHubViewModel";

export function OsUpdatesDebugHubView({
  onBack,
  onOpenGallery,
  onOpenLiveFlow,
}: Readonly<OsUpdatesDebugHubViewModel>) {
  return (
    <div className="flex min-h-0 flex-1 flex-col p-8 pb-16" data-testid="os-updates-debug-hub">
      <header className="mb-14 grid grid-cols-[1fr_auto_1fr] items-center gap-x-4 py-6">
        <div className="flex min-w-0 justify-start">
          <Button size="sm" appearance="no-background" onClick={onBack} icon={ArrowLeft}>
            Back
          </Button>
        </div>
        <span className="heading-2-semi-bold text-center text-base">OS updates</span>
        <div aria-hidden className="min-w-0" />
      </header>
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-16 px-4">
        <section className="flex flex-col gap-8 rounded-lg bg-surface p-16">
          <span className="body-2-semi-bold text-base">Screen gallery</span>
          <span className="body-2 text-muted">
            Every screen and modal state with fake data. No device needed
          </span>
          <div>
            <Button size="md" appearance="base" onClick={onOpenGallery}>
              Open the gallery
            </Button>
          </div>
        </section>
        <section className="flex flex-col gap-8 rounded-lg bg-surface p-16">
          <span className="body-2-semi-bold text-base">Live flow</span>
          <span className="body-2 text-muted">Run the real update on a connected device</span>
          <div>
            <Button size="md" appearance="base" onClick={onOpenLiveFlow}>
              Open the live flow
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
