import React from "react";
import { Lottie } from "@shared/lottie/web";

import {
  getAnimationBoxSize,
  getAnimationSize,
  stateAnimations,
  type AnimationTheme,
  type StateAnimation,
} from "../animations";

const SPOT_SIZE = 96;

type SpotAnimationProps = {
  animation: StateAnimation;
  theme: AnimationTheme;
  loop: boolean;
};

export function SpotAnimation({
  animation,
  theme,
  loop,
}: Readonly<SpotAnimationProps>): React.ReactNode {
  const boxSize = getAnimationBoxSize(SPOT_SIZE);

  return (
    <div className="flex items-center justify-center" style={{ width: boxSize, height: boxSize }}>
      <Lottie
        source={stateAnimations[animation][theme]}
        loop={loop}
        style={getAnimationSize(animation, SPOT_SIZE)}
        testID={`connect-new-device-animation-${animation}`}
      />
    </div>
  );
}
