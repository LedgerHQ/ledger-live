import type { Tool } from "@devtools/registry";
import { ToolRow } from "../ToolRow/ToolRow";

interface ToolRowItemProps {
  tool: Tool;
  onSelect: () => void;
}

export function ToolRowItem({ tool, onSelect }: ToolRowItemProps) {
  return <ToolRow title={tool.label} description={tool.desc} kind={tool.kind} onClick={onSelect} />;
}
