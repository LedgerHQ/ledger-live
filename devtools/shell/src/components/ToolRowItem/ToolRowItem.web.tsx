import type { Tool } from "@devtools/registry";
import { ToolRow } from "../ToolRow/ToolRow";
import { ToolRowHint } from "../ToolRowHint/ToolRowHint";

interface ToolRowItemProps {
  tool: Tool;
  onSelect: () => void;
  showDescription?: boolean;
}

export function ToolRowItem({ tool, onSelect, showDescription = false }: ToolRowItemProps) {
  return (
    <ToolRow
      title={tool.label}
      description={showDescription ? tool.desc : undefined}
      kind={tool.kind}
      hint={!showDescription && tool.desc ? <ToolRowHint hint={tool.desc} /> : undefined}
      onClick={onSelect}
    />
  );
}
