import React from "react";
import { Box, Button } from "@ledgerhq/lumen-ui-rnative";
import type { useCrashesToolViewModel } from "./useCrashesToolViewModel";

const RENDER_CRASH_MESSAGE = "DEBUG render crash error";

function UnhandledRenderCrash(): never {
  throw new Error(RENDER_CRASH_MESSAGE);
}

export function CrashesToolView({
  jsCrash,
  renderUnhandled,
  renderHandled,
  onJsCrash,
  renderHandledError,
  isUnhandledRendered,
  isHandledRendered,
  onRenderUnhandled,
  onRenderHandled,
}: Readonly<ReturnType<typeof useCrashesToolViewModel>>) {
  return (
    <>
      <Box lx={{ paddingHorizontal: "s16", gap: "s8" }}>
        <Button appearance="base" isFull onPress={onJsCrash}>
          {jsCrash}
        </Button>
        <Button appearance="base" isFull onPress={onRenderUnhandled}>
          {renderUnhandled}
        </Button>
        <Button appearance="base" isFull onPress={onRenderHandled}>
          {renderHandled}
        </Button>
      </Box>
      {isUnhandledRendered ? <UnhandledRenderCrash /> : null}
      {isHandledRendered ? renderHandledError(new Error(RENDER_CRASH_MESSAGE)) : null}
    </>
  );
}
