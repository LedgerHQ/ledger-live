import React from "react";
import { IconButton } from "@ledgerhq/lumen-ui-react";
import { Close } from "@ledgerhq/lumen-ui-react/symbols";
import { Glow, type GlowParams } from "@shared/ui-glow/web";
import { DeviceActionContent } from "@features/platform-device-action-content";
import { ChecksDrawers } from "../../components/ChecksDrawers/ChecksDrawers";
import { setupTestIds } from "../../testIds";
import { SetupInfo } from "./components/SetupInfo/SetupInfo";
import { SetupStepper } from "./components/SetupStepper/SetupStepper";
import type { SetupViewProps } from "./types";

const DESKTOP_GLOW_PARAMS: Partial<GlowParams> = {
  intensity: 0.47,
  opacity: 0.42,
  grain: 0.33,
  grainSize: 1,
  chroma: 0.07,
  dark: 0,
  softness: 1.43,
  width: 1.1,
  reach: 0.11,
  topReach: 1.47,
  contrast: 0.16,
  spreadX: 2.88,
  balance: 1,
};

export function SetupView({
  actionModelId,
  deviceName,
  title,
  stepper,
  closeLabel,
  onAskLeave,
  unsupportedUpdate,
  errorDrawer,
  notGenuineDrawer,
  infoCard,
  suspendInfoSheet,
  reportsRecoveryKey,
}: SetupViewProps) {
  return (
    <div
      className="relative isolate flex size-full flex-col bg-canvas"
      data-testid={setupTestIds.screen}
    >
      <div className="pointer-events-none absolute inset-0 -z-10">
        <Glow
          testID={setupTestIds.glow}
          showTop
          showBottom={false}
          canvasColor="var(--background-canvas)"
          params={DESKTOP_GLOW_PARAMS}
        />
      </div>
      <div className="flex-1 basis-0">
        <div className="flex h-48 items-center justify-end px-16 pt-8">
          {onAskLeave ? (
            <IconButton
              appearance="no-background"
              size="md"
              icon={Close}
              aria-label={closeLabel}
              data-testid={setupTestIds.close}
              onClick={onAskLeave}
            />
          ) : null}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-center px-16">
        <DeviceActionContent
          action="continue"
          deviceModelId={actionModelId}
          deviceName={deviceName}
          title={title}
        />
      </div>
      <div className="flex flex-1 basis-0 flex-col justify-end pb-64">
        <div className="mx-auto flex w-full max-w-[432px] flex-col gap-16 px-16">
          <SetupInfo
            card={infoCard}
            suspendSheets={suspendInfoSheet}
            reportsRecoveryKey={reportsRecoveryKey}
          />
          <SetupStepper {...stepper} />
        </div>
      </div>
      <ChecksDrawers
        testIds={setupTestIds}
        dismissible={false}
        unsupportedUpdate={unsupportedUpdate}
        errorDrawer={errorDrawer}
        notGenuineDrawer={notGenuineDrawer}
      />
    </div>
  );
}
