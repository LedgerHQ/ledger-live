import { IconButton } from "@ledgerhq/lumen-ui-react";
import { Close, Pin, PinFill } from "@ledgerhq/lumen-ui-react/symbols";
import { ToolShell } from "../../../components/ToolShell/ToolShell";
import { ToolTags } from "../../../components/ToolTags/ToolTags";
import type { ToolPaneAction, ToolPaneViewModel } from "./useToolPaneViewModel";

function actionIcon(action: ToolPaneAction) {
  if (action.type === "closeSplit") return Close;
  return action.isPinned ? PinFill : Pin;
}

export function ToolPaneView({ tool, action, isCompact }: Readonly<ToolPaneViewModel>) {
  return (
    <section
      aria-label={tool.label}
      data-testid="tool-pane"
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl bg-surface"
    >
      <header
        className={
          isCompact
            ? "flex shrink-0 flex-col px-16 py-8"
            : "flex shrink-0 flex-col gap-4 px-16 pt-12 pb-8"
        }
      >
        <div className="flex items-center gap-8">
          <h2
            title={isCompact ? tool.desc : undefined}
            className="min-w-0 truncate heading-4-semi-bold text-base"
          >
            {tool.label}
          </h2>
          <ToolTags kind={tool.kind} className="shrink-0" />
          <IconButton
            className="ms-auto shrink-0"
            appearance="transparent"
            size="sm"
            icon={actionIcon(action)}
            aria-label={action.label}
            aria-pressed={action.type === "pin" ? action.isPinned : undefined}
            tooltip
            onClick={action.onPress}
          />
        </div>
        {tool.desc && !isCompact && <p className="body-2 text-muted">{tool.desc}</p>}
      </header>
      <ToolShell tool={tool} />
    </section>
  );
}
