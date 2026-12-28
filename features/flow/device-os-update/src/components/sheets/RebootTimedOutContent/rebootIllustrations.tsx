import React, { type ReactNode } from "react";
import type { DeviceActionModelId } from "@features/platform-device-action-content";
import { FlexRebootIllustration } from "./illustrations/FlexRebootIllustration";
import { Gen5RebootIllustration } from "./illustrations/Gen5RebootIllustration";
import { NanoSRebootIllustration } from "./illustrations/NanoSRebootIllustration";
import { NanoXRebootIllustration } from "./illustrations/NanoXRebootIllustration";
import { StaxRebootIllustration } from "./illustrations/StaxRebootIllustration";
import type { RebootStep } from "./illustrations/rebootStep";

export type RebootRestartButton = "leftButton" | "powerButton";

/** How the device is turned off: a Nano S or S Plus has no battery, so unplugging it is enough. */
export type RebootTurnOff = RebootRestartButton | "unplugOnly";

export function getRebootTurnOff(modelId: DeviceActionModelId | null): RebootTurnOff {
  switch (modelId) {
    case "nanoS":
    case "nanoSP":
      return "unplugOnly";
    case "nanoX":
    case "stax":
    case "europa":
    case "apex":
    case null:
      return getRebootRestartButton(modelId);
    default: {
      const unhandled: never = modelId;
      return unhandled;
    }
  }
}

export function getRebootRestartButton(modelId: DeviceActionModelId | null): RebootRestartButton {
  switch (modelId) {
    case "nanoS":
    case "nanoSP":
    case "nanoX":
      return "leftButton";
    case "stax":
    case "europa":
    case "apex":
    case null:
      return "powerButton";
    default: {
      const unhandled: never = modelId;
      return unhandled;
    }
  }
}

export function renderRebootIllustration(
  modelId: DeviceActionModelId | null,
  activeStep?: RebootStep,
): ReactNode {
  switch (modelId) {
    case "nanoS":
    case "nanoSP":
      return <NanoSRebootIllustration activeStep={activeStep} />;
    case "nanoX":
      return <NanoXRebootIllustration activeStep={activeStep} />;
    case "stax":
      return <StaxRebootIllustration activeStep={activeStep} />;
    case "europa":
      return <FlexRebootIllustration activeStep={activeStep} />;
    case "apex":
      return <Gen5RebootIllustration activeStep={activeStep} />;
    case null:
      return null;
    default: {
      const unhandled: never = modelId;
      return unhandled;
    }
  }
}
