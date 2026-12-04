import React, { useEffect, useRef, useState } from "react";

export const PROGRESS_ANIMATION_MS = 500;

export const FINISHING_ANIMATION_MS = 1000;

type ProgressBarProps = Readonly<{
  progress: number;
  initialProgress?: number;
  animationMs?: number;
  onAnimationEnd?: () => void;
  labelledBy?: string;
  testID?: string;
}>;

const toPercentage = (progress: number) => Math.round(Math.min(Math.max(progress, 0), 1) * 100);

/** The Lumen progress bar fixes its transition at 200ms and reports no end: replace it once it takes both. */
export function ProgressBar({
  progress,
  initialProgress = progress,
  animationMs = PROGRESS_ANIMATION_MS,
  onAnimationEnd,
  labelledBy,
  testID,
}: ProgressBarProps) {
  const percentage = toPercentage(progress);
  const [displayedPercentage, setDisplayedPercentage] = useState(toPercentage(initialProgress));

  const onAnimationEndRef = useRef(onAnimationEnd);
  useEffect(() => {
    onAnimationEndRef.current = onAnimationEnd;
  });

  useEffect(() => {
    setDisplayedPercentage(percentage);
    const timer = setTimeout(() => onAnimationEndRef.current?.(), animationMs);

    return () => clearTimeout(timer);
  }, [percentage, animationMs]);

  return (
    <div className="relative h-8 w-[247px] overflow-hidden rounded-full bg-muted">
      <progress
        className="sr-only"
        value={percentage}
        max={100}
        aria-labelledby={labelledBy}
        data-testid={testID}
      />
      <div
        aria-hidden="true"
        className="h-full rounded-full bg-interactive"
        style={{
          width: `${displayedPercentage}%`,
          transition: `width ${animationMs}ms ease-out`,
        }}
        data-testid={testID ? `${testID}-fill` : undefined}
      />
    </div>
  );
}
