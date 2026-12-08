import React from "react";
import { Button, IconButton, useTheme } from "@ledgerhq/lumen-ui-react";
import { Close } from "@ledgerhq/lumen-ui-react/symbols";
import { TrackScreen } from "@shared/analytics-react";
import { Lottie } from "@shared/lottie/web";
import { syncOfferTestIds } from "../../testIds";
import type { SyncOfferPromptViewProps } from "./types";
import darkCloudSyncAnimation from "./animations/dark/cloud-sync.lottie";
import lightCloudSyncAnimation from "./animations/light/cloud-sync.lottie";

const illustrationSize = 96;

export function SyncOfferView({
  screenTracking,
  screenTrackingRevision,
  title,
  description,
  activateLabel,
  skipLabel,
  closeLabel,
  onActivate,
  onOpenSkip,
  onQuit,
  skipDrawer,
  renderSkipLedgerSync,
}: SyncOfferPromptViewProps) {
  const { colorScheme } = useTheme();
  const animation = colorScheme === "dark" ? darkCloudSyncAnimation : lightCloudSyncAnimation;

  return (
    <div className="flex h-full flex-col bg-canvas" data-testid={syncOfferTestIds.screen}>
      <div className="flex justify-end p-16">
        <IconButton
          appearance="transparent"
          size="md"
          icon={Close}
          aria-label={closeLabel}
          onClick={onQuit}
          data-testid={syncOfferTestIds.quit}
        />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-24 px-16">
        <Lottie
          key={colorScheme}
          source={animation}
          loop
          style={{ width: illustrationSize, height: illustrationSize }}
        />
        <div className="flex max-w-400 flex-col items-center gap-8 text-center">
          <h1 className="heading-3-semi-bold text-base">{title}</h1>
          <p className="body-2 text-muted">{description}</p>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-400 flex-col gap-16 p-16 pb-24">
        <Button
          appearance="base"
          size="lg"
          isFull
          onClick={onActivate}
          data-testid={syncOfferTestIds.activate}
        >
          {activateLabel}
        </Button>
        <Button
          appearance="transparent"
          size="lg"
          isFull
          onClick={onOpenSkip}
          data-testid={syncOfferTestIds.skip}
        >
          {skipLabel}
        </Button>
      </div>
      {screenTracking ? <TrackScreen key={screenTrackingRevision} {...screenTracking} /> : null}
      {renderSkipLedgerSync(skipDrawer)}
    </div>
  );
}
