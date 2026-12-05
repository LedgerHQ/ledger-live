import React from "react";
import styled, { keyframes } from "styled-components";
import { getEnv } from "@shared/env";
import { Box } from "@ledgerhq/react-ui";

import preBlurredStrip from "./preBlurredStrip.webp";

const VISIBLE_FRAME_HEIGHT = 400;
const STRIP_HEIGHT = 1249;
const PATTERN_REPEAT_HEIGHT = 848.57;
const PATTERN_REPEAT_SECONDS = 1.339;

const riseOnePatternRepeat = keyframes`
  to {
    transform: translateY(-${(PATTERN_REPEAT_HEIGHT / STRIP_HEIGHT) * 100}%);
  }
`;

const Viewport = styled.div`
  position: absolute;
  inset: 0;
  overflow: hidden;
  container-type: size;
`;

const BottomRightCover = styled.div`
  position: absolute;
  right: 0;
  bottom: 0;
  width: max(100cqw, 125cqh);
  aspect-ratio: 5 / 4;
`;

const RisingStrip = styled.img<{ $isPaused: boolean }>`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: ${(STRIP_HEIGHT / VISIBLE_FRAME_HEIGHT) * 100}%;
  animation: ${riseOnePatternRepeat} ${PATTERN_REPEAT_SECONDS}s linear infinite;
  animation-play-state: ${p => (p.$isPaused ? "paused" : "running")};

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const LoadingOverlay = ({ theme }: { theme: "light" | "dark" }) => {
  const isPlaywright = !!getEnv("PLAYWRIGHT_RUN");
  const backgroundColor = theme === "light" ? "rgba(255, 255, 255, 1)" : "rgba(28, 29, 31, 1)";

  return (
    <Box position="absolute" zIndex={-10} height="100%" width="100%" left={0} bottom={0}>
      <Box
        position="absolute"
        zIndex={1}
        height="100%"
        width="100%"
        style={{
          backgroundImage: `linear-gradient(180deg, ${backgroundColor}, 80%, rgba(0,0,0,0))`,
        }}
      />

      <Viewport>
        <BottomRightCover>
          <RisingStrip src={preBlurredStrip} alt="" $isPaused={isPlaywright} />
        </BottomRightCover>
      </Viewport>
    </Box>
  );
};
