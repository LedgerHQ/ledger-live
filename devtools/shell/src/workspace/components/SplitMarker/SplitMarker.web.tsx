export const IN_SPLIT = "(open in split)";

/** The sidebar's dot for a tool open in the other pane, so the two surfaces mark it the same way. */
export function SplitMarker() {
  return (
    <>
      <span aria-hidden className="size-6 shrink-0 rounded-full bg-active" />
      <span className="sr-only">{IN_SPLIT}</span>
    </>
  );
}
