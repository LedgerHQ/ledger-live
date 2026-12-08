import React from "react";
import { Lottie } from "@shared/lottie/web";

import {
  getAnimationBoxSize,
  getAnimationSize,
  stateAnimations,
  type StateAnimation,
} from "../animations";

const SPOT_SIZE = 96;

type SpotAnimationProps = {
  animation: StateAnimation;
  loop: boolean;
};

export function SpotAnimation({ animation, loop }: Readonly<SpotAnimationProps>): React.ReactNode {
  const boxSize = getAnimationBoxSize(SPOT_SIZE);

  return (
    <div className="flex items-center justify-center" style={{ width: boxSize, height: boxSize }}>
      <Lottie
        source={stateAnimations[animation].source}
        loop={loop}
        style={getAnimationSize(animation, SPOT_SIZE)}
        testID={`connect-new-device-animation-${animation}`}
      />
    </div>
  );
}
