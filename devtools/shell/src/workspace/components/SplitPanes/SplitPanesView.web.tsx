import { cn } from "@ledgerhq/lumen-design-core/cn";
import type { SplitPanesLayout, SplitPanesViewModel } from "./useSplitPanesViewModel";

const LAYOUT_CLASSES: Record<SplitPanesLayout, string> = {
  single: "grid-cols-1 grid-rows-[minmax(0,1fr)]",
  "side-by-side": "grid-cols-2 grid-rows-[minmax(0,1fr)]",
  stacked: "grid-cols-1 grid-rows-[repeat(2,minmax(0,1fr))]",
};

export function SplitPanesView({ panes, layout }: Readonly<SplitPanesViewModel>) {
  return (
    <div
      data-testid="split-panes"
      data-layout={layout}
      className={cn("grid min-h-0 flex-1 gap-12", LAYOUT_CLASSES[layout])}
    >
      {panes.map(({ id, node }, index) => (
        <div
          key={id}
          data-testid={index === 0 ? "split-panes-main" : "split-panes-split"}
          className="flex min-h-0 min-w-0 overflow-auto"
        >
          {node}
        </div>
      ))}
    </div>
  );
}
