import React from "react";
import { Button, useTheme } from "@ledgerhq/lumen-ui-react";
import { TrackScreen } from "@shared/analytics-react";
import { Lottie } from "@shared/lottie/web";
import { DeviceOnboardingCloseBar } from "../../components/CloseBar/CloseBar";
import { TopGlow } from "../../components/TopGlow/TopGlow";
import { syncOfferTestIds } from "../../testIds";
import type { SyncOfferPhase, SyncOfferViewProps } from "./types";
import { syncOfferAnimations } from "./syncOfferAnimations";
import { illustrationBoxSize, illustrationSize } from "./illustrationSize";

type SyncOfferLayoutProps = Readonly<{
  phase: SyncOfferPhase;
  showGlow: boolean;
  title: string;
  closeLabel: string;
  onQuit: () => void;
  body?: React.ReactNode;
  footer?: React.ReactNode;
  trailing?: React.ReactNode;
}>;

function SyncOfferLayout({
  phase,
  showGlow,
  title,
  closeLabel,
  onQuit,
  body,
  footer,
  trailing,
}: SyncOfferLayoutProps) {
  const { colorScheme } = useTheme();
  const animation = syncOfferAnimations[colorScheme === "dark" ? "dark" : "light"][phase];

  return (
    <div
      className="relative isolate flex h-full flex-col bg-canvas"
      data-testid={syncOfferTestIds.screen}
    >
      {showGlow ? <TopGlow testID={syncOfferTestIds.glow} /> : null}
      <DeviceOnboardingCloseBar
        label={closeLabel}
        testID={syncOfferTestIds.quit}
        onPress={onQuit}
      />
      <div aria-hidden className="h-[80px] shrink-0" />
      <div className="flex flex-1 flex-col items-center justify-center gap-24 px-16">
        <div
          className="flex items-center justify-center"
          style={{ width: illustrationBoxSize, height: illustrationBoxSize }}
        >
          <Lottie
            key={`${colorScheme}-${phase}`}
            source={animation}
            loop={phase !== "success"}
            style={{ width: illustrationSize(phase), height: illustrationSize(phase) }}
          />
        </div>
        <div className="flex max-w-400 flex-col items-center gap-8 text-center">
          <h1 className="heading-3-semi-bold text-base">{title}</h1>
          {body}
        </div>
      </div>
      {footer ? (
        <div className="mx-auto flex w-full max-w-400 flex-col gap-16 p-16 pb-24">{footer}</div>
      ) : null}
      {trailing}
    </div>
  );
}

/** Takes the room of the Continue button, so the title keeps its height. */
function FooterSpace() {
  return (
    <div aria-hidden className="invisible">
      <Button appearance="base" size="lg" isFull tabIndex={-1}>
        {"\u00a0"}
      </Button>
    </div>
  );
}

export function SyncOfferView(props: SyncOfferViewProps) {
  switch (props.phase) {
    case "synchronizing":
      return (
        <SyncOfferLayout
          phase="synchronizing"
          showGlow={props.showGlow}
          title={props.title}
          closeLabel={props.closeLabel}
          onQuit={props.onQuit}
          footer={<FooterSpace />}
        />
      );
    case "success":
      return (
        <SyncOfferLayout
          phase="success"
          showGlow={props.showGlow}
          title={props.title}
          closeLabel={props.closeLabel}
          onQuit={props.onQuit}
          trailing={props.screenTracking ? <TrackScreen {...props.screenTracking} /> : null}
          footer={
            <Button
              appearance="base"
              size="lg"
              isFull
              onClick={props.onContinue}
              data-testid={syncOfferTestIds.continue}
            >
              {props.continueLabel}
            </Button>
          }
        />
      );
    case "offer":
      return (
        <SyncOfferLayout
          phase="offer"
          showGlow={props.showGlow}
          title={props.title}
          closeLabel={props.closeLabel}
          onQuit={props.onQuit}
          body={<p className="body-2 text-muted">{props.description}</p>}
          footer={
            <>
              <Button
                appearance="base"
                size="lg"
                isFull
                onClick={props.onActivate}
                data-testid={syncOfferTestIds.activate}
              >
                {props.activateLabel}
              </Button>
              <Button
                appearance="transparent"
                size="lg"
                isFull
                onClick={props.onOpenSkip}
                data-testid={syncOfferTestIds.skip}
              >
                {props.skipLabel}
              </Button>
            </>
          }
          trailing={
            <>
              {props.screenTracking ? (
                <TrackScreen key={props.screenTrackingRevision} {...props.screenTracking} />
              ) : null}
              {props.renderSkipLedgerSync(props.skipDrawer)}
            </>
          }
        />
      );
  }
}
