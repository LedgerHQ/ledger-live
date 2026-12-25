import type { SVGProps } from "react";

type SplitIconProps = Readonly<
  Omit<SVGProps<SVGSVGElement>, "ref"> & { size?: number; filledSide?: "left" | "right" }
>;

const FILLED_HALVES = {
  left: "M6 4h6v16H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z",
  right: "M18 4h-6v16h6a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3z",
} as const;

/** Two columns in a frame: Lumen has no split symbol, and `Windows` reads as the Microsoft logo. */
export function SplitIcon({ size = 20, filledSide, ...props }: SplitIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {filledSide && <path d={FILLED_HALVES[filledSide]} fill="currentColor" stroke="none" />}
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M12 4v16" />
    </svg>
  );
}
