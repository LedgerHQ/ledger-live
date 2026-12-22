import { SplitIcon } from "../SplitIcon";

export const IN_SPLIT = "(open in split)";

type SplitMarkerProps = Readonly<{ side?: "left" | "right"; isInSplit?: boolean }>;

/** The icon of a tool shown in a pane, filled on the side of its pane, so a tab matches its pane. The tab carries the tooltip. */
export function SplitMarker({ side, isInSplit = true }: SplitMarkerProps) {
  return (
    <>
      <span className="flex shrink-0 text-muted">
        <SplitIcon aria-hidden size={14} filledSide={side} />
      </span>
      {isInSplit && <span className="sr-only">{IN_SPLIT}</span>}
    </>
  );
}
