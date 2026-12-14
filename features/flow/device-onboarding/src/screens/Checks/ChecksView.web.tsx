import React from "react";
import { Button, IconButton, useTheme } from "@ledgerhq/lumen-ui-react";
import { Close } from "@ledgerhq/lumen-ui-react/symbols";
import { TrackScreen } from "@shared/analytics-react";
import { Lottie } from "@shared/lottie/web";
import { ChecksDrawers } from "../../components/ChecksDrawers/ChecksDrawers";
import { checksTestIds } from "../../testIds";
import type { ChecksIllustration, ChecksViewProps } from "./types";
import { checksAnimationSources } from "./checksAnimations";

const illustrationHeight = 152;
const illustrationSize = 96;

function Illustration({ kind }: Readonly<{ kind: ChecksIllustration }>) {
  const { colorScheme } = useTheme();
  const theme = colorScheme === "dark" ? "dark" : "light";

  return (
    <div className="flex items-center justify-center" style={{ height: illustrationHeight }}>
      <Lottie
        key={`${theme}-${kind}`}
        source={checksAnimationSources[theme][kind]}
        loop={kind !== "success"}
        style={{ width: illustrationSize, height: illustrationSize }}
      />
    </div>
  );
}

export function ChecksView({
  illustration,
  title,
  description,
  primaryLabel,
  primaryTestID,
  primaryLoading,
  onPrimary,
  secondary,
  onQuit,
  closeLabel,
  screenTracking,
  allowSheet,
  firmwareUpdate,
  unsupportedUpdate,
  errorDrawer,
  notGenuineDrawer,
}: ChecksViewProps) {
  return (
    <div className="relative flex h-full flex-col bg-canvas" data-testid={checksTestIds.screen}>
      {screenTracking.map(({ key, tracking }) => (
        <TrackScreen key={key} {...tracking} />
      ))}
      <div className="absolute inset-x-0 top-0 flex justify-end px-[28px] pt-[30px]">
        {onQuit ? (
          <IconButton
            appearance="no-background"
            size="md"
            icon={Close}
            aria-label={closeLabel}
            data-testid={checksTestIds.quit}
            onClick={onQuit}
          />
        ) : null}
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-24 px-16">
        {illustration ? <Illustration kind={illustration} /> : null}
        <div className="flex max-w-[350px] flex-col items-center gap-8 text-center">
          <h1 className="heading-3-semi-bold text-base">{title}</h1>
          {description ? <p className="body-2 text-muted">{description}</p> : null}
        </div>
      </div>
      {primaryLabel ? (
        <div className="mx-auto flex w-full max-w-[432px] flex-col gap-16 px-16 pb-[40px]">
          {primaryLoading ? (
            <Button appearance="transparent" size="lg" isFull loading>
              {primaryLabel}
            </Button>
          ) : (
            <Button
              appearance="base"
              size="lg"
              isFull
              data-testid={primaryTestID}
              onClick={onPrimary}
            >
              {primaryLabel}
            </Button>
          )}
          {secondary ? (
            <Button
              appearance="transparent"
              size="lg"
              isFull
              data-testid={secondary.testID}
              onClick={secondary.onPress}
            >
              {secondary.label}
            </Button>
          ) : null}
        </div>
      ) : null}
      <ChecksDrawers
        testIds={checksTestIds}
        allowSheet={allowSheet}
        firmwareUpdate={firmwareUpdate}
        unsupportedUpdate={unsupportedUpdate}
        errorDrawer={errorDrawer}
        notGenuineDrawer={notGenuineDrawer}
      />
    </div>
  );
}
