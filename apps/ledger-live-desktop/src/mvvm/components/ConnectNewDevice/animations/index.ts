import darkLoading from "./dark/loading.lottie";
import darkSuccess from "./dark/success.lottie";
import darkUsb from "./dark/usb.lottie";
import lightLoading from "./light/loading.lottie";
import lightSuccess from "./light/success.lottie";
import lightUsb from "./light/usb.lottie";

export type StateAnimation = "usb" | "loading" | "success";

export type AnimationTheme = "light" | "dark";

/** Size of the spot in the canvas of every animation. */
const ANIMATION_SPOT_SIZE = 72;

type StateAnimationFiles = {
  light: string;
  dark: string;
  /** The canvas is larger than the spot when the spot grows or moves, so that it is not cut. */
  canvas: { width: number; height: number };
};

/** The animations of the mobile connect screen, in both themes. */
export const stateAnimations: Record<StateAnimation, StateAnimationFiles> = {
  usb: { light: lightUsb, dark: darkUsb, canvas: { width: 72, height: 78 } },
  loading: { light: lightLoading, dark: darkLoading, canvas: { width: 72, height: 72 } },
  success: { light: lightSuccess, dark: darkSuccess, canvas: { width: 76, height: 76 } },
};

/** Size to render an animation at, so that its spot is `spotSize` when it does not move. */
export function getAnimationSize(
  animation: StateAnimation,
  spotSize: number,
): { width: number; height: number } {
  const { canvas } = stateAnimations[animation];
  const scale = spotSize / ANIMATION_SPOT_SIZE;
  return { width: canvas.width * scale, height: canvas.height * scale };
}

const BOX_SIZE = Math.max(
  ...Object.values(stateAnimations).flatMap(({ canvas }) => [canvas.width, canvas.height]),
);

/** Side of the square box that holds any animation, so that the layout does not move between states. */
export function getAnimationBoxSize(spotSize: number): number {
  return BOX_SIZE * (spotSize / ANIMATION_SPOT_SIZE);
}
