import { Flex, Nano, NanoGen5, Stax } from "@ledgerhq/lumen-ui-rnative/symbols";
import { DeviceVerdicts, type DeviceVerdict } from "@features/platform-device-kit";

export const GLYPHS = { nano: Nano, nanoGen5: NanoGen5, flex: Flex, stax: Stax } as const;

export type Tone = "success" | "warning" | "error" | "muted";

export const toneOf = (verdict: DeviceVerdict): Tone => {
  if (verdict === DeviceVerdicts.Ready) return "success";
  if (verdict === DeviceVerdicts.Dropped) return "error";
  if (verdict === DeviceVerdicts.NotConnected) return "muted";
  return "warning";
};

export const TAG_APPEARANCE = {
  success: "success",
  warning: "warning",
  error: "error",
  muted: "gray",
} as const;
