import { Suspense } from "react";
import type { Tool } from "@devtools/registry";
import { useToolProps } from "../../context";
import { Loading } from "../Loading/Loading";

/** Tools were drawn on the canvas; inside the card each background moves one elevation up. */
const CARD_ELEVATION_CLASSES =
  "[&_:where(.bg-canvas)]:bg-surface [&_:where(.bg-canvas-muted)]:bg-muted [&_:where(.bg-surface)]:bg-muted";

interface ToolShellProps {
  readonly tool: Tool;
}

export function ToolShell({ tool }: ToolShellProps) {
  const toolProps = useToolProps(tool.id) ?? {};
  const Component = tool.component;

  return (
    <div
      data-testid="devtools-tool"
      className={`scrollbar-custom flex min-h-0 flex-1 flex-col overflow-y-auto ${CARD_ELEVATION_CLASSES}`}
    >
      <Suspense fallback={<Loading />}>
        <Component {...toolProps} />
      </Suspense>
    </div>
  );
}
