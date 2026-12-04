import React from "react";
import { act, render, screen } from "../../../__tests__/render";
import { ProgressBar, PROGRESS_ANIMATION_MS } from "./ProgressBar";

const finishAnimation = () => {
  act(() => {
    jest.advanceTimersByTime(PROGRESS_ANIMATION_MS + 50);
  });
};

describe("ProgressBar", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    [0, 0],
    [0.256, 26],
    [1, 100],
    [-0.5, 0],
    [3, 100],
  ])("maps a progress of %s to %s%%, clamped between 0 and 100", (progress, expected) => {
    render(<ProgressBar progress={progress} testID="bar" />);

    expect(screen.getByTestId("bar")).toHaveAttribute("value", String(expected));
    expect(screen.getByTestId("bar-fill")).toHaveStyle({ width: `${expected}%` });
  });

  it("is a progress bar up to 100", () => {
    render(<ProgressBar progress={0.5} testID="bar" />);

    expect(screen.getByRole("progressbar")).toHaveAttribute("max", "100");
  });

  it("starts from the initial progress and animates to the progress", () => {
    const { rerender } = render(
      <ProgressBar progress={0.2} initialProgress={0.2} animationMs={1000} testID="bar" />,
    );

    rerender(<ProgressBar progress={1} initialProgress={0.2} animationMs={1000} testID="bar" />);

    expect(screen.getByTestId("bar-fill")).toHaveStyle({
      width: "100%",
      transition: "width 1000ms ease-out",
    });
  });

  it("calls onAnimationEnd once the bar has reached its progress", () => {
    const onAnimationEnd = jest.fn();
    render(<ProgressBar progress={1} initialProgress={0.5} onAnimationEnd={onAnimationEnd} />);

    expect(onAnimationEnd).not.toHaveBeenCalled();

    finishAnimation();

    expect(onAnimationEnd).toHaveBeenCalledTimes(1);
  });

  it("does not call onAnimationEnd when it unmounts mid-animation", () => {
    const onAnimationEnd = jest.fn();
    const { unmount } = render(
      <ProgressBar progress={1} initialProgress={0.5} onAnimationEnd={onAnimationEnd} />,
    );

    unmount();
    finishAnimation();

    expect(onAnimationEnd).not.toHaveBeenCalled();
  });

  it("only reports the end of the last animation when the progress moves on first", () => {
    const onAnimationEnd = jest.fn();
    const { rerender } = render(
      <ProgressBar progress={0.5} initialProgress={0.2} onAnimationEnd={onAnimationEnd} />,
    );

    act(() => {
      jest.advanceTimersByTime(PROGRESS_ANIMATION_MS / 2);
    });
    rerender(<ProgressBar progress={0.9} onAnimationEnd={onAnimationEnd} />);
    finishAnimation();

    expect(onAnimationEnd).toHaveBeenCalledTimes(1);
  });
});
