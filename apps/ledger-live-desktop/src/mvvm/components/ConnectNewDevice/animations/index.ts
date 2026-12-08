import loading from "./loading.lottie";
import success from "./success.lottie";
import usb from "./usb.lottie";

export type StateAnimation = "usb" | "loading" | "success";

/** Size of the spot in the canvas of every animation. */
const ANIMATION_SPOT_SIZE = 72;

/** The dark animations of the mobile connect screen: the screen is always black. */
export const stateAnimations: Record<
  StateAnimation,
  { source: string; canvas: { width: number; height: number } }
> = {
  usb: { source: usb, canvas: { width: 72, height: 78 } },
  loading: { source: loading, canvas: { width: 72, height: 72 } },
  success: { source: success, canvas: { width: 76, height: 76 } },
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
